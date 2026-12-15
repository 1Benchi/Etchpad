"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Buffer } from "buffer";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import {
  Connection,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";
import {
  ArrowRight,
  ArrowLeft,
  Check,
  ShieldCheck,
  Sparkles,
  AlertCircle,
  Coins,
  FileCode2,
  ExternalLink,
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
import {
  convertEtchCostToSol,
  DEFAULT_SOL_TREASURY_ADDRESS,
  isSolanaMintAddress,
  isValidTaprootAddress,
} from "@/lib/solana/utils";
import { useBitcoinStatus } from "@/lib/hooks/useBitcoinStatus";
import { useSolanaPrice } from "@/lib/hooks/useSolanaPrice";
import { useEtchpadBalance } from "@/lib/hooks/useEtchpadBalance";
import { useEtchPad } from "@/components/providers/Providers";
import { DotSpacerEditor } from "@/components/app/DotSpacerEditor";
import { RunestonePreview } from "@/components/app/RunestonePreview";
import { AntiFrontRunTimeline } from "@/components/app/AntiFrontRunTimeline";
import { UnlockCardButton } from "@/components/app/UnlockCardButton";
import { PrioritySlotCard } from "@/components/app/PrioritySlotCard";

const PRESET_SYMBOLS = ["Ø", "⚡", "◈", "₿", "✦", "❖"];
const SPL_MEMO_PROGRAM_ID = "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr";

async function confirmSolanaSignatureHttp(connection: Connection, signature: string): Promise<void> {
  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline) {
    const resp = await connection.getSignatureStatuses([signature], {
      searchTransactionHistory: true,
    });
    const st = resp?.value?.[0];
    if (st) {
      if (st.err) {
        throw new Error(`Solana transaction failed on-chain: ${JSON.stringify(st.err)}`);
      }
      if (st.confirmationStatus === "confirmed" || st.confirmationStatus === "finalized") {
        return;
      }
    }
    await new Promise((r) => setTimeout(r, 1200));
  }
}

