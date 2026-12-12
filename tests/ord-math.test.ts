import { describe, expect, it } from "vitest";
import {
  STEPS,
  MAX_RUNE_VALUE,
  cleanRuneName,
  encodeRuneCommitment,
  formatSpacedRune,
  getBlockUnlockStream,
  minimumAtHeight,
  nameFromRune,
  parseSpacedRune,
  runeFromName,
  unlockHeight,
} from "../src/lib/runes/ord-math";

const VERIFIED_ORD_VECTORS: ReadonlyArray<[string, number]> = [
  ["AGENT", 979_840],
  ["AAAAA", 979_999],
  ["ZZZZ", 980_000],
  ["ZOOM", 980_296],
  ["ZERO", 980_552],
  ["WOLF", 982_318],
  ["TIER", 984_499],
  ["SATS", 985_365],
  ["RUNE", 985_526],
  ["PEPE", 987_285],
  ["MOON", 989_046],
  ["MEME", 989_307],
  ["GOLD", 993_088],
  ["DOGE", 995_112],
  ["BANK", 996_813],
  ["AAAA", 997_499],
  ["ZZZ", 997_500],
];

describe("ordinals/ord exact BigInt Rune math", () => {
  it("matches all 17 verified ord unlockHeight reference vectors to the exact block", () => {
    for (const [name, expectedHeight] of VERIFIED_ORD_VECTORS) {
      const actual = unlockHeight(name);
      expect(actual, `Expected ${name} to unlock at #${expectedHeight}, got #${actual}`).toBe(
        expectedHeight
      );

      // Verify monotonic boundary: locked at expectedHeight - 1, unlocked at expectedHeight
      const val = runeFromName(name);
      expect(minimumAtHeight(expectedHeight) <= val).toBe(true);
      expect(minimumAtHeight(expectedHeight - 1) > val).toBe(true);
    }
  });

  it("handles spacers transparently in unlockHeight and runeFromName", () => {
    expect(unlockHeight("Z•E•R•O")).toBe(980_552);
    expect(unlockHeight("S.A.T.S")).toBe(985_365);
    expect(cleanRuneName(" p•e·p.e ")).toBe("PEPE");
  });

  it("performs lossless bijective base-26 roundtrips across boundaries up to u128::MAX", () => {
    const samples = [
      ["A", 0n],
      ["Z", 25n],
      ["AA", 26n],
      ["ZZ", 701n],
      ["AAA", 702n],
      ["ZZZ", 18_277n],
      ["AAAA", 18_278n],
      ["ZZZZ", 475_253n],
      ["AAAAA", 475_254n],
      ["UNCOMMON•GOODS", runeFromName("UNCOMMONGOODS")],
      ["BCGDENLQRQWDSLRUGSNLBTMFIJAV", MAX_RUNE_VALUE],
    ] as const;

    for (const [rawName, expectedVal] of samples) {
      const clean = cleanRuneName(rawName);
      const encoded = runeFromName(rawName);
      expect(encoded).toBe(expectedVal);
      expect(nameFromRune(encoded)).toBe(clean);
    }

    expect(STEPS[0]).toBe(0n);
    expect(STEPS[1]).toBe(26n);
    expect(STEPS[2]).toBe(702n);
    expect(STEPS[3]).toBe(18_278n);
    expect(STEPS[4]).toBe(475_254n);
  });

  it("parses and formats dot-spacer bitmasks accurately", () => {
    const parsed = parseSpacedRune("Z•E•R•O");
    expect(parsed.cleanName).toBe("ZERO");
    expect(parsed.spacersMask).toBe(0b111); // 7
    expect(parsed.formatted).toBe("Z•E•R•O");

    const partial = parseSpacedRune("SA•TS");
    expect(partial.cleanName).toBe("SATS");
    expect(partial.spacersMask).toBe(0b010); // bit 1 = 2
    expect(formatSpacedRune("SATS", 2)).toBe("SA•TS");
  });

  it("computes the exact 26 4-letter names unlocking at Block 980,000", () => {
    const stream = getBlockUnlockStream(980_000, 30);
    expect(stream.totalCount).toBe(26);
    expect(stream.names[0]).toBe("ZZZZ");
    expect(stream.names[stream.names.length - 1]).toBe("ZZZA");
    expect(stream.names).toHaveLength(26);
  });

  it("encodes little-endian non-zero-padded Taproot Rune commitments", () => {
    // "A" = 0 -> empty byte array per ord Rune::commitment
    expect(Array.from(encodeRuneCommitment("A"))).toEqual([]);
    // "ZERO" = 460,838 = 0x070826 -> LE [0x26, 0x08, 0x07]
    expect(Array.from(encodeRuneCommitment("ZERO"))).toEqual([0x26, 0x08, 0x07]);
  });
});
