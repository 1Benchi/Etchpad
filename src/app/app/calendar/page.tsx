"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, Sparkles, Clock } from "lucide-react";
import { CURATED_DROPS, DropCategory } from "@/lib/runes/curated-drops";
import {
  estimateUnlockDate,
  formatBlockCountdown,
  getBlockUnlockStream,
} from "@/lib/runes/ord-math";
import { useBitcoinStatus } from "@/lib/hooks/useBitcoinStatus";
import type { RarityGrade } from "@/lib/runes/rarity";

type FilterTab = "all" | "next_7_days" | DropCategory;

const CATEGORY_TABS: Array<{ id: FilterTab; label: string }> = [
  { id: "all", label: `All Curated (${CURATED_DROPS.length})` },
  { id: "next_7_days", label: "Dropping Next 7 Days" },
  { id: "crypto_tickers", label: "Crypto Tickers" },
  { id: "english_words", label: "English Words" },
  { id: "repeating_palindromes", label: "Repeating & Palindromes" },
  { id: "three_letter_preview", label: "3-Letter Preview (997,500+)" },
];

export default function CalendarPage() {
  const router = useRouter();
  const { data: btcStatus } = useBitcoinStatus();
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [gradeFilter, setGradeFilter] = useState<"ALL" | RarityGrade>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [streamMode, setStreamMode] = useState<"live" | "980k">("live");

  const tipHeight = btcStatus?.height ?? null;

  const streamBlock =
    streamMode === "980k" ? 980_000 : tipHeight !== null ? tipHeight + 1 : 980_000;
  const nextBlockStream = useMemo(
    () => getBlockUnlockStream(streamBlock, 26),
    [streamBlock]
  );

  const filteredDrops = useMemo(() => {
    const q = searchQuery.trim().toUpperCase();

    return CURATED_DROPS.filter((drop) => {
      if (gradeFilter !== "ALL" && drop.grade !== gradeFilter) {
        return false;
      }
      if (q && !drop.name.includes(q) && !drop.note.toUpperCase().includes(q)) {
        return false;
      }

      if (activeTab === "all") return true;
      if (activeTab === "next_7_days") {
        if (tipHeight === null) {
          return drop.unlockBlock <= 981_008;
        }
        // 7 days = ~1,008 blocks; if tip is > 1,008 blocks before 980,000, show upcoming drops up to 981,008 so view is rich & actionable
        const upper = Math.max(tipHeight + 1008, 981_008);
        return drop.unlockBlock >= tipHeight && drop.unlockBlock <= upper;
      }

      return drop.category === activeTab;
    });
  }, [activeTab, gradeFilter, searchQuery, tipHeight]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-widest text-[#FF4A1C] font-semibold">
            BLOCK 980,000 → 997,499 SCHEDULE
          </div>
          <h1 className="mt-1 text-[24px] sm:text-[32px] font-bold tracking-[-0.025em]">
            Curated 4-Letter Drop Calendar
          </h1>
          <p className="mt-1 text-[14px] text-[var(--ep-secondary)]">
            {CURATED_DROPS.length} high-conviction 4-letter, 5-letter &amp; 3-letter names. Click
            any row to arm an exact-block order in Launch Studio.
          </p>
        </div>

        <div className="font-mono text-[12px] px-3.5 py-2 rounded-full ep-app-surface border self-start sm:self-auto">
          ~26.11 4L names / block · ~156 / hr
        </div>
      </div>

      {/* Live "Next Block Stream" Strip */}
      <div className="rounded-[16px] ep-app-surface border p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 font-mono text-[12px]">
            <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse" />
            <span className="font-bold">
              NEXT BLOCK STREAM · #{nextBlockStream.height.toLocaleString()}
            </span>
            <span className="text-[var(--ep-muted)]">
              ({nextBlockStream.totalCount.toLocaleString()} unlocking:{" "}
              {nextBlockStream.firstUnlocked} → {nextBlockStream.lastUnlocked})
            </span>
          </div>

          <div className="inline-flex rounded-full ep-app-track border p-0.5 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => setStreamMode("live")}
              className={`px-3 py-1 rounded-full transition ${
                streamMode === "live"
                  ? "bg-[#FF4A1C] text-white"
                  : "text-[var(--ep-secondary)]"
              }`}
            >
              {tipHeight ? `Tip+1 (#${(tipHeight + 1).toLocaleString()})` : "Live Tip+1"}
            </button>
            <button
              type="button"
              onClick={() => setStreamMode("980k")}
              className={`px-3 py-1 rounded-full transition ${
                streamMode === "980k"
                  ? "bg-[#FF4A1C] text-white"
                  : "text-[var(--ep-secondary)]"
              }`}
            >
              #980,000 Genesis 4L
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {nextBlockStream.names.map((name) => (
            <Link
              key={name}
              href={`/app/studio?name=${encodeURIComponent(name)}`}
              className="shrink-0 px-2.5 py-1 rounded-lg ep-app-track border hover:border-[#FF4A1C] font-mono text-[12px] font-semibold transition"
            >
              {name}
            </Link>
          ))}
        </div>
      </div>

      {/* Category & Search Controls */}
      <div className="space-y-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 h-9 px-3.5 rounded-full text-[12.5px] font-medium transition ${
                activeTab === tab.id
                  ? "bg-[#FF4A1C] text-white"
                  : "ep-app-surface border text-[var(--ep-secondary)] hover:text-[var(--ep-ink)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-[400px]">
            <Search className="w-4 h-4 text-[var(--ep-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter 270+ tickers or notes (e.g. PEPE, palindrome, gold)…"
              className="w-full h-10 pl-10 pr-4 rounded-full ep-app-surface border text-[13px] focus:outline-none focus:border-[#FF4A1C]"
            />
          </div>

          <div className="flex items-center gap-1.5 font-mono text-[11.5px]">
            <span className="text-[var(--ep-muted)] mr-1">Rarity:</span>
            {(["ALL", "S", "A", "B"] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGradeFilter(g)}
                className={`px-3 py-1 rounded-full border transition ${
                  gradeFilter === g
                    ? "bg-[#FF4A1C] text-white border-[#FF4A1C]"
                    : "ep-app-surface text-[var(--ep-secondary)]"
                }`}
              >
                {g === "ALL" ? "All" : `Grade ${g}`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Curated Drops Table */}
      <div className="rounded-[16px] ep-app-surface border overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-[var(--ep-border)] flex items-center justify-between font-mono text-[11.5px] text-[var(--ep-muted)]">
          <span>SHOWING {filteredDrops.length} CURATED RUNES</span>
          <span>CLICK ANY ROW TO LAUNCH / QUEUE</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--ep-border)] ep-app-track font-mono text-[11px] uppercase text-[var(--ep-muted)]">
                <th className="py-3 px-4">Rune</th>
                <th className="py-3 px-4 hidden md:table-cell">Thesis / Category</th>
                <th className="py-3 px-4">Grade</th>
                <th className="py-3 px-4">Unlock Block</th>
                <th className="py-3 px-4">Countdown</th>
                <th className="py-3 px-4 text-right">Studio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ep-border)] text-[13px]">
              {filteredDrops.map((drop) => {
                const cd =
                  tipHeight !== null ? formatBlockCountdown(drop.unlockBlock, tipHeight) : null;
                const estDate =
                  tipHeight !== null ? estimateUnlockDate(drop.unlockBlock, tipHeight) : null;
                const isLive = cd ? cd.blocksRemaining === 0 : false;

                return (
                  <tr
                    key={drop.name}
                    onClick={() =>
                      router.push(`/app/studio?name=${encodeURIComponent(drop.spacedSuggestion)}`)
                    }
                    className="cursor-pointer ep-app-hover transition-colors group"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-mono font-bold text-[15px] group-hover:text-[#FF4A1C] transition-colors">
                        {drop.spacedSuggestion}
                      </div>
                      <div className="font-mono text-[11px] text-[var(--ep-muted)] md:hidden">
                        {drop.note}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 hidden md:table-cell text-[var(--ep-secondary)]">
                      {drop.note}
                    </td>

                    <td className="py-3.5 px-4 font-mono">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          drop.grade === "S"
                            ? "bg-[#FF4A1C]/15 text-[#FF4A1C]"
                            : "ep-app-track border text-[var(--ep-secondary)]"
                        }`}
                      >
                        <Sparkles className="w-3 h-3" />
                        {drop.grade}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-mono font-semibold">
                      #{drop.unlockBlock.toLocaleString()}
                    </td>

                    <td className="py-3.5 px-4 font-mono text-[12px]">
                      {cd ? (
                        isLive ? (
                          <span className="text-[#22C55E] font-semibold">Unlocked Window</span>
                        ) : (
                          <div>
                            <span className="inline-flex items-center gap-1 font-semibold">
                              <Clock className="w-3 h-3 text-[#FF4A1C]" />
                              {cd.shortLabel}
                            </span>
                            <div className="text-[11px] text-[var(--ep-muted)]">
                              {cd.blocksRemaining.toLocaleString()} blks
                              {estDate
                                ? ` · ${estDate.toLocaleDateString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                  })}`
                                : ""}
                            </div>
                          </div>
                        )
                      ) : (
                        <span className="text-[var(--ep-muted)]">Syncing…</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono text-[12px]">
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full ep-app-track border group-hover:border-[#FF4A1C] group-hover:text-[#FF4A1C] font-semibold transition">
                        {isLive ? "Etch" : "Queue"}
                        <ArrowRight className="w-3 h-3" />
                      </span>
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
