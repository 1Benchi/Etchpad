"use client";

import React, { useState } from "react";
import { Plus, Minus } from "lucide-react";

const FAQS = [
  {
    q: "How does EtchPad stop bots from stealing my name?",
    a: "If you try to claim a valuable name in a single public transaction, bots watching Bitcoin's waiting queue can see the name you want, pay a higher fee, and grab it first. EtchPad uses Bitcoin Runes' built-in 2-step protection: we lock your name privately 12 blocks early (like a sealed envelope nobody can read), wait 6 blocks (~1 hour) for Bitcoin to confirm your spot, and then finish your claim the moment your name unlocks.",
  },
  {
    q: "Why are 4-letter names unlocking at Block 980,000?",
    a: "When Bitcoin's official Runes token standard launched in April 2024, short names were locked so insiders couldn't hoard them all on Day 1. Every ~4 months (17,500 blocks), names get one letter shorter. Block 980,000 is the milestone where 4-letter names finally begin unlocking—about 26 new names every 10 minutes, counting backward from ZZZZ down to AAAA.",
  },
  {
    q: "Why does claiming a name only cost ~$1–$2 right now?",
    a: "During the April 2024 launch rush, Bitcoin network fees spiked so high that claiming a name cost over $600. Today, normal Bitcoin network fees are quiet, so locking and claiming a permanent 4-letter name typically costs around $1 to $2 in standard network fees.",
  },
  {
    q: "What is the difference between 'Keep 100%' and 'Fair Launch'?",
    a: "If you choose 'Keep 100%', the entire supply of your new token is sent straight to your own Bitcoin wallet when claimed. If you choose 'Fair Launch (Open Mint)', you set how many tokens each person gets per mint and a max limit so anyone in the community can mint your token until it sells out.",
  },
  {
    q: "What perks do I get for holding $ETCHPAD?",
    a: "Holding $ETCHPAD unlocks 0% EtchPad platform fees whenever you create or reserve names, full 50-name bulk checking with CSV downloads, and priority automatic fee-boosting when competing for high-demand 4-letter names.",
  },
  {
    q: "Where can I trade my token after I claim it?",
    a: "Every Bitcoin Rune name is 100% unique—no duplicates can ever exist. As soon as your claim confirms on Bitcoin, your token is automatically recognized and tradable on major Bitcoin marketplaces including Magic Eden, UniSat, OKX Wallet, and DotSwap.",
  },
  {
    q: "What new features are coming next?",
    a: "Our next release adds Telegram & Discord alerts before your favorite names unlock, fair priority slots for famous names like PEPE, SATS, and DOGE, multi-wallet batch tools for communities, and live fee-radar alerts.",
  },
];

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="ep-frame border-b border-[#221F20] ep-chisel-tl ep-chisel-tr">
      <div className="px-5 sm:px-10 pt-16 sm:pt-24 pb-10 sm:pb-12 text-center border-b border-[#221F20]">
        <div className="font-mono text-[11px] uppercase tracking-widest text-[#FF4A1C]">
          COMMON QUESTIONS
        </div>
        <h2 className="mt-3 text-[28px] sm:text-[40px] lg:text-[46px] leading-[1.08] font-bold tracking-[-0.03em] text-white">
          Everything explained in plain English.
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
