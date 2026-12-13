"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Check,
  Copy,
  ExternalLink,
  Flame,
  ShieldCheck,
  Coins,
  Calculator,
  Sparkles,
} from "lucide-react";
import { useEtchpadBalance } from "@/lib/hooks/useEtchpadBalance";
import { useSolanaPrice } from "@/lib/hooks/useSolanaPrice";
import { useBitcoinStatus } from "@/lib/hooks/useBitcoinStatus";
import { estimateDailyCbBtcReward, SOLANA_CBBTC_MINT } from "@/lib/solana/utils";
import type { CrossChainProofEntry } from "@/lib/db/slots-and-proof-store";

interface ProofApiResponse {
  config: {
    etchpadMint: string | null;
    solTreasuryAddress: string | null;
    pumpfunUrl: string | null;
    cbBtcSolanaMint: string;
    proThreshold: number;
    sweepScheduleUtc: string;
  };
  metrics: {
    totalSolFeePool: number;
    totalCbBtcDistributedSats: number;
    totalEtchpadBurned: number;
    verifiedEventCount: number;
  };
  entries: CrossChainProofEntry[];
}

const EVENT_BADGES: Record<
  CrossChainProofEntry["eventType"],
  { label: string; colorClass: string }
> = {
  SOL_ETCH_FEE: {
    label: "SOL Etch Fee",
    colorClass: "bg-[#FF4A1C]/15 text-[#FF4A1C] border-[#FF4A1C]/35",
  },
  SLOT_BURN: {
    label: "Slot Burn (50%)",
    colorClass: "bg-amber-500/15 text-amber-400 border-amber-500/35",
  },
  BTC_REVEAL_TX: {
    label: "BTC Reveal TX",
    colorClass: "bg-[#22C55E]/15 text-[#22C55E] border-[#22C55E]/35",
  },
  DAILY_CBBTC_DROP: {
    label: "Daily cbBTC Drop",
    colorClass: "bg-emerald-500/15 text-emerald-400 border-emerald-500/35",
  },
};

