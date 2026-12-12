"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Sparkles, CheckCircle2 } from "lucide-react";
import { NameCheckerWidget } from "@/components/landing/NameCheckerWidget";
import { unlockHeight } from "@/lib/runes/ord-math";
import { gradeRuneRarity } from "@/lib/runes/rarity";

const BENCHMARKS = [
  "AGENT",
  "AAAAA",
  "ZZZZ",
  "ZOOM",
  "ZERO",
  "WOLF",
  "TIER",
  "SATS",
  "RUNE",
  "PEPE",
  "MOON",
  "MEME",
  "GOLD",
  "DOGE",
  "BANK",
  "AAAA",
  "ZZZ",
];

function CheckerPageContent() {
  const searchParams = useSearchParams();
  const initialName = searchParams.get("name") || "Z•E•R•O";

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <div className="font-mono text-[11px] uppercase tracking-widest text-[#FF4A1C] font-semibold">
          EXACT ORDINALS/ORD PROTOCOL MATH
        </div>
        <h1 className="mt-1 text-[24px] sm:text-[32px] font-bold tracking-[-0.025em]">
          Instant Name Checker &amp; Rarity Appraiser
        </h1>
        <p className="mt-1.5 text-[14px] text-[var(--ep-secondary)] max-w-[680px]">
          Verify any 1–28 letter Bitcoin Rune name against real-time Hiro mainnet indexers, compute
          its exact unlock block, grade scarcity, and export a 1600×900 X Unlock Card.
        </p>
      </div>

      {/* Main Checker Card */}
      <div className="p-5 sm:p-8 rounded-[16px] ep-app-surface border">
        <NameCheckerWidget variant="app" initialName={initialName} />
      </div>

      {/* Rarity Grader Legend */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            grade: "S",
            name: "Grail Tier",
            desc: "Pure repeating monographs (ZZZZ), 3-letter names, and category-defining tickers (SATS, PEPE, ZERO, GOLD).",
          },
          {
            grade: "A",
            name: "Prime",
            desc: "Symmetric 4-letter palindromes (NOON, OTTO) and high-demand dictionary brands (WOLF, ZOOM, BOLT).",
          },
          {
            grade: "B",
            name: "Clean 4L",
            desc: "Pronounceable 4-letter tickers in the scarce 456,976 Block 980,000–997,499 window.",
          },
          {
            grade: "C",
            name: "Standard",
            desc: "Longer 5–28 character phrases and already-unlocked long-form community Runes.",
          },
        ].map((tier) => (
          <div key={tier.grade} className="p-4 rounded-[14px] ep-app-surface border">
            <div className="flex items-center gap-2 font-mono text-[12px] font-bold text-[#FF4A1C]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                GRADE {tier.grade} · {tier.name}
              </span>
            </div>
            <p className="mt-2 text-[12.5px] leading-[1.5] text-[var(--ep-secondary)]">
              {tier.desc}
            </p>
          </div>
        ))}
      </div>

      {/* Verified 17 Reference Unlock Milestones */}
      <div className="rounded-[16px] ep-app-surface border overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--ep-border)] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#22C55E]" />
              Verified ordinals/ord Unlock Reference Milestones
            </h2>
            <p className="text-[12.5px] text-[var(--ep-secondary)]">
              Click any milestone ticker to pre-load Launch Studio with its exact target block.
            </p>
          </div>
          <span className="font-mono text-[11px] text-[var(--ep-muted)]">
            17 / 17 VITEST VERIFIED
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse font-mono text-[12.5px]">
            <thead>
              <tr className="border-b border-[var(--ep-border)] ep-app-track text-[11px] uppercase text-[var(--ep-muted)]">
                <th className="py-3 px-4">Ticker</th>
                <th className="py-3 px-4">Tier</th>
                <th className="py-3 px-4">Exact Unlock Block</th>
                <th className="py-3 px-4">Pre-Commit (U-12)</th>
                <th className="py-3 px-4">Grade</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ep-border)]">
              {BENCHMARKS.map((name) => {
                const block = unlockHeight(name);
                const rarity = gradeRuneRarity(name);
                return (
                  <tr key={name} className="ep-app-hover transition-colors">
                    <td className="py-3 px-4 font-bold">{name}</td>
                    <td className="py-3 px-4 text-[var(--ep-secondary)]">{name.length}L</td>
                    <td className="py-3 px-4 font-semibold">#{block.toLocaleString()}</td>
                    <td className="py-3 px-4 text-[var(--ep-secondary)]">
                      #{(block - 12).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-[#FF4A1C]/15 text-[#FF4A1C] font-bold text-[11px]">
                        {rarity.grade}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/app/studio?name=${encodeURIComponent(name)}`}
                        className="inline-flex items-center gap-1 text-[#FF4A1C] hover:underline font-semibold"
                      >
                        Queue <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function CheckerPage() {
  return (
    <Suspense fallback={<div className="p-8 font-mono text-sm">Loading Name Checker…</div>}>
      <CheckerPageContent />
    </Suspense>
  );
}
