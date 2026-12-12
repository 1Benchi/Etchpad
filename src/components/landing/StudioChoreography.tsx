"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, CheckCircle2, Shield } from "lucide-react";
import { encodeRunestone } from "@/lib/runes/runestone";

const STUDIO_PROPS = [
  {
    num: "01",
    title: "Pick your name, dots & symbol",
    detail: "Click between letters to add clean • spacer dots (like Z•E•R•O) and pick a currency icon—zero coding needed.",
  },
  {
    num: "02",
    title: "Keep all tokens or open a public mint",
    detail: "Send 100% of the token supply straight to your wallet, or let anyone in the community mint fairly.",
  },
  {
    num: "03",
    title: "Ready to trade automatically",
    detail: "Once claimed on Bitcoin, your token automatically appears on Magic Eden, UniSat, OKX, and DotSwap.",
  },
];

export function StudioChoreography() {
  const [armedPulse, setArmedPulse] = useState(true);
  const [copiedHex, setCopiedHex] = useState(false);

  useEffect(() => {
    const t = setInterval(() => {
      setArmedPulse((v) => !v);
    }, 3800);
    return () => clearInterval(t);
  }, []);

  const zeroRunestone = useMemo(
    () =>
      encodeRunestone({
        spacedName: "Z•E•R•O",
        symbol: "Ø",
        divisibility: 2,
        mode: "premine",
        premineTokens: 21_000_000n,
        pointer: 1,
      }),
    []
  );

  const copyHex = () => {
    navigator.clipboard?.writeText(zeroRunestone.scriptHex);
    setCopiedHex(true);
    setTimeout(() => setCopiedHex(false), 1800);
  };

  return (
    <section className="ep-frame border-b border-[#221F20] ep-chisel-tl ep-chisel-tr">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left 42% (~5/12): Eyebrow, H2, 3 Numbered Props & CTAs */}
        <div className="lg:col-span-5 p-6 sm:p-10 lg:p-12 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#221F20]">
          <div>
            <div className="font-mono text-[11.5px] font-semibold uppercase tracking-[0.14em] text-[#FF4A1C]">
              LAUNCH STUDIO
            </div>

            <h2 className="mt-3.5 text-[28px] sm:text-[38px] lg:text-[42px] leading-[1.1] font-bold tracking-[-0.03em] text-white">
              Create your Bitcoin token in 3 simple steps.
            </h2>

            <div className="mt-8 divide-y divide-[#221F20] border-y border-[#221F20]">
              {STUDIO_PROPS.map((prop) => (
                <div key={prop.num} className="py-4">
                  <div className="flex items-baseline gap-3">
                    <span className="font-mono text-[12px] font-bold text-[#FF4A1C]">
                      {prop.num}
                    </span>
                    <h3 className="text-[15px] font-semibold text-white">{prop.title}</h3>
                  </div>
                  <p className="mt-1.5 pl-7 text-[13px] leading-[1.55] text-[#A19B99]">
                    {prop.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/app/studio?name=Z%E2%80%A2E%E2%80%A2R%E2%80%A2O"
              className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-white text-[#0B0A0C] hover:bg-white/90 font-semibold text-[13.5px] transition"
            >
              <span>Open Launch Studio</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/app/docs"
              className="inline-flex items-center justify-center h-11 px-5 rounded-full bg-[#121114] hover:bg-[#18161A] border border-[#221F20] text-white font-medium text-[13.5px] transition"
            >
              How it works
            </Link>
          </div>
        </div>

        {/* Right 58% (~7/12): Dual Overlapping Cards on Desktop, Clean Vertical Stack on Mobile */}
        <div className="lg:col-span-7 p-5 sm:p-10 lg:p-12 bg-[#0B0A0C] relative flex flex-col justify-center gap-4 lg:gap-0 overflow-hidden">
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(circle at 60% 45%, rgba(255, 74, 28, 0.12) 0%, rgba(11, 10, 12, 0) 68%)",
            }}
          />

          {/* Card 1: Foreground EtchPad Studio Configuration Card */}
          <div className="relative z-20 w-full lg:max-w-[440px] rounded-[16px] bg-[#121114] border border-[#221F20] p-5 sm:p-6 shadow-[0_24px_64px_rgba(0,0,0,0.65)] lg:transition-transform lg:duration-500 lg:hover:-translate-y-1">
            <div className="flex items-center justify-between pb-3.5 border-b border-[#221F20]">
              <div className="flex items-center gap-2">
                <img
                  src="/images/etchpad-logo.png"
                  alt="EtchPad"
                  className="w-5 h-5 rounded object-cover"
                />
                <span className="text-[13px] font-semibold text-white">EtchPad Studio</span>
              </div>
              <span className="font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-[#FF4A1C]/15 text-[#FFB56B] border border-[#FF4A1C]/35">
                STEP 3 OF 3
              </span>
            </div>

            <div className="mt-4 space-y-3 font-mono text-[12.5px]">
              <div className="flex items-center justify-between p-3 rounded-xl bg-[#0B0A0C] border border-[#221F20]">
                <span className="text-[#A19B99]">Token Name · Icon</span>
                <span className="text-white font-bold text-[15px]">Z•E•R•O · Ø</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-[#0B0A0C] border border-[#221F20]">
                  <div className="text-[10.5px] text-[#6D6765]">TOKEN SUPPLY</div>
                  <div className="mt-0.5 text-white font-semibold">100% To You</div>
                  <div className="text-[11px] text-[#A19B99]">21,000,000.00 Ø</div>
                </div>
                <div className="p-3 rounded-xl bg-[#0B0A0C] border border-[#221F20]">
                  <div className="text-[10.5px] text-[#6D6765]">CLAIM SPEED</div>
                  <div className="mt-0.5 text-[#FFB56B] font-semibold">Priority Fast</div>
                  <div className="text-[11px] text-[#A19B99]">+ Anti-Bot Boost</div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3.5 border-t border-[#221F20] flex items-center justify-between">
              <span className="font-mono text-[11px] text-[#A19B99]">
                Private Lock Ready
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full font-mono text-[12px] font-semibold transition-all duration-500 ${
                  armedPulse
                    ? "bg-[#FF4A1C] text-white shadow-[0_0_24px_rgba(255,74,28,0.45)]"
                    : "bg-[#FF4A1C]/20 text-[#FFB56B] border border-[#FF4A1C]/50"
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                Reserved for Block #980,552
              </span>
            </div>
          </div>

          {/* Card 2: Overlapping Bitcoin Token Data Card */}
          <div className="relative z-10 w-full lg:max-w-[460px] lg:ml-auto lg:-mt-6 rounded-[16px] bg-[#141216] border border-[#2B2729] p-5 sm:p-6 shadow-[0_28px_70px_rgba(0,0,0,0.75)]">
            <div className="flex items-center justify-between pb-3 border-b border-[#221F20]">
              <span className="font-mono text-[11.5px] uppercase tracking-wider text-[#A19B99] flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[#FF4A1C]" />
                Auto-Generated Bitcoin Token Data
              </span>
              <button
                type="button"
                onClick={copyHex}
                className="inline-flex items-center gap-1 font-mono text-[11px] text-[#FFB56B] hover:text-white transition"
              >
                {copiedHex ? (
                  <>
                    <Check className="w-3 h-3" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" /> Copy data
                  </>
                )}
              </button>
            </div>

            <div className="mt-3 p-3 rounded-xl bg-[#0B0A0C] border border-[#221F20] font-mono text-[12px] break-all leading-relaxed">
              <span className="text-[#FF4A1C] font-bold">6a5d</span>
              <span className="text-zinc-200">{zeroRunestone.scriptHex.slice(4)}</span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-[11px]">
              <div className="p-2 rounded-lg bg-[#0B0A0C] border border-[#221F20]">
                <div className="text-[#6D6765]">STANDARD</div>
                <div className="text-white font-semibold">Bitcoin Runes</div>
              </div>
              <div className="p-2 rounded-lg bg-[#0B0A0C] border border-[#221F20]">
                <div className="text-[#6D6765]">SPACER DOTS</div>
                <div className="text-white font-semibold">3 Dots On</div>
              </div>
              <div className="p-2 rounded-lg bg-[#0B0A0C] border border-[#221F20]">
                <div className="text-[#6D6765]">PRIVATE SEAL</div>
                <div className="text-[#FFB56B] font-semibold">Hidden</div>
              </div>
            </div>

            <div className="mt-3.5 pt-3 border-t border-[#221F20] flex flex-wrap items-center justify-between gap-2 font-mono text-[11.5px]">
              <span className="text-white">Safety Wait: 6/6 Blocks Done</span>
              <span className="inline-flex items-center gap-1.5 text-[#22C55E] font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Ready for Block #980,552
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
