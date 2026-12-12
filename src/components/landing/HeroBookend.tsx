"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { NameCheckerWidget } from "./NameCheckerWidget";
import { HeroPixelBlocks } from "./HeroPixelBlocks";

export function HeroBookend() {
  const caAddress = process.env.NEXT_PUBLIC_CA_ADDRESS?.trim() || "";
  const [copiedCa, setCopiedCa] = useState(false);

  const handleCopyCa = () => {
    if (!caAddress) return;
    navigator.clipboard?.writeText(caAddress);
    setCopiedCa(true);
    setTimeout(() => setCopiedCa(false), 1800);
  };

  return (
    <section className="px-4 lg:px-5 pt-[70px] sm:pt-[76px]">
      <div className="w-full mx-auto rounded-[20px] sm:rounded-[24px] ep-fiery-bookend border border-white/20 shadow-[0_24px_72px_rgba(255,56,25,0.16)]">
        {/* Breathing warm bottom-center bloom + fast 60fps subtle pixel block field + SVG film grain */}
        <div className="ep-fiery-bloom" />
        <HeroPixelBlocks />
        <div className="ep-film-grain z-[3]" />

        <div className="relative z-10 px-4 sm:px-10 md:px-14 py-9 sm:py-13 lg:py-16 min-h-[330px] sm:min-h-[410px] lg:min-h-[440px] flex flex-col items-center justify-center text-center">
          {/* Public CA Environment Variable Pill ("CA · COMING SOON" until NEXT_PUBLIC_CA_ADDRESS is set on Vercel) */}
          {caAddress ? (
            <button
              type="button"
              onClick={handleCopyCa}
              title="Click to copy contract address"
              className="inline-flex items-center gap-2 max-w-full px-3.5 py-1.5 rounded-full bg-[#0B0A0C]/60 hover:bg-[#0B0A0C]/78 backdrop-blur-md border border-white/30 text-white text-[11px] sm:text-[12.5px] font-pixel tracking-[0.02em] transition cursor-pointer"
            >
              <span className="w-1.5 h-1.5 rounded-none bg-[#22C55E] shrink-0 shadow-[0_0_8px_#22C55E]" />
              <span className="text-[#FFB56B] shrink-0">CA:</span>
              <span className="truncate max-w-[210px] sm:max-w-[380px]">{caAddress}</span>
              {copiedCa ? (
                <span className="inline-flex items-center gap-1 text-[#22C55E] shrink-0">
                  <Check className="w-3.5 h-3.5" />
                  <span>COPIED</span>
                </span>
              ) : (
                <Copy className="w-3.5 h-3.5 shrink-0 opacity-80" />
              )}
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 max-w-full px-3.5 py-1.5 rounded-full bg-[#0B0A0C]/58 backdrop-blur-md border border-white/25 text-white text-[11px] sm:text-[12.5px] font-pixel tracking-[0.03em] select-none">
              <span className="w-1.5 h-1.5 rounded-none bg-[#FFB56B] shrink-0 shadow-[0_0_8px_#FFB56B]" />
              <span className="text-[#FFB56B]">CA</span>
              <span className="text-white/45">·</span>
              <span>COMING SOON</span>
            </div>
          )}

          {/* Readable Vercel Geist Pixel Square Headline */}
          <h1 className="mt-4 sm:mt-5 max-w-[800px] mx-auto font-pixel text-[26px] sm:text-[42px] lg:text-[50px] leading-[1.14] sm:leading-[1.08] tracking-[-0.02em] text-white drop-shadow-[0_2px_16px_rgba(11,10,12,0.22)]">
            Claim 4-letter names on Bitcoin, yours forever.
          </h1>

          {/* Simple, Beginner-Friendly Pixel Caption */}
          <p className="mt-3 sm:mt-4 max-w-[620px] mx-auto font-pixel text-[12.5px] sm:text-[15px] leading-[1.55] tracking-[-0.005em] text-white/95 drop-shadow-[0_1px_10px_rgba(11,10,12,0.18)]">
            Unique 4-letter token names unlock on Bitcoin every 10 minutes starting at Block
            980,000. Search any name below to see when it unlocks and reserve it before bots do.
          </p>

          {/* Balanced Live Instant Name Checker */}
          <div className="mt-6 sm:mt-7 w-full">
            <NameCheckerWidget variant="hero" />
          </div>
        </div>
      </div>
    </section>
  );
}
