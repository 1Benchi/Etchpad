"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Download, ExternalLink, Sparkles, ShieldCheck, Clock, CheckCircle2 } from "lucide-react";
import {
  cleanRuneName,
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
import { downloadUnlockCardPng } from "@/lib/canvas/unlock-card";
import { useBitcoinStatus } from "@/lib/hooks/useBitcoinStatus";

interface HiroApiCheckResponse {
  resolvedState: "TAKEN" | "UNLOCKED_NOW" | "LOCKED" | "UNKNOWN";
  hiroStatus: "TAKEN" | "AVAILABLE_OR_LOCKED" | "UNKNOWN";
  etching: {
    id: string;
    spacedName: string;
    symbol: string;
    txId: string | null;
    etchBlockHeight: number | null;
  } | null;
}

interface NameCheckerWidgetProps {
  variant?: "hero" | "app";
  initialName?: string;
}

const QUICK_PICKS = ["Z•E•R•O", "ZZZZ", "SATS", "PEPE", "DOGE", "GOLD"];

export function NameCheckerWidget({
  variant = "hero",
  initialName = "",
}: NameCheckerWidgetProps) {
  const [rawInput, setRawInput] = useState(initialName);
  const [activeQuery, setActiveQuery] = useState(initialName);
  const [hiroData, setHiroData] = useState<HiroApiCheckResponse | null>(null);
  const [checkingHiro, setCheckingHiro] = useState(false);
  const [downloadingCard, setDownloadingCard] = useState(false);

  const { data: btcStatus } = useBitcoinStatus();

  // Instant zero-latency client-side ord math computation whenever rawInput or activeQuery has valid A-Z chars
  const targetInput = rawInput.trim() || activeQuery.trim();

  const computed = useMemo(() => {
    if (!targetInput) return null;
    const cleaned = cleanRuneName(targetInput);
    if (!cleaned) return null;
    if (!isValidRuneName(targetInput)) {
      return { valid: false as const, error: "Use 1–28 letters (A–Z) and optional • spacers." };
    }
    try {
      const parsed = parseSpacedRune(targetInput);
      const block = unlockHeight(parsed.cleanName);
      const runeId = runeFromName(parsed.cleanName);
      const rarity = gradeRuneRarity(parsed.cleanName);
      const tip = btcStatus?.height ?? null;
      const unlockedByMath = tip !== null ? isRuneUnlockedAt(parsed.cleanName, tip) : null;
      const countdown = tip !== null ? formatBlockCountdown(block, tip) : null;
      const estDate = tip !== null ? estimateUnlockDate(block, tip) : null;
      const cost =
        btcStatus !== null && btcStatus !== undefined
          ? calculateEtchCost({
              feeRateSatVb: btcStatus.fees.standard,
              btcUsd: btcStatus.btcUsd,
            })
          : null;

      return {
        valid: true as const,
        parsed,
        block,
        preCommitBlock: block - 12,
        runeId,
        rarity,
        tip,
        unlockedByMath,
        countdown,
        estDate,
        cost,
      };
    } catch (e) {
      return { valid: false as const, error: (e as Error).message };
    }
  }, [targetInput, btcStatus]);

  // Debounced live Hiro API existence verification
  useEffect(() => {
    if (!computed || !computed.valid) {
      setHiroData(null);
      return;
    }

    const clean = computed.parsed.cleanName;
    let cancelled = false;
    setCheckingHiro(true);

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/runes/check/${encodeURIComponent(clean)}`);
        if (!res.ok) throw new Error("Check failed");
        const json = (await res.json()) as HiroApiCheckResponse;
        if (!cancelled) {
          setHiroData(json);
        }
      } catch {
        if (!cancelled) {
          setHiroData(null);
        }
      } finally {
        if (!cancelled) {
          setCheckingHiro(false);
        }
      }
    }, 240);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [computed?.valid ? computed.parsed.cleanName : ""]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawInput.trim()) {
      setRawInput("Z•E•R•O");
      setActiveQuery("Z•E•R•O");
    } else {
      setActiveQuery(rawInput.trim());
    }
  };

  const resolvedBadge = useMemo(() => {
    if (!computed || !computed.valid) return null;
    if (hiroData?.hiroStatus === "TAKEN") {
      return "TAKEN" as const;
    }
    if (computed.unlockedByMath === false) {
      return "LOCKED" as const;
    }
    if (computed.unlockedByMath === true) {
      if (hiroData?.hiroStatus === "AVAILABLE_OR_LOCKED") return "UNLOCKED" as const;
      if (checkingHiro) return "CHECKING" as const;
      return "UNLOCKED_UNVERIFIED" as const;
    }
    return "LOCKED" as const;
  }, [computed, hiroData, checkingHiro]);

  const handleDownloadCard = async () => {
    if (!computed || !computed.valid) return;
    setDownloadingCard(true);
    try {
      await downloadUnlockCardPng({
        cleanName: computed.parsed.cleanName,
        formattedName: computed.parsed.formatted,
        unlockBlock: computed.block,
        currentHeight: computed.tip ?? computed.block,
        status:
          resolvedBadge === "TAKEN"
            ? "TAKEN"
            : resolvedBadge === "UNLOCKED"
              ? "UNLOCKED"
              : "LOCKED",
        grade: computed.rarity.grade,
        countdownLabel: computed.countdown
          ? computed.countdown.blocksRemaining > 0
            ? `${computed.countdown.blocksRemaining.toLocaleString()} blks (${computed.countdown.shortLabel})`
            : "Unlocked now"
          : `Block #${computed.block.toLocaleString()}`,
        estimatedDateLabel: computed.estDate
          ? computed.estDate.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })
          : "Mainnet schedule",
        etchCostUsd: computed.cost?.totalUsd ?? 1.45,
        etchCostSats: computed.cost?.totalSats ?? 1450,
        feeRateSatVb: btcStatus?.fees.standard ?? 1.8,
      });
    } finally {
      setDownloadingCard(false);
    }
  };

  const isHero = variant === "hero";

  return (
    <div className={`w-full mx-auto ${isHero ? "max-w-[610px]" : "max-w-[660px]"}`}>
      {/* Input Bar */}
      <form
        onSubmit={handleFormSubmit}
        className={`relative flex items-center rounded-full transition ${
          isHero
            ? "p-1.5 bg-[#0B0A0C]/90 backdrop-blur-xl border border-white/25 shadow-[0_16px_44px_rgba(11,10,12,0.34)] focus-within:border-white/65"
            : "p-1.5 ep-app-surface border shadow-sm focus-within:border-[#FF4A1C]"
        }`}
      >
        <input
          type="text"
          value={rawInput}
          onChange={(e) =>
            setRawInput(
              e.target.value
                .toUpperCase()
                .replace(/[^A-Z•·.\s]/g, "")
                .slice(0, 38)
            )
          }
          placeholder="Z•E•R•O"
          aria-label="Check any 4-letter or Bitcoin Rune name"
          className={`flex-1 min-w-0 bg-transparent pl-4 sm:pl-5 pr-2 focus:outline-none ${
            isHero
              ? "py-2 sm:py-2.5 font-pixel text-[14.5px] sm:text-[16.5px] tracking-[0.06em] text-white placeholder:text-white/45"
              : "py-2.5 font-mono text-[15px] sm:text-[17px] tracking-[0.06em] text-[var(--ep-ink)] placeholder:text-[var(--ep-muted)]"
          }`}
        />

        <button
          type="submit"
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-full font-semibold tracking-[-0.01em] transition ${
            isHero
              ? "h-9 sm:h-10 px-4 sm:px-5 bg-white text-[#0B0A0C] hover:bg-white/92 font-pixel text-[12px] sm:text-[13px]"
              : "h-10 sm:h-11 px-4 sm:px-5 bg-[#FF4A1C] text-white hover:bg-[#E63E12] text-[13px] sm:text-[13.5px]"
          }`}
        >
          <span>Check &amp; Queue</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </form>

      {/* Quick Preset Pills (compact single row on mobile in hero mode) */}
      <div className={`${isHero ? "mt-2.5" : "mt-2.5"} flex flex-wrap items-center justify-center gap-1.5`}>
        <span
          className={`text-[10.5px] mr-0.5 ${
            isHero ? "font-pixel text-white/80" : "font-mono text-[var(--ep-muted)]"
          }`}
        >
          Try:
        </span>
        {(isHero ? QUICK_PICKS.slice(0, 5) : QUICK_PICKS).map((pick) => (
          <button
            key={pick}
            type="button"
            onClick={() => {
              setRawInput(pick);
              setActiveQuery(pick);
            }}
            className={`px-2 py-0.5 rounded-full text-[10.5px] sm:text-[11px] transition ${
              isHero
                ? "font-pixel bg-[#0B0A0C]/35 hover:bg-[#0B0A0C]/55 text-white border border-white/20"
                : "font-mono ep-app-track border text-[var(--ep-secondary)] hover:text-[var(--ep-ink)]"
            }`}
          >
            {pick}
          </button>
        ))}
      </div>

      {/* Validation Error */}
      {computed && !computed.valid && (
        <div className="mt-3 px-4 py-2.5 rounded-2xl bg-[#0B0A0C]/90 border border-[#FF521B]/50 text-left text-[12.5px] font-mono text-[#FFB56B]">
          {computed.error}
        </div>
      )}

      {/* Live Inline Result Drawer */}
      {computed && computed.valid && (
        <div
          className={`mt-3.5 rounded-[16px] p-4 sm:p-5 text-left transition-all ${
            isHero
              ? "bg-[#0B0A0C]/92 backdrop-blur-2xl border border-white/20 text-white shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
              : "ep-app-surface border shadow-md"
          }`}
        >
          {/* Top Row: Name + Grade + Status Pill */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-[20px] sm:text-[24px] font-bold tracking-[0.04em]">
                {computed.parsed.formatted}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono text-[11px] font-semibold border ${
                  computed.rarity.grade === "S"
                    ? "bg-[#FF4A1C]/20 text-[#FFB56B] border-[#FF4A1C]/45"
                    : computed.rarity.grade === "A"
                      ? "bg-amber-500/15 text-amber-300 border-amber-400/30"
                      : "bg-white/10 text-zinc-200 border-white/15"
                }`}
              >
                <Sparkles className="w-3 h-3" />
                GRADE {computed.rarity.grade}
              </span>
            </div>

            {/* Live Availability Status Badge */}
            {resolvedBadge === "TAKEN" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-800 border border-zinc-600 font-mono text-[11.5px] font-semibold text-zinc-300">
                <span className="w-1.5 h-1.5 rounded-full bg-[#71717A]" />
                TAKEN ON-CHAIN
              </span>
            )}
            {resolvedBadge === "UNLOCKED" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/40 font-mono text-[11.5px] font-semibold text-[#22C55E]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                UNLOCKED NOW · AVAILABLE
              </span>
            )}
            {resolvedBadge === "UNLOCKED_UNVERIFIED" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 font-mono text-[11.5px] font-semibold text-amber-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                UNLOCKED TIER (#{computed.block.toLocaleString()}) · HIRO UNVERIFIED
              </span>
            )}
            {resolvedBadge === "CHECKING" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 font-mono text-[11.5px] text-zinc-300">
                Verifying Hiro index…
              </span>
            )}
            {resolvedBadge === "LOCKED" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF521B]/18 border border-[#FF521B]/45 font-mono text-[11.5px] font-semibold text-[#FFB56B]">
                <Clock className="w-3.5 h-3.5 text-[#FF521B]" />
                LOCKED UNTIL #{computed.block.toLocaleString()}
              </span>
            )}
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3.5 font-mono">
            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-[#A19B99]">
                Exact Unlock
              </div>
              <div className="mt-0.5 text-[14px] sm:text-[15px] font-semibold">
                #{computed.block.toLocaleString()}
              </div>
            </div>

            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-[#A19B99]">
                Countdown
              </div>
              <div className="mt-0.5 text-[14px] sm:text-[15px] font-semibold">
                {computed.countdown
                  ? computed.countdown.blocksRemaining > 0
                    ? `${computed.countdown.blocksRemaining.toLocaleString()} blks (${computed.countdown.shortLabel})`
                    : "Live now"
                  : "Syncing tip…"}
              </div>
            </div>

            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-[#A19B99]">
                Est. Date
              </div>
              <div className="mt-0.5 text-[13.5px] sm:text-[14px] font-semibold">
                {computed.estDate
                  ? computed.estDate.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : `${computed.parsed.cleanName.length}L Schedule`}
              </div>
            </div>

            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-[#A19B99]">
                Live Etch Cost
              </div>
              <div className="mt-0.5 text-[14px] sm:text-[15px] font-semibold text-[#22C55E]">
                {computed.cost ? (
                  <>
                    ${computed.cost.totalUsd.toFixed(2)}{" "}
                    <span className="text-[11px] text-[#A19B99] line-through">$600</span>
                  </>
                ) : (
                  "Live fee sync…"
                )}
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2.5">
            {resolvedBadge === "TAKEN" ? (
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`https://magiceden.io/runes/${computed.parsed.cleanName}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-[12px] font-mono transition"
                >
                  Magic Eden <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={`https://unisat.io/runes/market?tick=${computed.parsed.cleanName}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-[12px] font-mono transition"
                >
                  UniSat <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={`https://ordiscan.com/rune/${computed.parsed.cleanName}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-[12px] font-mono transition"
                >
                  Ordiscan <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ) : (
              <Link
                href={`/app/studio?name=${encodeURIComponent(computed.parsed.formatted)}`}
                className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-[#FF4A1C] hover:bg-[#E63E12] text-white text-[12.5px] font-semibold transition"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {resolvedBadge === "UNLOCKED"
                  ? `Etch ${computed.parsed.formatted} Now`
                  : `Arm 6-Block Sniper (#${computed.preCommitBlock.toLocaleString()})`}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}

            <button
              type="button"
              onClick={handleDownloadCard}
              disabled={downloadingCard}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white/10 hover:bg-white/18 border border-white/15 text-[12px] font-medium transition disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5 text-[#FFB56B]" />
              <span>{downloadingCard ? "Rendering PNG…" : "Download X Unlock Card"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
