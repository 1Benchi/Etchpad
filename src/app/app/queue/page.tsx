"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ExternalLink,
  Trash2,
  ChevronDown,
  ChevronUp,
  Plus,
  Lock,
  CheckCircle2,
  Clock,
  SlidersHorizontal,
  AlertCircle,
} from "lucide-react";
import { useEtchPad } from "@/components/providers/Providers";
import { useBitcoinStatus } from "@/lib/hooks/useBitcoinStatus";
import { useEtchpadBalance } from "@/lib/hooks/useEtchpadBalance";
import { formatBlockCountdown } from "@/lib/runes/ord-math";
import type { QueuedEtchOrder } from "@/lib/db/queue-store";

export default function QueuePage() {
  const { ownerId, wallet } = useEtchPad();
  const { solanaAddress } = useEtchpadBalance();
  const { data: btcStatus } = useBitcoinStatus();
  const queryClient = useQueryClient();

  const effectiveOwnerId = solanaAddress || ownerId;

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingRbfId, setEditingRbfId] = useState<string | null>(null);
  const [rbfDraft, setRbfDraft] = useState<number>(35);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const { data, isLoading } = useQuery<{ orders: QueuedEtchOrder[] }>({
    queryKey: ["queue-orders", effectiveOwnerId],
    queryFn: async () => {
      const res = await fetch(`/api/queue?ownerId=${encodeURIComponent(effectiveOwnerId)}`);
      if (!res.ok) throw new Error("Failed to load your reserved names");
      return res.json();
    },
    refetchInterval: 10_000,
  });

  const orders = data?.orders ?? [];
  const tipHeight = btcStatus?.height ?? null;

  const handleDelete = async (id: string) => {
    setErrorBanner(null);
    const res = await fetch(`/api/queue?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setErrorBanner(body.error || "Unable to cancel reservation");
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["queue-orders"] });
  };

  const handleSaveRbf = async (id: string) => {
    setErrorBanner(null);
    const res = await fetch("/api/queue", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        actor: "user",
        maxRbfSatVb: rbfDraft,
      }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setErrorBanner(body.error || "Unable to update max fee limit");
      return;
    }
    setEditingRbfId(null);
    await queryClient.invalidateQueries({ queryKey: ["queue-orders"] });
  };

  const renderStatusPill = (order: QueuedEtchOrder) => {
    if (order.status === "etched") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#22C55E]/15 text-[#22C55E] font-mono text-[11.5px] font-bold">
          <CheckCircle2 className="w-3.5 h-3.5" /> Claimed on Bitcoin
        </span>
      );
    }
    if (order.status === "armed") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF4A1C] text-white font-mono text-[11.5px] font-bold">
          <Lock className="w-3.5 h-3.5" /> Ready for Block #{order.unlockBlock.toLocaleString()}
        </span>
      );
    }
    if (order.status === "pre_committed") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF4A1C]/20 text-[#FF4A1C] border border-[#FF4A1C]/40 font-mono text-[11.5px] font-bold">
          Private Lock ({order.commitConfirmations}/6 blocks done)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full ep-app-track border font-mono text-[11.5px] font-semibold">
        <Clock className="w-3.5 h-3.5 text-[#FF4A1C]" /> Reserved (Starts at #
        {order.preCommitTargetBlock.toLocaleString()})
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-widest text-[#FF4A1C] font-semibold">
            TRACK YOUR UPCOMING CLAIMS
          </div>
          <h1 className="mt-1 text-[24px] sm:text-[32px] font-bold tracking-[-0.025em]">
            My Reserved Names &amp; Claims
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--ep-secondary)]">
            Saved for{" "}
            <span className="font-mono font-semibold text-[var(--ep-ink)]">
              {wallet && !wallet.isPreview ? wallet.ordinalsAddress : "Your Browser Preview"}
            </span>
            . You can edit or cancel any reservation up until ~2 hours (14 blocks) before it
            unlocks.
          </p>
        </div>

        <Link
          href="/app/studio"
          className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full bg-[#FF4A1C] hover:bg-[#E63E12] text-white font-semibold text-[13px] transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Reserve Another Name</span>
        </Link>
      </div>

      {errorBanner && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/35 text-[13px] text-red-400 flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorBanner}</span>
        </div>
      )}

      {/* Orders List */}
      {isLoading ? (
        <div className="p-10 rounded-[16px] ep-app-surface border text-center font-mono text-[13px] text-[var(--ep-muted)]">
          Loading your reserved names…
        </div>
      ) : orders.length === 0 ? (
        <div className="p-10 sm:p-14 rounded-[16px] ep-app-surface border text-center space-y-3">
          <div className="font-mono text-[13px] text-[var(--ep-muted)]">
            NO RESERVED NAMES YET
          </div>
          <h2 className="text-[18px] font-semibold">
            You haven&apos;t reserved any 4-letter names yet
          </h2>
          <p className="text-[13.5px] text-[var(--ep-secondary)] max-w-[460px] mx-auto">
            Pick a name from the 4-Letter Drop Calendar or design your own token in Launch Studio
            to see it listed here.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/app/studio?name=Z%E2%80%A2E%E2%80%A2R%E2%80%A2O"
              className="h-10 px-5 rounded-full bg-[#FF4A1C] text-white font-semibold text-[13px] inline-flex items-center"
            >
              Open Launch Studio
            </Link>
            <Link
              href="/app/calendar"
              className="h-10 px-5 rounded-full ep-app-track border font-medium text-[13px] inline-flex items-center"
            >
              View Drop Calendar
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const cd =
              tipHeight !== null ? formatBlockCountdown(order.unlockBlock, tipHeight) : null;
            const lockedGuard =
              tipHeight !== null ? tipHeight >= order.unlockBlock - 14 : false;
            const isExpanded = expandedId === order.id;

            return (
              <div
                key={order.id}
                className="rounded-[16px] ep-app-surface border p-5 space-y-4 transition"
              >
                {/* Top Row */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-[20px] font-bold">
                        {order.formattedName}
                      </span>
                      <span className="font-mono text-[14px] px-2 py-0.5 rounded ep-app-track border">
                        {order.symbol}
                      </span>
                      <span className="font-mono text-[11px] uppercase px-2 py-0.5 rounded-full ep-app-track border text-[var(--ep-muted)]">
                        {order.network}
                      </span>
                      {order.paymentRail === "sol" && (
                        <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-[#FF4A1C]/15 text-[#FF4A1C] font-semibold">
                          ◎ SOL RAIL{order.solPaymentAmount ? ` · ~${order.solPaymentAmount} SOL` : ""}
                        </span>
                      )}
                      {order.prioritySlotBidEtchpad && (
                        <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-[#22C55E]/15 text-[#22C55E] font-semibold">
                          #1 SLOT · {order.prioritySlotBidEtchpad.toLocaleString()} $ETCHPAD
                        </span>
                      )}
                    </div>
                    <div className="mt-1 font-mono text-[12px] text-[var(--ep-secondary)]">
                      Unlocks at Block #{order.unlockBlock.toLocaleString()}{" "}
                      {cd
                        ? cd.blocksRemaining > 0
                          ? `· ${cd.shortLabel} left (${cd.blocksRemaining.toLocaleString()} blocks)`
                          : "· Unlock time reached"
                        : ""}
                    </div>
                  </div>

                  {renderStatusPill(order)}
                </div>

                {/* Telemetry Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl ep-app-track border font-mono text-[12px]">
                  <div>
                    <div className="text-[10.5px] text-[var(--ep-muted)]">WHO GETS TOKENS</div>
                    <div className="font-semibold mt-0.5">
                      {order.launchMode === "premine" ? "100% To You" : "Public Mint"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10.5px] text-[var(--ep-muted)]">SPEED / MAX LIMIT</div>
                    <div className="font-semibold mt-0.5">
                      {order.targetSatVb} → {order.maxRbfSatVb} sat/vB
                    </div>
                  </div>
                  <div>
                    <div className="text-[10.5px] text-[var(--ep-muted)]">EST. TOTAL COST</div>
                    <div className="font-semibold mt-0.5 text-[#22C55E]">
                      ~${order.estimatedTotalUsd.toFixed(2)} (
                      {order.estimatedTotalSats.toLocaleString()} sats)
                    </div>
                  </div>
                  <div>
                    <div className="text-[10.5px] text-[var(--ep-muted)]">DELIVERY WALLET</div>
                    <div className="font-semibold mt-0.5 truncate" title={order.walletAddress}>
                      {order.walletAddress}
                    </div>
                  </div>
                </div>

                {/* Inline Max Fee Editor */}
                {editingRbfId === order.id && (
                  <div className="p-3.5 rounded-xl ep-app-track border flex flex-wrap items-center justify-between gap-3 font-mono text-[12px]">
                    <div className="flex items-center gap-3">
                      <span>Max Fee Safety Limit:</span>
                      <input
                        type="number"
                        min={Math.ceil(order.targetSatVb)}
                        max={1000}
                        value={rbfDraft}
                        onChange={(e) => setRbfDraft(Number(e.target.value))}
                        className="w-24 h-8 px-2.5 rounded ep-app-surface border"
                      />
                      <span>sat/vB</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveRbf(order.id)}
                        className="px-3 py-1 rounded-full bg-[#FF4A1C] text-white font-semibold"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingRbfId(null)}
                        className="px-3 py-1 rounded-full ep-app-surface border"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Expandable Token Data Preview */}
                {isExpanded && (
                  <div className="p-3.5 rounded-xl ep-app-track border space-y-2 font-mono text-[11.5px]">
                    <div className="text-[var(--ep-muted)]">
                      AUTO-GENERATED BITCOIN TOKEN CODE
                    </div>
                    <div className="p-2.5 rounded ep-app-surface border break-all">
                      <span className="text-[#FF4A1C] font-bold">6a5d</span>
                      <span>{order.runestoneHex.slice(4)}</span>
                    </div>
                    <div className="flex flex-wrap justify-between gap-2 text-[11px] text-[var(--ep-secondary)]">
                      <span>Private Lock Code: 0x{order.commitmentHex}</span>
                      <span>
                        Lock Transaction: {order.commitTxid ?? "Scheduled 2 hours before unlock"}
                      </span>
                    </div>
                  </div>
                )}

                {/* Bottom Action & 1-Click Marketplace Trading Bar */}
                <div className="pt-3 border-t border-[var(--ep-border)] flex flex-wrap items-center justify-between gap-3">
                  {/* 1-Click BTC Marketplace Links */}
                  <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11.5px]">
                    <a
                      href={`https://magiceden.io/runes/${order.cleanName}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full ep-app-track border hover:border-[#FF4A1C] transition"
                    >
                      Magic Eden <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={`https://unisat.io/runes/market?tick=${order.cleanName}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full ep-app-track border hover:border-[#FF4A1C] transition"
                    >
                      UniSat <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href="https://www.dotswap.app/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full ep-app-track border hover:border-[#FF4A1C] transition"
                    >
                      DotSwap <ExternalLink className="w-3 h-3" />
                    </a>
                    <a
                      href={`https://ordiscan.com/rune/${order.cleanName}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full ep-app-track border hover:border-[#FF4A1C] transition"
                    >
                      Ordiscan <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>

                  {/* Controls */}
                  <div className="flex items-center gap-2 font-mono text-[11.5px]">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : order.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full ep-app-track border hover:border-[#FF4A1C] transition"
                    >
                      <span>Token Code</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={lockedGuard}
                      onClick={() => {
                        setEditingRbfId(order.id);
                        setRbfDraft(order.maxRbfSatVb);
                      }}
                      title={
                        lockedGuard
                          ? "Locked for execution (less than 14 blocks left)"
                          : "Change your max fee safety limit"
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full ep-app-track border hover:border-[#FF4A1C] transition disabled:opacity-45"
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      <span>Max Fee</span>
                    </button>

                    <button
                      type="button"
                      disabled={lockedGuard}
                      onClick={() => handleDelete(order.id)}
                      title={
                        lockedGuard
                          ? "Cannot cancel within 2 hours of unlock"
                          : "Remove this reservation"
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 transition disabled:opacity-45"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>{lockedGuard ? "Locked In" : "Cancel"}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
