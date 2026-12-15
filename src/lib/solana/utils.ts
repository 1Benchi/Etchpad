/**
 * Solana <-> Bitcoin Runes Cross-Chain Utilities:
 * - Solana Base58 Mint CA & $TICKER detection
 * - Ticker sanitization into valid 1..28 char Bitcoin Runes (`$PNUT` -> `PNUT`)
 * - Taproot (`bc1p...` / `tb1p...`) receiving address validation for Pay-in-SOL users
 * - Exact sats -> USD -> SOL / lamports etch fee conversion
 * - Transparent Daily `cbBTC` sats estimator math
 */

import { cleanRuneName, isValidRuneName } from "../runes/ord-math";

export const SOLANA_CBBTC_MINT = "cbbtcf3aa214zXHbiAZQwf4122FBYbraNdFqgw4iMij";
export const DEFAULT_SOL_TREASURY_ADDRESS = "DB898GPivD3RgMUu9E6GCEAjACYxpLvKabpyRNHRuaaE";
export const LAMPORTS_PER_SOL_NUM = 1_000_000_000;
/** Minimum 0.001 SOL (1,000,000 lamports > 890,880 rent-exempt floor) so transfers to a fresh 0-SOL treasury never fail rent checks. */
export const MIN_RENT_SAFE_LAMPORTS = 1_000_000;

/**
 * Canonical Solana Mainnet Mint CAs for popular quick-pick tickers so `$BONK`, `$PNUT`, `$GOAT`, etc.
 * resolve directly to their authentic primary Solana token on DexScreener.
 */
export const KNOWN_SOLANA_TICKER_MINTS: Record<string, string> = {
  BONK: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
  PNUT: "2qEHjDLDLbuBgRYvsxhc5D6uDWAivNFZGan56P1tpump",
  GOAT: "CzLSujWBLFsSjncfkh59rUFqvafWcY5tzedWJSuypump",
  GIGA: "63LfDmNb3MQ8mw9MtZ2To9bEA2M71kZUUGq5tiJxcqj9",
  BOME: "ukHH6c7mMyiWCf1b9pnWe25TSpkDDt3H5pQZgZ74J82",
  MYRO: "HhJpBhRRn4g56VsyLuT8DL5Bv31HkXqsrahTTUCZeZg4",
  JITO: "jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL",
  PYTH: "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3",
  ORCA: "orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE",
  FWOG: "A8C3xuqscfmyLrte3VmTqrAq8kgMASius9AFNANwpump",
  AURA: "DtR4D9FtVoTX2569gaL837ZgrB6wNjj6tkmnX9Rdk9B2",
};

const BASE58_MINT_REGEX = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const DOLLAR_TICKER_REGEX = /^\$[A-Za-z0-9]{2,14}$/;

/**
 * Returns true if `input` is a 32-44 character Base58 Solana Mint Address (CA).
 */
export function isSolanaMintAddress(input: string): boolean {
  const trimmed = input.trim();
  if (!BASE58_MINT_REGEX.test(trimmed)) return false;
  // Exclude pure uppercase A-Z strings <= 28 chars (already excluded by length 32..44,
  // and real Solana Base58 mints mix upper/lower/digits).
  if (/^[A-Z]+$/.test(trimmed)) return false;
  return true;
}

/**
 * Returns true if `input` is an explicit `$TICKER` query (e.g. `$BONK`, `$PNUT`, `$PEPE`).
 */
export function isSolanaTickerQuery(input: string): boolean {
  return DOLLAR_TICKER_REGEX.test(input.trim());
}

/**
 * Returns true if the user's search input should trigger the Solana -> Bitcoin Rune resolver.
 */
export function isSolanaSearchInput(input: string): boolean {
  return isSolanaMintAddress(input) || isSolanaTickerQuery(input);
}

/**
 * Sanitizes any Solana token symbol (e.g. `$PNUT`, `BONK!`, `GOAT 🐐`, `PUMP.FUN`)
 * into a clean `A-Z` Bitcoin Rune identifier and checks validity under `ordinals/ord`.
 */
export function sanitizeSolanaSymbolToRune(rawSymbol: string): {
  cleanRune: string;
  isFourLetter: boolean;
  isValidRune: boolean;
} {
  const stripped = rawSymbol
    .trim()
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 28);

  const clean = cleanRuneName(stripped);
  const valid = clean.length >= 1 && clean.length <= 28 && isValidRuneName(clean);

  return {
    cleanRune: clean,
    isFourLetter: clean.length === 4,
    isValidRune: valid,
  };
}

