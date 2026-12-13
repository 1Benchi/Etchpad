import React from "react";

const VENUES = [
  { name: "Solana", tag: "PAY IN SOL" },
  { name: "Phantom", tag: "SOL WALLET" },
  { name: "Pump.fun", tag: "$ETCHPAD" },
  { name: "cbBTC", tag: "DAILY YIELD" },
  { name: "Xverse", tag: "BTC WALLET" },
  { name: "UniSat", tag: "RUNES MARKET" },
  { name: "Magic Eden", tag: "RUNES DEX" },
  { name: "DotSwap", tag: "RUNES AMM" },
  { name: "Ordiscan", tag: "EXPLORER" },
  { name: "Hiro API", tag: "LIVE DATA" },
  { name: "Mempool.space", tag: "BTC BLOCKS" },
];

export function EcosystemMarquee() {
  const loopItems = [...VENUES, ...VENUES];

  return (
    <section className="ep-frame mt-8 border-t border-b border-[#221F20] ep-chisel-tl ep-chisel-tr">
      <div className="px-5 sm:px-10 py-8 sm:py-10 text-center border-b border-[#221F20]">
        <p className="text-[15px] sm:text-[18px] leading-[1.5] tracking-[-0.015em] max-w-[820px] mx-auto">
          <span className="font-semibold text-white">
            <span className="font-mono">456,976</span> unique 4-letter Bitcoin Runes.
          </span>{" "}
          <span className="text-[#A19B99]">
            Pay in SOL with Phantom — delivered straight to Bitcoin L1 &amp; indexed across top
            venues.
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
