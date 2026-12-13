"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import { NameCheckerWidget } from "./NameCheckerWidget";
import { HeroPixelBlocks } from "./HeroPixelBlocks";

export function HeroBookend() {
  const caAddress =
    process.env.NEXT_PUBLIC_CA_ADDRESS?.trim() ||
    process.env.NEXT_PUBLIC_ETCHPAD_MINT?.trim() ||
    "";
  const [copied, setCopied] = useState(false);

  const handleCopyCa = async () => {
    if (!caAddress) return;
    try {
      await navigator.clipboard.writeText(caAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  return (
    <section className="px-4 lg:px-5 pt-[70px] sm:pt-[76px]">
      <div className="w-full mx-auto rounded-[20px] sm:rounded-[24px] ep-fiery-bookend border border-white/20 shadow-[0_24px_72px_rgba(255,56,25,0.16)]">
        {/* Breathing warm bottom-center bloom + fast 60fps subtle pixel block field + SVG film grain */}
        <div className="ep-fiery-bloom" />
        <HeroPixelBlocks />
        <div className="ep-film-grain z-[3]" />

        <div className="relative z-10 px-4 sm:px-10 md:px-14 py-9 sm:py-12 lg:py-15 min-h-[320px] sm:min-h-[395px] lg:min-h-[425px] flex flex-col items-center justify-center text-center">
          {/* Top CA Pill (Env-Backed via NEXT_PUBLIC_CA_ADDRESS / NEXT_PUBLIC_ETCHPAD_MINT) */}
          {caAddress ? (
            <button
              type="button"
              onClick={handleCopyCa}
              title="Copy $ETCHPAD Contract Address"
              className="inline-flex items-center gap-2 max-w-full px-3.5 py-1.5 rounded-full bg-[#0B0A0C]/62 hover:bg-[#0B0A0C]/80 backdrop-blur-md border border-white/30 text-white text-[11px] sm:text-[12.5px] font-pixel tracking-[0.02em] transition cursor-pointer"
            >
              <span className="w-1.5 h-1.5 rounded-none bg-[#22C55E] shrink-0 shadow-[0_0_8px_#22C55E]" />
              <span className="text-white/75 shrink-0">CA:</span>
              <span className="font-mono text-[11px] sm:text-[12px] truncate max-w-[180px] sm:max-w-[340px]">
                {caAddress}
              </span>
              {copied ? (
                <span className="inline-flex items-center gap-1 text-[#22C55E] text-[10.5px] shrink-0">
                  <Check className="w-3.5 h-3.5" />
                  COPIED
                </span>
              ) : (
                <Copy className="w-3.5 h-3.5 shrink-0 opacity-80" />
              )}
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 max-w-full px-4 py-1.5 rounded-full bg-[#0B0A0C]/62 backdrop-blur-md border border-white/30 text-white text-[11px] sm:text-[12.5px] font-pixel tracking-[0.04em]">
              <span className="w-1.5 h-1.5 rounded-none bg-[#FFB56B] shrink-0 shadow-[0_0_8px_#FFB56B]" />
              <span>CA · COMING SOON</span>
            </div>
          )}

          {/* Single Main Hero Description (No Subtext Underneath) with 3D Solana Coin replacing "o" */}
          <h1 className="mt-4 sm:mt-5 max-w-[830px] mx-auto font-pixel text-[20px] sm:text-[29px] md:text-[33px] lg:text-[36px] leading-[1.24] sm:leading-[1.18] tracking-[-0.02em] text-white drop-shadow-[0_2px_16px_rgba(11,10,12,0.22)]">
            Claim your 4-letter token name on Bitcoin powered by{" "}
            <span className="whitespace-nowrap">
              S
              <img
                src="/images/solana-coin.png"
                alt="o"
                className="inline-block w-[0.72em] h-[0.72em] rounded-full object-cover align-[-0.06em] mx-[0.02em] drop-shadow-[0_2px_10px_rgba(11,10,12,0.38)] select-none"
              />
              lana
            </span>{" "}
            and earn cbBTC for holding $ETCHPAD.
          </h1>

          {/* Dual-Mode Smart Input (4-Letter Name OR Solana Base58 Mint CA) */}
          <div className="mt-6 sm:mt-7 w-full">
            <NameCheckerWidget variant="hero" />
          </div>
        </div>
      </div>
    </section>
  );
}
