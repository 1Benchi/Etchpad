import React from "react";
import Link from "next/link";

const FOOTER_COLUMNS = [
  {
    heading: "Product",
    links: [
      { label: "Name & CA Checker", href: "/app/checker" },
      { label: "4-Letter Calendar", href: "/app/calendar" },
      { label: "Launch Studio (SOL/BTC)", href: "/app/studio" },
      { label: "cbBTC /proof Ledger", href: "/app/proof" },
      { label: "50-Name Bulk Check", href: "/app/bulk" },
    ],
  },
  {
    heading: "How It Works",
    links: [
      { label: "Beginner's Guide", href: "/app/docs" },
      { label: "Anti-Bot Protection", href: "/app/docs#commit-shield" },
      { label: "How Tokens Work", href: "/app/docs#runestone" },
      { label: "Upcoming Features", href: "/app/docs#roadmap" },
    ],
  },
  {
    heading: "Marketplaces",
    links: [
      { label: "Magic Eden", href: "https://magiceden.io/runes", external: true },
      { label: "UniSat Market", href: "https://unisat.io/runes/market", external: true },
      { label: "Ordiscan Explorer", href: "https://ordiscan.com", external: true },
      { label: "Mempool.space", href: "https://mempool.space", external: true },
    ],
  },
  {
    heading: "More",
    links: [
      { label: "$ETCHPAD Perks", href: "/app/docs#etchpad-token" },
      { label: "Official Runes Guide", href: "https://docs.ordinals.com/runes.html", external: true },
      { label: "Hiro Data API", href: "https://docs.hiro.so/bitcoin/runes", external: true },
      { label: "Auto-Claim Worker", href: "/app/docs#worker" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-[#221F20] bg-[#0B0A0C]">
      <div className="max-w-[1120px] mx-auto px-5 sm:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left Brand Column */}
          <div className="lg:col-span-4">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <img
                src="/images/etchpad-logo.png"
                alt="EtchPad logo"
                width={28}
                height={28}
                className="w-7 h-7 rounded-md object-cover ring-1 ring-white/15"
              />
              <span className="text-[17px] font-semibold tracking-[-0.02em] text-white">
                EtchPad
              </span>
              <span className="font-mono text-[11px] px-2 py-0.5 rounded-full bg-[#121114] border border-[#221F20] text-[#FFB56B]">
                $ETCHPAD
              </span>
            </Link>

            <p className="mt-3.5 text-[13.5px] leading-[1.6] text-[#A19B99] max-w-[340px]">
              Check 4-letter Bitcoin names, track upcoming drops, and claim your own one-of-a-kind
              Bitcoin token safely starting at Block 980,000.
            </p>

            <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#121114] border border-[#221F20] font-mono text-[11px] text-[#A19B99]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
              You keep full wallet custody · Live Bitcoin data
            </div>
          </div>

          {/* Right 4 Columns */}
          <div className="lg:col-span-8 grid grid-cols-2 md:grid-cols-4 gap-8">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading}>
                <h3 className="font-mono text-[11.5px] uppercase tracking-wider text-white font-semibold">
                  {col.heading}
                </h3>
                <ul className="mt-3.5 space-y-2.5">
                  {col.links.map((lnk) => (
                    <li key={lnk.label}>
                      {"external" in lnk && lnk.external ? (
                        <a
                          href={lnk.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[13.5px] text-[#A19B99] hover:text-white transition-colors"
                        >
                          {lnk.label}
                        </a>
                      ) : (
                        <Link
                          href={lnk.href}
                          className="text-[13.5px] text-[#A19B99] hover:text-white transition-colors"
                        >
                          {lnk.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Transparency & Copyright Bar */}
        <div className="mt-12 pt-6 border-t border-[#221F20] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[12px] text-[#6D6765]">
          <p>
            © {new Date().getFullYear()} EtchPad ($ETCHPAD). Self-custodial Bitcoin launchpad. Live
            block numbers and network fees come directly from Bitcoin mainnet.
          </p>
          <p className="font-mono">
            4-Letter Unlock Window: Blocks #980,000–#997,499
          </p>
        </div>
      </div>
    </footer>
  );
}
