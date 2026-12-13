import React from "react";
import Link from "next/link";
import { Shield, Terminal, Coins, Rocket, ArrowRight, Cpu } from "lucide-react";

const PHASE_2_ITEMS = [
  {
    tag: "COMING NEXT · 01",
    title: "Fair Priority Slots for Famous Names",
    body: "Private priority spots for super popular names like PEPE, SATS, DOGE, and GOLD so EtchPad users don't accidentally bid against each other.",
  },
  {
    tag: "COMING NEXT · 02",
    title: "Telegram & Discord Unlock Alerts",
    body: "Get an automatic message on Telegram or Discord ~3 hours before any name on your watchlist is about to unlock.",
  },
  {
    tag: "COMING NEXT · 03",
    title: "Multi-Claim Wallet Helper",
    body: "Prepare your wallet in one click when you want to claim several 4-letter names in the same day without waiting between transactions.",
  },
  {
    tag: "COMING NEXT · 04",
    title: "Live Network Rush Monitor",
    body: "See how busy Bitcoin is right before a major drop and let EtchPad automatically adjust your speed up to your chosen safety limit.",
  },
];

export default function DocsPage() {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <div className="font-mono text-[11px] uppercase tracking-widest text-[#FF4A1C] font-semibold">
          EASY START-TO-FINISH GUIDE
        </div>
        <h1 className="mt-1 text-[24px] sm:text-[32px] font-bold tracking-[-0.025em]">
          How EtchPad Works (In Plain English)
        </h1>
        <p className="mt-1.5 text-[14px] text-[var(--ep-secondary)] max-w-[740px]">
          New to Bitcoin token names? Here is everything you need to know about why 4-letter names
          are unlocking at Block 980,000 and how EtchPad helps you claim them safely.
        </p>
      </div>

      {/* Section 1: Block 980,000 Unlock Story */}
      <section className="rounded-[16px] ep-app-surface border p-5 sm:p-7 space-y-4">
        <div className="flex items-center gap-2 font-mono text-[12px] font-bold text-[#FF4A1C]">
          <Terminal className="w-4 h-4" />
          <span>01 · THE BIG IDEA</span>
        </div>
        <h2 className="text-[19px] font-bold">
          Why 4-letter names on Bitcoin are like 4-letter .com domains
        </h2>
        <p className="text-[14px] leading-[1.65] text-[var(--ep-secondary)]">
          On Bitcoin&apos;s official token standard (called <strong>Runes</strong>), every token
          name is <strong>100% one-of-a-kind forever</strong>. Once someone claims a name like{" "}
          <span className="font-mono font-semibold text-[var(--ep-ink)]">ZERO</span> or{" "}
          <span className="font-mono font-semibold text-[var(--ep-ink)]">SATS</span>, nobody else
          can ever create another token with that name. When Runes launched in April 2024, short
          names were locked so early insiders couldn&apos;t grab them all on Day 1. Every ~4 months,
          names unlock one letter shorter—and at{" "}
          <span className="font-mono font-semibold text-[var(--ep-ink)]">Block 980,000</span>, the
          4-letter era finally begins:
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-[12px]">
          <div className="p-4 rounded-xl ep-app-track border">
            <div className="text-[var(--ep-muted)]">5-LETTER NAMES</div>
            <div className="mt-1 text-[15px] font-bold">#962,500 – #979,999</div>
            <div className="mt-1 text-[var(--ep-secondary)]">ZZZZZ down to AAAAA</div>
          </div>
          <div className="p-4 rounded-xl bg-[#FF4A1C]/12 border border-[#FF4A1C]/45">
            <div className="text-[#FF4A1C] font-bold">4-LETTER NAMES (NOW)</div>
            <div className="mt-1 text-[15px] font-bold">#980,000 – #997,499</div>
            <div className="mt-1 text-[var(--ep-secondary)]">~26 new names every 10 mins</div>
          </div>
          <div className="p-4 rounded-xl ep-app-track border">
            <div className="text-[var(--ep-muted)]">3-LETTER NAMES (LATER)</div>
            <div className="mt-1 text-[15px] font-bold">#997,500 – #1,014,999</div>
            <div className="mt-1 text-[var(--ep-secondary)]">ZZZ down to AAA (~1 per block)</div>
          </div>
        </div>
      </section>

      {/* Section 2: Anti-Bot Protection */}
      <section
        id="commit-shield"
        className="rounded-[16px] ep-app-surface border p-5 sm:p-7 space-y-4"
      >
        <div className="flex items-center gap-2 font-mono text-[12px] font-bold text-[#FF4A1C]">
          <Shield className="w-4 h-4" />
          <span>02 · STAYING SAFE FROM BOTS</span>
        </div>
        <h2 className="text-[19px] font-bold">
          How our 2-Step &quot;Sealed Envelope&quot; stops bots from stealing your name
        </h2>
        <p className="text-[14px] leading-[1.65] text-[var(--ep-secondary)]">
          On Bitcoin, unconfirmed transactions wait in a public queue before being finalized. If you
          tried to claim a great 4-letter name in plain sight, automated bots would read the name
          you want, pay a slightly higher fee, and steal it right in front of you. Here is how
          EtchPad protects you automatically:
        </p>

        <ol className="space-y-2.5 text-[13.5px] text-[var(--ep-secondary)] list-decimal pl-5">
          <li>
            <strong className="text-[var(--ep-ink)]">
              Step 1 — Private Lock (2 hours before unlock):
            </strong>{" "}
            EtchPad places a hidden reservation on Bitcoin—like a sealed envelope. Nobody watching
            Bitcoin can tell which 4-letter name is inside.
          </li>
          <li>
            <strong className="text-[var(--ep-ink)]">
              Step 2 — 6-Block Safety Wait (~1 hour):
            </strong>{" "}
            Bitcoin confirms your sealed reservation across 6 blocks while the name is still locked,
            securing your spot ahead of time.
          </li>
          <li>
            <strong className="text-[var(--ep-ink)]">
              Step 3 — Instant Claim at Unlock:
            </strong>{" "}
            The exact moment your name&apos;s unlock block arrives, EtchPad opens the envelope to
            finish your claim and delivers the tokens directly to your Bitcoin wallet. Even if a bot
            sees it then, it&apos;s too late for them—because they didn&apos;t wait out the 1-hour
            safety lock!
          </li>
        </ol>
      </section>

      {/* Section 3: Easy Token Creation & $ETCHPAD Perks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section id="runestone" className="rounded-[16px] ep-app-surface border p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 font-mono text-[12px] font-bold text-[#FF4A1C]">
            <Cpu className="w-4 h-4" />
            <span>03 · NO CODING NEEDED</span>
          </div>
          <h3 className="text-[17px] font-bold">
            EtchPad handles all the Bitcoin tech behind the scenes
          </h3>
          <p className="text-[13.5px] leading-[1.6] text-[var(--ep-secondary)]">
            You simply pick your 4-letter name, optional dots (like{" "}
            <span className="font-mono">Z•E•R•O</span>), a symbol, and how many tokens to create.
            EtchPad automatically builds the official Bitcoin token data and delivers everything to
            your connected wallet (Xverse, UniSat, Leather, or OKX).
          </p>
          <p id="worker" className="text-[13.5px] leading-[1.6] text-[var(--ep-secondary)]">
            Want to practice first? You can explore every tool in <strong>Preview Mode</strong>{" "}
            without connecting a wallet or spending a single cent.
          </p>
        </section>

        <section
          id="etchpad-token"
          className="rounded-[16px] ep-app-surface border p-5 sm:p-6 space-y-3"
        >
          <div className="flex items-center gap-2 font-mono text-[12px] font-bold text-[#FF4A1C]">
            <Coins className="w-4 h-4" />
            <span>04 · $ETCHPAD SOLANA UTILITY &amp; DAILY cbBTC</span>
          </div>
          <h3 className="text-[17px] font-bold">Pay in SOL, Lock #1 Slots &amp; Stack cbBTC</h3>
          <ul className="space-y-2 text-[13.5px] text-[var(--ep-secondary)]">
            <li>
              • <strong>Pay in SOL (No BTC Wallet Needed):</strong> Pay Bitcoin etch fees with
              Phantom and receive Runes at any <span className="font-mono">bc1p…</span> address.
            </li>
            <li>
              • <strong>0% Platform Fee + Gold X Card:</strong> Automatic for Phantom wallets
              holding the <span className="font-mono">$ETCHPAD</span> Pro threshold.
            </li>
            <li>
              • <strong>#1 Priority Sniper Slots:</strong> Win contested 4-letter names before{" "}
              <span className="font-mono">U-14</span> (100% refund + 5% outbid rebate; 50% of
              winning bid burned forever).
            </li>
            <li>
              • <strong>Daily 00:00 UTC cbBTC Drops:</strong> Protocol service fees + Solana creator
              fees convert to <span className="font-mono">cbBTC</span> on Solana (24h hold, zero
              staking, verified at <Link href="/app/proof" className="text-[#FF4A1C] underline">/app/proof</Link>).
            </li>
          </ul>
        </section>
      </div>

      {/* Section 4: Upcoming Features Roadmap */}
      <section id="roadmap" className="rounded-[16px] ep-app-surface border p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 font-mono text-[12px] font-bold text-[#FF4A1C]">
              <Rocket className="w-4 h-4" />
              <span>05 · WHAT&apos;S COMING NEXT</span>
            </div>
            <h2 className="mt-1 text-[19px] font-bold">Upcoming Features Roadmap</h2>
          </div>

          <Link
            href="/app/studio"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#FF4A1C] text-white text-[12.5px] font-semibold"
          >
            Try Launch Studio <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PHASE_2_ITEMS.map((item) => (
            <div key={item.tag} className="p-4 rounded-xl ep-app-track border">
              <div className="font-mono text-[11px] text-[#FF4A1C] font-bold">{item.tag}</div>
              <h3 className="mt-1 text-[15px] font-semibold">{item.title}</h3>
              <p className="mt-1.5 text-[13px] leading-[1.55] text-[var(--ep-secondary)]">
                {item.body}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
