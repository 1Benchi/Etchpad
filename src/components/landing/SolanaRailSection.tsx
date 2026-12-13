"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, Copy } from "lucide-react";

const COLUMNS = [
  {
    num: "01",
    title: "Pay in SOL, Etch on Bitcoin",
    body: "No Bitcoin UTXOs or BTC browser wallet required. Pay etch fees in SOL with Phantom or Solflare and enter any bc1p... Taproot receiving address.",
  },
  {
    num: "02",
    title: "Lock #1 Sniper Slots with $ETCHPAD",
    body: "Instant Solana priority tie-breaker for contested 4-letter names before Block U-14. Outbid wallets get 100% refunded + 5% rebate; winning bids burn 50% forever.",
  },
  {
    num: "03",
    title: "Stack Daily cbBTC",
    body: "EtchPad service fees + $ETCHPAD Solana creator fees convert to cbBTC on Solana daily at 00:00 UTC. No staking or lockups—just hold 24h to qualify.",
  },
];

export function SolanaRailSection() {
  const etchpadMint =
    process.env.NEXT_PUBLIC_ETCHPAD_MINT?.trim() ||
    process.env.NEXT_PUBLIC_CA_ADDRESS?.trim() ||
    "";
  const pumpfunUrl =
    process.env.NEXT_PUBLIC_PUMPFUN_URL?.trim() ||
    (etchpadMint ? `https://pump.fun/coin/${etchpadMint}` : "https://pump.fun");

  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!etchpadMint) return;
    navigator.clipboard?.writeText(etchpadMint);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section
      id="solana-rail"
      className="ep-frame border-b border-[#221F20] ep-chisel-tl ep-chisel-tr bg-[#0B0A0C]"
    >
      {/* Top Eyebrow + Headline */}
      <div className="px-5 sm:px-10 pt-14 sm:pt-18 pb-9 text-center border-b border-[#221F20]">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#121114] border border-[#221F20] font-mono text-[11px] uppercase tracking-widest text-[#FFB56B]">
          <span>◎ SOLANA UTILITY × BITCOIN L1</span>
        </div>

        <h2 className="mt-3.5 text-[26px] sm:text-[38px] lg:text-[44px] leading-[1.08] font-bold tracking-[-0.03em] text-white">
          SOL in. 4-Letter Runes &amp; cbBTC out.
        </h2>

        <p className="mt-3 max-w-[630px] mx-auto text-[14.5px] sm:text-[15.5px] leading-[1.6] text-[#A19B99]">
          Use Solana speed and liquidity to claim permanent 4-letter names on Bitcoin, win contested
          sniper slots, and earn daily <span className="font-mono text-white">cbBTC</span> on
          Solana.
        </p>
      </div>

      {/* 3 Flush 0px Architectural Hairline Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-[#221F20]">
        {COLUMNS.map((col) => (
          <div
            key={col.num}
            className="p-6 sm:p-8 bg-[#0B0A0C] hover:bg-[#121114] transition-colors"
          >
            <div className="font-mono text-[12px] font-bold text-[#FF4A1C]">{col.num}</div>
            <h3 className="mt-2.5 text-[17px] font-semibold tracking-[-0.015em] text-white">
              {col.title}
            </h3>
            <p className="mt-2 text-[13.5px] leading-[1.6] text-[#A19B99]">{col.body}</p>
          </div>
        ))}
      </div>

      {/* Bottom Flush Action Bar: $ETCHPAD Solana CA Pill + Buy on Pump.fun + View /proof Ledger */}
      <div className="border-t border-[#221F20] bg-[#121114]/70 px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
        {etchpadMint ? (
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0B0A0C] border border-[#221F20] hover:border-[#FF4A1C]/60 font-mono text-[12px] text-white transition"
          >
            <span className="text-[#FFB56B] font-semibold">$ETCHPAD CA:</span>
            <span className="truncate max-w-[180px] sm:max-w-[300px] text-[#A19B99]">
              {etchpadMint}
            </span>
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#22C55E]" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#6D6765]" />
            )}
          </button>
        ) : (
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0B0A0C] border border-[#221F20] font-mono text-[12px]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FFB56B]" />
            <span className="text-[#FFB56B] font-semibold">$ETCHPAD CA</span>
            <span className="text-[#6D6765]">·</span>
            <span className="text-[#A19B99]">Launching on Solana</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={pumpfunUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#0B0A0C] hover:bg-[#18161A] border border-[#221F20] hover:border-[#3A3536] font-mono text-[12px] text-white transition"
          >
            <span>Buy on Pump.fun</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#FFB56B]" />
          </a>

          <Link
            href="/app/proof"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#FF4A1C] hover:bg-[#E63E12] font-mono text-[12px] font-semibold text-white transition"
          >
            <span>View /proof Ledger</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
