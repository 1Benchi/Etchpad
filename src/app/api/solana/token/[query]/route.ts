import { NextResponse } from "next/server";
import { fetchLiveSolanaPrice, resolveSolanaTokenQuery } from "@/lib/solana/oracle";
import { convertEtchCostToSol, sanitizeSolanaSymbolToRune } from "@/lib/solana/utils";
import {
  estimateUnlockDate,
  formatBlockCountdown,
  formatSpacedRune,
  isRuneUnlockedAt,
  unlockHeight,
} from "@/lib/runes/ord-math";
import { gradeRuneRarity } from "@/lib/runes/rarity";
import { calculateEtchCost } from "@/lib/runes/fees";
import { checkHiroRuneExistence } from "@/lib/bitcoin/hiro";
import { fetchLiveBitcoinStatus } from "@/lib/bitcoin/telemetry";

export const revalidate = 30;

export async function GET(
  _req: Request,
  context: { params: Promise<{ query: string }> }
) {
  const { query: rawParam } = await context.params;
  const query = decodeURIComponent(rawParam ?? "").trim();

  if (!query || query.length < 2 || query.length > 64) {
    return NextResponse.json(
      { error: "Provide a valid Solana Mint CA (32-44 chars) or $TICKER symbol." },
      { status: 400 }
    );
  }

  try {
    const [token, btcStatus, solQuote] = await Promise.all([
      resolveSolanaTokenQuery(query).catch(() => null),
      fetchLiveBitcoinStatus().catch(() => null),
      fetchLiveSolanaPrice().catch(() => null),
    ]);

    // If DexScreener didn't return a pair for a $TICKER query, still compute exact Rune math from the ticker letters if valid
    const fallbackSanitized = sanitizeSolanaSymbolToRune(query);
    if (!token && (!fallbackSanitized.isValidRune || query.length >= 30)) {
      return NextResponse.json(
        {
          error: "No matching Solana token found on DexScreener for that address or ticker.",
        },
        { status: 404 }
      );
    }

    const cleanRune = token ? token.cleanRune : fallbackSanitized.cleanRune;
    if (!cleanRune) {
      return NextResponse.json(
        {
          error: `Solana token "${token?.symbol ?? query}" contains no A–Z letters for a valid Bitcoin Rune name.`,
          solanaToken: token,
        },
        { status: 422 }
      );
    }

    const targetBlock = unlockHeight(cleanRune);
    const rarity = gradeRuneRarity(cleanRune);
    const hiro = await checkHiroRuneExistence(cleanRune);

    const tipHeight = btcStatus?.height ?? null;
    const unlockedByMath = tipHeight !== null ? isRuneUnlockedAt(cleanRune, tipHeight) : null;

    let resolvedState: "TAKEN" | "UNLOCKED_NOW" | "LOCKED" | "UNKNOWN" = "LOCKED";
    if (hiro.status === "TAKEN") {
      resolvedState = "TAKEN";
    } else if (unlockedByMath === false) {
      resolvedState = "LOCKED";
    } else if (unlockedByMath === true) {
      resolvedState = hiro.status === "AVAILABLE_OR_LOCKED" ? "UNLOCKED_NOW" : "UNKNOWN";
    }

    const countdown = tipHeight !== null ? formatBlockCountdown(targetBlock, tipHeight) : null;
    const estimatedUnlockIso =
      tipHeight !== null ? estimateUnlockDate(targetBlock, tipHeight).toISOString() : null;

    const btcCost =
      btcStatus !== null
        ? calculateEtchCost({
            feeRateSatVb: btcStatus.fees.standard,
            btcUsd: btcStatus.btcUsd,
          })
        : null;

    const solCost =
      btcCost && solQuote
        ? convertEtchCostToSol({
            totalSats: btcCost.totalSats,
            btcUsd: solQuote.btcUsd,
            solUsd: solQuote.solUsd,
          })
        : null;

    const defaultMask =
      cleanRune.length > 1 && cleanRune.length <= 5 ? (1 << (cleanRune.length - 1)) - 1 : 0;

    return NextResponse.json({
      solanaToken: token ?? {
        mint: "",
        symbol: cleanRune,
        displayTicker: `$${cleanRune}`,
        name: `${cleanRune} (Solana Ticker)`,
        logoUrl: null,
        marketCapUsd: null,
        priceUsd: null,
        dexUrl: `https://dexscreener.com/solana?q=${cleanRune}`,
        cleanRune,
        isFourLetter: cleanRune.length === 4,
        isValidRune: true,
      },
      runeMatch: {
        cleanName: cleanRune,
        formattedName: formatSpacedRune(cleanRune, defaultMask),
        length: cleanRune.length,
        isFourLetter: cleanRune.length === 4,
        unlockBlock: targetBlock,
        preCommitBlock: targetBlock - 12,
        tipHeight,
        resolvedState,
        hiroStatus: hiro.status,
        etching: hiro.etching,
        rarity,
        countdown,
        estimatedUnlockIso,
        btcCost,
        solCost,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to resolve Solana token", details: (err as Error).message },
      { status: 502 }
    );
  }
}
