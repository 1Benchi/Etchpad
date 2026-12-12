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
    title: "Launch clean 4-letter tokens",
    body: "Pick a memorable 4-letter name, add a symbol, and create your own Bitcoin token in under a minute—no coding needed.",
  },
  {
    icon: Crosshair,
    role: "Early Claimers",
    title: "Reserve names before unlock day",
    body: "Spot a great name unlocking next week? Line it up today and EtchPad prepares your private anti-bot lock automatically.",
  },
  {
    icon: TrendingUp,
    role: "Traders",
    title: "Trade right away on top markets",
    body: "Every claimed name is one-of-a-kind forever on Bitcoin and shows up automatically on Magic Eden, UniSat, OKX, and DotSwap.",
  },
  {
    icon: Coins,
    role: "$ETCHPAD Holders",
    title: "0% platform fees & pro perks",
    body: "Hold $ETCHPAD to pay zero platform fees, check 50 names at once, and unlock automatic fee-boosting on popular drops.",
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
          <span>HOW UNLOCKS WORK</span>
        </div>

        <h2 className="mt-4 text-[28px] sm:text-[42px] lg:text-[48px] leading-[1.08] font-bold tracking-[-0.03em] text-white">
          26 new 4-letter names every 10 minutes.
        </h2>

        <p className="mt-3.5 max-w-[630px] mx-auto text-[14.5px] sm:text-[16px] leading-[1.6] text-[#A19B99]">
          Like 4-letter <span className="text-white font-medium">.com</span> domains, every Bitcoin
          name can only have one owner forever. Starting at Block{" "}
          <span className="font-mono text-white">980,000</span>, 4-letter names unlock in reverse
          order from <span className="font-mono text-white">ZZZZ</span> down to{" "}
          <span className="font-mono text-white">AAAA</span>—and EtchPad tells you the exact block
          yours goes live.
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
              Unlocking in Block #{stream.height.toLocaleString()}
            </span>
            <span className="text-[#A19B99]">
              ({stream.totalCount.toLocaleString()} names:{" "}
              <span className="text-white">{stream.firstUnlocked}</span> to{" "}
              <span className="text-white">{stream.lastUnlocked}</span> — click any name to claim)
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
              {btcStatus ? `Next Block (#${(btcStatus.height + 1).toLocaleString()})` : "Next Block"}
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
              First 4-Letter Block (#980,000)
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
          WHO ETCHPAD IS FOR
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
