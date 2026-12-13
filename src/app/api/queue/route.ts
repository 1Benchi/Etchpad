import { NextResponse } from "next/server";
import { z } from "zod";
import {
  deleteQueuedOrder,
  getQueuedOrderById,
  listQueuedOrders,
  QueuedEtchOrder,
  saveQueuedOrder,
} from "@/lib/db/queue-store";
import { appendProofLedgerEntry } from "@/lib/db/slots-and-proof-store";
import { isValidRuneName, parseSpacedRune, unlockHeight } from "@/lib/runes/ord-math";
import { encodeRunestone } from "@/lib/runes/runestone";
import { calculateEtchCost } from "@/lib/runes/fees";
import { fetchLiveBitcoinStatus } from "@/lib/bitcoin/telemetry";

const CreateQueueOrderSchema = z.object({
  ownerId: z.string().min(3).max(160),
  walletAddress: z.string().min(6).max(160),
  network: z.enum(["mainnet", "signet", "testnet4"]).default("mainnet"),
  spacedName: z.string().min(1).max(60),
  spacersMask: z.number().int().min(0).optional(),
  symbol: z.string().min(1).max(4).default("Ø"),
  divisibility: z.number().int().min(0).max(8).default(0),
  launchMode: z.enum(["premine", "open_mint"]).default("premine"),
  premineTokens: z.string().regex(/^\d+$/).default("21000000"),
  mintAmountTokens: z.string().regex(/^\d+$/).default("0"),
  mintCap: z.string().regex(/^\d+$/).default("0"),
  heightOffsetEnd: z.string().regex(/^\d+$/).default("0"),
  feeTier: z.enum(["economy", "standard", "sniper"]).default("sniper"),
  targetSatVb: z.number().min(0.5).max(5000),
  maxRbfSatVb: z.number().min(0.5).max(10000),
  holderDiscount: z.boolean().default(false),
  paymentRail: z.enum(["btc", "sol"]).default("btc"),
  solanaWallet: z.string().max(64).nullable().optional(),
  solPaymentAmount: z.number().min(0).max(1000).nullable().optional(),
  solPaymentTxSig: z.string().max(128).nullable().optional(),
  sourceSolanaMint: z.string().max(64).nullable().optional(),
  prioritySlotBidEtchpad: z.number().int().min(0).nullable().optional(),
});