function StudioPageContent() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { wallet, setWalletModalOpen, network, ownerId } = useEtchPad();
  const { connection } = useConnection();
  const { publicKey: solPubkey, connected: solConnected, sendTransaction } = useWallet();
  const { setVisible: setSolModalVisible } = useWalletModal();

  const { data: btcStatus } = useBitcoinStatus();
  const { data: solPrice } = useSolanaPrice();
  const holderState = useEtchpadBalance();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [paymentRail, setPaymentRail] = useState<"sol" | "btc">("sol");
  const [taprootInput, setTaprootInput] = useState("");
  const step3TaprootRef = useRef<HTMLInputElement | null>(null);
  const [sourceSolanaMint, setSourceSolanaMint] = useState<string | null>(null);
  const [lockedSlotBid, setLockedSlotBid] = useState<number | null>(null);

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
  const [solTxSignature, setSolTxSignature] = useState<string | null>(null);
  const [queuedOrderId, setQueuedOrderId] = useState<string | null>(null);

  // Auto-enable 0% platform fee when connected Phantom holds >= threshold $ETCHPAD
  useEffect(() => {
    if (holderState.isHolder) {
      setHolderDiscount(true);
    }
  }, [holderState.isHolder]);

  // Default to Pay in SOL when Phantom connects or ?pay=sol is passed
  useEffect(() => {
    if (solConnected) {
      setPaymentRail("sol");
    }
  }, [solConnected]);

  // Auto-fill Taproot receiving address if user also connected a real BTC wallet
  useEffect(() => {
    if (wallet && !wallet.isPreview && !taprootInput) {
      setTaprootInput(wallet.ordinalsAddress);
    }
  }, [wallet, taprootInput]);

  // Hydrate from URL params (?name=PNUT&pay=sol&solMint=...)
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
    const payParam = searchParams.get("pay");
    if (payParam === "sol" || payParam === "btc") {
      setPaymentRail(payParam);
    }
    const mintParam = searchParams.get("solMint");
    if (mintParam && isSolanaMintAddress(mintParam)) {
      setSourceSolanaMint(mintParam);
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

    const solQuote = solPrice
      ? convertEtchCostToSol({
        totalSats: cost.totalSats,
        btcUsd: solPrice.btcUsd,
        solUsd: solPrice.solUsd,
      })
      : null;

    return {
      targetBlock,
      rarity,
      tip,
      unlockedNow,
      countdown,
      encoded,
      cost,
      solQuote,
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
    solPrice,
  ]);

  const solTreasuryAddress =
    process.env.NEXT_PUBLIC_SOL_TREASURY_ADDRESS?.trim() || DEFAULT_SOL_TREASURY_ADDRESS;
  const solanaNetMode =
    process.env.NEXT_PUBLIC_SOLANA_NETWORK === "devnet" ? "devnet" : "mainnet-beta";

  const taprootValid = isValidTaprootAddress(taprootInput, network);
  const recipientAddr =
    paymentRail === "sol"
      ? taprootInput.trim() ||
      (network === "mainnet"
        ? "bc1p0000preview0taproot0recipient0address0000000"
        : "tb1p0000preview0taproot0recipient0address0000000")
      : wallet?.ordinalsAddress ||
      (network === "mainnet"
        ? "bc1p0000preview0taproot0recipient0address0000000"
        : "tb1p0000preview0taproot0recipient0address0000000");

  const effectiveOwnerId = holderState.solanaAddress || ownerId;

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

      if (paymentRail === "btc" && wallet && !wallet.isPreview) {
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

  const handleQueueOrder = async (withSolTransfer: boolean) => {
    if (!studioState) return;
    setActionError(null);

    if (withSolTransfer && (!solConnected || !solPubkey)) {
      setSolModalVisible(true);
      return;
    }

    if (paymentRail === "sol" && taprootInput.trim() && !taprootValid) {
      step3TaprootRef.current?.focus();
      setActionError(
        `Please enter a valid 62-character ${
          network === "mainnet" ? "bc1p..." : "tb1p..."
        } Bitcoin Taproot receiving address.`
      );
      return;
    }

    if (paymentRail === "sol" && withSolTransfer && !taprootValid) {
      step3TaprootRef.current?.focus();
      setActionError(
        `Please paste a valid 62-character ${
          network === "mainnet" ? "bc1p..." : "tb1p..."
        } Bitcoin receiving address above so EtchPad knows where to send your etched Runes.`
      );
      return;
    }

    setSubmitting(true);
    try {
      let confirmedSig: string | null = null;
      const solAmt = studioState.solQuote?.totalSol ?? null;

      if (withSolTransfer) {
        if (!solConnected || !solPubkey) {
          setSolModalVisible(true);
          setSubmitting(false);
          return;
        }
        if (!isSolanaMintAddress(solTreasuryAddress)) {
          throw new Error(
            "SOL Treasury address (NEXT_PUBLIC_SOL_TREASURY_ADDRESS) is not configured yet. Use 'Reserve Queue Order' to pre-save without spending SOL."
          );
        }
        if (!studioState.solQuote) {
          throw new Error("Waiting for live SOL/USD price quote. Try again in a moment.");
        }

        const treasuryPk = new PublicKey(solTreasuryAddress);
        const memoText = `ETCHPAD:${clean}:#${studioState.targetBlock}:${taprootInput.trim()}`;

        const tx = new Transaction();
        tx.add(
          SystemProgram.transfer({
            fromPubkey: solPubkey,
            toPubkey: treasuryPk,
            lamports: studioState.solQuote.totalLamports,
          })
        );
        tx.add(
          new TransactionInstruction({
            keys: [{ pubkey: solPubkey, isSigner: true, isWritable: false }],
            programId: new PublicKey(SPL_MEMO_PROGRAM_ID),
            data: Buffer.from(memoText, "utf8"),
          })
        );

        const latest = await connection.getLatestBlockhash("confirmed");
        tx.recentBlockhash = latest.blockhash;
        tx.feePayer = solPubkey;

        // Real Phantom/Solflare transaction signature — NEVER fabricated!
        const sig = await sendTransaction(tx, connection, {
          preflightCommitment: "confirmed",
        });
        await confirmSolanaSignatureHttp(connection, sig);
        confirmedSig = sig;
        setSolTxSignature(sig);
      }

      const res = await fetch("/api/queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerId: effectiveOwnerId,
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
          paymentRail,
          solanaWallet: solPubkey?.toBase58() ?? null,
          solPaymentAmount: paymentRail === "sol" ? solAmt : null,
          solPaymentTxSig: confirmedSig,
          sourceSolanaMint,
          prioritySlotBidEtchpad: lockedSlotBid,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to save order");
      }
      setQueuedOrderId(json.order.id);
      await queryClient.invalidateQueries({ queryKey: ["queue-orders"] });
      await queryClient.invalidateQueries({ queryKey: ["proof-ledger"] });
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
            PAY IN SOL OR BTC · DELIVERED TO BITCOIN L1
          </div>
          <h1 className="mt-1 text-[24px] sm:text-[32px] font-bold tracking-[-0.025em]">
            Launch &amp; Auto-Etch Studio
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--ep-secondary)]">
            Configure your 4-letter Bitcoin Rune, pay etch fees in SOL with Solana (no BTC wallet
            required), and lock #1 sniper slots with{" "}
            <span className="font-mono font-semibold">$ETCHPAD</span>.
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
                  : "Unlocked now"
                : `#${studioState.targetBlock.toLocaleString()}`,
              estimatedDateLabel: "Bitcoin schedule",
              etchCostUsd: studioState.cost.totalUsd,
              etchCostSats: studioState.cost.totalSats,
              etchCostSol: studioState.solQuote?.totalSol ?? null,
              feeRateSatVb: activeSatVb,
              goldEdition: holderState.isHolder,
            }}
          />
        )}
      </div>

      {/* Payment Rail Toggle Pill Bar */}
      <div className="rounded-[16px] ep-app-surface border p-2 flex flex-col sm:flex-row gap-2">
        <button
          type="button"
          onClick={() => setPaymentRail("sol")}
          className={`flex-1 py-2.5 px-4 rounded-xl font-mono text-[12.5px] font-semibold transition flex items-center justify-center gap-2 ${paymentRail === "sol"
            ? "bg-[#FF4A1C] text-white shadow-sm"
            : "ep-app-track text-[var(--ep-secondary)] hover:text-[var(--ep-ink)]"
            }`}
        >
          <span>◎ Pay in SOL (Solana · No BTC Wallet Needed)</span>
        </button>

        <button
          type="button"
          onClick={() => setPaymentRail("btc")}
          className={`flex-1 py-2.5 px-4 rounded-xl font-mono text-[12.5px] font-semibold transition flex items-center justify-center gap-2 ${paymentRail === "btc"
            ? "bg-[#FF4A1C] text-white shadow-sm"
            : "ep-app-track text-[var(--ep-secondary)] hover:text-[var(--ep-ink)]"
            }`}
        >
          <span>₿ Pay in BTC (Xverse / UniSat PSBT)</span>
        </button>
      </div>

      {/* 3-Step Progressive Flow Indicator */}
      <div className="rounded-[16px] ep-app-surface border overflow-hidden">
        <div className="grid grid-cols-3 divide-x divide-[var(--ep-border)] font-mono text-[12px]">
          {[
            { s: 1 as const, label: "1. Design Token" },
            { s: 2 as const, label: "2. Speed & Sniper Slot" },
            { s: 3 as const, label: "3. Pay & Arm Order" },
          ].map((item) => (
            <button
              key={item.s}
              type="button"
              onClick={() => nameValid && setStep(item.s)}
              className={`py-3.5 px-3 text-center font-semibold transition ${step === item.s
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
        {/* Left 7 Columns */}
        <div className="lg:col-span-7 space-y-5">
          {/* STEP 1: Design Token + Taproot Receiving Address (if Pay in SOL) */}
          {step === 1 && (
            <div className="rounded-[16px] ep-app-surface border p-5 sm:p-6 space-y-5">
              <div>
                <label className="block text-[13px] font-semibold mb-1.5">
                  Choose Your 4-Letter Name (A–Z Only)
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
                        ALREADY CLAIMED ON BITCOIN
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
                    {studioState.solQuote && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#22C55E]/12 text-[#22C55E] font-semibold">
                        ~{studioState.solQuote.totalSol} SOL (${studioState.cost.totalUsd.toFixed(2)})
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Validated Taproot Receiving Address Input when Paying in SOL */}
              {paymentRail === "sol" && (
                <div className="p-4 rounded-[14px] ep-app-track border space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-[12.5px] font-semibold">
                      Bitcoin Taproot Receiving Address ({network === "mainnet" ? "bc1p…" : "tb1p…"})
                    </label>
                    <a
                      href="https://www.xverse.app/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-[#FF4A1C] hover:underline"
                    >
                      Need a free bc1p address? Get Xverse <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <input
                    type="text"
                    value={taprootInput}
                    onChange={(e) => setTaprootInput(e.target.value.trim())}
                    placeholder={
                      network === "mainnet"
                        ? "bc1p... (where your etched Bitcoin Runes will be delivered)"
                        : "tb1p... (Signet Taproot receiving address)"
                    }
                    className={`w-full h-10 px-3.5 rounded-xl ep-app-surface border font-mono text-[12.5px] focus:outline-none ${taprootInput
                      ? taprootValid
                        ? "border-[#22C55E]"
                        : "border-red-500"
                      : "focus:border-[#FF4A1C]"
                      }`}
                  />
                  <p className="text-[11.5px] text-[var(--ep-secondary)]">
                    {taprootInput
                      ? taprootValid
                        ? "✓ Valid Taproot receiving address — 100% of etched Runes deliver here at unlock."
                        : `Address must start with ${network === "mainnet" ? "bc1p" : "tb1p"
                        } and be 62 characters.`
                      : "Pay etch fees in SOL with Solana — no Bitcoin wallet connection or BTC UTXOs needed."}
                  </p>
                </div>
              )}

              {nameValid && (
                <DotSpacerEditor
                  cleanName={clean}
                  spacersMask={spacersMask}
                  onChangeMask={setSpacersMask}
                />
              )}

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
                        className={`w-9 h-10 rounded-xl font-mono text-[16px] border transition ${symbol === sym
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
                      aria-label="Custom icon"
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
                    <span>0 (Whole)</span>
                    <span>2 ($0.00)</span>
                    <span>8 (BTC)</span>
                  </div>
                </div>
              </div>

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
                    className={`py-2 px-3 rounded-full text-[12.5px] font-semibold transition ${launchMode === "premine"
                      ? "bg-[#FF4A1C] text-white"
                      : "text-[var(--ep-secondary)]"
                      }`}
                  >
                    Send 100% to My bc1p Address
                  </button>
                  <button
                    type="button"
                    onClick={() => setLaunchMode("open_mint")}
                    className={`py-2 px-3 rounded-full text-[12.5px] font-semibold transition ${launchMode === "open_mint"
                      ? "bg-[#FF4A1C] text-white"
                      : "text-[var(--ep-secondary)]"
                      }`}
                  >
                    Public Mint (Fair Launch)
                  </button>
                </div>

                {launchMode === "premine" ? (
                  <div className="mt-3">
                    <label className="block text-[12px] text-[var(--ep-secondary)] mb-1">
                      Total Token Supply (Delivered 100% to your Taproot address)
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
                        Tokens Per Mint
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
                        Max Mints Allowed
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
                        Creator Premine (0 for none)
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
                        Mint Window (144 blocks ≈ 1 day)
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
                  <span>Next: Speed &amp; Priority Slot</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Speed & $ETCHPAD Priority Sniper Slot */}
          {step === 2 && studioState && (
            <div className="space-y-5">
              <div className="rounded-[16px] ep-app-surface border p-5 sm:p-6 space-y-5">
                <div>
                  <h2 className="text-[16px] font-semibold">
                    Bitcoin Execution Speed &amp; $ETCHPAD Perks
                  </h2>
                  <p className="text-[13px] text-[var(--ep-secondary)] mt-0.5">
                    Converted live into {paymentRail === "sol" ? "SOL via Coinbase/Jupiter spot" : "BTC sats"}.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono">
                  {(
                    [
                      {
                        id: "economy" as const,
                        title: "Economy",
                        rate: btcStatus?.fees.economy ?? 1.2,
                        desc: "Lowest fee",
                      },
                      {
                        id: "standard" as const,
                        title: "Standard",
                        rate: btcStatus?.fees.standard ?? 2.0,
                        desc: "~10–20 mins",
                      },
                      {
                        id: "sniper" as const,
                        title: "Sniper + RBF",
                        rate: btcStatus?.fees.sniper ?? 5.0,
                        desc: "Exact unlock block",
                      },
                    ] as const
                  ).map((tier) => (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setFeeTier(tier.id)}
                      className={`p-3.5 rounded-xl border text-left transition ${feeTier === tier.id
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

                {feeTier === "sniper" && (
                  <div className="p-4 rounded-xl ep-app-track border">
                    <div className="flex items-center justify-between font-mono text-[12px] mb-1.5">
                      <span className="font-semibold">Max RBF Auto-Boost Limit</span>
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
                  </div>
                )}

                {/* Live $ETCHPAD Holder 0% Platform Fee Card */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-[#FF4A1C]/12 to-transparent border border-[#FF4A1C]/35 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-1.5 font-mono text-[12px] font-bold text-[#FF4A1C]">
                      <Coins className="w-3.5 h-3.5" />
                      <span>
                        {holderState.isHolder
                          ? "✓ $ETCHPAD Pro Holder Verified (0% Platform Fee Active)"
                          : "$ETCHPAD Holder Discount (0% Platform Fee)"}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12px] text-[var(--ep-secondary)]">
                      {holderState.eligibilitySummary}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={holderDiscount}
                    onClick={() => setHolderDiscount((v) => !v)}
                    className={`w-12 h-7 rounded-full p-1 transition shrink-0 ${holderDiscount ? "bg-[#FF4A1C]" : "ep-app-track border"
                      }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white transition-transform ${holderDiscount ? "translate-x-5" : "translate-x-0"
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
                    <span>Next: Pay &amp; Arm Order</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Contested-Name #1 Priority Sniper Slot Module */}
              {!studioState.unlockedNow && (
                <PrioritySlotCard
                  cleanRune={clean}
                  unlockBlock={studioState.targetBlock}
                  taprootReceivingAddress={recipientAddr}
                  bitcoinNetwork={network}
                  onBidLocked={(amt) => setLockedSlotBid(amt)}
                />
              )}
            </div>
          )}

          {/* STEP 3: Pay in SOL (Phantom) or BTC PSBT & Arm Order */}
          {step === 3 && studioState && (
            <div className="rounded-[16px] ep-app-surface border p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--ep-border)]">
                <div>
                  <h2 className="text-[17px] font-bold font-mono">
                    {studioState.encoded.formattedName} · {symbol}
                  </h2>
                  <p className="text-[12.5px] text-[var(--ep-secondary)]">
                    Unlock Block #{studioState.targetBlock.toLocaleString()} · Rail:{" "}
                    <span className="font-mono font-semibold text-[#FF4A1C]">
                      {paymentRail === "sol"
                        ? `Pay in SOL (${solanaNetMode})`
                        : `Pay in BTC (${network})`}
                    </span>
                  </p>
                </div>

                {paymentRail === "sol" && studioState.solQuote && (
                  <div className="px-3.5 py-1.5 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/35 font-mono text-[12.5px] font-bold text-[#22C55E]">
                    ~{studioState.solQuote.totalSol} SOL (${studioState.cost.totalUsd.toFixed(2)})
                  </div>
                )}
              </div>

              {/* Delivery Summary / Editable Taproot Receiving Address */}
              {paymentRail === "sol" ? (
                <div className="p-4 rounded-xl ep-app-track border space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="font-mono text-[11px] uppercase tracking-wider font-semibold text-[var(--ep-secondary)]">
                      Bitcoin Receiving Address ({network === "mainnet" ? "bc1p…" : "tb1p…"}) — Delivered at Block #{studioState.targetBlock.toLocaleString()}
                    </label>
                    <a
                      href="https://www.xverse.app/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[11px] text-[#FF4A1C] hover:underline"
                    >
                      Need a free bc1p address? <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <input
                    ref={step3TaprootRef}
                    type="text"
                    value={taprootInput}
                    onChange={(e) => {
                      setTaprootInput(e.target.value.trim());
                      if (actionError) setActionError(null);
                    }}
                    placeholder={
                      network === "mainnet"
                        ? "Paste your bc1p... Bitcoin Taproot receiving address"
                        : "Paste your tb1p... Signet Taproot receiving address"
                    }
                    className={`w-full h-10 px-3.5 rounded-xl ep-app-surface border font-mono text-[12.5px] focus:outline-none ${
                      taprootInput
                        ? taprootValid
                          ? "border-[#22C55E]"
                          : "border-red-500"
                        : "border-[#FF4A1C]/60 focus:border-[#FF4A1C]"
                    }`}
                  />
                  <div className="font-mono text-[11px] text-[var(--ep-secondary)]">
                    {taprootInput
                      ? taprootValid
                        ? "✓ Valid Bitcoin Taproot address — 100% of your etched tokens will arrive here."
                        : `Must start with ${network === "mainnet" ? "bc1p" : "tb1p"} and be 62 characters long.`
                      : "Required before paying in SOL so your Bitcoin tokens go straight to your wallet."}
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl ep-app-track border font-mono text-[12px] space-y-1">
                  <div className="text-[10.5px] text-[var(--ep-muted)]">
                    BITCOIN TAPROOT RECEIVING ADDRESS (RUNES DELIVERED AT BLOCK #
                    {studioState.targetBlock.toLocaleString()})
                  </div>
                  <div className="break-all font-semibold">{recipientAddr}</div>
                </div>
              )}

              {hiroTaken && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/35 text-[12.5px] text-amber-300 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    <strong>{clean}</strong> is already claimed on Bitcoin Mainnet. Pick another
                    ticker or test in BTC Signet mode.
                  </span>
                </div>
              )}

              {actionError && (
                <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/35 text-[12.5px] text-red-400 flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{actionError}</span>
                </div>
              )}

              {solTxSignature && (
                <div className="p-3.5 rounded-xl bg-[#22C55E]/12 border border-[#22C55E]/35 font-mono text-[12px] text-[#22C55E] flex items-center justify-between gap-2">
                  <span>✓ Confirmed SOL Payment: {solTxSignature.slice(0, 18)}…</span>
                  <a
                    href={`https://solscan.io/tx/${solTxSignature}${solanaNetMode === "devnet" ? "?cluster=devnet" : ""
                      }`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 underline"
                  >
                    Solscan <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}

              {queuedOrderId && (
                <div className="p-4 rounded-xl bg-[#22C55E]/12 border border-[#22C55E]/40 space-y-2">
                  <div className="flex items-center gap-2 font-mono text-[13px] font-bold text-[#22C55E]">
                    <Check className="w-4 h-4" />
                    <span>
                      Armed in Sniper Queue ({queuedOrderId}) for Block #
                      {studioState.targetBlock.toLocaleString()}!
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Link
                      href="/app/queue"
                      className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#22C55E] text-[#0B0A0C] font-semibold text-[12.5px]"
                    >
                      View in My Queue <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      href="/app/proof"
                      className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full ep-app-track border font-mono text-[12px]"
                    >
                      View /proof Ledger
                    </Link>
                  </div>
                </div>
              )}

              {psbtBundle && (
                <div className="p-4 rounded-xl ep-app-track border space-y-2.5 font-mono text-[11.5px]">
                  <div className="flex items-center justify-between text-[#FF4A1C] font-bold">
                    <span className="flex items-center gap-1.5">
                      <FileCode2 className="w-4 h-4" />
                      TAPROOT COMMIT + REVEAL PSBT ({psbtBundle.network.toUpperCase()})
                    </span>
                    <span>nLockTime #{psbtBundle.revealLockTime.toLocaleString()}</span>
                  </div>
                  <div className="break-all">
                    <span className="text-[var(--ep-muted)]">Hidden Commit P2TR: </span>
                    {psbtBundle.commitAddress}
                  </div>
                  <div className="p-2 rounded bg-black/25 break-all max-h-20 overflow-y-auto text-[10.5px]">
                    {psbtBundle.revealPsbtBase64}
                  </div>
                  {signedPsbtResult && (
                    <div className="text-[#22C55E]">
                      ✓ Signed PSBT ({signedPsbtResult.slice(0, 32)}…)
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
                  {paymentRail === "btc" ? (
                    <>
                      {!wallet && (
                        <button
                          type="button"
                          onClick={() => setWalletModalOpen(true)}
                          className="h-11 px-4 rounded-full ep-app-track border text-[12.5px] font-semibold"
                        >
                          Connect BTC Wallet
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handlePreparePsbt}
                        className="inline-flex items-center gap-2 h-11 px-5 rounded-full ep-app-track border hover:border-[#FF4A1C] font-semibold text-[13px] transition"
                      >
                        <FileCode2 className="w-4 h-4 text-[#FF4A1C]" />
                        <span>Inspect / Sign PSBT</span>
                      </button>
                      <button
                        type="button"
                        disabled={submitting || (hiroTaken && network === "mainnet")}
                        onClick={() => handleQueueOrder(false)}
                        className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-[#FF4A1C] hover:bg-[#E63E12] text-white font-semibold text-[13px] transition disabled:opacity-50 shadow-[0_0_24px_rgba(255,74,28,0.3)]"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>
                          {submitting
                            ? "Saving…"
                            : `Reserve for #${studioState.targetBlock.toLocaleString()}`}
                        </span>
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting || (hiroTaken && network === "mainnet")}
                      onClick={() => handleQueueOrder(true)}
                      className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-[#FF4A1C] hover:bg-[#E63E12] text-white font-semibold text-[13.5px] transition disabled:opacity-50 shadow-[0_0_24px_rgba(255,74,28,0.32)] cursor-pointer"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>
                        {submitting
                          ? "Confirming SOL Payment…"
                          : !solConnected
                            ? `Connect Solana Wallet & Pay ~${studioState.solQuote?.totalSol ?? "—"} SOL`
                            : `Pay ~${studioState.solQuote?.totalSol ?? "—"} SOL & Reserve #${studioState.targetBlock.toLocaleString()}`}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Inline Contested-Name Priority Slot Card on Step 1 when Rune is locked */}
          {step === 1 && studioState && !studioState.unlockedNow && (
            <PrioritySlotCard
              cleanRune={clean}
              unlockBlock={studioState.targetBlock}
              taprootReceivingAddress={recipientAddr}
              bitcoinNetwork={network}
              onBidLocked={(amt) => setLockedSlotBid(amt)}
            />
          )}

          {studioState && (
            <AntiFrontRunTimeline
              unlockBlock={studioState.targetBlock}
              recipientAddress={recipientAddr}
              isUnlockedNow={studioState.unlockedNow}
            />
          )}
        </div>

        {/* Right 5 Columns: Live Runestone & Cost Breakdown */}
        <div className="lg:col-span-5">
          {studioState ? (
            <RunestonePreview encoded={studioState.encoded} cost={studioState.cost} />
          ) : (
            <div className="p-6 rounded-[16px] ep-app-surface border text-center text-[13.5px] text-[var(--ep-muted)]">
              Type a valid A–Z Rune name to see your live token preview and SOL/BTC cost.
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
