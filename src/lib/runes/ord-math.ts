/**
 * Exact Bitcoin Runes protocol math ported directly from `ordinals/ord`
 * (`crates/ordinals/src/rune.rs` & `spaced_rune.rs`) using TypeScript BigInt.
 */

export const FIRST_RUNE_HEIGHT = 840_000;
export const SUBSIDY_HALVING_INTERVAL = 210_000;
export const UNLOCK_INTERVAL = 17_500; // 210_000 / 12
export const UNLOCKED_STEPS_INDEX = 12; // 13+ char names unlocked at 840,000
export const FINAL_UNLOCK_HEIGHT = FIRST_RUNE_HEIGHT + SUBSIDY_HALVING_INTERVAL; // 1,050,000
export const COMMIT_CONFIRMATIONS = 6;

export const FOUR_LETTER_START_HEIGHT = 980_000;
export const FOUR_LETTER_END_HEIGHT = 997_499;
export const THREE_LETTER_START_HEIGHT = 997_500;
export const THREE_LETTER_END_HEIGHT = 1_014_999;

export const MAX_RUNE_VALUE = (1n << 128n) - 1n; // 340282366920938463463374607431768211455n ("BCGDENLQRQWDSLRUGSNLBTMFIJAV")

/**
 * STEPS[k] equals the Rune value of "A".repeat(k + 1):
 * STEPS[0] = 0n ("A")
 * STEPS[1] = 26n ("AA")
 * STEPS[2] = 702n ("AAA")
 * STEPS[3] = 18278n ("AAAA")
 * STEPS[4] = 475254n ("AAAAA")
 * ... up to STEPS[27]
 */
export const STEPS: readonly bigint[] = (() => {
  const steps: bigint[] = [0n];
  for (let k = 1; k < 28; k++) {
    steps.push(steps[k - 1] * 26n + 26n);
  }
  return steps;
})();

export interface ParsedSpacedRune {
  cleanName: string;
  spacersMask: number;
  formatted: string;
}

/**
 * Strips spacers (`•`, `·`, `.`, whitespace) and uppercases a Rune input string.
 */
export function cleanRuneName(input: string): string {
  return input
    .trim()
    .toUpperCase()
    .replace(/[•·.\s]/g, "");
}

/**
 * Validates whether a raw or spaced string represents a legal 1..28 character Bitcoin Rune name
 * within the u128 protocol ceiling (`BCGDENLQRQWDSLRUGSNLBTMFIJAV`).
 */
export function isValidRuneName(input: string): boolean {
  const clean = cleanRuneName(input);
  if (!/^[A-Z]{1,28}$/.test(clean)) {
    return false;
  }
  try {
    const val = runeFromName(clean);
    return val >= 0n && val <= MAX_RUNE_VALUE;
  } catch {
    return false;
  }
}

/**
 * Parses a spaced Rune string (e.g. `Z•E•R•O` or `Z.E.R.O`) into its clean A-Z name,
 * exact `ordinals/ord` spacer bitmask (`u32`), and canonical `•`-spaced display string.
 */
export function parseSpacedRune(input: string): ParsedSpacedRune {
  const trimmed = input.trim().toUpperCase().replace(/\s+/g, "");
  let cleanName = "";
  let spacersMask = 0;

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (ch >= "A" && ch <= "Z") {
      cleanName += ch;
    } else if (ch === "•" || ch === "·" || ch === ".") {
      if (cleanName.length === 0) {
        continue; // ignore leading spacer while user types
      }
      const bitIndex = cleanName.length - 1;
      if (bitIndex < 27) {
        spacersMask |= (1 << bitIndex) >>> 0;
      }
    } else {
      throw new Error(`Invalid character "${ch}" in Rune name. Use A-Z and optional • spacers.`);
    }
  }

  // Clear trailing spacer bit if input ended with a dot
  if (cleanName.length > 0) {
    const maxValidMask = cleanName.length >= 28 ? 0x07ffffff : ((1 << (cleanName.length - 1)) - 1);
    spacersMask &= maxValidMask;
  } else {
    spacersMask = 0;
  }

  if (!cleanName || cleanName.length > 28) {
    throw new Error("Rune name must contain between 1 and 28 A-Z letters.");
  }

  const val = runeFromName(cleanName);
  if (val > MAX_RUNE_VALUE) {
    throw new Error("Rune name exceeds maximum 128-bit protocol value.");
  }

  return {
    cleanName,
    spacersMask: spacersMask >>> 0,
    formatted: formatSpacedRune(cleanName, spacersMask >>> 0),
  };
}

