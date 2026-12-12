/**
 * Real Bitcoin Runes LEB128 `OP_RETURN (0x6a) OP_13 (0x5d)` Runestone encoder
 * conforming strictly to `ordinals/ord` (`crates/ordinals/src/runestone.rs`).
 */

import { parseSpacedRune, runeFromName, encodeRuneCommitment } from "./ord-math";

export const RunestoneTag = {
  Body: 0n,
  Divisibility: 1n,
  Flags: 2n,
  Spacers: 3n,
  Rune: 4n,
  Symbol: 5n,
  Premine: 6n,
  Cap: 8n,
  Amount: 10n,
  HeightStart: 12n,
  HeightEnd: 14n,
  OffsetStart: 16n,
  OffsetEnd: 18n,
  Mint: 20n,
  Pointer: 22n,
} as const;

export const RunestoneFlag = {
  Etching: 0n,
  Terms: 1n,
  Turbo: 2n,
} as const;

export type LaunchMode = "premine" | "open_mint";

export interface RunestoneEtchConfig {
  /** Spaced or unspaced Rune name, e.g. "Z•E•R•O" or "ZERO" */
  spacedName: string;
  /** Optional explicit spacers bitmask override */
  spacersMask?: number;
  /** 1-char Unicode currency symbol (default '¤' if omitted) */
  symbol?: string;
  /** Decimal divisibility 0..8 (protocol supports 0..38) */
  divisibility: number;
  /** Launch mode: 100% Premine vs Open Mint */
  mode: LaunchMode;
  /** Whole token premine units (before multiplying by 10^divisibility) */
  premineTokens: bigint;
  /** Open Mint: tokens per mint (before multiplying by 10^divisibility) */
  mintAmountTokens?: bigint;
  /** Open Mint: maximum number of mint transactions */
  mintCap?: bigint;
  /** Open Mint: optional relative block window (`OffsetEnd`) */
  heightOffsetEnd?: bigint;
  /** Output index receiving premined runes (typically output 1 when output 0 is OP_RETURN) */
  pointer?: number;
  /** Enable Runes Turbo flag (default true per ord standard) */
  turbo?: boolean;
}

export interface EncodedRunestone {
  cleanName: string;
  formattedName: string;
  runeIdValue: bigint;
  spacersMask: number;
  flagsValue: bigint;
  symbolCodePoint: number | null;
  premineRawUnits: bigint;
  mintAmountRawUnits: bigint;
  mintCap: bigint;
  totalMaxSupplyTokens: bigint;
  payloadBytes: Uint8Array;
  payloadHex: string;
  scriptBytes: Uint8Array;
  scriptHex: string;
  commitmentBytes: Uint8Array;
  commitmentHex: string;
  tagBreakdown: Array<{ tag: string; tagId: number; value: string }>;
}

/**
 * Encodes a non-negative BigInt as unsigned LEB128 bytes.
 */
export function encodeLeb128(value: bigint): Uint8Array {
  if (value < 0n) {
    throw new Error("LEB128 requires non-negative integer");
  }
  const out: number[] = [];
  let v = value;
  while (v >= 0x80n) {
    out.push(Number((v & 0x7fn) | 0x80n));
    v >>= 7n;
  }
  out.push(Number(v));
  return new Uint8Array(out);
}

/**
 * Decodes unsigned LEB128 integers sequentially from a payload buffer (used for verification & inspector).
 */