const PatchQueueOrderSchema = z.object({
  id: z.string().min(3),
  actor: z.enum(["user", "worker"]).default("user"),
  feeTier: z.enum(["economy", "standard", "sniper"]).optional(),
  targetSatVb: z.number().min(0.5).max(5000).optional(),
  maxRbfSatVb: z.number().min(0.5).max(10000).optional(),
  symbol: z.string().min(1).max(4).optional(),
  status: z.enum(["queued", "pre_committed", "armed", "etched", "cancelled"]).optional(),
  commitConfirmations: z.number().int().min(0).max(100).optional(),
  commitTxid: z.string().nullable().optional(),
  revealTxid: z.string().nullable().optional(),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const ownerId = searchParams.get("ownerId")?.trim() || undefined;
  const orders = await listQueuedOrders(ownerId);
  return NextResponse.json({ orders });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsedInput = CreateQueueOrderSchema.safeParse(body);
    if (!parsedInput.success) {
      return NextResponse.json(
        { error: "Invalid queue order payload", issues: parsedInput.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsedInput.data;
    if (!isValidRuneName(data.spacedName)) {
      return NextResponse.json(
        { error: "Invalid Bitcoin Rune name (must be 1-28 A-Z letters)." },
        { status: 400 }
      );
    }

    const spaced = parseSpacedRune(data.spacedName);
    const mask = data.spacersMask ?? spaced.spacersMask;
    const targetUnlock = unlockHeight(spaced.cleanName);

    const encoded = encodeRunestone({
      spacedName: spaced.cleanName,
      spacersMask: mask,
      symbol: data.symbol,
      divisibility: data.divisibility,
      mode: data.launchMode,
      premineTokens: BigInt(data.premineTokens),
      mintAmountTokens: BigInt(data.mintAmountTokens),
      mintCap: BigInt(data.mintCap),
      heightOffsetEnd: BigInt(data.heightOffsetEnd),
      pointer: 1,
    });

    const btcStatus = await fetchLiveBitcoinStatus().catch(() => null);
    const btcUsd = btcStatus?.btcUsd ?? 95_000;
    const cost = calculateEtchCost({
      feeRateSatVb: data.targetSatVb,
      btcUsd,
      runestoneScriptLength: encoded.scriptBytes.length,
      holderDiscount: data.holderDiscount,
    });

    const nowIso = new Date().toISOString();
    const order: QueuedEtchOrder = {
      id: `ep_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
      ownerId: data.ownerId,
      walletAddress: data.walletAddress,
      network: data.network,
      cleanName: encoded.cleanName,
      formattedName: encoded.formattedName,
      spacersMask: encoded.spacersMask,
      symbol: data.symbol,
      divisibility: data.divisibility,
      launchMode: data.launchMode,
      premineTokens: data.premineTokens,
      mintAmountTokens: data.mintAmountTokens,
      mintCap: data.mintCap,
      heightOffsetEnd: data.heightOffsetEnd,
      unlockBlock: targetUnlock,
      preCommitTargetBlock: targetUnlock - 12,
      feeTier: data.feeTier,
      targetSatVb: data.targetSatVb,
      maxRbfSatVb: Math.max(data.targetSatVb, data.maxRbfSatVb),
      holderDiscount: data.holderDiscount,
      estimatedTotalSats: cost.totalSats,
      estimatedTotalUsd: Number(cost.totalUsd.toFixed(2)),
      runestoneHex: encoded.scriptHex,
      commitmentHex: encoded.commitmentHex,
      status: "queued",
      commitConfirmations: 0,
      commitTxid: null,
      revealTxid: null,
      paymentRail: data.paymentRail,
      solanaWallet: data.solanaWallet ?? null,
      solPaymentAmount: data.solPaymentAmount ?? null,
      solPaymentTxSig: data.solPaymentTxSig ?? null,
      sourceSolanaMint: data.sourceSolanaMint ?? null,
      prioritySlotBidEtchpad: data.prioritySlotBidEtchpad ?? null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await saveQueuedOrder(order);

    if (data.paymentRail === "sol" && data.solPaymentTxSig && data.solPaymentAmount) {
      await appendProofLedgerEntry({
        id: `prf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
        timestamp: nowIso,
        eventType: "SOL_ETCH_FEE",
        runeName: encoded.cleanName,
        amountLabel: `${data.solPaymentAmount} SOL`,
        solAmount: data.solPaymentAmount,
        solanaTxSig: data.solPaymentTxSig,
        bitcoinTxid: null,
        note: `Pay-in-SOL Auto-Etch queued for ${encoded.formattedName} (#${targetUnlock.toLocaleString()})`,
      });
    }

    return NextResponse.json({ order }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to create queued order", details: (err as Error).message },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const parsed = PatchQueueOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update payload", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const patch = parsed.data;
    const existing = await getQueuedOrderById(patch.id);
    if (!existing) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (patch.actor === "user") {
      const btcStatus = await fetchLiveBitcoinStatus().catch(() => null);
      if (btcStatus && btcStatus.height >= existing.unlockBlock - 14) {
        return NextResponse.json(
          {
            error: `Order is locked for Commit-Reveal execution (tip #${btcStatus.height} >= U-14 #${existing.unlockBlock - 14}).`,
          },
          { status: 409 }
        );
      }
    }

    const updated: QueuedEtchOrder = {
      ...existing,
      feeTier: patch.feeTier ?? existing.feeTier,
      targetSatVb: patch.targetSatVb ?? existing.targetSatVb,
      maxRbfSatVb: patch.maxRbfSatVb ?? existing.maxRbfSatVb,
      symbol: patch.symbol ?? existing.symbol,
      status: patch.status ?? existing.status,
      commitConfirmations: patch.commitConfirmations ?? existing.commitConfirmations,
      commitTxid: patch.commitTxid !== undefined ? patch.commitTxid : existing.commitTxid,
      revealTxid: patch.revealTxid !== undefined ? patch.revealTxid : existing.revealTxid,
      updatedAt: new Date().toISOString(),
    };

    await saveQueuedOrder(updated);
    return NextResponse.json({ order: updated });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to update queued order", details: (err as Error).message },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Missing order id" }, { status: 400 });
  }

  const existing = await getQueuedOrderById(id);
  if (!existing) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const btcStatus = await fetchLiveBitcoinStatus().catch(() => null);
  if (btcStatus && btcStatus.height >= existing.unlockBlock - 14 && existing.status !== "cancelled") {
    return NextResponse.json(
      {
        error: `Cancellation guard active: tip #${btcStatus.height} has entered the U-14 pre-commit window (#${existing.unlockBlock - 14}).`,
      },
      { status: 409 }
    );
  }

  await deleteQueuedOrder(id);
  return NextResponse.json({ deleted: true, id });
}