/**
 * Validates a Bitcoin Taproot (`bc1p...` on mainnet, `tb1p...` on signet/testnet4) receiving address
 * so Solana-only users paying in SOL can safely receive etched Runes on Bitcoin L1.
 */
export function isValidTaprootAddress(
  address: string,
  network: "mainnet" | "signet" | "testnet4" = "mainnet"
): boolean {
  const trimmed = address.trim().toLowerCase();
  if (network === "mainnet") {
    return /^bc1p[ac-hj-np-z02-9]{58}$/.test(trimmed);
  }
  return /^(tb1p|bcrt1p)[ac-hj-np-z02-9]{58}$/.test(trimmed);
}

export interface SolEtchQuote {
  totalSats: number;
  totalUsd: number;
  totalSol: number;
  totalLamports: number;
  solUsd: number;
  btcUsd: number;
}

/**
 * Converts a Bitcoin Rune etch cost (in satoshis) into exact USD, SOL, and integer lamports
 * using live BTC/USD and SOL/USD spot prices.
 */
export function convertEtchCostToSol(params: {
  totalSats: number;
  btcUsd: number;
  solUsd: number;
}): SolEtchQuote {
  const safeSats = Math.max(0, Math.ceil(params.totalSats));
  const safeBtcUsd = Math.max(1, params.btcUsd);
  const safeSolUsd = Math.max(0.01, params.solUsd);

  const totalUsd = (safeSats / 100_000_000) * safeBtcUsd;
  const rawSol = totalUsd / safeSolUsd;
  const totalLamports = Math.max(MIN_RENT_SAFE_LAMPORTS, Math.ceil(rawSol * LAMPORTS_PER_SOL_NUM));
  const totalSol = Number((totalLamports / LAMPORTS_PER_SOL_NUM).toFixed(5));

  return {
    totalSats: safeSats,
    totalUsd: Number(totalUsd.toFixed(2)),
    totalSol,
    totalLamports,
    solUsd: Number(safeSolUsd.toFixed(2)),
    btcUsd: Number(safeBtcUsd.toFixed(2)),
  };
}

/**
 * Transparent Daily `cbBTC` Sats Estimator for `/app/proof`.
 * Models daily `cbBTC` pool conversion from EtchPad platform fees + Solana creator fee sweeps
 * distributed pro-rata to eligible `$ETCHPAD` holders (24h hold, LP/curve/dev excluded).
 */
export function estimateDailyCbBtcReward(params: {
  userBagEtchpad: number;
  eligibleSupplyEtchpad?: number;
  dailyPlatformEtches: number;
  avgNetFeePerEtchUsd?: number;
  dailySolanaVolumeUsd: number;
  creatorFeeRate?: number; // e.g. 0.005 (0.5% creator fee)
  cbBtcPoolShare?: number; // share of protocol revenue swept to cbBTC pool (e.g. 0.5 = 50%)
  btcUsd: number;
}): {
  userSharePct: number;
  dailyPoolUsd: number;
  dailyPoolSats: number;
  userDailyUsd: number;
  userDailySats: number;
} {
  const eligibleSupply = Math.max(1, params.eligibleSupplyEtchpad ?? 650_000_000);
  const clampedBag = Math.max(0, Math.min(eligibleSupply, params.userBagEtchpad));
  const userShare = clampedBag / eligibleSupply;

  const etchFeeUsd = Math.max(0, params.dailyPlatformEtches) * (params.avgNetFeePerEtchUsd ?? 0.85);
  const creatorRevUsd =
    Math.max(0, params.dailySolanaVolumeUsd) * (params.creatorFeeRate ?? 0.005);
  const poolShare = params.cbBtcPoolShare ?? 0.5;

  const dailyPoolUsd = (etchFeeUsd + creatorRevUsd) * poolShare;
  const safeBtcUsd = Math.max(1000, params.btcUsd);
  const dailyPoolSats = Math.floor((dailyPoolUsd / safeBtcUsd) * 100_000_000);

  const userDailyUsd = dailyPoolUsd * userShare;
  const userDailySats = Math.floor(dailyPoolSats * userShare);

  return {
    userSharePct: Number((userShare * 100).toFixed(4)),
    dailyPoolUsd: Number(dailyPoolUsd.toFixed(2)),
    dailyPoolSats,
    userDailyUsd: Number(userDailyUsd.toFixed(2)),
    userDailySats,
  };
}
