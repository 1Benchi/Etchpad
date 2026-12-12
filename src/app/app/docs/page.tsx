import React from "react";
import Link from "next/link";
import { Shield, Terminal, Coins, Rocket, ArrowRight, Cpu } from "lucide-react";

const PHASE_2_ITEMS = [
  {
    tag: "PHASE 2.1",
    title: "Sealed Priority Slot Auctions",
    body: "Zero-leak sealed-bid priority ordering for hyper-contested grail drops (PEPE #987,285, SATS #985,365, DOGE #995,112, GOLD #993,088) so EtchPad users never compete blind against each other.",
  },
  {
    tag: "PHASE 2.2",
    title: "Telegram & Discord U-20 Block Alerts",
    body: "Real-time webhook & bot notifications 20 blocks (~3.3 hours) before any watched 4-letter ticker enters its U-12 Taproot pre-commit window.",
  },
  {
    tag: "PHASE 2.3",
    title: "Automated 100+ UTXO Batch Fan-Out",
    body: "1-transaction Taproot UTXO splitter preparing 100+ clean payment inputs for high-throughput open minting and parallel 4-letter block sweeps.",
  },
  {
    tag: "PHASE 2.4",
    title: "Live U-1 Mempool Contention Monitor",
    body: "Sub-second Mempool.space WebSocket radar tracking rival OP_RETURN 0x6a5d reveal fee rates during Block U-1 and triggering bounded RBF replacements.",
  },
];

