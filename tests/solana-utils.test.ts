import { describe, expect, it } from "vitest";
import {
  convertEtchCostToSol,
  estimateDailyCbBtcReward,
  isSolanaMintAddress,
  isSolanaSearchInput,
  isValidTaprootAddress,
  KNOWN_SOLANA_TICKER_MINTS,
  sanitizeSolanaSymbolToRune,
} from "../src/lib/solana/utils";
import { unlockHeight } from "../src/lib/runes/ord-math";
import { CURATED_DROPS } from "../src/lib/runes/curated-drops";

describe("Solana <-> Bitcoin Runes utility math & ticker sanitization", () => {
  it("detects valid Solana Base58 Mint CAs vs plain Bitcoin Rune tickers", () => {
    expect(isSolanaMintAddress(KNOWN_SOLANA_TICKER_MINTS.BONK)).toBe(true);
    expect(isSolanaMintAddress(KNOWN_SOLANA_TICKER_MINTS.PNUT)).toBe(true);
    expect(isSolanaMintAddress("ZERO")).toBe(false);
    expect(isSolanaMintAddress("Z•E•R•O")).toBe(false);
    expect(isSolanaSearchInput("$PNUT")).toBe(true);
    expect(isSolanaSearchInput(KNOWN_SOLANA_TICKER_MINTS.GOAT)).toBe(true);
    expect(isSolanaSearchInput("SATS")).toBe(false);
  });

  it("sanitizes Solana memecoin tickers ($BONK, $PNUT, $GOAT, $PUMP) and computes exact ord unlock heights", () => {
    const cases = [
      { raw: "$BONK", expected: "BONK" },
      { raw: "$PNUT", expected: "PNUT" },
      { raw: "$GOAT", expected: "GOAT" },
      { raw: "$PUMP", expected: "PUMP" },
      { raw: "$GIGA 🗿", expected: "GIGA" },
    ];

    for (const c of cases) {
      const res = sanitizeSolanaSymbolToRune(c.raw);
      expect(res.cleanRune).toBe(c.expected);
      expect(res.isFourLetter).toBe(true);
      expect(res.isValidRune).toBe(true);

      const block = unlockHeight(res.cleanRune);
      // Every 4-letter name must fall inside the exact 980,000..997,499 window!
      expect(block).toBeGreaterThanOrEqual(980_000);
      expect(block).toBeLessThanOrEqual(997_499);
    }
  });

  it("converts Bitcoin satoshi etch costs accurately into USD, SOL, and integer lamports", () => {
    // 2,500 sats @ $90,000 BTC = $2.25; @ $150 SOL = 0.015 SOL = 15,000,000 lamports
    const quote = convertEtchCostToSol({
      totalSats: 2_500,
      btcUsd: 90_000,
      solUsd: 150,
    });

    expect(quote.totalUsd).toBe(2.25);
    expect(quote.totalSol).toBe(0.015);
    expect(quote.totalLamports).toBe(15_000_000);
  });

  it("validates mainnet (bc1p...) and signet (tb1p...) Taproot receiving addresses", () => {
    // 62-char Bech32m Taproot format
    const validMainnet = "bc1p" + "q".repeat(58);
    const validSignet = "tb1p" + "q".repeat(58);
    expect(isValidTaprootAddress(validMainnet, "mainnet")).toBe(true);
    expect(isValidTaprootAddress(validSignet, "mainnet")).toBe(false);
    expect(isValidTaprootAddress(validSignet, "signet")).toBe(true);
    expect(isValidTaprootAddress("1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa", "mainnet")).toBe(false);
  });

  it("includes 40+ curated 4-letter Solana tickers in CURATED_DROPS", () => {
    const solanaDrops = CURATED_DROPS.filter((d) => d.isSolanaTicker);
    expect(solanaDrops.length).toBeGreaterThanOrEqual(40);
  });

  it("computes deterministic pro-rata daily cbBTC sats estimates", () => {
    const est = estimateDailyCbBtcReward({
      userBagEtchpad: 6_500_000, // 1% of 650M eligible supply
      eligibleSupplyEtchpad: 650_000_000,
      dailyPlatformEtches: 200,
      avgNetFeePerEtchUsd: 1.0,
      dailySolanaVolumeUsd: 200_000, // 0.5% creator fee = $1,000 -> total rev $1,200 -> 50% pool = $600
      btcUsd: 60_000, // $600 = 0.01 BTC = 1,000,000 sats -> 1% user share = 10,000 sats
    });

    expect(est.userSharePct).toBe(1);
    expect(est.dailyPoolUsd).toBe(600);
    expect(est.dailyPoolSats).toBe(1_000_000);
    expect(est.userDailySats).toBe(10_000);
  });
});