export function decodeLeb128Stream(bytes: Uint8Array): bigint[] {
  const values: bigint[] = [];
  let i = 0;
  while (i < bytes.length) {
    let n = 0n;
    let shift = 0n;
    while (true) {
      if (i >= bytes.length) {
        throw new Error("Truncated LEB128 varint");
      }
      const byte = bytes[i++];
      n |= BigInt(byte & 0x7f) << shift;
      if ((byte & 0x80) === 0) {
        break;
      }
      shift += 7n;
    }
    values.push(n);
  }
  return values;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Wraps raw payload bytes into a valid Bitcoin script push (`OP_PUSHBYTES_N`, `OP_PUSHDATA1`, or `OP_PUSHDATA2`)
 * chunked into <= 520-byte pushes after `OP_RETURN (0x6a) OP_13 (0x5d)`.
 */
export function buildRunestoneScript(payload: Uint8Array): Uint8Array {
  const MAX_SCRIPT_ELEMENT_SIZE = 520;
  const script: number[] = [0x6a, 0x5d]; // OP_RETURN OP_PUSHNUM_13

  if (payload.length === 0) {
    return new Uint8Array(script);
  }

  for (let offset = 0; offset < payload.length; offset += MAX_SCRIPT_ELEMENT_SIZE) {
    const chunk = payload.subarray(offset, offset + MAX_SCRIPT_ELEMENT_SIZE);
    const len = chunk.length;
    if (len <= 75) {
      script.push(len);
    } else if (len <= 0xff) {
      script.push(0x4c, len); // OP_PUSHDATA1
    } else {
      script.push(0x4d, len & 0xff, (len >> 8) & 0xff); // OP_PUSHDATA2 (little-endian)
    }
    for (let i = 0; i < len; i++) {
      script.push(chunk[i]);
    }
  }

  return new Uint8Array(script);
}

/**
 * Encodes a complete Runes etching configuration into an authentic `OP_RETURN 0x6a5d...` Runestone script.
 */
export function encodeRunestone(config: RunestoneEtchConfig): EncodedRunestone {
  const parsed = parseSpacedRune(config.spacedName);
  const spacersMask =
    typeof config.spacersMask === "number" ? config.spacersMask >>> 0 : parsed.spacersMask;

  if (config.divisibility < 0 || config.divisibility > 38) {
    throw new Error("Divisibility must be between 0 and 38.");
  }

  const runeIdValue = runeFromName(parsed.cleanName);
  const scale = 10n ** BigInt(config.divisibility);
  const premineRawUnits = (config.premineTokens > 0n ? config.premineTokens : 0n) * scale;

  const isOpenMint = config.mode === "open_mint";
  const mintAmountTokens = isOpenMint && config.mintAmountTokens ? config.mintAmountTokens : 0n;
  const mintCap = isOpenMint && config.mintCap ? config.mintCap : 0n;
  const mintAmountRawUnits = mintAmountTokens * scale;

  let flagsValue = 1n << RunestoneFlag.Etching;
  if (isOpenMint && mintAmountRawUnits > 0n && mintCap > 0n) {
    flagsValue |= 1n << RunestoneFlag.Terms;
  }
  if (config.turbo !== false) {
    flagsValue |= 1n << RunestoneFlag.Turbo;
  }

  const pairs: Array<{ tag: string; tagId: bigint; val: bigint }> = [];
  const pushTag = (name: string, tagId: bigint, val: bigint) => {
    pairs.push({ tag: name, tagId, val });
  };

  pushTag("Flags", RunestoneTag.Flags, flagsValue);
  pushTag("Rune", RunestoneTag.Rune, runeIdValue);

  if (config.divisibility > 0) {
    pushTag("Divisibility", RunestoneTag.Divisibility, BigInt(config.divisibility));
  }

  if (spacersMask > 0) {
    pushTag("Spacers", RunestoneTag.Spacers, BigInt(spacersMask));
  }

  let symbolCodePoint: number | null = null;
  if (config.symbol && config.symbol.trim().length > 0) {
    const cp = Array.from(config.symbol.trim())[0]?.codePointAt(0);
    if (typeof cp === "number" && cp > 0) {
      symbolCodePoint = cp;
      pushTag("Symbol", RunestoneTag.Symbol, BigInt(cp));
    }
  }

  if (premineRawUnits > 0n) {
    pushTag("Premine", RunestoneTag.Premine, premineRawUnits);
  }

  if (isOpenMint && mintAmountRawUnits > 0n && mintCap > 0n) {
    pushTag("Amount", RunestoneTag.Amount, mintAmountRawUnits);
    pushTag("Cap", RunestoneTag.Cap, mintCap);
    if (config.heightOffsetEnd && config.heightOffsetEnd > 0n) {
      pushTag("OffsetEnd", RunestoneTag.OffsetEnd, config.heightOffsetEnd);
    }
  }

  if (typeof config.pointer === "number" && config.pointer >= 0) {
    pushTag("Pointer", RunestoneTag.Pointer, BigInt(config.pointer));
  }

  const chunks: Uint8Array[] = [];
  for (const p of pairs) {
    chunks.push(encodeLeb128(p.tagId));
    chunks.push(encodeLeb128(p.val));
  }

  const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
  const payloadBytes = new Uint8Array(totalLen);
  let cursor = 0;
  for (const c of chunks) {
    payloadBytes.set(c, cursor);
    cursor += c.length;
  }

  const scriptBytes = buildRunestoneScript(payloadBytes);
  const commitmentBytes = encodeRuneCommitment(runeIdValue);
  const totalMaxSupplyTokens =
    (config.premineTokens > 0n ? config.premineTokens : 0n) +
    (isOpenMint ? mintAmountTokens * mintCap : 0n);

  let formattedName = "";
  for (let i = 0; i < parsed.cleanName.length; i++) {
    formattedName += parsed.cleanName[i];
    if (i < parsed.cleanName.length - 1 && ((spacersMask >>> i) & 1) === 1) {
      formattedName += "•";
    }
  }

  return {
    cleanName: parsed.cleanName,
    formattedName,
    runeIdValue,
    spacersMask,
    flagsValue,
    symbolCodePoint,
    premineRawUnits,
    mintAmountRawUnits,
    mintCap,
    totalMaxSupplyTokens,
    payloadBytes,
    payloadHex: bytesToHex(payloadBytes),
    scriptBytes,
    scriptHex: bytesToHex(scriptBytes),
    commitmentBytes,
    commitmentHex: bytesToHex(commitmentBytes),
    tagBreakdown: pairs.map((p) => ({
      tag: p.tag,
      tagId: Number(p.tagId),
      value: p.val.toString(),
    })),
  };
}
