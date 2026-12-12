import { NextResponse } from "next/server";
import {
  estimateUnlockDate,
  formatBlockCountdown,
  isRuneUnlockedAt,
  isValidRuneName,
  parseSpacedRune,
  runeFromName,
  unlockHeight,
} from "@/lib/runes/ord-math";
import { gradeRuneRarity } from "@/lib/runes/rarity";
import { calculateEtchCost } from "@/lib/runes/fees";
import { checkHiroRuneExistence } from "@/lib/bitcoin/hiro";
import { fetchLiveBitcoinStatus } from "@/lib/bitcoin/telemetry";

export async function GET(
  _req: Request,
  context: { params: Promise<{ name: string }> }
) {
  const { name: rawParam } = await context.params;
  const decoded = decodeURIComponent(rawParam ?? "");

  if (!isValidRuneName(decoded)) {
    return NextResponse.json(
      {
        error: "Invalid Bitcoin Rune name. Must contain 1 to 28 letters (A-Z) with optional • spacers.",
      },
      { status: 400 }
    );
  }

  const parsed = parseSpacedRune(decoded);
  const targetBlock = unlockHeight(parsed.cleanName);
  const runeVal = runeFromName(parsed.cleanName);
  const rarity = gradeRuneRarity(parsed.cleanName);

  // Fetch Hiro existence + live Bitcoin status in parallel
  const [hiro, btcStatus] = await Promise.all([
    checkHiroRuneExistence(parsed.cleanName),
    fetchLiveBitcoinStatus().catch(() => null),
  ]);

  const tipHeight = btcStatus?.height ?? null;
  const unlockedOnChain = tipHeight !== null ? isRuneUnlockedAt(parsed.cleanName, tipHeight) : null;

  let resolvedState: "TAKEN" | "UNLOCKED_NOW" | "LOCKED" | "UNKNOWN" = "LOCKED";
  if (hiro.status === "TAKEN") {
    resolvedState = "TAKEN";
  } else if (unlockedOnChain === false) {
    // Mathematically impossible to have been etched before its protocol unlock block!
    resolvedState = "LOCKED";
  } else if (unlockedOnChain === true) {
    resolvedState = hiro.status === "AVAILABLE_OR_LOCKED" ? "UNLOCKED_NOW" : "UNKNOWN";
  } else {
    resolvedState = hiro.status === "UNKNOWN" ? "UNKNOWN" : "LOCKED";
  }

  const countdown =
    tipHeight !== null
      ? formatBlockCountdown(targetBlock, tipHeight)
      : null;

  const estimatedUnlockIso =
    tipHeight !== null
      ? estimateUnlockDate(targetBlock, tipHeight).toISOString()
      : null;

  const etchCost =
    btcStatus !== null
      ? calculateEtchCost({
          feeRateSatVb: btcStatus.fees.standard,
          btcUsd: btcStatus.btcUsd,
        })
      : null;

  return NextResponse.json({
    cleanName: parsed.cleanName,
    formattedName: parsed.formatted,
    spacersMask: parsed.spacersMask,
    length: parsed.cleanName.length,
    runeIdDecimal: runeVal.toString(),
    unlockBlock: targetBlock,
    preCommitBlock: targetBlock - 12,
    tipHeight,
    resolvedState,
    hiroStatus: hiro.status,
    etching: hiro.etching,
    hiroNote: hiro.note ?? null,
    rarity,
    countdown,
    estimatedUnlockIso,
    etchCost,
    marketplaces: {
      magicEden: `https://magiceden.io/runes/${parsed.cleanName}`,
      unisat: `https://unisat.io/runes/market?tick=${parsed.cleanName}`,
      dotswap: `https://www.dotswap.app/`,
      ordiscan: `https://ordiscan.com/rune/${parsed.cleanName}`,
    },
  });
}
