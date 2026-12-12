import React from "react";

const VENUES = [
  { name: "Xverse", tag: "WALLET" },
  { name: "UniSat", tag: "WALLET & MARKET" },
  { name: "Leather", tag: "WALLET" },
  { name: "OKX Wallet", tag: "WALLET & DEX" },
  { name: "Magic Eden", tag: "MARKETPLACE" },
  { name: "DotSwap", tag: "INSTANT SWAP" },
  { name: "Ordiscan", tag: "EXPLORER" },
  { name: "Hiro API", tag: "LIVE DATA" },
  { name: "Mempool.space", tag: "BITCOIN BLOCKS" },
];

export function EcosystemMarquee() {
  const loopItems = [...VENUES, ...VENUES];

  return (
    <section className="ep-frame mt-8 border-t border-b border-[#221F20] ep-chisel-tl ep-chisel-tr">
      <div className="px-5 sm:px-10 py-8 sm:py-10 text-center border-b border-[#221F20]">
        <p className="text-[15px] sm:text-[18px] leading-[1.5] tracking-[-0.015em] max-w-[820px] mx-auto">
          <span className="font-semibold text-white">
            <span className="font-mono">456,976</span> one-of-a-kind 4-letter names unlocking on
            Bitcoin.
          </span>{" "}
          <span className="text-[#A19B99]">
            Works automatically with major Bitcoin wallets and marketplaces.
          </span>
        </p>
      </div>

      <div className="py-5 overflow-hidden ep-marquee-fade bg-[#0B0A0C]">
        <div className="ep-marquee-track items-center">
          {loopItems.map((venue, idx) => (
            <div
              key={`${venue.name}-${idx}`}
              className="flex items-center gap-3 px-7 sm:px-9 border-r border-[#221F20]/70 select-none"
            >
              <span className="text-[15px] sm:text-[16px] font-semibold tracking-[-0.02em] text-[#A19B99] hover:text-white transition-colors">
                {venue.name}
              </span>
              <span className="text-[10px] font-mono tracking-widest text-[#6D6765] uppercase">
                {venue.tag}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
