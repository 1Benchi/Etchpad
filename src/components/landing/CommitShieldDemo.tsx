"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, ShieldCheck, Lock } from "lucide-react";

const MONITOR_ROWS = [
  {
    name: "Z•Z•Z•Z",
    clean: "ZZZZ",
    unlockBlock: 980_000,
    preCommitBlock: 979_988,
    rivalBid: "48.0 sat/vB",
    protectedFee: "5.2 sat/vB",
  },
  {
    name: "Z•E•R•O",
    clean: "ZERO",
    unlockBlock: 980_552,
    preCommitBlock: 980_540,
    rivalBid: "62.5 sat/vB",
    protectedFee: "5.0 sat/vB",
  },
  {
    name: "P•E•P•E",
    clean: "PEPE",
    unlockBlock: 987_285,
    preCommitBlock: 987_273,
    rivalBid: "115.0 sat/vB",
    protectedFee: "6.4 sat/vB",
  },
];

export function CommitShieldDemo() {
  const [mode, setMode] = useState<"protected" | "exposed">("protected");
  const [userPinned, setUserPinned] = useState(false);

  useEffect(() => {
    if (userPinned) return;
    const interval = setInterval(() => {
      setMode((prev) => (prev === "protected" ? "exposed" : "protected"));
    }, 5200);
    return () => clearInterval(interval);
  }, [userPinned]);

  const isProtected = mode === "protected";

  return (
    <section className="ep-frame border-b border-[#221F20] ep-chisel-tl ep-chisel-tr">
      {/* Header */}
      <div className="px-5 sm:px-10 pt-16 sm:pt-24 pb-10 sm:pb-12 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#121114] border border-[#221F20] font-mono text-[11px] uppercase tracking-widest text-[#FF4A1C]">
          <span>COMMIT_CONFIRMATIONS = 6</span>
        </div>

        <h2 className="mt-4 text-[28px] sm:text-[42px] lg:text-[48px] leading-[1.08] font-bold tracking-[-0.03em] text-white">
          Public mempool reveals get front-run.
        </h2>

        <p className="mt-3.5 max-w-[650px] mx-auto text-[14.5px] sm:text-[16px] leading-[1.6] text-[#A19B99]">
          Runes require a hidden Taproot commitment with at least{" "}
          <span className="font-mono text-white">6 confirmations</span> before reveal. Broadcast a
          late commit or unshielded reveal, and mempool bots cannot or will snipe the block window
          ahead of you.
        </p>

        {/* Segmented Mode Toggle */}
        <div className="mt-7 inline-flex flex-wrap items-center justify-center p-1 rounded-full bg-[#121114] border border-[#221F20]">
          <button
            type="button"
            onClick={() => {
              setMode("exposed");
              setUserPinned(true);
            }}
            className={`px-4 py-2 rounded-full text-[12px] sm:text-[13px] font-medium transition ${
              !isProtected
                ? "bg-red-500/20 text-red-300 border border-red-500/40"
                : "text-[#A19B99] hover:text-white border border-transparent"
            }`}
          >
            Exposed Mempool Reveal
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("protected");
              setUserPinned(true);
            }}
            className={`px-4 py-2 rounded-full text-[12px] sm:text-[13px] font-semibold transition ${
              isProtected
                ? "bg-[#FF4A1C] text-white shadow-[0_0_24px_rgba(255,74,28,0.35)]"
                : "text-[#A19B99] hover:text-white"
            }`}
          >
            Protected with EtchPad Commit Shield
          </button>
        </div>
      </div>

      {/* Flush Hairline 0px Table: MEMPOOL REVEAL MONITOR */}
      <div className="border-t border-[#221F20] bg-[#121114]/60">
        <div className="px-4 sm:px-8 py-3 border-b border-[#221F20] flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-widest text-[#6D6765]">
          <span className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                isProtected ? "bg-[#FF4A1C]" : "bg-red-500 animate-ping"
              }`}
            />
            MEMPOOL REVEAL MONITOR
          </span>
          <span className={isProtected ? "text-[#FFB56B]" : "text-red-400"}>
            {isProtected
              ? "TAPROOT MERKLE COMMIT SEAL · 0 PLAINTEXT LEAK"
              : "WARNING · UNSHIELDED TIMING & FEE EXPOSURE"}
          </span>
        </div>

        <div className="divide-y divide-[#221F20]">
          {MONITOR_ROWS.map((row) => (
            <div
              key={row.clean}
              className="px-4 sm:px-8 py-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center hover:bg-[#18161A]/60 transition-colors"
            >
              {/* Col 1: Target Rune & Unlock Block */}
              <div className="lg:col-span-3 flex items-center justify-between lg:justify-start gap-4">
                <div>
                  <div className="font-mono text-[17px] sm:text-[19px] font-bold text-white">
                    {row.name}
                  </div>
                  <div className="font-mono text-[12px] text-[#A19B99]">
                    Unlocks #{row.unlockBlock.toLocaleString()}
                  </div>
                </div>
                <span className="lg:hidden font-mono text-[11px] px-2.5 py-0.5 rounded-full bg-[#0B0A0C] border border-[#221F20] text-[#A19B99]">
                  {isProtected ? row.protectedFee : row.rivalBid}
                </span>
              </div>

              {/* Col 2: Inline Commit Seal / Exposure Transition Bar */}
              <div className="lg:col-span-6">
                {isProtected ? (
                  <div className="p-3 bg-[#0B0A0C] border border-[#FF4A1C]/35">
                    <div className="flex items-center justify-between font-mono text-[11.5px] text-[#FFB56B] mb-2">
                      <span className="flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-[#FF4A1C]" />
                        Pre-Commit #{row.preCommitBlock.toLocaleString()} (U-12)
                      </span>
                      <span>6/6 Confs Sealed · nLockTime #{row.unlockBlock.toLocaleString()}</span>
                    </div>
                    <div className="h-1.5 w-full bg-[#18161A] overflow-hidden">
                      <div className="h-full w-full bg-gradient-to-r from-[#FF3819] via-[#F7641A] to-[#FFB56B] transition-all duration-500" />
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-[#0B0A0C] border border-red-500/30">
                    <div className="flex items-center justify-between font-mono text-[11.5px] text-red-300 mb-2">
                      <span className="flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                        Manual commit at #{(row.unlockBlock - 2).toLocaleString()} (Only 2/6 confs!)
                      </span>
                      <span>Rival pre-armed bot wins @ {row.rivalBid}</span>
                    </div>
                    <div className="h-1.5 w-full bg-[#18161A] overflow-hidden">
                      <div className="h-full w-[33%] bg-red-500/80 transition-all duration-500" />
                    </div>
                  </div>
                )}
              </div>

              {/* Col 3: Outcome Pill */}
              <div className="lg:col-span-3 flex items-center lg:justify-end">
                {isProtected ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#22C55E]/12 border border-[#22C55E]/35 font-mono text-[12px] text-[#22C55E]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Reveals cleanly at #{row.unlockBlock.toLocaleString()}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-500/12 border border-red-500/35 font-mono text-[12px] text-red-300">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Rejected / Sniped in #{row.unlockBlock.toLocaleString()}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
