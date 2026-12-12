"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Download, ArrowRight, Layers, ArrowUpDown, AlertCircle } from "lucide-react";
import type { RarityGrade } from "@/lib/runes/rarity";

interface BulkScanRow {
  name: string;
  length: number;
  unlockBlock: number;
  blocksRemaining: number | null;
  daysLeft: number | null;
  countdownLabel: string;
  grade: RarityGrade;
  rarityScore: number;
  rarityLabel: string;
  status: "TAKEN" | "UNLOCKED" | "LOCKED" | "UNKNOWN";
  txId: string | null;
  estimatedSats: number | null;
  estimatedUsd: number | null;
}

const PRESETS: Record<string, string[]> = {
  "Top 20 Crypto": [
    "SATS",
    "RUNE",
    "PEPE",
    "DOGE",
    "MOON",
    "MEME",
    "GOLD",
    "HYPE",
    "DEFI",
    "SWAP",
    "MINT",
    "BURN",
    "HODL",
    "BULL",
    "PUMP",
    "CHAD",
    "HASH",
    "NODE",
    "SEED",
    "UTXO",
  ],
  "Next 10 Repeating": [
    "ZZZZ",
    "YYYY",
    "XXXX",
    "WWWW",
    "VVVV",
    "UUUU",
    "TTTT",
    "SSSS",
    "RRRR",
    "AAAA",
  ],
  "Top 15 Words": [
    "ZERO",
    "ZOOM",
    "WOLF",
    "TIER",
    "BANK",
    "CASH",
    "KING",
    "FIRE",
    "APEX",
    "BOLT",
    "CORE",
    "FLUX",
    "NOVA",
    "VOID",
    "NOON",
  ],
};

type SortKey = "unlockBlock" | "rarityScore" | "name" | "status";

