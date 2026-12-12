"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
  const queryClient = useQueryClient();
  const { wallet, setWalletModalOpen, network, ownerId } = useEtchPad();
  const { data: btcStatus } = useBitcoinStatus();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [rawName, setRawName] = useState("ZERO");
  const [spacersMask, setSpacersMask] = useState<number>(0b111);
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
        throw new Error(json.error || "Failed to save reservation");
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
            CREATE OR RESERVE YOUR BITCOIN TOKEN
          </div>
          <h1 className="mt-1 text-[24px] sm:text-[32px] font-bold tracking-[-0.025em]">
            Launch Studio
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--ep-secondary)]">
            Follow the 3 easy steps below to design your token and claim it safely with anti-bot
            protection.
          </p>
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
                  : "Available now"
                : `#${studioState.targetBlock.toLocaleString()}`,
              estimatedDateLabel: "Bitcoin schedule",
              etchCostUsd: studioState.cost.totalUsd,
              etchCostSats: studioState.cost.totalSats,
              feeRateSatVb: activeSatVb,
            }}
          />
        )}
      </div>

      {/* 3-Step Progressive Flow Indicator */}
      <div className="rounded-[16px] ep-app-surface border overflow-hidden">
        <div className="grid grid-cols-3 divide-x divide-[var(--ep-border)] font-mono text-[12px]">
          {[
            { s: 1 as const, label: "1. Design Token" },
            { s: 2 as const, label: "2. Choose Speed" },
            { s: 3 as const, label: "3. Review & Reserve" },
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
          {/* STEP 1: Design Token */}
          {step === 1 && (
            <div className="rounded-[16px] ep-app-surface border p-5 sm:p-6 space-y-5">
              {/* Target Rune Name */}
              <div>
                <label className="block text-[13px] font-semibold mb-1.5">
                  Choose Your Name (Letters A–Z Only)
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
                      RARITY {studioState.rarity.grade}
                    </span>
                    {hiroTaken ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/30">
                        ALREADY CLAIMED BY SOMEONE ELSE
                      </span>
                    ) : studioState.unlockedNow ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#22C55E]/15 text-[#22C55E]">
                        OPEN TO CLAIM NOW (#{studioState.targetBlock.toLocaleString()})
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full ep-app-track border text-[var(--ep-secondary)]">
                        UNLOCKS AT BLOCK #{studioState.targetBlock.toLocaleString()}{" "}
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
                    Pick a Currency Icon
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
                      aria-label="Type your own icon"
                      title="Or type any 1-character symbol or emoji"
                      className="w-11 h-10 text-center rounded-xl ep-app-track border font-mono text-[16px] focus:outline-none focus:border-[#FF4A1C]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[13px] font-semibold mb-1.5">
                    Decimal Places ({divisibility})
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
                    <span>0 (Whole numbers)</span>
                    <span>2 (Like $0.00)</span>
                    <span>8 (Like BTC)</span>
                  </div>
                </div>
              </div>

              {/* Launch Mode Segmented Pill */}
              <div>
                <label className="block text-[13px] font-semibold mb-2">
                  Who Receives the Tokens?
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
                    Send 100% to My Wallet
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
                    Public Mint (Anyone Can Mint)
                  </button>
                </div>

                {launchMode === "premine" ? (
                  <div className="mt-3">
                    <label className="block text-[12px] text-[var(--ep-secondary)] mb-1">
                      How many total tokens do you want to create? (All sent straight to you)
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
                        Tokens Given Per Mint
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
                        Max Total Mints Allowed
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
                        Tokens Reserved for You (0 for none)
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
                        How Long Mint Stays Open (144 blocks ≈ 1 day)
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
                  <span>Next: Choose Claim Speed</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Choose Speed */}
          {step === 2 && studioState && (
            <div className="rounded-[16px] ep-app-surface border p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="text-[16px] font-semibold">
                  Choose Your Bitcoin Network Speed
                </h2>
                <p className="text-[13px] text-[var(--ep-secondary)] mt-0.5">
                  Pick how fast Bitcoin confirms your claim. For popular 4-letter names, we
                  recommend <strong>Priority Fast</strong>.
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
                      desc: "Lowest cost, slower",
                    },
                    {
                      id: "standard" as const,
                      title: "Standard",
                      rate: btcStatus?.fees.standard ?? 2.0,
                      desc: "Normal (~10–20 mins)",
                    },
                    {
                      id: "sniper" as const,
                      title: "Priority Fast",
                      rate: btcStatus?.fees.sniper ?? 5.0,
                      desc: "Best for popular names",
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

              {/* Max Fee Safety Limit */}
              {feeTier === "sniper" && (
                <div className="p-4 rounded-xl ep-app-track border">
                  <div className="flex items-center justify-between font-mono text-[12px] mb-1.5">
                    <span className="font-semibold">Max Fee Safety Limit</span>
                    <span className="text-[#FF4A1C] font-bold">Up to {maxRbfSatVb} sat/vB</span>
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
                    If Bitcoin suddenly gets busy right when your name unlocks, EtchPad can
                    automatically bump your speed—and will never spend above this limit.
                  </p>
                </div>
              )}

              {/* $ETCHPAD Holder 0% Platform Fee Toggle */}
              <div className="p-4 rounded-xl bg-gradient-to-r from-[#FF4A1C]/12 to-transparent border border-[#FF4A1C]/35 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5 font-mono text-[12px] font-bold text-[#FF4A1C]">
                    <Coins className="w-3.5 h-3.5" />
                    <span>$ETCHPAD Holder Discount (0% Service Fee)</span>
                  </div>
                  <p className="mt-0.5 text-[12px] text-[var(--ep-secondary)]">
                    Turn on to preview your cost with zero EtchPad service fees when holding
                    $ETCHPAD.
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
                  <span>Next: Review &amp; Confirm</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Review & Reserve */}
          {step === 3 && studioState && (
            <div className="rounded-[16px] ep-app-surface border p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--ep-border)]">
                <div>
                  <h2 className="text-[17px] font-bold font-mono">
                    {studioState.encoded.formattedName} · {symbol}
                  </h2>
                  <p className="text-[12.5px] text-[var(--ep-secondary)]">
                    Unlocks at Block #{studioState.targetBlock.toLocaleString()} · Mode:{" "}
                    <span className="font-mono uppercase font-semibold">
                      {network === "mainnet" ? "Real Bitcoin" : "Free Test Mode"}
                    </span>
                  </p>
                </div>

                {!wallet && (
                  <button
                    type="button"
                    onClick={() => setWalletModalOpen(true)}
                    className="h-9 px-4 rounded-full ep-app-track border hover:border-[#FF4A1C] text-[12px] font-semibold"
                  >
                    Connect Wallet
                  </button>
                )}
              </div>

              {hiroTaken && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 text-[12.5px] text-amber-300 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Someone has already claimed <strong>{clean}</strong> on Bitcoin. Go back to Step
                    1 to pick another name, or switch to Test Mode in the top bar to practice.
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
                      Success! Reserved for Block #{studioState.targetBlock.toLocaleString()}
                    </span>
                  </div>
                  <p className="text-[12.5px] text-[var(--ep-secondary)]">
                    Your private anti-bot reservation is scheduled to begin 2 hours early (at Block
                    #{(studioState.targetBlock - 12).toLocaleString()}). You can watch or manage it
                    anytime in <strong>My Queue</strong>.
                  </p>
                  <Link
                    href="/app/queue"
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#22C55E] text-[#0B0A0C] font-semibold text-[12.5px]"
                  >
                    Go to My Queue <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}

              {/* Prepared Transaction Details Inspector */}
              {psbtBundle && (
                <div className="p-4 rounded-xl ep-app-track border space-y-2.5 font-mono text-[11.5px]">
                  <div className="flex items-center justify-between text-[#FF4A1C] font-bold">
                    <span className="flex items-center gap-1.5">
                      <FileCode2 className="w-4 h-4" />
                      BITCOIN TRANSACTION PREVIEW ({psbtBundle.network.toUpperCase()})
                    </span>
                    <span>Target Block #{psbtBundle.revealLockTime.toLocaleString()}</span>
                  </div>
                  <div>
                    <div className="text-[var(--ep-muted)]">Private Lock Deposit Address:</div>
                    <div className="break-all font-semibold">{psbtBundle.commitAddress}</div>
                  </div>
                  <div>
                    <div className="text-[var(--ep-muted)]">
                      Amount Needed: {psbtBundle.commitOutputValueSats.toLocaleString()} sats
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--ep-muted)]">Unsigned Wallet Transaction Data:</div>
                    <div className="p-2 rounded bg-black/25 break-all max-h-24 overflow-y-auto text-[10.5px]">
                      {psbtBundle.revealPsbtBase64}
                    </div>
                  </div>
                  <div className="text-[11px] text-[var(--ep-secondary)]">{psbtBundle.note}</div>
                  {signedPsbtResult && (
                    <div className="p-2.5 rounded bg-[#22C55E]/15 border border-[#22C55E]/35 text-[#22C55E]">
                      ✓ Signed by your wallet ({signedPsbtResult.slice(0, 36)}…)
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
                        ? "Sign with My Wallet"
                        : "Preview Transaction"}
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
                        ? "Saving…"
                        : studioState.unlockedNow
                          ? "Save Claim Order"
                          : `Reserve for Block #${studioState.targetBlock.toLocaleString()}`}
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

        {/* Right 5 Columns: Live Token Summary & Cost */}
        <div className="lg:col-span-5">
          {studioState ? (
            <RunestonePreview encoded={studioState.encoded} cost={studioState.cost} />
          ) : (
            <div className="p-6 rounded-[16px] ep-app-surface border text-center text-[13.5px] text-[var(--ep-muted)]">
              Type a name using letters A–Z on the left to see your live token preview and cost.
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
