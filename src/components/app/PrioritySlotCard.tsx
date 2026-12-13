"use client";

import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { Flame, Trophy, ShieldAlert, CheckCircle2, Sparkles } from "lucide-react";
import type { PrioritySlotBid } from "@/lib/db/slots-and-proof-store";
import { isValidTaprootAddress } from "@/lib/solana/utils";

interface SlotApiResponse {
  cleanRune: string;
  topSlot: PrioritySlotBid | null;
  minNextBidEtchpad: number;
  tokenLaunched: boolean;
  etchpadMint: string | null;
}

interface PrioritySlotCardProps {
  cleanRune: string;
  unlockBlock: number;
  taprootReceivingAddress: string;
  bitcoinNetwork: "mainnet" | "signet";
  onBidLocked?: (bidAmount: number) => void;
}

export function PrioritySlotCard({
  cleanRune,
  unlockBlock,
  taprootReceivingAddress,
  bitcoinNetwork,
  onBidLocked,
}: PrioritySlotCardProps) {
  const queryClient = useQueryClient();
  const { publicKey, connected } = useWallet();
  const { setVisible } = useWalletModal();

  const solanaNet =
    process.env.NEXT_PUBLIC_SOLANA_NETWORK === "devnet" ? "devnet" : "mainnet-beta";

  const { data: slotData } = useQuery<SlotApiResponse>({
    queryKey: ["priority-slot", cleanRune],
    queryFn: async () => {
      const res = await fetch(`/api/slots?rune=${encodeURIComponent(cleanRune)}`);
      if (!res.ok) throw new Error("Failed to fetch slot status");
      return res.json();
    },
    enabled: Boolean(cleanRune),
    refetchInterval: 15_000,
  });

  const minBid = slotData?.minNextBidEtchpad ?? 25_000;
  const [bidAmount, setBidAmount] = useState<string>(String(minBid));
  const [submitting, setSubmitting] = useState(false);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  useEffect(() => {
    setBidAmount(String(minBid));
    setErrMsg(null);
    setOkMsg(null);
  }, [cleanRune, minBid]);

  const topSlot = slotData?.topSlot ?? null;
  const tokenLaunched = slotData?.tokenLaunched ?? false;
  const canBidLive = tokenLaunched || solanaNet === "devnet";

  const handleLockSlot = async () => {
    setErrMsg(null);
    setOkMsg(null);

    if (!connected || !publicKey) {
      setVisible(true);
      return;
    }

    if (!isValidTaprootAddress(taprootReceivingAddress, bitcoinNetwork)) {
      setErrMsg(
        `Enter a valid ${
          bitcoinNetwork === "mainnet" ? "bc1p..." : "tb1p..."
        } Taproot receiving address first.`
      );
      return;
    }

    const numericBid = Number.parseInt(bidAmount, 10);
    if (!Number.isFinite(numericBid) || numericBid < minBid) {
      setErrMsg(`Minimum bid is ${minBid.toLocaleString()} $ETCHPAD.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/slots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          runeName: cleanRune,
          bidderSolanaWallet: publicKey.toBase58(),
          taprootReceivingAddress: taprootReceivingAddress.trim(),
          bidAmountEtchpad: numericBid,
          solanaTxSignature: null,
          network: solanaNet,
          bitcoinNetwork,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Unable to reserve slot");
      }
      setOkMsg(
        `Locked #1 Priority Sniper Slot for ${cleanRune} at ${numericBid.toLocaleString()} $ETCHPAD!`
      );
      onBidLocked?.(numericBid);
      await queryClient.invalidateQueries({ queryKey: ["priority-slot", cleanRune] });
      await queryClient.invalidateQueries({ queryKey: ["priority-slots-all"] });
    } catch (err) {
      setErrMsg((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-[16px] ep-app-surface border border-[#FF4A1C]/35 p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[var(--ep-border)]">
        <div>
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#FF4A1C] uppercase tracking-wider">
            <Trophy className="w-3.5 h-3.5" />
            <span>Contested-Name #1 Priority Sniper Slot</span>
          </div>
          <p className="mt-1 text-[12.5px] text-[var(--ep-secondary)]">
            Only one wallet can claim a unique 4-letter Rune. Lock the #1 EtchPad sniper slot before
            Block <span className="font-mono">#{(unlockBlock - 14).toLocaleString()} (U-14)</span>{" "}
            with <span className="font-mono font-semibold text-[var(--ep-ink)]">$ETCHPAD</span>.
          </p>
        </div>

        <span className="font-mono text-[11px] px-2.5 py-1 rounded-full bg-[#FF4A1C]/15 text-[#FF4A1C] font-bold">
          {topSlot
            ? `TOP BID: ${topSlot.bidAmountEtchpad.toLocaleString()} $ETCHPAD`
            : "SLOT OPEN · 0 BIDS"}
        </span>
      </div>

      {/* Slot Leaderboard Telemetry */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono text-[11.5px]">
        <div className="p-3 rounded-xl ep-app-track border">
          <div className="text-[10px] text-[var(--ep-muted)]">CURRENT #1 LEADER</div>
          <div className="mt-0.5 font-bold truncate">
            {topSlot
              ? `${topSlot.bidderSolanaWallet.slice(0, 4)}…${topSlot.bidderSolanaWallet.slice(-4)}`
              : "Unclaimed (#1 Open)"}
          </div>
        </div>
        <div className="p-3 rounded-xl ep-app-track border">
          <div className="text-[10px] text-[var(--ep-muted)]">MIN NEXT BID</div>
          <div className="mt-0.5 font-bold text-[#FF4A1C]">
            {minBid.toLocaleString()} $ETCHPAD
          </div>
        </div>
        <div className="p-3 rounded-xl ep-app-track border">
          <div className="text-[10px] text-[var(--ep-muted)]">OUTBID PROTECTION</div>
          <div className="mt-0.5 font-bold text-[#22C55E]">100% Refund + 5% Rebate</div>
        </div>
      </div>

      {/* Deflationary Burn + cbBTC Split Rules */}
      <div className="p-3 rounded-xl bg-[#FF4A1C]/8 border border-[#FF4A1C]/25 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[var(--ep-secondary)]">
        <span className="flex items-center gap-1.5">
          <Flame className="w-3.5 h-3.5 text-[#FF4A1C]" />
          Winning slot split: <strong>50% $ETCHPAD burned forever</strong>
        </span>
        <span className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#FFB56B]" />
          <strong>50% → cbBTC holder pool</strong>
        </span>
      </div>

      {errMsg && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/35 text-[12px] text-red-400 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{errMsg}</span>
        </div>
      )}

      {okMsg && (
        <div className="p-3 rounded-xl bg-[#22C55E]/12 border border-[#22C55E]/35 text-[12px] text-[#22C55E] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{okMsg}</span>
        </div>
      )}

      {/* Bid Input + Action */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="relative flex-1">
          <input
            type="text"
            value={bidAmount}
            disabled={!canBidLive}
            onChange={(e) => setBidAmount(e.target.value.replace(/\D/g, ""))}
            className="w-full h-10 pl-3.5 pr-24 rounded-full ep-app-track border font-mono text-[13px] disabled:opacity-60 focus:outline-none focus:border-[#FF4A1C]"
          />
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-[11px] text-[var(--ep-muted)]">
            $ETCHPAD
          </span>
        </div>

        {!canBidLive ? (
          <button
            type="button"
            disabled
            className="h-10 px-5 rounded-full ep-app-track border font-mono text-[12px] text-[var(--ep-muted)] cursor-not-allowed"
          >
            Opens at $ETCHPAD Token Launch
          </button>
        ) : !connected ? (
          <button
            type="button"
            onClick={() => setVisible(true)}
            className="h-10 px-5 rounded-full bg-[#FF4A1C] hover:bg-[#E63E12] text-white font-semibold text-[12.5px] transition"
          >
            Connect Phantom to Bid Slot
          </button>
        ) : (
          <button
            type="button"
            disabled={submitting}
            onClick={handleLockSlot}
            className="h-10 px-5 rounded-full bg-[#FF4A1C] hover:bg-[#E63E12] text-white font-semibold text-[12.5px] transition disabled:opacity-50"
          >
            {submitting ? "Locking Slot…" : "Lock #1 Sniper Slot"}
          </button>
        )}
      </div>
    </div>
  );
}
