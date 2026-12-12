"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Shield, CheckCircle2, Sparkles, Lock, Download } from "lucide-react";

interface FeatureTab {
  index: string;
  title: string;
  description: string;
  href: string;
  ctaLabel: string;
  pillLeft: string;
  pillRight: string;
}

const TABS: FeatureTab[] = [
  {
    index: "01",
    title: "Instant Name Checker",
    description:
      "Search any name to see if it's still free, how rare it is, the exact date it unlocks, and how little it costs to claim (~$1–$2).",
    href: "/app/checker",
    ctaLabel: "Open Checker",
    pillLeft: "ULTRA RARE · Z•E•R•O",
    pillRight: "UNLOCKS AT BLOCK #980,552",
  },
  {
    index: "02",
    title: "4-Letter Drop Calendar",
    description:
      "Explore 270+ handpicked crypto tickers, clean English words, and rare patterns—sorted by the exact day they become available.",
    href: "/app/calendar",
    ctaLabel: "View Calendar",
    pillLeft: "273 HANDPICKED NAMES",
    pillRight: "~26 NEW NAMES / 10 MINS",
  },
  {
    index: "03",
    title: "Anti-Bot Auto-Claim",
    description:
      "Reserve locked names ahead of time. EtchPad hides your choice privately 6 blocks early so bots can't see or steal your name.",
    href: "/app/studio",
    ctaLabel: "Reserve a Name",
    pillLeft: "6-BLOCK PRIVATE LOCK",
    pillRight: "ANTI-BOT SHIELD ON",
  },
  {
    index: "04",
    title: "50-Name Bulk Checker",
    description:
      "Have a list of favorite words? Paste up to 50 names at once to compare availability, rarity scores, and unlock dates in one table.",
    href: "/app/bulk",
    ctaLabel: "Try Bulk Check",
    pillLeft: "UP TO 50 NAMES AT ONCE",
    pillRight: "1-CLICK CSV DOWNLOAD",
  },
];

const CALENDAR_STAGE_DROPS = [
  { name: "Z•Z•Z•Z", block: 980_000, tag: "FIRST 4-LETTER", grade: "S" },
  { name: "Z•O•O•M", block: 980_296, tag: "CLEAN WORD", grade: "A" },
  { name: "Z•E•R•O", block: 980_552, tag: "TOP PICK", grade: "S" },
  { name: "W•O•L•F", block: 982_318, tag: "BRAND WORD", grade: "A" },
  { name: "S•A•T•S", block: 985_365, tag: "BITCOIN TICKER", grade: "S" },
  { name: "P•E•P•E", block: 987_285, tag: "FAMOUS MEME", grade: "S" },
];

const BULK_STAGE_ITEMS = [
  { name: "ZZZZ", block: "#980,000", grade: "S", state: "SOON" },
  { name: "ZERO", block: "#980,552", grade: "S", state: "SOON" },
  { name: "WOLF", block: "#982,318", grade: "A", state: "SOON" },
  { name: "SATS", block: "#985,365", grade: "S", state: "SOON" },
  { name: "RUNE", block: "#985,526", grade: "S", state: "SOON" },
  { name: "PEPE", block: "#987_285".replace("_", ","), grade: "S", state: "SOON" },
  { name: "MOON", block: "#989,046", grade: "S", state: "SOON" },
  { name: "NOON", block: "#988,979", grade: "A", state: "SOON" },
  { name: "GOLD", block: "#993,088", grade: "S", state: "SOON" },
  { name: "DOGE", block: "#995,112", grade: "S", state: "SOON" },
  { name: "BANK", block: "#996,813", grade: "S", state: "SOON" },
  { name: "AAAA", block: "#997,499", grade: "S", state: "SOON" },
];