/**
 * Formats a clean A-Z Rune name using an `ord` bitmask of `•` spacers.
 */
export function formatSpacedRune(clean: string, spacersMask: number): string {
  const upper = cleanRuneName(clean);
  if (!spacersMask) return upper;
  let out = "";
  for (let i = 0; i < upper.length; i++) {
    out += upper[i];
    if (i < upper.length - 1 && ((spacersMask >>> i) & 1) === 1) {
      out += "•";
    }
  }
  return out;
}

/**
 * Exact bijective base-26 encoding from `ordinals/ord` (`Rune::from_str`).
 * A = 0, B = 1, ..., Z = 25, AA = 26, ..., ZZZZ = 475253, AAAAA = 475254.
 */
export function runeFromName(input: string): bigint {
  const clean = cleanRuneName(input);
  if (!/^[A-Z]{1,28}$/.test(clean)) {
    throw new Error(`Invalid Rune name "${input}". Must be 1-28 letters A-Z.`);
  }

  let n = 0n;
  for (let i = 0; i < clean.length; i++) {
    if (i > 0) {
      n += 1n;
    }
    const c = BigInt(clean.charCodeAt(i) - 65);
    n = n * 26n + c;
  }

  if (n > MAX_RUNE_VALUE) {
    throw new Error(`Rune "${clean}" overflows u128 protocol limit.`);
  }

  return n;
}

/**
 * Exact inverse bijective base-26 decoding from `ordinals/ord` (`Rune::Display`).
 */
export function nameFromRune(value: bigint): string {
  if (value < 0n || value > MAX_RUNE_VALUE) {
    throw new Error(`Rune integer ${value.toString()} out of valid u128 range.`);
  }

  let n = value + 1n;
  const chars: string[] = [];
  while (n > 0n) {
    const rem = Number((n - 1n) % 26n);
    chars.push(String.fromCharCode(65 + rem));
    n = (n - 1n) / 26n;
  }
  chars.reverse();
  return chars.join("");
}

/**
 * Exact `Rune::minimum_at_height(Network::Bitcoin, Height(height))` from `ordinals/ord`.
 *
 * Note: For `height < FIRST_RUNE_HEIGHT` (840,000), Runes were not yet active on mainnet;
 * `ord`'s arithmetic formula yields `STEPS[12]`, while actual etching requires `height >= 840,000`.
 */
export function minimumAtHeight(height: number): bigint {
  if (!Number.isFinite(height) || height < 0) {
    throw new Error(`Invalid block height: ${height}`);
  }
  const h = Math.floor(height);
  const offset = h + 1;

  if (offset < FIRST_RUNE_HEIGHT) {
    return STEPS[UNLOCKED_STEPS_INDEX];
  }
  if (offset >= FINAL_UNLOCK_HEIGHT) {
    return 0n;
  }

  const progress = offset - FIRST_RUNE_HEIGHT;
  const length = UNLOCKED_STEPS_INDEX - Math.floor(progress / UNLOCK_INTERVAL);
  const end = STEPS[length - 1];
  const start = STEPS[length];
  const remainder = BigInt(progress % UNLOCK_INTERVAL);

  return start - ((start - end) * remainder) / BigInt(UNLOCK_INTERVAL);
}

/**
 * Computes the exact Bitcoin Mainnet block height at which `name` becomes eligible for etching.
 * Uses binary search over `[FIRST_RUNE_HEIGHT, FINAL_UNLOCK_HEIGHT]` for the smallest block `h`
 * where `minimumAtHeight(h) <= runeFromName(name)`.
 */
export function unlockHeight(name: string): number {
  const runeVal = runeFromName(name);

  // 13+ character names (runeVal >= STEPS[12]) unlocked immediately at Runes activation (840,000)
  if (minimumAtHeight(FIRST_RUNE_HEIGHT) <= runeVal) {
    return FIRST_RUNE_HEIGHT;
  }

  let low = FIRST_RUNE_HEIGHT;
  let high = FINAL_UNLOCK_HEIGHT - 1; // 1,049,999 unlocks "A" (0n)

  while (low < high) {
    const mid = low + Math.floor((high - low) / 2);
    if (minimumAtHeight(mid) <= runeVal) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }

  return low;
}

