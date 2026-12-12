"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  ShieldCheck,
  Sparkles,
  AlertCircle,
  Coins,
  FileCode2,
} from "lucide-react";
import {
  cleanRuneName,
  formatBlockCountdown,
  formatSpacedRune,
  isRuneUnlockedAt,
  isValidRuneName,
  parseSpacedRune,
  unlockHeight,
} from "@/lib/runes/ord-math";
import { encodeRunestone, LaunchMode } from "@/lib/runes/runestone";
import { calculateEtchCost } from "@/lib/runes/fees";
import { gradeRuneRarity } from "@/lib/runes/rarity";
import {
  prepareTaprootEtchBundle,
  PreparedEtchPsbtBundle,
} from "@/lib/runes/taproot-psbt";
import { requestWalletPsbtSignature } from "@/lib/bitcoin/wallet";
import { useBitcoinStatus } from "@/lib/hooks/useBitcoinStatus";
import { useEtchPad } from "@/components/providers/Providers";
import { DotSpacerEditor } from "@/components/app/DotSpacerEditor";
import { RunestonePreview } from "@/components/app/RunestonePreview";
import { AntiFrontRunTimeline } from "@/components/app/AntiFrontRunTimeline";
import { UnlockCardButton } from "@/components/app/UnlockCardButton";

const PRESET_SYMBOLS = ["Ø", "⚡", "◈", "₿", "✦", "❖"];

function StudioPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { wallet, setWalletModalOpen, network, ownerId } = useEtchPad();
  const { data: btcStatus } = useBitcoinStatus();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [rawName, setRawName] = useState("ZERO");
  const [spacersMask, setSpacersMask] = useState<number>(0b111); // Z•E•R•O
  const [symbol, setSymbol] = useState("Ø");
  const [divisibility, setDivisibility] = useState(2);
  const [launchMode, setLaunchMode] = useState<LaunchMode>("premine");
  const [premineTokens, setPremineTokens] = useState("21000000");
  const [mintAmountTokens, setMintAmountTokens] = useState("1000");
  const [mintCap, setMintCap] = useState("21000");
  const [heightOffsetEnd, setHeightOffsetEnd] = useState("1440");

  const [feeTier, setFeeTier] = useState<"economy" | "standard" | "sniper">("sniper");
  const [maxRbfSatVb, setMaxRbfSatVb] = useState<number>(25);
  const [holderDiscount, setHolderDiscount] = useState<boolean>(false);

  const [hiroTaken, setHiroTaken] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [psbtBundle, setPsbtBundle] = useState<PreparedEtchPsbtBundle | null>(null);
  const [signedPsbtResult, setSignedPsbtResult] = useState<string | null>(null);
  const [queuedOrderId, setQueuedOrderId] = useState<string | null>(null);

  // Hydrate from ?name= query parameter
  useEffect(() => {
    const paramName = searchParams.get("name");
    if (paramName && isValidRuneName(paramName)) {
      const parsed = parseSpacedRune(paramName);
      setRawName(parsed.cleanName);
      setSpacersMask(
        parsed.spacersMask > 0
          ? parsed.spacersMask
          : parsed.cleanName.length <= 5 && parsed.cleanName.length > 1
            ? (1 << (parsed.cleanName.length - 1)) - 1
            : 0
      );
    }
  }, [searchParams]);

  const clean = cleanRuneName(rawName);
  const nameValid = isValidRuneName(clean);

  // Check Hiro existence for chosen name
  useEffect(() => {
    if (!nameValid) {
      setHiroTaken(false);
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/runes/check/${encodeURIComponent(clean)}`);
        if (!res.ok) return;
        const json = (await res.json()) as { hiroStatus?: string };
        if (!cancelled) {
          setHiroTaken(json.hiroStatus === "TAKEN");
        }
      } catch {
        // ignore
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [clean, nameValid]);

  const activeSatVb = useMemo(() => {
    if (!btcStatus) return feeTier === "sniper" ? 5 : feeTier === "standard" ? 2 : 1.2;
    return btcStatus.fees[feeTier];
  }, [btcStatus, feeTier]);

  const studioState = useMemo(() => {
    if (!nameValid) return null;
    const targetBlock = unlockHeight(clean);
    const rarity = gradeRuneRarity(clean);
    const tip = btcStatus?.height ?? null;
    const unlockedNow = tip !== null ? isRuneUnlockedAt(clean, tip) : false;
    const countdown = tip !== null ? formatBlockCountdown(targetBlock, tip) : null;

    const safePremine = /^\d+$/.test(premineTokens) ? BigInt(premineTokens) : 0n;
    const safeMintAmt = /^\d+$/.test(mintAmountTokens) ? BigInt(mintAmountTokens) : 0n;
    const safeMintCap = /^\d+$/.test(mintCap) ? BigInt(mintCap) : 0n;
    const safeOffset = /^\d+$/.test(heightOffsetEnd) ? BigInt(heightOffsetEnd) : 0n;

    const encoded = encodeRunestone({
      spacedName: clean,
      spacersMask,
      symbol: symbol || "¤",
      divisibility,
      mode: launchMode,
      premineTokens: safePremine,
      mintAmountTokens: safeMintAmt,
      mintCap: safeMintCap,
      heightOffsetEnd: safeOffset,
      pointer: 1,
    });

    const cost = calculateEtchCost({
      feeRateSatVb: activeSatVb,
      btcUsd: btcStatus?.btcUsd ?? 95_000,
      runestoneScriptLength: encoded.scriptBytes.length,
      holderDiscount,
    });

    return {
      targetBlock,
      rarity,
      tip,
      unlockedNow,
      countdown,
      encoded,
      cost,
    };
  }, [
    nameValid,
    clean,
    spacersMask,
    symbol,
    divisibility,
    launchMode,
    premineTokens,
    mintAmountTokens,
    mintCap,
    heightOffsetEnd,
    activeSatVb,
    btcStatus,
    holderDiscount,
  ]);

  const recipientAddr =
    wallet?.ordinalsAddress ||
    (network === "mainnet"
      ? "bc1p0000preview0taproot0recipient0address0000000"
      : "tb1p0000preview0taproot0recipient0address0000000");

  const handlePreparePsbt = async () => {
    if (!studioState) return;
    setActionError(null);
    setSignedPsbtResult(null);
    try {
      const bundle = prepareTaprootEtchBundle({
        network,
        runestone: studioState.encoded,
        recipientAddress: recipientAddr,
        unlockBlock: studioState.targetBlock,
        revealMinerFeeSats: studioState.cost.revealMinerFeeSats,
        platformFeeSats: studioState.cost.platformFeeSats,
        platformFeeAddress: process.env.NEXT_PUBLIC_PLATFORM_FEE_ADDRESS || undefined,
        signerXOnlyPubkeyHex: wallet?.publicKeyHex,
      });
      setPsbtBundle(bundle);

      if (wallet && !wallet.isPreview) {
        const signed = await requestWalletPsbtSignature({
          wallet,
          psbtHex: bundle.revealPsbtHex,
          psbtBase64: bundle.revealPsbtBase64,
        });
        setSignedPsbtResult(signed.signedPsbt);
      }
    } catch (err) {
      setActionError((err as Error).message);
    }
  };

  const handleQueueAutoEtch = async () => {
    if (!studioState) return;
    setSubmitting(true);
    setActionError(null);
    try {
      const res = await fetch("/api/queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerId,
          walletAddress: recipientAddr,
          network,
          spacedName: formatSpacedRune(clean, spacersMask),
          spacersMask,
          symbol: symbol || "Ø",
          divisibility,
          launchMode,
          premineTokens: premineTokens || "0",
          mintAmountTokens: launchMode === "open_mint" ? mintAmountTokens || "0" : "0",
          mintCap: launchMode === "open_mint" ? mintCap || "0" : "0",
          heightOffsetEnd: launchMode === "open_mint" ? heightOffsetEnd || "0" : "0",
          feeTier,
          targetSatVb: activeSatVb,
          maxRbfSatVb: Math.max(activeSatVb, maxRbfSatVb),
          holderDiscount,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to arm queue order");
      }
      setQueuedOrderId(json.order.id);
      await queryClient.invalidateQueries({ queryKey: ["queue-orders"] });
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-widest text-[#FF4A1C] font-semibold">
            TAPROOT COMMIT-REVEAL LAUNCHPAD
          </div>
          <h1 className="mt-1 text-[24px] sm:text-[32px] font-bold tracking-[-0.025em]">
            Launch &amp; Auto-Etch Queue Studio
          </h1>
        </div>

        {studioState && (
          <UnlockCardButton
            payload={{
              cleanName: clean,
              formattedName: studioState.encoded.formattedName,
              unlockBlock: studioState.targetBlock,
              currentHeight: studioState.tip ?? studioState.targetBlock,
              status: hiroTaken
                ? "TAKEN"
                : studioState.unlockedNow
                  ? "UNLOCKED"
                  : "LOCKED",
              grade: studioState.rarity.grade,
              countdownLabel: studioState.countdown
                ? studioState.countdown.blocksRemaining > 0
                  ? `${studioState.countdown.blocksRemaining.toLocaleString()} blks (${studioState.countdown.shortLabel})`
                  : "Unlocked now"
                : `#${studioState.targetBlock.toLocaleString()}`,
              estimatedDateLabel: "Mainnet schedule",
              etchCostUsd: studioState.cost.totalUsd,
              etchCostSats: studioState.cost.totalSats,
              feeRateSatVb: activeSatVb,
            }}
          />
        )}
      </div>

      {/* 3-Step Progressive Flow Indicator with 2px Fiery Orange Step Bar */}
      <div className="rounded-[16px] ep-app-surface border overflow-hidden">
        <div className="grid grid-cols-3 divide-x divide-[var(--ep-border)] font-mono text-[12px]">
          {[
            { s: 1 as const, label: "1. Configure Rune" },
            { s: 2 as const, label: "2. Review Runestone & Shield" },
            { s: 3 as const, label: "3. Sign / Arm Order" },
          ].map((item) => (
            <button
              key={item.s}
              type="button"
              onClick={() => nameValid && setStep(item.s)}
              className={`py-3.5 px-3 text-center font-semibold transition ${
                step === item.s
                  ? "text-[#FF4A1C] ep-app-track"
                  : step > item.s
                    ? "text-[var(--ep-ink)]"
                    : "text-[var(--ep-muted)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="h-[2px] w-full ep-app-track">
          <div
            className="h-full bg-gradient-to-r from-[#FF3819] via-[#F7641A] to-[#FFB56B] transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
      </div>

      {/* Main 2-Column Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Progressive Step Configuration */}
        <div className="lg:col-span-7 space-y-5">
          {/* STEP 1: Configure Rune */}
          {step === 1 && (
            <div className="rounded-[16px] ep-app-surface border p-5 sm:p-6 space-y-5">
              {/* Target Rune Name */}
              <div>
                <label className="block text-[13px] font-semibold mb-1.5">
                  Rune Ticker (1–28 A–Z Letters)
                </label>
                <input
                  type="text"
                  value={rawName}
                  onChange={(e) => {
                    const next = e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 28);
                    setRawName(next);
                    const maxMask = next.length > 1 ? (1 << Math.min(27, next.length - 1)) - 1 : 0;
                    setSpacersMask((prev) => prev & maxMask);
                    setQueuedOrderId(null);
                    setPsbtBundle(null);
                  }}
                  placeholder="ZERO"
                  className="w-full h-12 px-4 rounded-xl ep-app-track border font-mono text-[18px] font-bold tracking-[0.06em] focus:outline-none focus:border-[#FF4A1C]"
                />

                {studioState && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono text-[11.5px]">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FF4A1C]/15 text-[#FF4A1C] font-bold flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      GRADE {studioState.rarity.grade}
                    </span>
                    {hiroTaken ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/30">
                        ALREADY TAKEN ON HIRO
                      </span>
                    ) : studioState.unlockedNow ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#22C55E]/15 text-[#22C55E]">
                        UNLOCKED NOW (#{studioState.targetBlock.toLocaleString()})
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full ep-app-track border text-[var(--ep-secondary)]">
                        UNLOCKS AT #{studioState.targetBlock.toLocaleString()}{" "}
                        {studioState.countdown ? `(${studioState.countdown.shortLabel})` : ""}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Interactive Dot-Spacer Editor */}
              {nameValid && (
                <DotSpacerEditor
                  cleanName={clean}
                  spacersMask={spacersMask}
                  onChangeMask={setSpacersMask}
                />
              )}

              {/* 1-Char Symbol Picker + Divisibility */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-semibold mb-1.5">
                    1-Char Unicode Symbol
                  </label>
                  <div className="flex items-center gap-1.5">
                    {PRESET_SYMBOLS.map((sym) => (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => setSymbol(sym)}
                        className={`w-9 h-10 rounded-xl font-mono text-[16px] border transition ${
                          symbol === sym
                            ? "bg-[#FF4A1C] text-white border-[#FF4A1C]"
                            : "ep-app-track hover:border-[#FF4A1C]"
                        }`}
                      >
                        {sym}
                      </button>
                    ))}
                    <input
                      type="text"
                      value={symbol}
                      onChange={(e) => {
                        const chars = Array.from(e.target.value);
                        setSymbol(chars[chars.length - 1] ?? "");
                      }}
                      maxLength={2}
                      aria-label="Custom symbol"
                      className="w-11 h-10 text-center rounded-xl ep-app-track border font-mono text-[16px] focus:outline-none focus:border-[#FF4A1C]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[13px] font-semibold mb-1.5">
                    Divisibility (Decimals: {divisibility})
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={8}
                    value={divisibility}
                    onChange={(e) => setDivisibility(Number(e.target.value))}
                    className="w-full accent-[#FF4A1C] mt-2"
                  />
                  <div className="flex justify-between font-mono text-[10.5px] text-[var(--ep-muted)]">
                    <span>0 (Integer)</span>
                    <span>2 (Cents)</span>
                    <span>8 (Sats)</span>
                  </div>
                </div>
              </div>

              {/* Launch Mode Segmented Pill: 100% Premine vs Open Mint */}
              <div>
                <label className="block text-[13px] font-semibold mb-2">
                  Supply Distribution Mode
                </label>
                <div className="grid grid-cols-2 p-1 rounded-full ep-app-track border">
                  <button
                    type="button"
                    onClick={() => {
                      setLaunchMode("premine");
                      if (premineTokens === "0") setPremineTokens("21000000");
                    }}
                    className={`py-2 px-3 rounded-full text-[12.5px] font-semibold transition ${
                      launchMode === "premine"
                        ? "bg-[#FF4A1C] text-white"
                        : "text-[var(--ep-secondary)]"
                    }`}
                  >
                    100% Premine (Full Supply)
                  </button>
                  <button
                    type="button"
                    onClick={() => setLaunchMode("open_mint")}
                    className={`py-2 px-3 rounded-full text-[12.5px] font-semibold transition ${
                      launchMode === "open_mint"
                        ? "bg-[#FF4A1C] text-white"
                        : "text-[var(--ep-secondary)]"
                    }`}
                  >
                    Open Mint (Fair Launch)
                  </button>
                </div>

                {launchMode === "premine" ? (
                  <div className="mt-3">
                    <label className="block text-[12px] text-[var(--ep-secondary)] mb-1">
                      Total Premine Supply (Delivered 100% to your Taproot wallet)
                    </label>
                    <input
                      type="text"
                      value={premineTokens}
                      onChange={(e) => setPremineTokens(e.target.value.replace(/\D/g, ""))}
                      className="w-full h-10 px-3.5 rounded-xl ep-app-track border font-mono text-[14px]"
                    />
                  </div>
                ) : (
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11.5px] text-[var(--ep-secondary)] mb-1">
                        Tokens per Mint
                      </label>
                      <input
                        type="text"
                        value={mintAmountTokens}
                        onChange={(e) => setMintAmountTokens(e.target.value.replace(/\D/g, ""))}
                        className="w-full h-10 px-3 rounded-xl ep-app-track border font-mono text-[13.5px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] text-[var(--ep-secondary)] mb-1">
                        Max Mint Cap (# of Mints)
                      </label>
                      <input
                        type="text"
                        value={mintCap}
                        onChange={(e) => setMintCap(e.target.value.replace(/\D/g, ""))}
                        className="w-full h-10 px-3 rounded-xl ep-app-track border font-mono text-[13.5px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] text-[var(--ep-secondary)] mb-1">
                        Optional Creator Premine
                      </label>
                      <input
                        type="text"
                        value={premineTokens}
                        onChange={(e) => setPremineTokens(e.target.value.replace(/\D/g, ""))}
                        className="w-full h-10 px-3 rounded-xl ep-app-track border font-mono text-[13.5px]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] text-[var(--ep-secondary)] mb-1">
                        Optional Block Window (OffsetEnd)
                      </label>
                      <input
                        type="text"
                        value={heightOffsetEnd}
                        onChange={(e) => setHeightOffsetEnd(e.target.value.replace(/\D/g, ""))}
                        className="w-full h-10 px-3 rounded-xl ep-app-track border font-mono text-[13.5px]"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[var(--ep-border)] flex justify-end">
                <button
                  type="button"
                  disabled={!nameValid}
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-[#FF4A1C] hover:bg-[#E63E12] text-white font-semibold text-[13.5px] transition disabled:opacity-50"
                >
                  <span>Continue to Runestone &amp; Shield</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Review Runestone & Fee Shield */}
          {step === 2 && studioState && (
            <div className="rounded-[16px] ep-app-surface border p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="text-[16px] font-semibold">
                  Mempool Fee Speed &amp; Anti-Front-Run Parameters
                </h2>
                <p className="text-[13px] text-[var(--ep-secondary)] mt-0.5">
                  Hydrated live from Mempool.space recommended Bitcoin fee tiers.
                </p>
              </div>

              {/* 3 Fee Tiers */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono">
                {(
                  [
                    {
                      id: "economy" as const,
                      title: "Economy",
                      rate: btcStatus?.fees.economy ?? 1.2,
                      desc: "Low urgency",
                    },
                    {
                      id: "standard" as const,
                      title: "Standard",
                      rate: btcStatus?.fees.standard ?? 2.0,
                      desc: "Next 1–2 blocks",
                    },
                    {
                      id: "sniper" as const,
                      title: "Sniper + RBF",
                      rate: btcStatus?.fees.sniper ?? 5.0,
                      desc: "Exact block priority",
                    },
                  ] as const
                ).map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setFeeTier(tier.id)}
                    className={`p-3.5 rounded-xl border text-left transition ${
                      feeTier === tier.id
                        ? "border-[#FF4A1C] bg-[#FF4A1C]/10"
                        : "ep-app-track hover:border-[#FF4A1C]/50"
                    }`}
                  >
                    <div className="text-[12px] font-bold">{tier.title}</div>
                    <div className="mt-1 text-[16px] font-bold text-[#FF4A1C]">
                      {tier.rate} sat/vB
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--ep-muted)]">{tier.desc}</div>
                  </button>
                ))}
              </div>

              {/* RBF Max Fee Cap */}
              {feeTier === "sniper" && (
                <div className="p-4 rounded-xl ep-app-track border">
                  <div className="flex items-center justify-between font-mono text-[12px] mb-1.5">
                    <span className="font-semibold">Automated RBF Max Fee Ceiling</span>
                    <span className="text-[#FF4A1C] font-bold">{maxRbfSatVb} sat/vB cap</span>
                  </div>
                  <input
                    type="range"
                    min={Math.ceil(activeSatVb)}
                    max={150}
                    value={Math.max(Math.ceil(activeSatVb), maxRbfSatVb)}
                    onChange={(e) => setMaxRbfSatVb(Number(e.target.value))}
                    className="w-full accent-[#FF4A1C]"
                  />
                  <p className="mt-1 text-[11.5px] text-[var(--ep-secondary)]">
                    Worker monitors mempool contention at Block U-1 and bumps Reveal fee if rival
                    transactions surge, strictly capped at {maxRbfSatVb} sat/vB.
                  </p>
                </div>
              )}

              {/* $ETCHPAD Holder 0% Platform Fee Toggle */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-[#FF4A1C]/12 to-transparent border border-[#FF4A1C]/35 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5 font-mono text-[12px] font-bold text-[#FF4A1C]">
                    <Coins className="w-3.5 h-3.5" />
                    <span>$ETCHPAD Holder Discount (Preview / Verification)</span>
                  </div>
                  <p className="mt-0.5 text-[12px] text-[var(--ep-secondary)]">
                    Waives the 1,500 sat platform fee (0% fee) when holding $ETCHPAD in connected
                    Taproot wallet.
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={holderDiscount}
                  onClick={() => setHolderDiscount((v) => !v)}
                  className={`w-12 h-7 rounded-full p-1 transition shrink-0 ${
                    holderDiscount ? "bg-[#FF4A1C]" : "ep-app-track border"
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                      holderDiscount ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              <div className="pt-3 border-t border-[var(--ep-border)] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full ep-app-track border text-[13px] font-medium"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-[#FF4A1C] hover:bg-[#E63E12] text-white font-semibold text-[13.5px] transition"
                >
                  <span>Proceed to Sign / Arm</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Sign / Arm Order */}
          {step === 3 && studioState && (
            <div className="rounded-[16px] ep-app-surface border p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--ep-border)]">
                <div>
                  <h2 className="text-[17px] font-bold font-mono">
                    {studioState.encoded.formattedName} · {symbol}
                  </h2>
                  <p className="text-[12.5px] text-[var(--ep-secondary)]">
                    Target Unlock #{studioState.targetBlock.toLocaleString()} · Network:{" "}
                    <span className="font-mono uppercase font-semibold">{network}</span>
                  </p>
                </div>

                {!wallet && (
                  <button
                    type="button"
                    onClick={() => setWalletModalOpen(true)}
                    className="h-9 px-4 rounded-full ep-app-track border hover:border-[#FF4A1C] text-[12px] font-semibold"
                  >
                    Connect Xverse / UniSat
                  </button>
                )}
              </div>

              {hiroTaken && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 text-[12.5px] text-amber-300 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Hiro Runes API reports <strong>{clean}</strong> is already etched on Bitcoin
                    Mainnet. Choose an unetched ticker or test in Signet Dry-Run mode.
                  </span>
                </div>
              )}

              {actionError && (
                <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/35 text-[12.5px] text-red-400 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{actionError}</span>
                </div>
              )}

              {/* Success Queue Banner */}
              {queuedOrderId && (
                <div className="p-4 rounded-xl bg-[#22C55E]/12 border border-[#22C55E]/40 space-y-2">
                  <div className="flex items-center gap-2 font-mono text-[13px] font-bold text-[#22C55E]">
                    <Check className="w-4 h-4" />
                    <span>
                      Armed in Sniper Queue ({queuedOrderId}) for Block #
                      {studioState.targetBlock.toLocaleString()}!
                    </span>
                  </div>
                  <p className="text-[12.5px] text-[var(--ep-secondary)]">
                    Pre-Commit scheduled for Block #
                    {(studioState.targetBlock - 12).toLocaleString()} (U-12). Track live
                    confirmation progress in My Queue.
                  </p>
                  <Link
                    href="/app/queue"
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#22C55E] text-[#0B0A0C] font-semibold text-[12.5px]"
                  >
                    View in My Queue <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}

              {/* Prepared Taproot PSBT Inspector */}
              {psbtBundle && (
                <div className="p-4 rounded-xl ep-app-track border space-y-2.5 font-mono text-[11.5px]">
                  <div className="flex items-center justify-between text-[#FF4A1C] font-bold">
                    <span className="flex items-center gap-1.5">
                      <FileCode2 className="w-4 h-4" />
                      TAPROOT COMMIT + REVEAL PSBT ({psbtBundle.network.toUpperCase()})
                    </span>
                    <span>nLockTime #{psbtBundle.revealLockTime.toLocaleString()}</span>
                  </div>
                  <div>
                    <div className="text-[var(--ep-muted)]">Hidden Commit P2TR Address:</div>
                    <div className="break-all font-semibold">{psbtBundle.commitAddress}</div>
                  </div>
                  <div>
                    <div className="text-[var(--ep-muted)]">
                      Required Commit UTXO Value: {psbtBundle.commitOutputValueSats.toLocaleString()}{" "}
                      sats
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--ep-muted)]">Reveal BIP-174 PSBT (Base64):</div>
                    <div className="p-2 rounded bg-black/25 break-all max-h-24 overflow-y-auto text-[10.5px]">
                      {psbtBundle.revealPsbtBase64}
                    </div>
                  </div>
                  <div className="text-[11px] text-[var(--ep-secondary)]">{psbtBundle.note}</div>
                  {signedPsbtResult && (
                    <div className="p-2.5 rounded bg-[#22C55E]/15 border border-[#22C55E]/35 text-[#22C55E]">
                      ✓ Wallet returned signed PSBT payload ({signedPsbtResult.slice(0, 36)}…)
                    </div>
                  )}
                </div>
              )}

              {/* Execution Buttons */}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full ep-app-track border text-[13px] font-medium"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handlePreparePsbt}
                    className="inline-flex items-center gap-2 h-11 px-5 rounded-full ep-app-track border hover:border-[#FF4A1C] font-semibold text-[13px] transition"
                  >
                    <FileCode2 className="w-4 h-4 text-[#FF4A1C]" />
                    <span>
                      {studioState.unlockedNow && wallet && !wallet.isPreview
                        ? "Build & Sign Taproot PSBT"
                        : "Inspect Taproot PSBT"}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={submitting || (hiroTaken && network === "mainnet")}
                    onClick={handleQueueAutoEtch}
                    className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-[#FF4A1C] hover:bg-[#E63E12] text-white font-semibold text-[13.5px] transition disabled:opacity-50 shadow-[0_0_24px_rgba(255,74,28,0.3)]"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {submitting
                        ? "Persisting Order…"
                        : studioState.unlockedNow
                          ? "Save Launch Order"
                          : `Arm Sniper for #${studioState.targetBlock.toLocaleString()}`}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Anti-Front-Run Timeline */}
          {studioState && (
            <AntiFrontRunTimeline
              unlockBlock={studioState.targetBlock}
              recipientAddress={recipientAddr}
              isUnlockedNow={studioState.unlockedNow}
            />
          )}
        </div>

        {/* Right 5 Columns: Live LEB128 Runestone OP_RETURN Payload Builder */}
        <div className="lg:col-span-5">
          {studioState ? (
            <RunestonePreview encoded={studioState.encoded} cost={studioState.cost} />
          ) : (
            <div className="p-6 rounded-[16px] ep-app-surface border text-center text-[13.5px] text-[var(--ep-muted)]">
              Enter a valid A–Z Rune name to compile its live LEB128 Runestone OP_RETURN script.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function StudioPage() {
  return (
    <Suspense fallback={<div className="p-8 font-mono text-sm">Loading Launch Studio…</div>}>
      <StudioPageContent />
    </Suspense>
  );
}
