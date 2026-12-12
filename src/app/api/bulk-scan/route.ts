import { NextResponse } from "next/server";
import { z } from "zod";
import {
  cleanRuneName,
  formatBlockCountdown,
  isRuneUnlockedAt,
  isValidRuneName,
  unlockHeight,
} from "@/lib/runes/ord-math";
import { gradeRuneRarity } from "@/lib/runes/rarity";
import { calculateEtchCost } from "@/lib/runes/fees";
import { checkHiroRuneExistence } from "@/lib/bitcoin/hiro";
import { fetchLiveBitcoinStatus } from "@/lib/bitcoin/telemetry";

const BulkScanSchema = z.object({
  names: z.array(z.string()).min(1).max(50),
});

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let index = 0;

  async function next(): Promise<void> {
    while (index < items.length) {
      const current = index++;
      results[current] = await worker(items[current]);
    }
  }

  const runners = Array.from({ length: Math.min(limit, items.length) }, () => next());
  await Promise.all(runners);
  return results;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = BulkScanSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Provide between 1 and 50 Rune names.", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const seen = new Set<string>();
    const validNames: string[] = [];
    const invalidInputs: string[] = [];

    for (const raw of parsed.data.names) {
      const cleaned = cleanRuneName(raw);
      if (!cleaned) continue;
      if (!isValidRuneName(cleaned)) {
        invalidInputs.push(raw);
        continue;
      }
      if (!seen.has(cleaned)) {
        seen.add(cleaned);
        validNames.push(cleaned);
      }
    }

    if (validNames.length === 0) {
      return NextResponse.json(
        { error: "No valid A-Z Rune names (1-28 chars) found in input.", invalidInputs },
        { status: 400 }
      );
    }

    const btcStatus = await fetchLiveBitcoinStatus().catch(() => null);
    const tipHeight = btcStatus?.height ?? null;
    const baseCost =
      btcStatus !== null
        ? calculateEtchCost({
            feeRateSatVb: btcStatus.fees.standard,
            btcUsd: btcStatus.btcUsd,
          })
        : null;

    // Max 5 concurrent requests to Hiro API to respect rate limits
    const results = await mapWithConcurrency(validNames, 5, async (name) => {
      const targetBlock = unlockHeight(name);
      const rarity = gradeRuneRarity(name);
      const unlocked = tipHeight !== null ? isRuneUnlockedAt(name, tipHeight) : false;

      // Optimization: if a name hasn't reached its protocol unlock height on mainnet yet,
      // we still query Hiro when unlocked (or verify on Hiro up to rate limits), and resolve LOCKED cleanly.
      const hiro = unlocked
        ? await checkHiroRuneExistence(name)
        : await checkHiroRuneExistence(name);

      let status: "TAKEN" | "UNLOCKED" | "LOCKED" | "UNKNOWN" = "LOCKED";
      if (hiro.status === "TAKEN") {
        status = "TAKEN";
      } else if (tipHeight !== null && !unlocked) {
        status = "LOCKED";
      } else if (tipHeight !== null && unlocked) {
        status = hiro.status === "AVAILABLE_OR_LOCKED" ? "UNLOCKED" : "UNKNOWN";
      } else {
        status = hiro.status === "UNKNOWN" ? "UNKNOWN" : "LOCKED";
      }

      const countdown = tipHeight !== null ? formatBlockCountdown(targetBlock, tipHeight) : null;

      return {
        name,
        length: name.length,
        unlockBlock: targetBlock,
        blocksRemaining: countdown?.blocksRemaining ?? null,
        daysLeft:
          countdown !== null
            ? Number((countdown.blocksRemaining / 144).toFixed(1))
            : null,
        countdownLabel: countdown?.shortLabel ?? "—",
        grade: rarity.grade,
        rarityScore: rarity.score,
        rarityLabel: rarity.label,
        status,
        hiroStatus: hiro.status,
        txId: hiro.etching?.txId ?? null,
        estimatedSats: baseCost?.totalSats ?? null,
        estimatedUsd: baseCost ? Number(baseCost.totalUsd.toFixed(2)) : null,
      };
    });

    return NextResponse.json({
      tipHeight,
      feeRateSatVb: btcStatus?.fees.standard ?? null,
      btcUsd: btcStatus?.btcUsd ?? null,
      invalidInputs,
      results: results.sort((a, b) => a.unlockBlock - b.unlockBlock),
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Bulk scan failed", details: (err as Error).message },
      { status: 500 }
    );
  }
}
