import { NextResponse } from "next/server";
import { z } from "zod";
import {
  appendProofLedgerEntry,
  listTopPrioritySlots,
  MIN_INITIAL_SLOT_BID_ETCHPAD,
  MIN_OUTBID_INCREMENT_PCT,
  OUTBID_REBATE_PCT,
  PrioritySlotBid,
  upsertTopPrioritySlot,
} from "@/lib/db/slots-and-proof-store";
import { cleanRuneName, isValidRuneName, unlockHeight } from "@/lib/runes/ord-math";
import { isSolanaMintAddress, isValidTaprootAddress } from "@/lib/solana/utils";
import { fetchLiveBitcoinStatus } from "@/lib/bitcoin/telemetry";

const CreateSlotBidSchema = z.object({
  runeName: z.string().min(1).max(40),
  bidderSolanaWallet: z.string().min(32).max(44),
  taprootReceivingAddress: z.string().min(14).max(100),
  bidAmountEtchpad: z.number().int().min(MIN_INITIAL_SLOT_BID_ETCHPAD).max(1_000_000_000),
  solanaTxSignature: z.string().min(32).max(128).nullable().default(null),
  network: z.enum(["mainnet-beta", "devnet"]).default("mainnet-beta"),
  bitcoinNetwork: z.enum(["mainnet", "signet", "testnet4"]).default("mainnet"),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawRune = searchParams.get("rune")?.trim();
  const clean = rawRune ? cleanRuneName(rawRune) : undefined;

  const slots = await listTopPrioritySlots(clean);
  const etchpadMint =
    process.env.NEXT_PUBLIC_ETCHPAD_MINT?.trim() ||
    process.env.NEXT_PUBLIC_CA_ADDRESS?.trim() ||
    "";

  if (clean) {
    const top = slots[0] ?? null;
    const minNextBid = top
      ? Math.ceil(top.bidAmountEtchpad * (1 + MIN_OUTBID_INCREMENT_PCT))
      : MIN_INITIAL_SLOT_BID_ETCHPAD;
    return NextResponse.json({
      cleanRune: clean,
      topSlot: top,
      minNextBidEtchpad: minNextBid,
      tokenLaunched: Boolean(etchpadMint),
      etchpadMint: etchpadMint || null,
    });
  }

  return NextResponse.json({
    slots,
    minInitialBidEtchpad: MIN_INITIAL_SLOT_BID_ETCHPAD,
    tokenLaunched: Boolean(etchpadMint),
    etchpadMint: etchpadMint || null,
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = CreateSlotBidSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid priority slot bid payload", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const clean = cleanRuneName(data.runeName);
    if (!isValidRuneName(clean)) {
      return NextResponse.json({ error: "Invalid Bitcoin Rune ticker." }, { status: 400 });
    }

    if (!isSolanaMintAddress(data.bidderSolanaWallet)) {
      return NextResponse.json({ error: "Invalid Solana wallet address." }, { status: 400 });
    }

    if (!isValidTaprootAddress(data.taprootReceivingAddress, data.bitcoinNetwork)) {
      return NextResponse.json(
        {
          error: `Enter a valid ${
            data.bitcoinNetwork === "mainnet" ? "bc1p..." : "tb1p..."
          } Bitcoin Taproot receiving address.`,
        },
        { status: 400 }
      );
    }

    const etchpadMint =
      process.env.NEXT_PUBLIC_ETCHPAD_MINT?.trim() ||
      process.env.NEXT_PUBLIC_CA_ADDRESS?.trim() ||
      "";

    if (!etchpadMint && data.network === "mainnet-beta") {
      return NextResponse.json(
        {
          error: "Priority Sniper Slot bidding opens on mainnet at $ETCHPAD Solana token launch.",
        },
        { status: 409 }
      );
    }

    const targetUnlock = unlockHeight(clean);
    const btcStatus = await fetchLiveBitcoinStatus().catch(() => null);
    if (btcStatus && btcStatus.height >= targetUnlock - 14) {
      return NextResponse.json(
        {
          error: `Slot bidding closed for ${clean}: Bitcoin tip #${btcStatus.height.toLocaleString()} has passed Block U-14 (#${(targetUnlock - 14).toLocaleString()}).`,
        },
        { status: 409 }
      );
    }

    const existingList = await listTopPrioritySlots(clean);
    const currentLeader = existingList[0] ?? null;
    const minRequired = currentLeader
      ? Math.ceil(currentLeader.bidAmountEtchpad * (1 + MIN_OUTBID_INCREMENT_PCT))
      : MIN_INITIAL_SLOT_BID_ETCHPAD;

    if (data.bidAmountEtchpad < minRequired) {
      return NextResponse.json(
        {
          error: `Minimum bid to claim #1 slot for ${clean} is ${minRequired.toLocaleString()} $ETCHPAD.`,
        },
        { status: 400 }
      );
    }

    const burnAlloc = Math.floor(data.bidAmountEtchpad * 0.5);
    const cbBtcAlloc = data.bidAmountEtchpad - burnAlloc;
    const prevRefund = currentLeader ? currentLeader.bidAmountEtchpad : 0;
    const prevRebate = currentLeader
      ? Math.floor(currentLeader.bidAmountEtchpad * OUTBID_REBATE_PCT)
      : 0;

    const nowIso = new Date().toISOString();
    const slotRecord: PrioritySlotBid = {
      id: `slot_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      cleanRune: clean,
      unlockBlock: targetUnlock,
      bidderSolanaWallet: data.bidderSolanaWallet,
      taprootReceivingAddress: data.taprootReceivingAddress.trim(),
      bidAmountEtchpad: data.bidAmountEtchpad,
      burnAllocationEtchpad: burnAlloc,
      cbBtcAllocationEtchpad: cbBtcAlloc,
      previousLeaderWallet: currentLeader?.bidderSolanaWallet ?? null,
      previousLeaderRefundEtchpad: prevRefund,
      previousLeaderRebateEtchpad: prevRebate,
      solanaTxSignature: data.solanaTxSignature,
      network: data.network,
      createdAt: nowIso,
    };

    await upsertTopPrioritySlot(slotRecord);

    // Record in /api/proof ledger ONLY when an authentic on-chain Solana tx signature is present
    if (data.solanaTxSignature) {
      await appendProofLedgerEntry({
        id: `prf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
        timestamp: nowIso,
        eventType: "SLOT_BURN",
        runeName: clean,
        amountLabel: `${burnAlloc.toLocaleString()} $ETCHPAD (50% burn)`,
        etchpadBurned: burnAlloc,
        solanaTxSig: data.solanaTxSignature,
        bitcoinTxid: null,
        note: `#1 Priority Sniper Slot locked for ${clean} (#${targetUnlock.toLocaleString()})`,
      });
    }

    return NextResponse.json({
      slot: slotRecord,
      minNextBidEtchpad: Math.ceil(slotRecord.bidAmountEtchpad * (1 + MIN_OUTBID_INCREMENT_PCT)),
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to lock priority slot", details: (err as Error).message },
      { status: 500 }
    );
  }
}
