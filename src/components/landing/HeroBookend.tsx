"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { NameCheckerWidget } from "./NameCheckerWidget";
import { HeroPixelBlocks } from "./HeroPixelBlocks";

export function HeroBookend() {
  return (
    <section className="px-4 lg:px-5 pt-[70px] sm:pt-[76px]">
      <div className="w-full mx-auto rounded-[20px] sm:rounded-[24px] ep-fiery-bookend border border-white/20 shadow-[0_24px_72px_rgba(255,56,25,0.16)]">
        {/* Breathing warm bottom-center bloom + fast 60fps subtle pixel block field + SVG film grain */}
        <div className="ep-fiery-bloom" />
        <HeroPixelBlocks />
        <div className="ep-film-grain z-[3]" />

        <div className="relative z-10 px-4 sm:px-10 md:px-14 py-9 sm:py-13 lg:py-16 min-h-[340px] sm:min-h-[420px] lg:min-h-[450px] flex flex-col items-center justify-center text-center">
          {/* Top Announcement Pill */}
          <Link
            href="/app/proof"
            className="inline-flex items-center gap-2 max-w-full px-3.5 py-1.5 rounded-full bg-[#0B0A0C]/60 hover:bg-[#0B0A0C]/78 backdrop-blur-md border border-white/30 text-white text-[10.5px] sm:text-[12.5px] font-pixel tracking-[0.02em] transition"
          >
            <span className="w-1.5 h-1.5 rounded-none bg-[#22C55E] shrink-0 shadow-[0_0_8px_#22C55E]" />
            <span className="truncate">
              Block 980,000 Live Window · Pay in SOL · Stack Daily cbBTC
            </span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0 opacity-85" />
          </Link>

          {/* Readable Vercel Geist Pixel Square Headline */}
          <h1 className="mt-4 sm:mt-5 max-w-[840px] mx-auto font-pixel text-[25px] sm:text-[42px] lg:text-[50px] leading-[1.14] sm:leading-[1.08] tracking-[-0.02em] text-white drop-shadow-[0_2px_16px_rgba(11,10,12,0.22)]">
            Claim 4-letter names on Bitcoin. Powered by Solana.
          </h1>

          {/* Exact Updated Hero Description */}
          <p className="mt-3 sm:mt-4 max-w-[660px] mx-auto font-pixel text-[12.5px] sm:text-[15px] leading-[1.55] tracking-[-0.005em] text-white/95 drop-shadow-[0_1px_10px_rgba(11,10,12,0.18)]">
            Claim 4-letter Bitcoin Runes at Block 980,000+ using Solana. Paste any Solana CA, pay
            etch fees in SOL, lock #1 sniper slots with $ETCHPAD &amp; stack cbBTC.
          </p>

          {/* Dual-Mode Smart Input (4-Letter Name OR Solana Base58 Mint CA) */}
          <div className="mt-6 sm:mt-7 w-full">
            <NameCheckerWidget variant="hero" />
          </div>
        </div>
      </div>
    </section>
  );
}
