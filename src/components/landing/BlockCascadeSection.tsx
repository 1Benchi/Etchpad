"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Sparkles, Crosshair, TrendingUp, Coins } from "lucide-react";
import { getBlockUnlockStream } from "@/lib/runes/ord-math";
import { useBitcoinStatus } from "@/lib/hooks/useBitcoinStatus";

const PARTICIPANTS = [
  {
    icon: Sparkles,
    role: "Creators",
    title: "Mint memorable 4-letter brands",
    body: "Design dot-spacers, Unicode symbols, and fair-launch open mint or 100% premine tokenomics in 30 seconds.",
  },
  {
    icon: Crosshair,
    role: "Snipers",
    title: "Arm U-12 Taproot pre-commits",
    body: "Queue locked grails weeks ahead. EtchPad seals 6 confirmations early and fires nLockTime reveals at U-1.",
  },
  {
    icon: TrendingUp,
    role: "Traders",
    title: "Instant multi-venue liquidity",
    body: "Every etched Rune is unique forever on Bitcoin L1 and auto-indexed on Magic Eden, UniSat, OKX, and DotSwap.",
  },
  {
    icon: Coins,
    role: "$ETCHPAD Holders",
    title: "0% platform fee & 50-name radar",
    body: "Unlock zero platform fee etching, 50-name bulk Hiro scans with CSV export, and priority RBF fee-bumping.",
  },
];

export function BlockCascadeSection() {
  const { data: btcStatus } = useBitcoinStatus();
  const [streamMode, setStreamMode] = useState<"live_next" | "block_980k">("live_next");

  const targetBlock =
    streamMode === "block_980k"
      ? 980_000
      : btcStatus
        ? btcStatus.height + 1
        : 980_000;

  const stream = useMemo(() => getBlockUnlockStream(targetBlock, 26), [targetBlock]);

  return (
    <section className="ep-frame border-b border-[#221F20] ep-chisel-tl ep-chisel-tr">
      {/* Section Heading */}
      <div className="px-5 sm:px-10 pt-16 sm:pt-24 pb-6 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#121114] border border-[#221F20] font-mono text-[11px] uppercase tracking-widest text-[#FFB56B]">
          <span>BIJECTIVE BASE-26 PROTOCOL ENGINE</span>
        </div>

        <h2 className="mt-4 text-[28px] sm:text-[42px] lg:text-[48px] leading-[1.08] font-bold tracking-[-0.03em] text-white">
          Exact ord math. Zero guesswork.
        </h2>

        <p className="mt-3.5 max-w-[630px] mx-auto text-[14.5px] sm:text-[16px] leading-[1.6] text-[#A19B99]">
          Ported line-for-line from{" "}
          <span className="font-mono text-white">ordinals/ord (rune.rs)</span> in 128-bit{" "}
          <span className="font-mono text-white">BigInt</span>. Starting at Block{" "}
          <span className="font-mono text-white">980,000</span>, ~26.11 four-letter names unlock
          every 10 minutes from <span className="font-mono text-white">ZZZZ</span> down to{" "}
          <span className="font-mono text-white">AAAA</span>.
        </p>
      </div>

      {/* Centerpiece Block 980,000 Cascade Artwork blended invisibly into #0B0A0C */}
      <div className="relative w-full bg-[#0B0A0C] px-2 sm:px-6 pb-4 flex items-center justify-center overflow-hidden">
        <div className="relative w-full max-w-[1060px] mx-auto">
          <img
            src="/images/block-980k-cascade.png"
            alt="Isometric Bitcoin Block 980,000 cascade emitting ZZZZ, ZOOM, WOLF, SATS, and ZERO 4-letter Rune tiles"
            className="w-full h-auto object-contain ep-cascade-mask select-none pointer-events-none"
          />
        </div>
      </div>

      {/* Live "Next Block Stream" Dynamic Ticker Strip */}
      <div className="border-t border-[#221F20] bg-[#121114]/75 px-4 sm:px-8 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2 font-mono text-[11.5px]">
            <span className="w-2 h-2 rounded-full bg-[#FF4A1C] animate-pulse" />
            <span className="uppercase tracking-wider text-white font-semibold">
              Next Block Stream · #{stream.height.toLocaleString()}
            </span>
            <span className="text-[#A19B99]">
              ({stream.totalCount.toLocaleString()} names unlocking:{" "}
              <span className="text-white">{stream.firstUnlocked}</span> →{" "}
              <span className="text-white">{stream.lastUnlocked}</span>)
            </span>
          </div>

          <div className="inline-flex items-center rounded-full bg-[#0B0A0C] border border-[#221F20] p-0.5 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => setStreamMode("live_next")}
              className={`px-2.5 py-1 rounded-full transition ${
                streamMode === "live_next"
                  ? "bg-[#FF4A1C] text-white"
                  : "text-[#A19B99] hover:text-white"
              }`}
            >
              {btcStatus ? `Live Tip+1 (#${(btcStatus.height + 1).toLocaleString()})` : "Live Tip+1"}
            </button>
            <button
              type="button"
              onClick={() => setStreamMode("block_980k")}
              className={`px-2.5 py-1 rounded-full transition ${
                streamMode === "block_980k"
                  ? "bg-[#FF4A1C] text-white"
                  : "text-[#A19B99] hover:text-white"
              }`}
            >
              #980,000 Genesis 4L
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {stream.names.map((runeName) => (
            <Link
              key={runeName}
              href={`/app/studio?name=${encodeURIComponent(runeName)}`}
              className="shrink-0 px-2.5 py-1 bg-[#0B0A0C] hover:bg-[#18161A] border border-[#221F20] hover:border-[#FF4A1C]/60 font-mono text-[11.5px] text-[#A19B99] hover:text-white transition"
            >
              {runeName}
            </Link>
          ))}
        </div>
      </div>

      {/* Flush Hairline Header + 4-Column Architectural Strip (0px radius) */}
      <div className="border-t border-[#221F20]">
        <div className="px-5 sm:px-8 py-3 border-b border-[#221F20] font-mono text-[11px] uppercase tracking-widest text-[#6D6765]">
          BUILT FOR EVERY PARTICIPANT
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#221F20]">
          {PARTICIPANTS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.role}
                className="p-6 sm:p-7 bg-[#0B0A0C] hover:bg-[#121114] transition-colors"
              >
                <div className="flex items-center gap-2 text-[#FF4A1C] font-mono text-[12px] font-semibold">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.role}</span>
                </div>
                <h3 className="mt-3 text-[16px] font-semibold tracking-[-0.015em] text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-[13.5px] leading-[1.55] text-[#A19B99]">
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
