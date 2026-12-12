import { describe, expect, it } from "vitest";
import {
  RunestoneFlag,
  RunestoneTag,
  decodeLeb128Stream,
  encodeLeb128,
  encodeRunestone,
} from "../src/lib/runes/runestone";
import { runeFromName } from "../src/lib/runes/ord-math";
import { prepareTaprootEtchBundle } from "../src/lib/runes/taproot-psbt";
import { CURATED_DROPS } from "../src/lib/runes/curated-drops";

describe("Runestone LEB128 OP_RETURN payload builder", () => {
  it("encodes and decodes unsigned LEB128 varints accurately", () => {
    const testValues = [0n, 1n, 127n, 128n, 255n, 16_384n, 460_838n, 21_000_000n * 100_000_000n];
    for (const v of testValues) {
      const bytes = encodeLeb128(v);
      const [decoded] = decodeLeb128Stream(bytes);
      expect(decoded).toBe(v);
    }
    // 624485 -> 0xE5 0x8E 0x26 (classic DWARF LEB128 example)
    expect(Array.from(encodeLeb128(624_485n))).toEqual([0xe5, 0x8e, 0x26]);
  });

  it("constructs OP_RETURN (0x6a) OP_13 (0x5d) script for 100% Premine Z•E•R•O etching", () => {
    const res = encodeRunestone({
      spacedName: "Z•E•R•O",
      symbol: "Ø",
      divisibility: 2,
      mode: "premine",
      premineTokens: 21_000_000n,
      pointer: 1,
    });

    expect(res.scriptHex.startsWith("6a5d")).toBe(true);
    expect(res.cleanName).toBe("ZERO");
    expect(res.formattedName).toBe("Z•E•R•O");
    expect(res.spacersMask).toBe(7);
    expect(res.symbolCodePoint).toBe("Ø".codePointAt(0));

    // Etching (bit 0) + Turbo (bit 2) = 5n
    expect(res.flagsValue).toBe((1n << RunestoneFlag.Etching) | (1n << RunestoneFlag.Turbo));

    // Verify tag/value stream decodes cleanly back to exact fields
    const integers = decodeLeb128Stream(res.payloadBytes);
    expect(integers.length % 2).toBe(0);

    const tagMap = new Map<bigint, bigint>();
    for (let i = 0; i < integers.length; i += 2) {
      tagMap.set(integers[i], integers[i + 1]);
    }

    expect(tagMap.get(RunestoneTag.Flags)).toBe(5n);
    expect(tagMap.get(RunestoneTag.Rune)).toBe(runeFromName("ZERO"));
    expect(tagMap.get(RunestoneTag.Divisibility)).toBe(2n);
    expect(tagMap.get(RunestoneTag.Spacers)).toBe(7n);
    expect(tagMap.get(RunestoneTag.Symbol)).toBe(BigInt("Ø".codePointAt(0)!));
    expect(tagMap.get(RunestoneTag.Premine)).toBe(2_100_000_000n);
    expect(tagMap.get(RunestoneTag.Pointer)).toBe(1n);
  });

  it("sets Terms flag and encodes Amount + Cap + OffsetEnd for Open Mint fair launches", () => {
    const res = encodeRunestone({
      spacedName: "SATS",
      symbol: "⚡",
      divisibility: 0,
      mode: "open_mint",
      premineTokens: 0n,
      mintAmountTokens: 1_000n,
      mintCap: 21_000n,
      heightOffsetEnd: 1_440n,
    });

    expect(res.scriptHex.startsWith("6a5d")).toBe(true);
    // Etching (1) + Terms (2) + Turbo (4) = 7
    expect(res.flagsValue).toBe(7n);
    expect(res.totalMaxSupplyTokens).toBe(21_000_000n);

    const integers = decodeLeb128Stream(res.payloadBytes);
    const tagMap = new Map<bigint, bigint>();
    for (let i = 0; i < integers.length; i += 2) {
      tagMap.set(integers[i], integers[i + 1]);
    }

    expect(tagMap.get(RunestoneTag.Amount)).toBe(1_000n);
    expect(tagMap.get(RunestoneTag.Cap)).toBe(21_000n);
    expect(tagMap.get(RunestoneTag.OffsetEnd)).toBe(1_440n);
    expect(tagMap.has(RunestoneTag.Premine)).toBe(false);
    expect(tagMap.has(RunestoneTag.Spacers)).toBe(false);
  });

  it("prepares authentic Taproot P2TR Commit addresses and nLockTime=U BIP-174 Reveal PSBTs", () => {
    expect(CURATED_DROPS.length).toBeGreaterThanOrEqual(250);

    const runestone = encodeRunestone({
      spacedName: "Z•E•R•O",
      symbol: "Ø",
      divisibility: 2,
      mode: "premine",
      premineTokens: 21_000_000n,
      pointer: 1,
    });

    const mainnetBundle = prepareTaprootEtchBundle({
      network: "mainnet",
      runestone,
      recipientAddress: "bc1p0000preview0taproot0recipient0address0000000",
      unlockBlock: 980_552,
      revealMinerFeeSats: 950,
    });

    expect(mainnetBundle.commitAddress.startsWith("bc1p")).toBe(true);
    expect(mainnetBundle.revealLockTime).toBe(980_552);
    expect(mainnetBundle.revealPsbtHex.startsWith("70736274ff")).toBe(true); // "psbt\xff" BIP-174 magic!

    const signetBundle = prepareTaprootEtchBundle({
      network: "signet",
      runestone,
      recipientAddress: "tb1p0000preview0taproot0recipient0address0000000",
      unlockBlock: 980_552,
      revealMinerFeeSats: 950,
    });
    expect(signetBundle.commitAddress.startsWith("tb1p")).toBe(true);
  });
});
