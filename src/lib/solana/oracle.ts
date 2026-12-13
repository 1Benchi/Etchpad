/**
 * Live Solana Price & DexScreener Token Resolver (zero fabricated prices or metadata).
 * - SOL/USD: Coinbase Spot -> CoinGecko -> DexScreener Wrapped SOL
 * - Token CA / $SYMBOL lookup: DexScreener `/latest/dex/tokens/{mint}` or `/latest/dex/search?q={q}`
 *   strictly filtered to `chainId === "solana"` with 30s server-side cache.
 */

import { fetchLiveBitcoinStatus } from "../bitcoin/telemetry";
import {
  isSolanaMintAddress,
  KNOWN_SOLANA_TICKER_MINTS,
  sanitizeSolanaSymbolToRune,
  SOLANA_CBBTC_MINT,
} from "./utils";

export interface LiveSolanaPriceQuote {
  solUsd: number;
  btcUsd: number;
  cbBtcUsd: number;
  cbBtcSolanaMint: string;
  solPerBtc: number;
  updatedAt: string;
  source: {
    sol: string;
    btc: string;
  };
}

export interface ResolvedSolanaToken {
  mint: string;
  symbol: string;
  displayTicker: string;
  name: string;
  logoUrl: string | null;
  marketCapUsd: number | null;
  priceUsd: number | null;
  dexUrl: string;
  cleanRune: string;
  isFourLetter: boolean;
  isValidRune: boolean;
}

let cachedPrice: { data: LiveSolanaPriceQuote; expiresAt: number } | null = null;
const PRICE_TTL_MS = 15_000;

const tokenCache = new Map<string, { data: ResolvedSolanaToken | null; expiresAt: number }>();
const TOKEN_TTL_MS = 30_000;