export default function DocsPage() {
  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <div className="font-mono text-[11px] uppercase tracking-widest text-[#FF4A1C] font-semibold">
          PROTOCOL SPECIFICATION &amp; ARCHITECTURE
        </div>
        <h1 className="mt-1 text-[24px] sm:text-[32px] font-bold tracking-[-0.025em]">
          Bitcoin Block 980,000 Guide &amp; Roadmap
        </h1>
        <p className="mt-1.5 text-[14px] text-[var(--ep-secondary)] max-w-[740px]">
          How continuous reverse-alphabetical Runes unlocking works in{" "}
          <span className="font-mono">ordinals/ord</span>, why 6-block Taproot commit-reveal
          prevents mempool front-running, and what is next for{" "}
          <span className="font-mono font-semibold">$ETCHPAD</span>.
        </p>
      </div>

      {/* Section 1: Block 980,000 Unlock Math */}
      <section className="rounded-[16px] ep-app-surface border p-5 sm:p-7 space-y-4">
        <div className="flex items-center gap-2 font-mono text-[12px] font-bold text-[#FF4A1C]">
          <Terminal className="w-4 h-4" />
          <span>01 · CONTINUOUS BASE-26 UNLOCK SCHEDULE</span>
        </div>
        <h2 className="text-[19px] font-bold">
          Why Block 980,000 unlocks all 456,976 four-letter Runes
        </h2>
        <p className="text-[14px] leading-[1.65] text-[var(--ep-secondary)]">
          When Casey Rodarmor&apos;s Runes protocol activated at Bitcoin Halving Block{" "}
          <span className="font-mono font-semibold text-[var(--ep-ink)]">840,000</span>, only names
          with 13 to 28 letters (<span className="font-mono">STEPS[12]</span> and above) were
          unlocked to prevent early namespace squatting. Every{" "}
          <span className="font-mono font-semibold text-[var(--ep-ink)]">17,500 blocks</span>{" "}
          (<span className="font-mono">210,000 / 12</span>, ~121.5 days), one shorter character
          tier unlocks linearly in reverse-alphabetical order (<span className="font-mono">Z…Z</span>{" "}
          down to <span className="font-mono">A…A</span>):
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-[12px]">
          <div className="p-4 rounded-xl ep-app-track border">
            <div className="text-[var(--ep-muted)]">5-LETTER TIER</div>
            <div className="mt-1 text-[15px] font-bold">#962,500 – #979,999</div>
            <div className="mt-1 text-[var(--ep-secondary)]">ZZZZZ → AAAAA (~679/blk)</div>
          </div>
          <div className="p-4 rounded-xl bg-[#FF4A1C]/12 border border-[#FF4A1C]/45">
            <div className="text-[#FF4A1C] font-bold">4-LETTER TIER (FOCUS)</div>
            <div className="mt-1 text-[15px] font-bold">#980,000 – #997,499</div>
            <div className="mt-1 text-[var(--ep-secondary)]">ZZZZ → AAAA (~26.11/blk)</div>
          </div>
          <div className="p-4 rounded-xl ep-app-track border">
            <div className="text-[var(--ep-muted)]">3-LETTER TIER</div>
            <div className="mt-1 text-[15px] font-bold">#997,500 – #1,014,999</div>
            <div className="mt-1 text-[var(--ep-secondary)]">ZZZ → AAA (~1.004/blk)</div>
          </div>
        </div>
      </section>

      {/* Section 2: 6-Block Commit Shield */}
      <section
        id="commit-shield"
        className="rounded-[16px] ep-app-surface border p-5 sm:p-7 space-y-4"
      >
        <div className="flex items-center gap-2 font-mono text-[12px] font-bold text-[#FF4A1C]">
          <Shield className="w-4 h-4" />
          <span>02 · COMMIT_CONFIRMATIONS = 6</span>
        </div>
        <h2 className="text-[19px] font-bold">
          Taproot Commit-Reveal Anti-Front-Run Architecture
        </h2>
        <p className="text-[14px] leading-[1.65] text-[var(--ep-secondary)]">
          If Runes allowed single-transaction etching, any mining pool or mempool sniper seeing
          your unconfirmed transaction could copy your ticker and outbid your fee rate. To stop
          this, <span className="font-mono">ord</span> enforces{" "}
          <span className="font-mono font-semibold text-[var(--ep-ink)]">
            Runestone::COMMIT_CONFIRMATIONS = 6
          </span>
          :
        </p>

        <ol className="space-y-2.5 text-[13.5px] text-[var(--ep-secondary)] list-decimal pl-5">
          <li>
            <strong className="text-[var(--ep-ink)]">U - 12 Hidden Taproot Pre-Commit:</strong>{" "}
            EtchPad embeds the stripped little-endian bytes of your Rune integer inside a Tapscript
            leaf (<span className="font-mono">OP_0 OP_IF &lt;commitment&gt; OP_ENDIF</span>).
            On-chain, only a 32-byte Schnorr tweaked public key is visible—zero plaintext leaks.
          </li>
          <li>
            <strong className="text-[var(--ep-ink)]">U - 12 → U - 6 Confirmation Seal:</strong>{" "}
            Your Commit UTXO matures across 6 Bitcoin blocks while the target name is still
            protocol-locked.
          </li>
          <li>
            <strong className="text-[var(--ep-ink)]">
              Exact-Block Reveal (<span className="font-mono">nLockTime = U</span>):
            </strong>{" "}
            The instant Block <span className="font-mono">U - 1</span> mines, the Reveal TX
            spending your 6-conf Commit UTXO becomes valid for Block{" "}
            <span className="font-mono">U</span>. Even if a rival sees your reveal in the mempool at{" "}
            <span className="font-mono">U - 1</span>, they cannot front-run you unless they also
            pre-committed that exact same name 6+ blocks earlier!
          </li>
        </ol>
      </section>

      {/* Section 3: Runestone Encoding & Standalone Sniper Worker */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section id="runestone" className="rounded-[16px] ep-app-surface border p-5 sm:p-6 space-y-3">
          <div className="flex items-center gap-2 font-mono text-[12px] font-bold text-[#FF4A1C]">
            <Cpu className="w-4 h-4" />
            <span>03 · LEB128 RUNESTONE ENCODING &amp; WORKER</span>
          </div>
          <h3 className="text-[17px] font-bold">
            OP_RETURN 0x6a 0x5d &amp; Standalone Sniper Daemon
          </h3>
          <p className="text-[13.5px] leading-[1.6] text-[var(--ep-secondary)]">
            Every Reveal TX carries a compact <span className="font-mono">OP_RETURN OP_13</span>{" "}
            (<span className="font-mono">0x6a5d</span>) script encoding tag-value pairs as unsigned
            LEB128 varints (Flags, Rune ID, Divisibility, Spacers bitmask, Unicode Symbol, Premine,
            Mint Amount, Cap, Pointer).
          </p>
          <p id="worker" className="text-[13.5px] leading-[1.6] text-[var(--ep-secondary)]">
            The included <span className="font-mono">/worker/sniper.ts</span> daemon subscribes to
            Mempool.space WebSockets + Blockstream REST failover, running in safe{" "}
            <span className="font-mono">NETWORK=signet</span> /{" "}
            <span className="font-mono">DRY_RUN=true</span> mode by default.
          </p>
        </section>

        <section
          id="etchpad-token"
          className="rounded-[16px] ep-app-surface border p-5 sm:p-6 space-y-3"
        >
          <div className="flex items-center gap-2 font-mono text-[12px] font-bold text-[#FF4A1C]">
            <Coins className="w-4 h-4" />
            <span>04 · $ETCHPAD ECOSYSTEM UTILITY</span>
          </div>
          <h3 className="text-[17px] font-bold">Zero-Fee Etching &amp; Pro Sniper Perks</h3>
          <ul className="space-y-2 text-[13.5px] text-[var(--ep-secondary)]">
            <li>• <strong>0% Platform Fee:</strong> Waives the standard 1,500 sat launch fee.</li>
            <li>• <strong>50-Name Batch Radar:</strong> Full batch Hiro lookups &amp; CSV export.</li>
            <li>
              • <strong>Priority RBF Loop:</strong> Automated mempool fee replacement up to your
              configured <span className="font-mono">maxRbfSatVb</span> ceiling.
            </li>
            <li>
              • <strong>Phase 2 Slot Access:</strong> Priority participation in sealed slot auctions.
            </li>
          </ul>
        </section>
      </div>

      {/* Section 4: Phase 2 Roadmap */}
      <section id="roadmap" className="rounded-[16px] ep-app-surface border p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 font-mono text-[12px] font-bold text-[#FF4A1C]">
              <Rocket className="w-4 h-4" />
              <span>05 · PHASE 2 ENGINEERING ROADMAP</span>
            </div>
            <h2 className="mt-1 text-[19px] font-bold">Next-Generation Contention Tooling</h2>
          </div>

          <Link
            href="/app/studio"
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#FF4A1C] text-white text-[12.5px] font-semibold"
          >
            Launch Studio <ArrowRight className="w-3.5 h-3.5" />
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