export default function ProofLedgerPage() {
  const holderState = useEtchpadBalance();
  const { data: solPrice } = useSolanaPrice();
  const { data: btcStatus } = useBitcoinStatus();

  const { data: proofData } = useQuery<ProofApiResponse>({
    queryKey: ["proof-ledger"],
    queryFn: async () => {
      const res = await fetch("/api/proof");
      if (!res.ok) throw new Error("Failed to load proof ledger");
      return res.json();
    },
    refetchInterval: 15_000,
  });

  const [copiedCa, setCopiedCa] = useState(false);

  // Interactive Daily cbBTC Sats Estimator inputs
  const [bagSize, setBagSize] = useState<number>(1_000_000);
  const [dailyEtches, setDailyEtches] = useState<number>(350);
  const [dailySolVolumeUsd, setDailySolVolumeUsd] = useState<number>(250_000);

  useEffect(() => {
    if (holderState.etchpadBalance > 0) {
      setBagSize(holderState.etchpadBalance);
    }
  }, [holderState.etchpadBalance]);

  const liveBtcUsd = solPrice?.btcUsd ?? btcStatus?.btcUsd ?? 90_000;

  const rewardEst = useMemo(
    () =>
      estimateDailyCbBtcReward({
        userBagEtchpad: bagSize,
        eligibleSupplyEtchpad: 650_000_000,
        dailyPlatformEtches: dailyEtches,
        avgNetFeePerEtchUsd: 0.85,
        dailySolanaVolumeUsd: dailySolVolumeUsd,
        creatorFeeRate: 0.005,
        cbBtcPoolShare: 0.5,
        btcUsd: liveBtcUsd,
      }),
    [bagSize, dailyEtches, dailySolVolumeUsd, liveBtcUsd]
  );

  const etchpadMint = proofData?.config.etchpadMint ?? holderState.etchpadMint ?? null;
  const pumpfunUrl =
    proofData?.config.pumpfunUrl ??
    (etchpadMint ? `https://pump.fun/coin/${etchpadMint}` : "https://pump.fun");
  const proThreshold = proofData?.config.proThreshold ?? holderState.proThreshold;
  const entries = proofData?.entries ?? [];

  const handleCopyCa = () => {
    if (!etchpadMint) return;
    navigator.clipboard?.writeText(etchpadMint);
    setCopiedCa(true);
    setTimeout(() => setCopiedCa(false), 1800);
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-widest text-[#FF4A1C] font-semibold">
            VERIFIABLE ON-CHAIN REVENUE &amp; BURN LEDGER
          </div>
          <h1 className="mt-1 text-[24px] sm:text-[32px] font-bold tracking-[-0.025em]">
            Daily cbBTC /proof Ledger
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--ep-secondary)] max-w-[740px]">
            Every SOL etch fee, <span className="font-mono">$ETCHPAD</span> priority slot burn,
            Bitcoin Reveal TX, and daily <span className="font-mono">00:00 UTC cbBTC</span> holder
            distribution—tracked transparently on Solscan &amp; Mempool.space.
          </p>
        </div>

        <a
          href={`https://solscan.io/token/${SOLANA_CBBTC_MINT}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full ep-app-surface border hover:border-[#FF4A1C] font-mono text-[11.5px] transition self-start sm:self-auto"
        >
          <span>Solana cbBTC Token</span>
          <ExternalLink className="w-3 h-3 text-[#FF4A1C]" />
        </a>
      </div>

      {/* 1. Top 4-Card KPI Strip (100% Real / Zero Fake Data) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Card 1: $ETCHPAD Solana CA */}
        <div className="p-4 rounded-[16px] ep-app-surface border flex flex-col justify-between">
          <div className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--ep-muted)]">
            $ETCHPAD SOLANA CA
          </div>
          {etchpadMint ? (
            <div className="mt-2">
              <button
                type="button"
                onClick={handleCopyCa}
                className="inline-flex items-center gap-1.5 font-mono text-[13px] font-bold hover:text-[#FF4A1C] transition"
              >
                <span>
                  {etchpadMint.slice(0, 6)}…{etchpadMint.slice(-6)}
                </span>
                {copiedCa ? (
                  <Check className="w-3.5 h-3.5 text-[#22C55E]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
              <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#FF4A1C]">
                <a
                  href={`https://solscan.io/token/${etchpadMint}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  Solscan ↗
                </a>
                <a
                  href={`https://dexscreener.com/solana/${etchpadMint}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  DexScreener ↗
                </a>
                <a
                  href={pumpfunUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  Pump.fun ↗
                </a>
              </div>
            </div>
          ) : (
            <div className="mt-2">
              <div className="font-mono text-[14px] font-bold text-[#FF4A1C]">
                Launching on Solana
              </div>
              <div className="mt-1 flex items-center gap-2 font-mono text-[11px] text-[var(--ep-muted)]">
                <a
                  href={pumpfunUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#FF4A1C] underline"
                >
                  Pump.fun Launch Link ↗
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Card 2: Live SOL Fee Pool & Swept Creator Fees */}
        <div className="p-4 rounded-[16px] ep-app-surface border flex flex-col justify-between">
          <div className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--ep-muted)]">
            SOL FEE POOL &amp; CREATOR SWEEPS
          </div>
          <div className="mt-2">
            <div className="font-mono text-[20px] font-bold">
              {(proofData?.metrics.totalSolFeePool ?? 0).toFixed(4)} SOL
            </div>
            <div className="mt-1 font-mono text-[11px] text-[var(--ep-secondary)]">
              {(proofData?.metrics.totalSolFeePool ?? 0) > 0
                ? "Verified Pay-in-SOL & creator sweeps"
                : "Awaiting first 00:00 UTC sweep"}
            </div>
          </div>
        </div>

        {/* Card 3: Total cbBTC Distributed to Holders */}
        <div className="p-4 rounded-[16px] ep-app-surface border flex flex-col justify-between">
          <div className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--ep-muted)]">
            TOTAL cbBTC DISTRIBUTED
          </div>
          <div className="mt-2">
            <div className="font-mono text-[20px] font-bold text-[#22C55E]">
              {(proofData?.metrics.totalCbBtcDistributedSats ?? 0).toLocaleString()} sats
            </div>
            <a
              href={`https://solscan.io/token/${SOLANA_CBBTC_MINT}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ep-secondary)] hover:text-[#FF4A1C]"
            >
              <span>
                {(proofData?.metrics.totalCbBtcDistributedSats ?? 0) > 0
                  ? "Verify cbBTC transfers on Solscan"
                  : "Awaiting first 00:00 UTC sweep"}
              </span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Card 4: Total $ETCHPAD Burned from Priority Slots */}
        <div className="p-4 rounded-[16px] ep-app-surface border flex flex-col justify-between">
          <div className="font-mono text-[10.5px] uppercase tracking-wider text-[var(--ep-muted)]">
            $ETCHPAD BURNED (PRIORITY SLOTS)
          </div>
          <div className="mt-2">
            <div className="font-mono text-[20px] font-bold text-[#FF4A1C] flex items-center gap-1.5">
              <Flame className="w-4 h-4" />
              <span>{(proofData?.metrics.totalEtchpadBurned ?? 0).toLocaleString()}</span>
            </div>
            <div className="mt-1 font-mono text-[11px] text-[var(--ep-secondary)]">
              50% of every winning #1 sniper slot bid
            </div>
          </div>
        </div>
      </div>

      {/* 2. Interactive "Daily cbBTC Sats Estimator" */}
      <div className="rounded-[16px] ep-app-surface border p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--ep-border)]">
          <div>
            <div className="flex items-center gap-2 font-mono text-[11.5px] font-bold text-[#FF4A1C]">
              <Calculator className="w-4 h-4" />
              <span>INTERACTIVE DAILY cbBTC SATS ESTIMATOR</span>
            </div>
            <p className="mt-1 text-[13px] text-[var(--ep-secondary)]">
              Estimate your daily <span className="font-mono">cbBTC</span> drop on Solana based on
              your <span className="font-mono">$ETCHPAD</span> bag, platform Rune etches, and Solana
              volume.
            </p>
          </div>

          {holderState.connected && holderState.etchpadBalance > 0 && (
            <button
              type="button"
              onClick={() => setBagSize(holderState.etchpadBalance)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FF4A1C]/15 text-[#FF4A1C] font-mono text-[11.5px] font-semibold"
            >
              <Coins className="w-3.5 h-3.5" />
              <span>
                Use My Phantom Bag ({holderState.etchpadBalance.toLocaleString()} $ETCHPAD)
              </span>
            </button>
          )}
        </div>

        {/* Eligibility Rule Strip */}
        <div className="p-3.5 rounded-xl bg-[#FF4A1C]/10 border border-[#FF4A1C]/30 font-mono text-[11.5px] flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-[#FF4A1C]" />
            No staking · No lockups · No claim button · Hold &gt;= {proThreshold.toLocaleString()}{" "}
            $ETCHPAD for 24h → Daily cbBTC at 00:00 UTC
          </span>
          <span className="text-[var(--ep-muted)]">
            (Bonding curve, LP &amp; dev wallets excluded)
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Sliders */}
          <div className="lg:col-span-7 space-y-4">
            <div>
              <div className="flex items-center justify-between font-mono text-[12px] mb-1.5">
                <span className="font-semibold">Your $ETCHPAD Bag Size</span>
                <span className="text-[#FF4A1C] font-bold">
                  {bagSize.toLocaleString()} $ETCHPAD ({rewardEst.userSharePct}% share)
                </span>
              </div>
              <input
                type="range"
                min={100_000}
                max={25_000_000}
                step={50_000}
                value={Math.min(25_000_000, Math.max(100_000, bagSize))}
                onChange={(e) => setBagSize(Number(e.target.value))}
                className="w-full accent-[#FF4A1C]"
              />
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  type="text"
                  value={bagSize}
                  onChange={(e) => {
                    const n = Number(e.target.value.replace(/\D/g, ""));
                    setBagSize(Number.isFinite(n) ? n : 0);
                  }}
                  aria-label="$ETCHPAD bag amount"
                  className="w-44 h-8 px-3 rounded-lg ep-app-track border font-mono text-[12px]"
                />
                <span className="font-mono text-[11px] text-[var(--ep-muted)]">
                  Min eligible bag: {proThreshold.toLocaleString()} $ETCHPAD
                </span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between font-mono text-[12px] mb-1">
                <span className="font-semibold">Est. Daily 4-Letter Etches on EtchPad</span>
                <span className="font-bold">{dailyEtches.toLocaleString()} etches / day</span>
              </div>
              <input
                type="range"
                min={25}
                max={2_500}
                step={25}
                value={dailyEtches}
                onChange={(e) => setDailyEtches(Number(e.target.value))}
                className="w-full accent-[#FF4A1C]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between font-mono text-[12px] mb-1">
                <span className="font-semibold">Est. Daily $ETCHPAD Solana Volume</span>
                <span className="font-bold">${dailySolVolumeUsd.toLocaleString()} / day</span>
              </div>
              <input
                type="range"
                min={25_000}
                max={5_000_000}
                step={25_000}
                value={dailySolVolumeUsd}
                onChange={(e) => setDailySolVolumeUsd(Number(e.target.value))}
                className="w-full accent-[#FF4A1C]"
              />
            </div>
          </div>

          {/* Output Panel */}
          <div className="lg:col-span-5 p-5 rounded-[16px] ep-app-track border space-y-3.5 font-mono">
            <div className="text-[11px] uppercase tracking-wider text-[var(--ep-muted)]">
              ESTIMATED DAILY 00:00 UTC cbBTC DROP
            </div>

            <div>
              <div className="text-[28px] sm:text-[34px] font-bold text-[#22C55E] leading-tight">
                {bagSize >= proThreshold ? rewardEst.userDailySats.toLocaleString() : "0"} sats / day
              </div>
              <div className="text-[13px] text-[var(--ep-secondary)] mt-0.5">
                {bagSize >= proThreshold
                  ? `~$${rewardEst.userDailyUsd.toFixed(2)} USD / day (@ $${liveBtcUsd.toLocaleString()} BTC)`
                  : `Hold >= ${proThreshold.toLocaleString()} $ETCHPAD to qualify`}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--ep-border)] space-y-1.5 text-[11.5px] text-[var(--ep-secondary)]">
              <div className="flex justify-between">
                <span>Daily Protocol cbBTC Pool</span>
                <span className="font-semibold text-[var(--ep-ink)]">
                  {rewardEst.dailyPoolSats.toLocaleString()} sats (${rewardEst.dailyPoolUsd.toLocaleString()})
                </span>
              </div>
              <div className="flex justify-between">
                <span>Delivery Token (Solana SPL)</span>
                <span className="font-semibold text-[#FF4A1C]">cbBTC (Coinbase BTC)</span>
              </div>
            </div>

            <p className="text-[10.5px] text-[var(--ep-muted)] leading-relaxed">
              Scenario simulation only—not a guaranteed yield or APY. Actual daily cbBTC sweeps
              depend strictly on real platform etch fees and Solana trading volume.
            </p>
          </div>
        </div>
      </div>

      {/* 3. Public Cross-Chain Proof Table (SOLANA <-> BITCOIN LEDGER) */}
      <div className="rounded-[16px] ep-app-surface border overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--ep-border)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-[12px] font-bold">
            <ShieldCheck className="w-4 h-4 text-[#22C55E]" />
            <span>SOLANA ↔ BITCOIN LEDGER</span>
          </div>
          <span className="font-mono text-[11px] text-[var(--ep-muted)]">
            {entries.length} VERIFIED ON-CHAIN EVENTS
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse font-mono text-[12px]">
            <thead>
              <tr className="border-b border-[var(--ep-border)] ep-app-track text-[11px] uppercase text-[var(--ep-muted)]">
                <th className="py-3 px-4">Timestamp (UTC)</th>
                <th className="py-3 px-4">Event Type</th>
                <th className="py-3 px-4">Rune</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Solscan TX</th>
                <th className="py-3 px-4 text-right">Bitcoin TX</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ep-border)]">
              {entries.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-12 px-6 text-center text-[13px] text-[var(--ep-secondary)]"
                  >
                    Live mainnet ledger armed. First entries appear automatically on launch.
                  </td>
                </tr>
              ) : (
                entries.map((row) => {
                  const badge = EVENT_BADGES[row.eventType];
                  return (
                    <tr key={row.id} className="ep-app-hover transition-colors">
                      <td className="py-3.5 px-4 text-[var(--ep-secondary)]">
                        {new Date(row.timestamp).toISOString().replace("T", " ").slice(0, 19)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${badge.colorClass}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold">{row.runeName ?? "—"}</td>
                      <td className="py-3.5 px-4 font-semibold">{row.amountLabel}</td>
                      <td className="py-3.5 px-4">
                        {row.solanaTxSig ? (
                          <a
                            href={`https://solscan.io/tx/${row.solanaTxSig}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#FF4A1C] hover:underline"
                          >
                            <span>{row.solanaTxSig.slice(0, 8)}…</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-[var(--ep-muted)]">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {row.bitcoinTxid ? (
                          <a
                            href={`https://mempool.space/tx/${row.bitcoinTxid}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#22C55E] hover:underline"
                          >
                            <span>{row.bitcoinTxid.slice(0, 8)}…</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-[var(--ep-muted)]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