async function fetchWithTimeout(url: string, timeoutMs = 4500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchSolUsd(): Promise<{ solUsd: number; source: string }> {
  // 1. Coinbase Spot
  try {
    const res = await fetchWithTimeout("https://api.coinbase.com/v2/prices/SOL-USD/spot");
    if (res.ok) {
      const json = (await res.json()) as { data?: { amount?: string } };
      const val = Number.parseFloat(json.data?.amount ?? "");
      if (Number.isFinite(val) && val > 1) {
        return { solUsd: Number(val.toFixed(2)), source: "coinbase" };
      }
    }
  } catch {
    // fallback
  }

  // 2. CoinGecko
  try {
    const res = await fetchWithTimeout(
      "https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd"
    );
    if (res.ok) {
      const json = (await res.json()) as { solana?: { usd?: number } };
      const val = json.solana?.usd ?? 0;
      if (Number.isFinite(val) && val > 1) {
        return { solUsd: Number(val.toFixed(2)), source: "coingecko" };
      }
    }
  } catch {
    // fallback
  }

  // 3. DexScreener Wrapped SOL
  const res = await fetchWithTimeout(
    "https://api.dexscreener.com/latest/dex/tokens/So11111111111111111111111111111111111111112"
  );
  if (!res.ok) {
    throw new Error(`Unable to fetch live SOL/USD price (HTTP ${res.status})`);
  }
  const json = (await res.json()) as {
    pairs?: Array<{ chainId?: string; priceUsd?: string }>;
  };
  const solPair = json.pairs?.find(
    (p) => p.chainId === "solana" && Number.parseFloat(p.priceUsd ?? "") > 1
  );
  const price = Number.parseFloat(solPair?.priceUsd ?? "");
  if (!Number.isFinite(price) || price <= 1) {
    throw new Error("Invalid SOL/USD response from upstream price feeds");
  }
  return { solUsd: Number(price.toFixed(2)), source: "dexscreener" };
}

export async function fetchLiveSolanaPrice(forceRefresh = false): Promise<LiveSolanaPriceQuote> {
  const now = Date.now();
  if (!forceRefresh && cachedPrice && cachedPrice.expiresAt > now) {
    return cachedPrice.data;
  }

  const [solRes, btcRes] = await Promise.all([fetchSolUsd(), fetchLiveBitcoinStatus()]);

  // Check optional Coinbase cbBTC spot quote (falls back 1:1 to live BTC/USD)
  let cbBtcUsd = btcRes.btcUsd;
  try {
    const cbRes = await fetchWithTimeout("https://api.coinbase.com/v2/prices/CBBTC-USD/spot", 2500);
    if (cbRes.ok) {
      const cbJson = (await cbRes.json()) as { data?: { amount?: string } };
      const parsed = Number.parseFloat(cbJson.data?.amount ?? "");
      if (Number.isFinite(parsed) && parsed > 1000) {
        cbBtcUsd = Number(parsed.toFixed(2));
      }
    }
  } catch {
    // 1:1 BTC backing
  }

  const quote: LiveSolanaPriceQuote = {
    solUsd: solRes.solUsd,
    btcUsd: btcRes.btcUsd,
    cbBtcUsd,
    cbBtcSolanaMint: SOLANA_CBBTC_MINT,
    solPerBtc: Number((btcRes.btcUsd / solRes.solUsd).toFixed(2)),
    updatedAt: new Date().toISOString(),
    source: {
      sol: solRes.source,
      btc: btcRes.source.price,
    },
  };

  cachedPrice = { data: quote, expiresAt: now + PRICE_TTL_MS };
  return quote;
}

interface DexScreenerPair {
  chainId?: string;
  url?: string;
  pairAddress?: string;
  priceUsd?: string;
  marketCap?: number;
  fdv?: number;
  liquidity?: { usd?: number };
  baseToken?: {
    address?: string;
    name?: string;
    symbol?: string;
  };
  info?: {
    imageUrl?: string;
  };
}

export async function resolveSolanaTokenQuery(rawQuery: string): Promise<ResolvedSolanaToken | null> {
  const trimmed = rawQuery.trim();
  if (!trimmed) return null;

  const cacheKey = trimmed.toUpperCase();
  const now = Date.now();
  const hit = tokenCache.get(cacheKey);
  if (hit && hit.expiresAt > now) {
    return hit.data;
  }

  const isMint = isSolanaMintAddress(trimmed);
  const cleanSymbolLookup = trimmed.replace(/^\$/, "").toUpperCase();
  const mappedMint = !isMint ? KNOWN_SOLANA_TICKER_MINTS[cleanSymbolLookup] : undefined;
  const targetMint = isMint ? trimmed : mappedMint;

  const endpoint = targetMint
    ? `https://api.dexscreener.com/latest/dex/tokens/${encodeURIComponent(targetMint)}`
    : `https://api.dexscreener.com/latest/dex/search?q=${encodeURIComponent(cleanSymbolLookup)}`;

  const res = await fetchWithTimeout(endpoint, 5000);
  if (!res.ok) {
    throw new Error(`DexScreener HTTP ${res.status}`);
  }

  const json = (await res.json()) as { pairs?: DexScreenerPair[] };
  const solPairs = (json.pairs ?? []).filter(
    (p) => p.chainId === "solana" && p.baseToken?.symbol && p.baseToken?.address
  );

  if (solPairs.length === 0) {
    tokenCache.set(cacheKey, { data: null, expiresAt: now + TOKEN_TTL_MS });
    return null;
  }

  // Prefer exact symbol match when searching by $TICKER, sorted by highest USD liquidity
  solPairs.sort((a, b) => {
    if (!targetMint) {
      const aExact =
        a.baseToken?.symbol?.replace(/^\$/, "").toUpperCase() === cleanSymbolLookup ? 1 : 0;
      const bExact =
        b.baseToken?.symbol?.replace(/^\$/, "").toUpperCase() === cleanSymbolLookup ? 1 : 0;
      if (aExact !== bExact) return bExact - aExact;
    }
    return (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0);
  });

  const best = solPairs[0];
  const rawSym = best.baseToken!.symbol!;
  const mint = best.baseToken!.address!;
  const sanitized = sanitizeSolanaSymbolToRune(rawSym);

  const resolved: ResolvedSolanaToken = {
    mint,
    symbol: rawSym.replace(/^\$/, "").toUpperCase(),
    displayTicker: `$${rawSym.replace(/^\$/, "").toUpperCase()}`,
    name: best.baseToken?.name || rawSym,
    logoUrl: best.info?.imageUrl ?? null,
    marketCapUsd:
      typeof best.marketCap === "number"
        ? best.marketCap
        : typeof best.fdv === "number"
          ? best.fdv
          : null,
    priceUsd: best.priceUsd ? Number.parseFloat(best.priceUsd) : null,
    dexUrl: best.url || `https://dexscreener.com/solana/${mint}`,
    cleanRune: sanitized.cleanRune,
    isFourLetter: sanitized.isFourLetter,
    isValidRune: sanitized.isValidRune,
  };

  tokenCache.set(cacheKey, { data: resolved, expiresAt: now + TOKEN_TTL_MS });
  return resolved;
}