/**
 * Checks whether a Rune name is unlocked at a given Bitcoin mainnet tip height.
 */
export function isRuneUnlockedAt(name: string, currentHeight: number): boolean {
  if (currentHeight < FIRST_RUNE_HEIGHT) return false;
  const runeVal = runeFromName(name);
  return runeVal >= minimumAtHeight(currentHeight);
}

/**
 * Estimates the UTC unlock timestamp given the target unlock block and current mainnet tip height.
 * Assumes standard 10-minute (600,000 ms) Bitcoin block intervals.
 */
export function estimateUnlockDate(
  targetHeight: number,
  currentHeight: number,
  nowMs: number = Date.now()
): Date {
  const blocksRemaining = targetHeight - currentHeight;
  return new Date(nowMs + blocksRemaining * 10 * 60 * 1000);
}

/**
 * Formats a clean human-readable relative countdown string (e.g. "211 blocks (~1d 11h)" or "Unlocked").
 */
export function formatBlockCountdown(targetHeight: number, currentHeight: number): {
  blocksRemaining: number;
  days: number;
  hours: number;
  minutes: number;
  shortLabel: string;
} {
  const blocksRemaining = Math.max(0, targetHeight - currentHeight);
  const totalMinutes = blocksRemaining * 10;
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  let shortLabel = "Unlocked now";
  if (blocksRemaining > 0) {
    if (days > 0) {
      shortLabel = `~${days}d ${hours}h`;
    } else if (hours > 0) {
      shortLabel = `~${hours}h ${minutes}m`;
    } else {
      shortLabel = `~${minutes}m`;
    }
  }

  return { blocksRemaining, days, hours, minutes, shortLabel };
}

/**
 * Returns the exact Rune names unlocking in `targetHeight` (where `minimumAtHeight(targetHeight) <= r < minimumAtHeight(targetHeight - 1)`).
 * For 4-letter blocks (980,000..997,499), returns all 26 or 27 unlocking names in reverse-alphabetical order.
 * For earlier tiers with hundreds/thousands of names per block, returns `maxSample` evenly distributed real names
 * from that exact block plus `totalCount`.
 */
export function getBlockUnlockStream(
  targetHeight: number,
  maxSample = 28
): {
  height: number;
  totalCount: number;
  firstUnlocked: string;
  lastUnlocked: string;
  names: string[];
} {
  const h = Math.max(FIRST_RUNE_HEIGHT, Math.floor(targetHeight));
  const minCurr = minimumAtHeight(h);
  const minPrev = h === FIRST_RUNE_HEIGHT ? STEPS[UNLOCKED_STEPS_INDEX] : minimumAtHeight(h - 1);

  if (minPrev <= minCurr) {
    return {
      height: h,
      totalCount: 0,
      firstUnlocked: nameFromRune(minCurr),
      lastUnlocked: nameFromRune(minCurr),
      names: [],
    };
  }

  const diff = minPrev - minCurr;
  const totalCount = diff > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER : Number(diff);
  const highestVal = minPrev - 1n; // first to unlock in reverse-alphabetical order
  const lowestVal = minCurr;

  const names: string[] = [];
  if (diff <= BigInt(maxSample)) {
    for (let v = highestVal; v >= lowestVal; v--) {
      names.push(nameFromRune(v));
    }
  } else {
    const count = Math.max(2, maxSample);
    for (let i = 0; i < count; i++) {
      const offset = ((diff - 1n) * BigInt(i)) / BigInt(count - 1);
      const val = highestVal - offset;
      names.push(nameFromRune(val));
    }
  }

  return {
    height: h,
    totalCount,
    firstUnlocked: nameFromRune(highestVal),
    lastUnlocked: nameFromRune(lowestVal),
    names,
  };
}

/**
 * Computes the exact little-endian non-zero-padded `Rune::commitment()` byte array
 * embedded inside the hidden Taproot Commit TX script tree per `ordinals/ord`.
 */
export function encodeRuneCommitment(nameOrValue: string | bigint): Uint8Array {
  let val = typeof nameOrValue === "bigint" ? nameOrValue : runeFromName(nameOrValue);
  const bytes: number[] = [];
  while (val > 0n) {
    bytes.push(Number(val & 0xffn));
    val >>= 8n;
  }
  return new Uint8Array(bytes);
}
