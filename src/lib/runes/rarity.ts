/**
 * Deterministic Bitcoin Runes Rarity Grader (S / A / B / C)
 * Evaluates repeating patterns, palindromes, iconic crypto tickers, crisp English words, and character length.
 */

import { cleanRuneName } from "./ord-math";

export type RarityGrade = "S" | "A" | "B" | "C";

export interface RarityAssessment {
  grade: RarityGrade;
  score: number; // 0..100
  label: string;
  reasons: string[];
}

const GRADE_S_TICKERS = new Set([
  "SATS",
  "RUNE",
  "PEPE",
  "DOGE",
  "GOLD",
  "ZERO",
  "MOON",
  "MEME",
  "CASH",
  "BANK",
  "BULL",
  "BEAR",
  "DEFI",
  "HODL",
  "MINT",
  "SWAP",
  "KING",
  "GODS",
  "FIRE",
  "APEX",
  "CORE",
  "VOID",
  "NOVA",
  "HASH",
  "NODE",
  "SEED",
  "BITS",
  "COIN",
  "USDX",
  "USDT",
  "USDC",
  "WBTC",
  "PUMP",
  "CHAD",
  "GIGA",
  "AURA",
  "AI",
  "BTC",
  "ETH",
  "SOL",
  "USD",
  "GOD",
  "CAT",
  "DOG",
  "APE",
  "ORD",
  "DEX",
  "NFT",
]);

const CURATED_CRYPTO_AND_WORDS = new Set([
  "ZOOM",
  "WOLF",
  "TIER",
  "HYPE",
  "BURN",
  "WAGMI",
  "AGENT",
  "ALPHA",
  "SIGMA",
  "BASED",
  "BOLT",
  "FLUX",
  "ATOM",
  "BYTE",
  "CODE",
  "DATA",
  "EDGE",
  "FAST",
  "GAME",
  "GLOW",
  "GRID",
  "HALO",
  "HERO",
  "IRON",
  "JADE",
  "KEYS",
  "LION",
  "LOCK",
  "LUCK",
  "MARS",
  "MEGA",
  "META",
  "MIND",
  "MYTH",
  "NEON",
  "NEXT",
  "OMNI",
  "ONYX",
  "ORBS",
  "PEAK",
  "PLAY",
  "PLUS",
  "PURE",
  "RARE",
  "REAL",
  "RICH",
  "RISE",
  "RISK",
  "ROCK",
  "RUBY",
  "SAFE",
  "SAGE",
  "SEAL",
  "SHIP",
  "SOUL",
  "STAR",
  "SYNC",
  "TECH",
  "TIME",
  "TRUE",
  "UNIT",
  "VIBE",
  "VOLT",
  "WARP",
  "WAVE",
  "WILD",
  "WIND",
  "WISE",
  "WORD",
  "WORK",
  "ZEAL",
  "ZEUS",
  "ZINC",
  "ZONE",
  "YIELD",
  "WHALE",
  "LASER",
  "CYBER",
  "CHAIN",
  "BLOCK",
  "TOKEN",
  "SATOSHI",
]);

export function gradeRuneRarity(input: string): RarityAssessment {
  const name = cleanRuneName(input);
  if (!name) {
    return { grade: "C", score: 20, label: "Standard", reasons: ["Unclassified"] };
  }

  const len = name.length;
  const reasons: string[] = [];
  let score = 40;

  // 1. Length scarcity bonus
  if (len <= 2) {
    score += 52;
    reasons.push(`${len}-letter ultra-scarce length`);
  } else if (len === 3) {
    score += 46;
    reasons.push("3-letter ultra-scarce tier (17,576 total)");
  } else if (len === 4) {
    score += 30;
    reasons.push("4-letter short ticker (456,976 total)");
  } else if (len === 5) {
    score += 15;
    reasons.push("5-letter concise name");
  } else if (len <= 8) {
    score += 5;
  } else {
    score -= 10;
  }

  // 2. Pure repeating characters (ZZZZ, AAAA, ZZZ, AAAAA)
  const isAllSame = len >= 2 && name.split("").every((c) => c === name[0]);
  if (isAllSame) {
    score += 35;
    reasons.push(`Pure ${len}x repeating monograph (${name})`);
  }

  // 3. Palindrome check (NOON, DEED, OTTO, ANNA, PEEP)
  const reversed = name.split("").reverse().join("");
  const isPalindrome = len >= 3 && !isAllSame && name === reversed;
  if (isPalindrome) {
    score += 22;
    reasons.push("Symmetric palindrome");
  }

  // 4. Alternating pair pattern (XOXO, ABAB, DODO, PEPE)
  const isAlternatingPair =
    len === 4 && !isAllSame && name[0] === name[2] && name[1] === name[3];
  if (isAlternatingPair) {
    score += 14;
    reasons.push("Repeating ABAB syllable");
  }

  // 5. Blue-chip crypto ticker / iconic dictionary word
  if (GRADE_S_TICKERS.has(name)) {
    score += 28;
    reasons.push("Flagship crypto ticker / category-defining word");
  } else if (CURATED_CRYPTO_AND_WORDS.has(name)) {
    score += 18;
    reasons.push("High-demand English word / Web3 ticker");
  } else if (len === 4 && /[AEIOUY]/.test(name)) {
    // Pronounceable CVCV / CVCC structure
    const vowelPattern = name
      .split("")
      .map((c) => ("AEIOUY".includes(c) ? "V" : "C"))
      .join("");
    if (["CVCV", "CVCC", "CVVC", "VCVC", "CCVC"].includes(vowelPattern)) {
      score += 8;
      reasons.push("Clean pronounceable 4-letter phonetics");
    }
  }

  const clampedScore = Math.max(10, Math.min(99, score));

  let grade: RarityGrade = "C";
  let label = "Standard";

  if (clampedScore >= 88 || (len <= 4 && (isAllSame || GRADE_S_TICKERS.has(name)))) {
    grade = "S";
    label = "Grail Tier";
  } else if (
    clampedScore >= 75 ||
    (len <= 4 && (isPalindrome || CURATED_CRYPTO_AND_WORDS.has(name)))
  ) {
    grade = "A";
    label = "Prime";
  } else if (clampedScore >= 58 || len === 4) {
    grade = "B";
    label = "Clean 4L";
  }

  if (reasons.length === 0) {
    reasons.push(`${len}-character Bitcoin Rune identifier`);
  }

  return {
    grade,
    score: clampedScore,
    label,
    reasons,
  };
}
