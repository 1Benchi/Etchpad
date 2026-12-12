"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useBitcoinStatus } from "@/lib/hooks/useBitcoinStatus";

const TRUST_ITEMS = [
  "Block 980,000 Live Schedule",
  "Exact ordinals/ord BigInt Math",
  "6-Block Taproot Commit Shield",
  "Xverse, UniSat, Leather & OKX",
  "Instant Magic Eden & UniSat Trading",
  "$ETCHPAD 0% Platform Fee Utility",
];

export function FinalCtaBookend() {
  const { data: btcStatus } = useBitcoinStatus();
  const feePill = btcStatus ? `${btcStatus.fees.standard} sat/vB` : "Sub-2 sat/vB";
  const tickerLoop = [...TRUST_ITEMS, ...TRUST_ITEMS];

  return (
    <section className="px-4 lg:px-5 pt-10 sm:pt-14 pb-8">
      <div className="w-full mx-auto rounded-[24px] ep-fiery-bookend border border-white/20 shadow-[0_30px_90px_rgba(255,56,25,0.16)]">
        <div className="ep-fiery-bloom" />
        <div className="ep-film-grain" />

        {/* Decorative Floating Angled Glass Runestone Pills (Desktop ONLY — hidden on mobile for zero collision!) */}
        <div
          style={{ "--ep-rot": "-8deg" } as React.CSSProperties}
          className="hidden lg:flex ep-float-tile absolute top-10 left-10 z-10 px-3.5 py-1.5 rounded-full bg-[#0B0A0C]/40 backdrop-blur-md border border-white/25 font-mono text-[12px] font-bold text-white"
        >
          Z•Z•Z•Z · #980,000
        </div>
        <div
          style={{ "--ep-rot": "7deg", animationDelay: "1.1s" } as React.CSSProperties}
          className="hidden lg:flex ep-float-tile absolute top-12 right-12 z-10 px-3.5 py-1.5 rounded-full bg-[#0B0A0C]/40 backdrop-blur-md border border-white/25 font-mono text-[12px] font-bold text-white"
        >
          S•A•T•S · #985,365
        </div>
        <div
          style={{ "--ep-rot": "6deg", animationDelay: "2.2s" } as React.CSSProperties}
          className="hidden lg:flex ep-float-tile absolute bottom-24 left-14 z-10 px-3.5 py-1.5 rounded-full bg-[#0B0A0C]/40 backdrop-blur-md border border-white/25 font-mono text-[12px] font-bold text-white"
        >
          ₿ · 6 CONFS SEALED
        </div>
        <div
          style={{ "--ep-rot": "-6deg", animationDelay: "1.7s" } as React.CSSProperties}
          className="hidden lg:flex ep-float-tile absolute bottom-24 right-14 z-10 px-3.5 py-1.5 rounded-full bg-[#0B0A0C]/40 backdrop-blur-md border border-white/25 font-mono text-[12px] font-bold text-white"
        >
          P•E•P•E · {feePill}
        </div>

        <div className="relative z-10 px-5 sm:px-10 pt-14 sm:pt-20 pb-12 sm:pb-16 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#0B0A0C]/40 backdrop-blur-md border border-white/25 font-mono text-[11.5px] text-white">
            <span>$ETCHPAD · BITCOIN RUNES LAUNCHPAD</span>
          </div>

          <h2 className="mt-5 max-w-[760px] mx-auto text-[30px] sm:text-[46px] lg:text-[56px] leading-[1.06] font-bold tracking-[-0.035em] text-white">
            Claim your 4-letter Rune at Block 980,000.
          </h2>

          <p className="mt-4 max-w-[560px] mx-auto text-[14.5px] sm:text-[16.5px] leading-[1.55] text-white/90">
            Verify any ticker in milliseconds, arm a 6-block Taproot Commit Shield, and receive
            100% unique Bitcoin L1 tokens straight to your wallet.
          </p>

          <div className="mt-7 sm:mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/app/studio"
              className="inline-flex items-center gap-2 h-11 sm:h-12 px-6 rounded-full bg-white text-[#0B0A0C] hover:bg-white/92 font-semibold text-[14px] transition shadow-lg"
            >
              <span>Open the app</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/app/calendar"
              className="inline-flex items-center justify-center h-11 sm:h-12 px-6 rounded-full bg-[#0B0A0C]/45 hover:bg-[#0B0A0C]/65 backdrop-blur-md border border-white/30 text-white font-semibold text-[14px] transition"
            >
              Browse calendar
            </Link>
          </div>
        </div>

        {/* Bottom Frosted Infinite Trust Ticker */}
        <div className="relative z-10 border-t border-white/20 bg-[#0B0A0C]/35 backdrop-blur-md py-3 overflow-hidden">
          <div className="ep-marquee-track items-center font-mono text-[12px] text-white/95">
            {tickerLoop.map((item, i) => (
              <span key={`${item}-${i}`} className="px-5 flex items-center gap-3">
                <span className="text-[#FFB56B]">•</span>
                <span>{item}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