export function FeatureTabsSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => {
      setActiveIdx((prev) => (prev + 1) % TABS.length);
    }, 6500);
    return () => clearTimeout(timer);
  }, [activeIdx, paused]);

  const currentTab = TABS[activeIdx];

  return (
    <section className="ep-frame border-b border-[#221F20] ep-chisel-tl ep-chisel-tr">
      {/* Centered Heading */}
      <div className="px-5 sm:px-10 pt-16 sm:pt-24 pb-10 sm:pb-14 text-center border-b border-[#221F20]">
        <h2 className="text-[28px] sm:text-[42px] lg:text-[48px] leading-[1.08] font-bold tracking-[-0.03em] text-white">
          Everything you need in one place.
        </h2>
        <p className="mt-3 text-[15px] sm:text-[17px] text-[#A19B99]">
          Go from searching a 4-letter name to owning the Bitcoin token in minutes.
        </p>
      </div>

      {/* Asymmetric 38% / 62% Split (Inverted on mobile: Stage on top, Tabs below!) */}
      <div
        className="grid grid-cols-1 lg:grid-cols-12"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {/* Left 38% (~5/12): 4 Hairline Progress-Bar Tabs */}
        <div className="order-2 lg:order-1 lg:col-span-5 divide-y divide-[#221F20] border-t lg:border-t-0 lg:border-r border-[#221F20]">
          {TABS.map((tab, idx) => {
            const isActive = idx === activeIdx;
            return (
              <div
                key={tab.index}
                role="button"
                tabIndex={0}
                onClick={() => setActiveIdx(idx)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveIdx(idx);
                  }
                }}
                className={`relative p-5 sm:p-7 cursor-pointer transition-colors ${
                  isActive ? "bg-[#121114]" : "bg-[#0B0A0C] hover:bg-[#121114]/60"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-baseline gap-3">
                    <span
                      className={`font-mono text-[13px] font-bold ${
                        isActive ? "text-[#FF4A1C]" : "text-[#6D6765]"
                      }`}
                    >
                      {tab.index}
                    </span>
                    <h3
                      className={`text-[16px] sm:text-[17.5px] font-semibold tracking-[-0.015em] ${
                        isActive ? "text-white" : "text-[#A19B99]"
                      }`}
                    >
                      {tab.title}
                    </h3>
                  </div>

                  <Link
                    href={tab.href}
                    onClick={(e) => e.stopPropagation()}
                    className={`inline-flex items-center gap-1 font-mono text-[11.5px] px-2.5 py-1 rounded-full border transition ${
                      isActive
                        ? "border-[#FF4A1C]/45 text-[#FFB56B] bg-[#FF4A1C]/10 hover:bg-[#FF4A1C]/20"
                        : "border-[#221F20] text-[#6D6765] hover:text-white"
                    }`}
                  >
                    <span>{tab.ctaLabel}</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </Link>
                </div>

                <p
                  className={`mt-2.5 pl-7 text-[13.5px] leading-[1.55] transition-colors ${
                    isActive ? "text-[#A19B99]" : "text-[#6D6765]"
                  }`}
                >
                  {tab.description}
                </p>

                {isActive && !paused && (
                  <div
                    key={`bar-${activeIdx}`}
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#FF3819] via-[#F7641A] to-[#FFB56B] ep-tab-progress-bar"
                  />
                )}
                {isActive && paused && (
                  <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#FF4A1C]" />
                )}
              </div>
            );
          })}
        </div>

        {/* Right 62% (~7/12): Matte Obsidian #0B0A0C Visual Stage */}
        <div className="order-1 lg:order-2 lg:col-span-7 bg-[#0B0A0C] flex flex-col justify-between p-5 sm:p-8 lg:p-10 min-h-[380px] sm:min-h-[480px] relative overflow-hidden">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(circle at 50% 45%, rgba(255, 74, 28, 0.11) 0%, rgba(11, 10, 12, 0) 66%)",
            }}
          />

          <div className="relative z-10 flex-1 flex items-center justify-center">
            {activeIdx === 0 && (
              <div className="w-full max-w-[540px] mx-auto flex flex-col items-center">
                <img
                  src="/images/tab-01-checker.png"
                  alt="Z · E · R · O glowing 3D Bitcoin block artwork"
                  className="w-full max-h-[340px] object-contain ep-stage-mask select-none"
                />
              </div>
            )}

            {activeIdx === 1 && (
              <div className="w-full max-w-[560px] mx-auto bg-[#121114]/90 border border-[#221F20] p-4 sm:p-6 shadow-[0_24px_70px_rgba(0,0,0,0.6)]">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#221F20] font-mono text-[11px] text-[#A19B99]">
                  <span className="text-[#FFB56B] font-semibold">
                    ● UPCOMING 4-LETTER UNLOCK SCHEDULE
                  </span>
                  <span>BLOCKS #980,000 → #997,499</span>
                </div>
                <div className="space-y-2">
                  {CALENDAR_STAGE_DROPS.map((d) => (
                    <Link
                      key={d.name}
                      href={`/app/studio?name=${encodeURIComponent(d.name)}`}
                      className="flex items-center justify-between px-3.5 py-2.5 bg-[#0B0A0C] hover:bg-[#18161A] border border-[#221F20] hover:border-[#FF4A1C]/50 transition group"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-[15px] font-bold text-white group-hover:text-[#FFB56B]">
                          {d.name}
                        </span>
                        <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-[#FF4A1C]/15 text-[#FFB56B] border border-[#FF4A1C]/30">
                          RARITY {d.grade}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 font-mono text-[12px]">
                        <span className="hidden sm:inline text-[#6D6765] text-[10.5px]">
                          {d.tag}
                        </span>
                        <span className="text-white font-semibold">
                          #{d.block.toLocaleString()}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {activeIdx === 2 && (
              <div className="w-full max-w-[560px] mx-auto bg-[#121114]/90 border border-[#221F20] p-5 sm:p-6 shadow-[0_24px_70px_rgba(0,0,0,0.6)]">
                <div className="flex items-center justify-between pb-3 mb-5 border-b border-[#221F20] font-mono text-[11px]">
                  <span className="text-[#FF4A1C] font-semibold flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5" /> 3-STEP ANTI-BOT PROTECTION
                  </span>
                  <span className="text-[#22C55E]">HIDDEN FROM BOTS</span>
                </div>

                <div className="space-y-3.5 font-mono">
                  <div className="p-3.5 bg-[#0B0A0C] border border-[#221F20] flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] text-[#FFB56B]">STEP 1 · 2 HOURS BEFORE UNLOCK</div>
                      <div className="text-[13.5px] text-white font-semibold mt-0.5">
                        Lock Your Name in Private
                      </div>
                      <div className="text-[11px] text-[#6D6765] mt-0.5">
                        Your chosen name stays sealed so sniper bots cannot see it
                      </div>
                    </div>
                    <Lock className="w-5 h-5 text-[#FF4A1C] shrink-0" />
                  </div>

                  <div className="p-3.5 bg-[#0B0A0C] border border-[#FF4A1C]/40">
                    <div className="flex items-center justify-between text-[11px] text-[#FFB56B] mb-2">
                      <span>STEP 2 · 6-BLOCK SAFETY WAIT (~1 HOUR)</span>
                      <span>6 / 6 BLOCKS READY</span>
                    </div>
                    <div className="grid grid-cols-6 gap-1.5">
                      {[1, 2, 3, 4, 5, 6].map((c) => (
                        <div
                          key={c}
                          className="h-7 bg-gradient-to-t from-[#FF3819]/30 to-[#FFB56B]/30 border border-[#FF4A1C] flex items-center justify-center text-[11px] font-bold text-white"
                        >
                          {c}/6
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-3.5 bg-[#0B0A0C] border border-[#22C55E]/40 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] text-[#22C55E]">STEP 3 · BLOCK #980,552 (UNLOCK!)</div>
                      <div className="text-[13.5px] text-white font-semibold mt-0.5">
                        Instant Claim Straight to Your Wallet
                      </div>
                    </div>
                    <CheckCircle2 className="w-5 h-5 text-[#22C55E] shrink-0" />
                  </div>
                </div>
              </div>
            )}

            {activeIdx === 3 && (
              <div className="w-full max-w-[560px] mx-auto bg-[#121114]/90 border border-[#221F20] p-4 sm:p-6 shadow-[0_24px_70px_rgba(0,0,0,0.6)]">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#221F20] font-mono text-[11px]">
                  <span className="text-white font-semibold">
                    BULK NAME CHECKER · COMPARE UP TO 50 NAMES
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#FFB56B]">
                    <Download className="w-3 h-3" /> DOWNLOAD CSV
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono">
                  {BULK_STAGE_ITEMS.map((item) => (
                    <Link
                      key={item.name}
                      href={`/app/studio?name=${item.name}`}
                      className="p-2.5 bg-[#0B0A0C] hover:bg-[#18161A] border border-[#221F20] hover:border-[#FF4A1C]/50 transition"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[13.5px] font-bold text-white">{item.name}</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#FF4A1C]/20 text-[#FFB56B]">
                          {item.grade}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[10.5px] text-[#A19B99]">
                        <span>{item.block}</span>
                        <span className="text-[#FF521B]">{item.state}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Crisp Real HTML Telemetry Status Pills Below Stage */}
          <div className="relative z-10 mt-5 pt-4 border-t border-[#221F20]/80 flex flex-wrap items-center justify-center sm:justify-between gap-2.5 font-mono text-[11.5px]">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#121114] border border-[#FF4A1C]/40 text-[#FFB56B] font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-[#FF4A1C]" />
              {currentTab.pillLeft}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#121114] border border-[#221F20] text-white">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF521B]" />
              {currentTab.pillRight}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
