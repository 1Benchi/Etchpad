/**
 * Real-time Bitcoin Mainnet Telemetry Service (zero fabricated numbers).
 * Multi-provider failover with 15-second server-side TTL cache:
 * - Tip Height: Blockstream -> Mempool.space -> Blockchain.info
 * - Fee Rates:  Mempool.space -> Blockstream fee-estimates
 * - BTC/USD:    Coinbase Spot -> Mempool.space prices -> CoinGecko
 */

import {
  FOUR_LETTER_START_HEIGHT,
  getBlockUnlockStream,
  minimumAtHeight,
  nameFromRune,
} from "../runes/ord-math";

export interface LiveBitcoinStatus {
  height: number;
  fees: {
    economy: number;
    standard: number;
    sniper: number;
  };
  btcUsd: number;
  minUnlockedRune: string;
  nextUnlockBlock980kDelta: number;
  fourLetterLive: boolean;
  nextBlockStream: {
    height: number;
    totalCount: number;
    firstUnlocked: string;
    lastUnlocked: string;
    names: string[];
  };
  updatedAt: string;
  source: {
    height: string;
    fees: string;
    price: string;
  };
}

let cachedStatus: { data: LiveBitcoinStatus; expiresAt: number } | null = null;
const CACHE_TTL_MS = 15_000;

async function fetchWithTimeout(url: string, timeoutMs = 4500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json, text/plain" },
      next: { revalidate: 15 },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchTipHeight(): Promise<{ height: number; source: string }> {
  const providers = [
    { name: "blockstream.info", url: "https://blockstream.info/api/blocks/tip/height" },
    { name: "mempool.space", url: "https://mempool.space/api/blocks/tip/height" },
    { name: "blockchain.info", url: "https://blockchain.info/q/getblockcount" },
  ];

  const errors: string[] = [];
  for (const p of providers) {
    try {
      const res = await fetchWithTimeout(p.url);
      if (!res.ok) {
        errors.push(`${p.name}: HTTP ${res.status}`);
        continue;
      }
      const txt = (await res.text()).trim();
      const height = Number.parseInt(txt, 10);
      if (Number.isFinite(height) && height > 800_000) {
        return { height, source: p.name };
      }
    } catch (err) {
      errors.push(`${p.name}: ${(err as Error).message}`);
    }
  }
  throw new Error(`Unable to fetch live Bitcoin tip height (${errors.join("; ")})`);
}

async function fetchFeeRates(): Promise<{
  economy: number;
  standard: number;
  sniper: number;
  source: string;
}> {
  // Primary: Mempool.space recommended fees
  try {
    const res = await fetchWithTimeout("https://mempool.space/api/v1/fees/recommended");
    if (res.ok) {
      const json = (await res.json()) as {
        fastestFee?: number;
        halfHourFee?: number;
        hourFee?: number;
        economyFee?: number;
        minimumFee?: number;
      };
      const economy = Number((json.economyFee ?? json.hourFee ?? json.minimumFee ?? 1).toFixed(2));
      const standard = Number((json.halfHourFee ?? json.fastestFee ?? economy).toFixed(2));
      const fastest = Number((json.fastestFee ?? standard).toFixed(2));
      // Sniper tier adds priority margin above fastestFee (minimum +2 sat/vB or 1.5x)
      const sniper = Number(Math.max(fastest + 2, fastest * 1.5).toFixed(2));
      return {
        economy: Math.max(0.5, economy),
        standard: Math.max(economy, standard),
        sniper,
        source: "mempool.space",
      };
    }
  } catch {
    // Fallback below
  }

  // Fallback: Blockstream fee estimates
  const res = await fetchWithTimeout("https://blockstream.info/api/fee-estimates");
  if (!res.ok) {
    throw new Error(`Blockstream fee-estimates HTTP ${res.status}`);
  }
  const estimates = (await res.json()) as Record<string, number>;
  const economy = Number((estimates["6"] ?? estimates["12"] ?? 1).toFixed(2));
  const standard = Number((estimates["3"] ?? estimates["2"] ?? economy).toFixed(2));
  const fastest = Number((estimates["1"] ?? standard).toFixed(2));
  const sniper = Number(Math.max(fastest + 2, fastest * 1.5).toFixed(2));

  return {
    economy: Math.max(0.5, economy),
    standard: Math.max(economy, standard),
    sniper,
    source: "blockstream.info",
  };
}

async function fetchBtcUsd(): Promise<{ btcUsd: number; source: string }> {
  // 1. Coinbase Spot
  try {
    const res = await fetchWithTimeout("https://api.coinbase.com/v2/prices/BTC-USD/spot");
    if (res.ok) {
      const json = (await res.json()) as { data?: { amount?: string } };
      const price = Number.parseFloat(json.data?.amount ?? "");
      if (Number.isFinite(price) && price > 1000) {
        return { btcUsd: price, source: "coinbase" };
      }
    }
  } catch {
    // Fallback below
  }

  // 2. Mempool.space /api/v1/prices
  try {
    const res = await fetchWithTimeout("https://mempool.space/api/v1/prices");
    if (res.ok) {
      const json = (await res.json()) as { USD?: number };
      if (typeof json.USD === "number" && json.USD > 1000) {
        return { btcUsd: json.USD, source: "mempool.space" };
      }
    }
  } catch {
    // Fallback below
  }

  // 3. CoinGecko simple price
  const res = await fetchWithTimeout(
    "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd"
  );
  if (!res.ok) {
    throw new Error(`Unable to fetch live BTC/USD price (HTTP ${res.status})`);
  }
  const json = (await res.json()) as { bitcoin?: { usd?: number } };
  const price = json.bitcoin?.usd ?? 0;
  if (!Number.isFinite(price) || price <= 1000) {
    throw new Error("Invalid BTC/USD response from upstream price APIs");
  }
  return { btcUsd: price, source: "coingecko" };
}

export async function fetchLiveBitcoinStatus(forceRefresh = false): Promise<LiveBitcoinStatus> {
  const now = Date.now();
  if (!forceRefresh && cachedStatus && cachedStatus.expiresAt > now) {
    return cachedStatus.data;
  }

  const [tipResult, feesResult, priceResult] = await Promise.all([
    fetchTipHeight(),
    fetchFeeRates(),
    fetchBtcUsd(),
  ]);

  const height = tipResult.height;
  const minRuneVal = minimumAtHeight(height);
  const minUnlockedRune = nameFromRune(minRuneVal);
  const nextUnlockBlock980kDelta = Math.max(0, FOUR_LETTER_START_HEIGHT - height);
  const nextBlockStream = getBlockUnlockStream(height + 1, 26);

  const data: LiveBitcoinStatus = {
    height,
    fees: {
      economy: feesResult.economy,
      standard: feesResult.standard,
      sniper: feesResult.sniper,
    },
    btcUsd: Number(priceResult.btcUsd.toFixed(2)),
    minUnlockedRune,
    nextUnlockBlock980kDelta,
    fourLetterLive: height >= FOUR_LETTER_START_HEIGHT,
    nextBlockStream,
    updatedAt: new Date().toISOString(),
    source: {
      height: tipResult.source,
      fees: feesResult.source,
      price: priceResult.source,
    },
  };

  cachedStatus = {
    data,
    expiresAt: now + CACHE_TTL_MS,
  };

  return data;
}