export default function BulkScannerPage() {
  const [input, setInput] = useState(PRESETS["Top 15 Words"].join(", "));
  const [rows, setRows] = useState<BulkScanRow[]>([]);
  const [scanning, setScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>("unlockBlock");
  const [sortAsc, setSortAsc] = useState(true);

  const parsedList = useMemo(() => {
    return input
      .split(/[\n,;\s]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 50);
  }, [input]);

  const handleRunScan = async (namesOverride?: string[]) => {
    const targetNames = namesOverride ?? parsedList;
    if (targetNames.length === 0) {
      setErrorMsg("Enter between 1 and 50 Rune names.");
      return;
    }

    setScanning(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/bulk-scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ names: targetNames.slice(0, 50) }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Bulk scan failed");
      }
      setRows(json.results as BulkScanRow[]);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setScanning(false);
    }
  };

  const sortedRows = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "unlockBlock") cmp = a.unlockBlock - b.unlockBlock;
      else if (sortKey === "rarityScore") cmp = b.rarityScore - a.rarityScore;
      else if (sortKey === "name") cmp = a.name.localeCompare(b.name);
      else if (sortKey === "status") cmp = a.status.localeCompare(b.status);
      return sortAsc ? cmp : -cmp;
    });
    return copy;
  }, [rows, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((v) => !v);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const handleExportCsv = () => {
    if (sortedRows.length === 0) return;
    const header = [
      "Rune",
      "Length",
      "Unlock_Block",
      "Blocks_Remaining",
      "Days_Left",
      "Rarity_Grade",
      "Rarity_Score",
      "Status",
      "Est_Etch_Sats",
      "Est_Etch_USD",
    ];
    const lines = sortedRows.map((r) =>
      [
        r.name,
        r.length,
        r.unlockBlock,
        r.blocksRemaining ?? "",
        r.daysLeft ?? "",
        r.grade,
        r.rarityScore,
        r.status,
        r.estimatedSats ?? "",
        r.estimatedUsd ?? "",
      ].join(",")
    );
    const csv = [header.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `etchpad-bulk-scan-${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-widest text-[#FF4A1C] font-semibold">
            BOUNDED-CONCURRENCY HIRO BATCH RADAR
          </div>
          <h1 className="mt-1 text-[24px] sm:text-[32px] font-bold tracking-[-0.025em]">
            50-Name Bulk Scanner
          </h1>
          <p className="mt-1 text-[13.5px] text-[var(--ep-secondary)]">
            Paste up to 50 Bitcoin Rune tickers for simultaneous ord unlock height computation,
            rarity scoring, live Hiro availability checks, and CSV export.
          </p>
        </div>

        {sortedRows.length > 0 && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-full ep-app-surface border hover:border-[#FF4A1C] font-mono text-[12px] font-semibold transition self-start sm:self-auto"
          >
            <Download className="w-3.5 h-3.5 text-[#FF4A1C]" />
            <span>Export CSV ({sortedRows.length})</span>
          </button>
        )}
      </div>

      {/* Input Card */}
      <div className="rounded-[16px] ep-app-surface border p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[11.5px] text-[var(--ep-muted)] mr-1">Presets:</span>
            {Object.entries(PRESETS).map(([label, list]) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  const formatted = list.join(", ");
                  setInput(formatted);
                  handleRunScan(list);
                }}
                className="px-3 py-1 rounded-full ep-app-track border hover:border-[#FF4A1C] font-mono text-[11.5px] transition"
              >
                {label}
              </button>
            ))}
          </div>

          <span className="font-mono text-[11.5px] text-[var(--ep-muted)]">
            {parsedList.length} / 50 tickers
          </span>
        </div>

        <textarea
          rows={3}
          value={input}
          onChange={(e) => setInput(e.target.value.toUpperCase())}
          placeholder="Paste 1 to 50 names separated by commas or newlines (e.g. ZZZZ, ZERO, SATS, PEPE, DOGE)…"
          className="w-full p-3.5 rounded-xl ep-app-track border font-mono text-[13px] leading-relaxed focus:outline-none focus:border-[#FF4A1C]"
        />

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/35 text-[12.5px] text-red-400 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            disabled={scanning || parsedList.length === 0}
            onClick={() => handleRunScan()}
            className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-[#FF4A1C] hover:bg-[#E63E12] text-white font-semibold text-[13.5px] transition disabled:opacity-50"
          >
            <Layers className="w-4 h-4" />
            <span>{scanning ? "Scanning Mainnet & Hiro…" : `Scan ${parsedList.length} Names`}</span>
          </button>
        </div>
      </div>

      {/* Results Table */}
      {sortedRows.length > 0 && (
        <div className="rounded-[16px] ep-app-surface border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono text-[12.5px]">
              <thead>
                <tr className="border-b border-[var(--ep-border)] ep-app-track text-[11px] uppercase text-[var(--ep-muted)]">
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort("name")}
                      className="inline-flex items-center gap-1 hover:text-[var(--ep-ink)]"
                    >
                      Ticker <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort("unlockBlock")}
                      className="inline-flex items-center gap-1 hover:text-[var(--ep-ink)]"
                    >
                      Unlock Block <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">Days Left</th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort("rarityScore")}
                      className="inline-flex items-center gap-1 hover:text-[var(--ep-ink)]"
                    >
                      Grade <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort("status")}
                      className="inline-flex items-center gap-1 hover:text-[var(--ep-ink)]"
                    >
                      Hiro Status <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-3 px-4">Est. Cost</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ep-border)]">
                {sortedRows.map((row) => (
                  <tr key={row.name} className="ep-app-hover transition-colors">
                    <td className="py-3 px-4 font-bold text-[14px]">{row.name}</td>
                    <td className="py-3 px-4 font-semibold">
                      #{row.unlockBlock.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-[var(--ep-secondary)]">
                      {row.daysLeft !== null
                        ? row.daysLeft > 0
                          ? `${row.daysLeft}d (${row.countdownLabel})`
                          : "0d (Live)"
                        : "—"}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          row.grade === "S"
                            ? "bg-[#FF4A1C]/15 text-[#FF4A1C]"
                            : "ep-app-track border"
                        }`}
                      >
                        {row.grade} ({row.rarityScore})
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {row.status === "TAKEN" && (
                        <span className="text-[#71717A] font-semibold">TAKEN</span>
                      )}
                      {row.status === "UNLOCKED" && (
                        <span className="text-[#22C55E] font-semibold">UNLOCKED</span>
                      )}
                      {row.status === "LOCKED" && (
                        <span className="text-[#FF521B] font-semibold">LOCKED</span>
                      )}
                      {row.status === "UNKNOWN" && (
                        <span className="text-[var(--ep-muted)]">UNKNOWN</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[var(--ep-secondary)]">
                      {row.estimatedUsd !== null ? `$${row.estimatedUsd.toFixed(2)}` : "—"}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {row.status === "TAKEN" ? (
                        <a
                          href={`https://magiceden.io/runes/${row.name}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[var(--ep-muted)] hover:underline"
                        >
                          Market
                        </a>
                      ) : (
                        <Link
                          href={`/app/studio?name=${encodeURIComponent(row.name)}`}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FF4A1C]/15 text-[#FF4A1C] hover:bg-[#FF4A1C] hover:text-white font-semibold transition"
                        >
                          Queue <ArrowRight className="w-3 h-3" />
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
