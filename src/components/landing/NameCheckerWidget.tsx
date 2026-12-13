"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Download,
  ExternalLink,
  Sparkles,
  ShieldCheck,
  Clock,
  CheckCircle2,
} from "lucide-react";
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
import { gradeRuneRarity, RarityAssessment } from "@/lib/runes/rarity";
import { calculateEtchCost } from "@/lib/runes/fees";
import {
  convertEtchCostToSol,
  isSolanaMintAddress,
  isSolanaSearchInput,
} from "@/lib/solana/utils";
import { downloadUnlockCardPng } from "@/lib/canvas/unlock-card";
import { useBitcoinStatus } from "@/lib/hooks/useBitcoinStatus";
import { useSolanaPrice } from "@/lib/hooks/useSolanaPrice";
import { useEtchpadBalance } from "@/lib/hooks/useEtchpadBalance";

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

interface SolanaTokenMatchResponse {
  solanaToken: {
    mint: string;
    symbol: string;
    displayTicker: string;
    name: string;
    logoUrl: string | null;
    marketCapUsd: number | null;
    priceUsd: number | null;
    dexUrl: string;
    cleanRune: string;
  };
  runeMatch: {
    cleanName: string;
    formattedName: string;
    length: number;
    isFourLetter: boolean;
    unlockBlock: number;
    preCommitBlock: number;
    tipHeight: number | null;
    resolvedState: "TAKEN" | "UNLOCKED_NOW" | "LOCKED" | "UNKNOWN";
    hiroStatus: "TAKEN" | "AVAILABLE_OR_LOCKED" | "UNKNOWN";
    rarity: RarityAssessment;
    countdown: {
      blocksRemaining: number;
      shortLabel: string;
    } | null;
    estimatedUnlockIso: string | null;
    btcCost: {
      totalSats: number;
      totalUsd: number;
    } | null;
    solCost: {
      totalSol: number;
      totalUsd: number;
    } | null;
  };
}

interface NameCheckerWidgetProps {
  variant?: "hero" | "app";
  initialName?: string;
}

const QUICK_PICKS = ["$BONK", "$PNUT", "$GOAT", "$PUMP", "$PEPE", "Z•E•R•O"];

function formatMarketCap(mc: number | null): string | null {
  if (mc === null || !Number.isFinite(mc) || mc <= 0) return null;
  if (mc >= 1_000_000_000) return `$${(mc / 1_000_000_000).toFixed(2)}B MC`;
  if (mc >= 1_000_000) return `$${(mc / 1_000_000).toFixed(1)}M MC`;
  if (mc >= 1_000) return `$${(mc / 1_000).toFixed(1)}K MC`;
  return `$${mc.toFixed(0)} MC`;
}

