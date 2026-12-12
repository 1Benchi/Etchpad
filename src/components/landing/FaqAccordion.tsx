"use client";

import React, { useState } from "react";
import { Plus, Minus } from "lucide-react";

const FAQS = [
  {
    q: "How does the 6-block Commit Shield stop front-running?",
    a: "Per the official Bitcoin Runes protocol (COMMIT_CONFIRMATIONS = 6), a Rune name cannot be etched in a single public transaction. EtchPad broadcasts a hidden Taproot P2TR Commit TX at Block U - 12 whose Merkle-tweaked public key conceals your target Rune name from mempool observers. After sealing 6 confirmations by Block U - 6, EtchPad broadcasts the pre-signed Reveal TX (nLockTime = U) the instant Block U - 1 mines.",
  },
  {
    q: "How are 4-letter Rune unlock blocks calculated?",
    a: "EtchPad implements the exact bijective base-26 BigInt formula from ordinals/ord (crates/ordinals/src/rune.rs). Runes activated at Block 840,000 for 13+ character names and unlock one shorter character tier every 17,500 blocks in continuous reverse-alphabetical order. Block 980,000 unlocks ZZZZ down to ZZZA, progressing ~26.11 four-letter names per block until AAAA unlocks at Block 997,499 (followed by ZZZ at 997,500).",
  },
  {
    q: "Why does etching cost ~$1–$2 today vs. ~$600 in April 2024?",
    a: "During the April 2024 Halving (Block 840,000), Bitcoin mempool fees spiked past 800+ sat/vB, pushing a ~340 vByte Commit + Reveal Rune etch over $600. In low-congestion sub-2 sat/vB mempool regimes, the exact same 2-transaction Taproot Commit + Reveal bundle (~154 vB commit + ~190 vB reveal + 546 sat recipient output) costs roughly 1,200–2,500 sats (~$1.20–$2.50).",
  },
  {
    q: "What is the difference between 100% Premine and Open Mint?",
    a: "In 100% Premine mode, the entire supply is minted directly to your Taproot bc1p... wallet inside the Reveal transaction (Terms flag unset). In Open Mint fair-launch mode, you define a per-mint token amount, maximum mint cap, optional creator premine, and optional block window so anyone on Bitcoin can mint units until the cap fills.",
  },
  {
    q: "What utility does holding $ETCHPAD unlock?",
    a: "Verified $ETCHPAD holders receive 0% EtchPad platform fees on all Launch Studio etchings and queued sniper orders, unlocked 50-name batch Hiro scanning with CSV export, and priority automated RBF fee-bumping rules during contested grail blocks.",
  },
  {
    q: "Where can my Rune be traded once etched?",
    a: "Every etched Bitcoin Rune is 100% unique forever on Bitcoin L1 (no duplicate tickers exist in Runes) and is automatically detected by standard ord indexers across Magic Eden, UniSat Marketplace, OKX Web3 DEX, DotSwap AMM, and Ordiscan.",
  },
  {
    q: "What is coming in the EtchPad Phase 2 Roadmap?",
    a: "Phase 2 introduces Sealed Priority Slot Auctions for hyper-contested grail drops (PEPE, DOGE, SATS, GOLD), automated Telegram & Discord U-20 block alerts, 100+ UTXO batch fan-out splitters for mint teams, and a real-time U-1 Mempool Contention Monitor.",
  },
];

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0); // Item 1 expanded by default

  return (
    <section className="ep-frame border-b border-[#221F20] ep-chisel-tl ep-chisel-tr">
      <div className="px-5 sm:px-10 pt-16 sm:pt-24 pb-10 sm:pb-12 text-center border-b border-[#221F20]">
        <div className="font-mono text-[11px] uppercase tracking-widest text-[#FF4A1C]">
          PROTOCOL FAQ
        </div>
        <h2 className="mt-3 text-[28px] sm:text-[40px] lg:text-[46px] leading-[1.08] font-bold tracking-[-0.03em] text-white">
          Questions builders ask first.
        </h2>
      </div>

      <div className="divide-y divide-[#221F20]">
        {FAQS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.q} className="bg-[#0B0A0C] hover:bg-[#121114]/60 transition-colors">
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="w-full px-5 sm:px-10 py-5 sm:py-6 flex items-center justify-between gap-4 text-left"
                aria-expanded={isOpen}
              >
                <div className="flex items-baseline gap-3.5">
                  <span className="font-mono text-[12px] text-[#6D6765]">
                    0{idx + 1}
                  </span>
                  <span className="text-[15.5px] sm:text-[17px] font-semibold tracking-[-0.015em] text-white">
                    {item.q}
                  </span>
                </div>
                <span className="shrink-0 w-7 h-7 rounded-full bg-[#121114] border border-[#221F20] flex items-center justify-center text-[#A19B99]">
                  {isOpen ? <Minus className="w-3.5 h-3.5 text-[#FF4A1C]" /> : <Plus className="w-3.5 h-3.5" />}
                </span>
              </button>

              {isOpen && (
                <div className="px-5 sm:px-10 pb-6 pl-12 sm:pl-[68px] pr-6 sm:pr-16">
                  <p className="text-[14px] sm:text-[15px] leading-[1.65] text-[#A19B99] max-w-[880px]">
                    {item.a}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