export function NameCheckerWidget({
  variant = "hero",
  initialName = "",
}: NameCheckerWidgetProps) {
  const [rawInput, setRawInput] = useState(initialName);
  const [activeQuery, setActiveQuery] = useState(initialName);
  const [hiroData, setHiroData] = useState<HiroApiCheckResponse | null>(null);
  const [checkingHiro, setCheckingHiro] = useState(false);

  const [solanaMatch, setSolanaMatch] = useState<SolanaTokenMatchResponse | null>(null);
  const [solanaLoading, setSolanaLoading] = useState(false);
  const [solanaError, setSolanaError] = useState<string | null>(null);

  const [downloadingCard, setDownloadingCard] = useState(false);

  const { data: btcStatus } = useBitcoinStatus();
  const { data: solPrice } = useSolanaPrice();
  const { isHolder } = useEtchpadBalance();

  const targetInput = (rawInput.trim() || activeQuery.trim());
  const isSolMode = isSolanaSearchInput(targetInput);

  // Preserve exact Base58 case when user pastes a Solana CA; uppercase only plain Rune tickers
  const handleInputChange = (val: string) => {
    const trimmed = val.trim();
    if (isSolanaMintAddress(trimmed) || (trimmed.length > 14 && /[a-z0-9]/.test(trimmed))) {
      setRawInput(trimmed.slice(0, 48));
      return;
    }
    if (trimmed.startsWith("$")) {
      setRawInput("$" + trimmed.slice(1).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 14));
      return;
    }
    setRawInput(
      val
        .toUpperCase()
        .replace(/[^A-Z0-9$•·.\s]/g, "")
        .slice(0, 48)
    );
  };

  // Mode A: Direct client-side Bitcoin Rune computation
  const computedRune = useMemo(() => {
    if (!targetInput || isSolMode) return null;
    if (targetInput.length > 28 && !targetInput.includes("•")) {
      return {
        valid: false as const,
        error: "Paste a valid 32–44 char Solana CA or type 1–28 letters (A–Z) for a Bitcoin Rune.",
      };
    }
    const cleaned = cleanRuneName(targetInput);
    if (!cleaned) return null;
    if (!isValidRuneName(targetInput)) {
      return {
        valid: false as const,
        error: "Enter 1–28 letters (A–Z) or paste a Solana Mint CA (32–44 chars).",
      };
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
              holderDiscount: isHolder,
            })
          : null;

      const solQuote =
        cost && solPrice
          ? convertEtchCostToSol({
              totalSats: cost.totalSats,
              btcUsd: solPrice.btcUsd,
              solUsd: solPrice.solUsd,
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
        solQuote,
      };
    } catch (e) {
      return { valid: false as const, error: (e as Error).message };
    }
  }, [targetInput, isSolMode, btcStatus, solPrice, isHolder]);

  // Mode B: Solana CA or $TICKER -> DexScreener + ord-math + Hiro API
  useEffect(() => {
    if (!targetInput || !isSolMode) {
      setSolanaMatch(null);
      setSolanaError(null);
      setSolanaLoading(false);
      return;
    }

    let cancelled = false;
    setSolanaLoading(true);
    setSolanaError(null);

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/solana/token/${encodeURIComponent(targetInput)}`);
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || "Could not resolve Solana token");
        }
        if (!cancelled) {
          setSolanaMatch(json as SolanaTokenMatchResponse);
        }
      } catch (err) {
        if (!cancelled) {
          setSolanaMatch(null);
          setSolanaError((err as Error).message);
        }
      } finally {
        if (!cancelled) {
          setSolanaLoading(false);
        }
      }
    }, 260);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [targetInput, isSolMode]);

  // Debounced Hiro check for Mode A
  useEffect(() => {
    if (!computedRune || !computedRune.valid) {
      setHiroData(null);
      return;
    }

    const clean = computedRune.parsed.cleanName;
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
  }, [computedRune?.valid ? computedRune.parsed.cleanName : ""]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawInput.trim()) {
      setRawInput("$PNUT");
      setActiveQuery("$PNUT");
    } else {
      setActiveQuery(rawInput.trim());
    }
  };

  // Unified presentation model for either Direct Rune OR Solana->Bitcoin Match
  const activeCard = useMemo(() => {
    if (isSolMode && solanaMatch) {
      const m = solanaMatch.runeMatch;
      const tip = btcStatus?.height ?? m.tipHeight;
      const cd = tip !== null ? formatBlockCountdown(m.unlockBlock, tip) : m.countdown;
      const estDate = tip !== null ? estimateUnlockDate(m.unlockBlock, tip) : null;
      const cost =
        btcStatus !== null && btcStatus !== undefined
          ? calculateEtchCost({
              feeRateSatVb: btcStatus.fees.standard,
              btcUsd: btcStatus.btcUsd,
              holderDiscount: isHolder,
            })
          : m.btcCost;
      const solQuote =
        cost && solPrice
          ? convertEtchCostToSol({
              totalSats: cost.totalSats,
              btcUsd: solPrice.btcUsd,
              solUsd: solPrice.solUsd,
            })
          : m.solCost;

      const badge =
        m.hiroStatus === "TAKEN"
          ? ("TAKEN" as const)
          : m.resolvedState === "UNLOCKED_NOW"
            ? ("UNLOCKED" as const)
            : m.resolvedState === "UNKNOWN"
              ? ("UNLOCKED_UNVERIFIED" as const)
              : ("LOCKED" as const);

      return {
        cleanName: m.cleanName,
        formattedName: m.formattedName,
        unlockBlock: m.unlockBlock,
        preCommitBlock: m.preCommitBlock,
        tip,
        rarity: m.rarity,
        countdown: cd,
        estDate,
        costUsd: cost?.totalUsd ?? null,
        costSats: cost?.totalSats ?? null,
        costSol: solQuote?.totalSol ?? null,
        badge,
        solanaToken: solanaMatch.solanaToken,
      };
    }

    if (computedRune && computedRune.valid) {
      let badge: "TAKEN" | "UNLOCKED" | "UNLOCKED_UNVERIFIED" | "CHECKING" | "LOCKED" = "LOCKED";
      if (hiroData?.hiroStatus === "TAKEN") badge = "TAKEN";
      else if (computedRune.unlockedByMath === false) badge = "LOCKED";
      else if (computedRune.unlockedByMath === true) {
        if (hiroData?.hiroStatus === "AVAILABLE_OR_LOCKED") badge = "UNLOCKED";
        else if (checkingHiro) badge = "CHECKING";
        else badge = "UNLOCKED_UNVERIFIED";
      }

      return {
        cleanName: computedRune.parsed.cleanName,
        formattedName: computedRune.parsed.formatted,
        unlockBlock: computedRune.block,
        preCommitBlock: computedRune.preCommitBlock,
        tip: computedRune.tip,
        rarity: computedRune.rarity,
        countdown: computedRune.countdown,
        estDate: computedRune.estDate,
        costUsd: computedRune.cost?.totalUsd ?? null,
        costSats: computedRune.cost?.totalSats ?? null,
        costSol: computedRune.solQuote?.totalSol ?? null,
        badge,
        solanaToken: null,
      };
    }

    return null;
  }, [
    isSolMode,
    solanaMatch,
    computedRune,
    hiroData,
    checkingHiro,
    btcStatus,
    solPrice,
    isHolder,
  ]);

  const handleDownloadCard = async () => {
    if (!activeCard) return;
    setDownloadingCard(true);
    try {
      await downloadUnlockCardPng({
        cleanName: activeCard.cleanName,
        formattedName: activeCard.formattedName,
        unlockBlock: activeCard.unlockBlock,
        currentHeight: activeCard.tip ?? activeCard.unlockBlock,
        status:
          activeCard.badge === "TAKEN"
            ? "TAKEN"
            : activeCard.badge === "UNLOCKED"
              ? "UNLOCKED"
              : "LOCKED",
        grade: activeCard.rarity.grade,
        countdownLabel: activeCard.countdown
          ? activeCard.countdown.blocksRemaining > 0
            ? `${activeCard.countdown.blocksRemaining.toLocaleString()} blks (${activeCard.countdown.shortLabel})`
            : "Unlocked now"
          : `Block #${activeCard.unlockBlock.toLocaleString()}`,
        estimatedDateLabel: activeCard.estDate
          ? activeCard.estDate.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })
          : "Bitcoin schedule",
        etchCostUsd: activeCard.costUsd ?? 1.5,
        etchCostSats: activeCard.costSats ?? 1500,
        etchCostSol: activeCard.costSol,
        feeRateSatVb: btcStatus?.fees.standard ?? 1.8,
        solanaSourceTicker: activeCard.solanaToken?.displayTicker ?? null,
        goldEdition: isHolder,
      });
    } finally {
      setDownloadingCard(false);
    }
  };

  const isHero = variant === "hero";

  return (
    <div className={`w-full mx-auto ${isHero ? "max-w-[640px]" : "max-w-[700px]"}`}>
      {/* Dual-Mode Input Bar */}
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
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder="Paste Solana CA or 4-letter name (e.g. $PNUT, Z•E•R•O)"
          aria-label="Paste any Solana Mint CA or 4-letter Bitcoin Rune name"
          className={`flex-1 min-w-0 bg-transparent pl-4 sm:pl-5 pr-2 focus:outline-none ${
            isHero
              ? "py-2 sm:py-2.5 font-pixel text-[12.5px] sm:text-[14.5px] tracking-[0.02em] text-white placeholder:text-white/45"
              : "py-2.5 font-mono text-[13.5px] sm:text-[15.5px] tracking-[0.02em] text-[var(--ep-ink)] placeholder:text-[var(--ep-muted)]"
          }`}
        />

        <button
          type="submit"
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-full font-semibold tracking-[-0.01em] transition ${
            isHero
              ? "h-9 sm:h-10 px-4 sm:px-5 bg-white text-[#0B0A0C] hover:bg-white/92 font-pixel text-[11.5px] sm:text-[12.5px]"
              : "h-10 sm:h-11 px-4 sm:px-5 bg-[#FF4A1C] text-white hover:bg-[#E63E12] text-[13px] sm:text-[13.5px]"
          }`}
        >
          <span>Check &amp; Snipe</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </form>

      {/* Clickable Quick-Try Pills ($BONK, $PNUT, $GOAT, $PUMP, $PEPE, Z•E•R•O) */}
      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
        <span
          className={`text-[10.5px] mr-0.5 ${
            isHero ? "font-pixel text-white/80" : "font-mono text-[var(--ep-muted)]"
          }`}
        >
          Try:
        </span>
        {QUICK_PICKS.map((pick) => (
          <button
            key={pick}
            type="button"
            onClick={() => {
              setRawInput(pick);
              setActiveQuery(pick);
            }}
            className={`px-2.5 py-0.5 rounded-full text-[10.5px] sm:text-[11px] transition ${
              isHero
                ? "font-pixel bg-[#0B0A0C]/40 hover:bg-[#0B0A0C]/65 text-white border border-white/25"
                : "font-mono ep-app-track border text-[var(--ep-secondary)] hover:text-[var(--ep-ink)] hover:border-[#FF4A1C]"
            }`}
          >
            {pick}
          </button>
        ))}
      </div>

      {/* Loading State for Solana CA Lookup */}
      {isSolMode && solanaLoading && (
        <div className="mt-3 px-4 py-3 rounded-2xl bg-[#0B0A0C]/90 border border-white/20 text-left text-[12.5px] font-mono text-[#FFB56B] flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#FF4A1C] animate-ping" />
          <span>Resolving Solana token on DexScreener &amp; computing exact Bitcoin unlock block…</span>
        </div>
      )}

      {/* Error Banner */}
      {((computedRune && !computedRune.valid) || (isSolMode && solanaError)) && (
        <div className="mt-3 px-4 py-2.5 rounded-2xl bg-[#0B0A0C]/90 border border-[#FF521B]/50 text-left text-[12.5px] font-mono text-[#FFB56B]">
          {isSolMode ? solanaError : computedRune && !computedRune.valid ? computedRune.error : ""}
        </div>
      )}

      {/* Live Inline Result Card */}
      {activeCard && (
        <div
          className={`mt-3.5 rounded-[16px] p-4 sm:p-5 text-left transition-all ${
            isHero
              ? "bg-[#0B0A0C]/94 backdrop-blur-2xl border border-white/20 text-white shadow-[0_24px_60px_rgba(0,0,0,0.48)]"
              : "ep-app-surface border shadow-md"
          }`}
        >
          {/* Sleek "Solana -> Bitcoin Match" Header when resolved from Solana CA / $TICKER */}
          {activeCard.solanaToken && (
            <div className="mb-3.5 pb-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                {activeCard.solanaToken.logoUrl ? (
                  <img
                    src={activeCard.solanaToken.logoUrl}
                    alt={activeCard.solanaToken.symbol}
                    className="w-7 h-7 rounded-full object-cover ring-1 ring-white/20 shrink-0"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-[#FF4A1C]/20 border border-[#FF4A1C]/40 flex items-center justify-center font-mono text-[12px] font-bold text-[#FFB56B] shrink-0">
                    ◎
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#FFB56B] font-semibold">
                    <span>SOLANA → BITCOIN RUNE MATCH</span>
                    {formatMarketCap(activeCard.solanaToken.marketCapUsd) && (
                      <span className="px-1.5 py-0.2 rounded bg-white/10 text-white">
                        {formatMarketCap(activeCard.solanaToken.marketCapUsd)}
                      </span>
                    )}
                  </div>
                  <div className="text-[12.5px] font-semibold truncate">
                    {activeCard.solanaToken.name}{" "}
                    <span className="font-mono text-[#A19B99]">
                      ({activeCard.solanaToken.displayTicker})
                    </span>
                  </div>
                </div>
              </div>

              <a
                href={activeCard.solanaToken.dexUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[11px] text-[#A19B99] hover:text-white transition"
              >
                <span>DexScreener</span>
                <ArrowUpRight className="w-3 h-3" />
              </a>
            </div>
          )}

          {/* Top Row: Bitcoin Rune Name + Grade + Availability Pill */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-[20px] sm:text-[24px] font-bold tracking-[0.04em]">
                {activeCard.formattedName}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono text-[11px] font-semibold border ${
                  activeCard.rarity.grade === "S"
                    ? "bg-[#FF4A1C]/20 text-[#FFB56B] border-[#FF4A1C]/45"
                    : activeCard.rarity.grade === "A"
                      ? "bg-amber-500/15 text-amber-300 border-amber-400/30"
                      : "bg-white/10 text-zinc-200 border-white/15"
                }`}
              >
                <Sparkles className="w-3 h-3" />
                GRADE {activeCard.rarity.grade}
              </span>
            </div>

            {activeCard.badge === "TAKEN" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-zinc-800 border border-zinc-600 font-mono text-[11.5px] font-semibold text-zinc-300">
                <span className="w-1.5 h-1.5 rounded-full bg-[#71717A]" />
                TAKEN ON BITCOIN
              </span>
            )}
            {activeCard.badge === "UNLOCKED" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/40 font-mono text-[11.5px] font-semibold text-[#22C55E]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                UNLOCKED NOW
              </span>
            )}
            {activeCard.badge === "UNLOCKED_UNVERIFIED" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 font-mono text-[11.5px] font-semibold text-amber-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                UNLOCKED AT #{activeCard.unlockBlock.toLocaleString()}
              </span>
            )}
            {activeCard.badge === "CHECKING" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 font-mono text-[11.5px] text-zinc-300">
                Checking Hiro…
              </span>
            )}
            {activeCard.badge === "LOCKED" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF521B]/18 border border-[#FF521B]/45 font-mono text-[11.5px] font-semibold text-[#FFB56B]">
                <Clock className="w-3.5 h-3.5 text-[#FF521B]" />
                LOCKED UNTIL #{activeCard.unlockBlock.toLocaleString()}
              </span>
            )}
          </div>

          {/* 4-Col Telemetry Grid (Including SOL + USD/sats Etch Cost!) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3.5 font-mono">
            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-[#A19B99]">
                Bitcoin Unlock
              </div>
              <div className="mt-0.5 text-[14px] sm:text-[15px] font-semibold">
                #{activeCard.unlockBlock.toLocaleString()}
              </div>
            </div>

            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-[#A19B99]">
                Countdown
              </div>
              <div className="mt-0.5 text-[14px] sm:text-[15px] font-semibold">
                {activeCard.countdown
                  ? activeCard.countdown.blocksRemaining > 0
                    ? `${activeCard.countdown.shortLabel} (${activeCard.countdown.blocksRemaining.toLocaleString()} blks)`
                    : "Live now"
                  : "Syncing…"}
              </div>
            </div>

            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-[#A19B99]">
                Expected Date
              </div>
              <div className="mt-0.5 text-[13.5px] sm:text-[14px] font-semibold">
                {activeCard.estDate
                  ? activeCard.estDate.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : `${activeCard.cleanName.length}L Window`}
              </div>
            </div>

            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-[#A19B99]">
                SOL / BTC Cost
              </div>
              <div className="mt-0.5 text-[13.5px] sm:text-[14.5px] font-semibold text-[#22C55E]">
                {activeCard.costSol !== null && activeCard.costUsd !== null ? (
                  <>
                    ~{activeCard.costSol} SOL{" "}
                    <span className="text-[11.5px] text-[#A19B99]">
                      (${activeCard.costUsd.toFixed(2)})
                    </span>
                  </>
                ) : activeCard.costUsd !== null ? (
                  `~$${activeCard.costUsd.toFixed(2)}`
                ) : (
                  "Syncing…"
                )}
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2.5">
            {activeCard.badge === "TAKEN" ? (
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`https://magiceden.io/runes/${activeCard.cleanName}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-[12px] font-mono transition"
                >
                  Magic Eden <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={`https://unisat.io/runes/market?tick=${activeCard.cleanName}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-[12px] font-mono transition"
                >
                  UniSat <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href={`https://ordiscan.com/rune/${activeCard.cleanName}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-[12px] font-mono transition"
                >
                  Ordiscan <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ) : (
              <Link
                href={`/app/studio?name=${encodeURIComponent(
                  activeCard.formattedName
                )}&pay=sol${
                  activeCard.solanaToken?.mint
                    ? `&solMint=${encodeURIComponent(activeCard.solanaToken.mint)}`
                    : ""
                }`}
                className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-[#FF4A1C] hover:bg-[#E63E12] text-white text-[12.5px] font-semibold transition"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Queue Auto-Etch in SOL</span>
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
              <span>
                {downloadingCard
                  ? "Rendering PNG…"
                  : activeCard.solanaToken
                    ? "Download Viral X Card ↗"
                    : "Download X Unlock Card"}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
