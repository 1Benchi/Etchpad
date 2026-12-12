import React from "react";
import { Lock, ShieldCheck, Zap } from "lucide-react";

interface AntiFrontRunTimelineProps {
  unlockBlock: number;
  recipientAddress: string;
  isUnlockedNow: boolean;
}

export function AntiFrontRunTimeline({
  unlockBlock,
  recipientAddress,
  isUnlockedNow,
}: AntiFrontRunTimelineProps) {
  const preCommitBlock = unlockBlock - 12;
  const sealedBlock = unlockBlock - 6;

  return (
    <div className="rounded-[16px] ep-app-surface border p-5">
      <div className="font-mono text-[11px] uppercase tracking-wider text-[#FF4A1C] font-semibold">
        COMMIT_CONFIRMATIONS = 6 · ANTI-FRONT-RUN SHIELD
      </div>
      <h3 className="mt-1 text-[15px] font-semibold">
        3-Stage Taproot Execution Schedule
      </h3>

      <div className="mt-4 space-y-3 font-mono text-[12px]">
        <div className="p-3.5 rounded-xl ep-app-track border flex items-start gap-3">
          <div className="w-7 h-7 rounded-full bg-[#FF4A1C]/15 text-[#FF4A1C] flex items-center justify-center shrink-0 mt-0.5">
            <Lock className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="font-semibold">
              Step 1: Hidden Taproot Pre-Commit{" "}
              {isUnlockedNow ? "(Immediate)" : `(Block #${preCommitBlock.toLocaleString()} · U-12)`}
            </div>
            <div className="mt-0.5 text-[11.5px] text-[var(--ep-secondary)]">
              Commits little-endian Rune bytes inside a tweaked P2TR script leaf so zero plaintext
              leaks to mempool copy-bots.
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl ep-app-track border flex items-start gap-3">
          <div className="w-7 h-7 rounded-full bg-[#FF4A1C]/15 text-[#FF4A1C] flex items-center justify-center shrink-0 mt-0.5">
            <ShieldCheck className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="font-semibold">
              Step 2: 6-Block Confirmation Shield{" "}
              {isUnlockedNow
                ? "(6 Mainnet Blocks)"
                : `(#${preCommitBlock.toLocaleString()} → #${sealedBlock.toLocaleString()})`}
            </div>
            <div className="mt-0.5 text-[11.5px] text-[var(--ep-secondary)]">
              Accumulates mandatory 6 on-chain confirmations before the target block opens.
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl ep-app-track border border-[#22C55E]/35 flex items-start gap-3">
          <div className="w-7 h-7 rounded-full bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center shrink-0 mt-0.5">
            <Zap className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-[#22C55E]">
              Step 3: Exact-Block Auto-Reveal{" "}
              {isUnlockedNow ? "(After 6th Conf)" : `(nLockTime = #${unlockBlock.toLocaleString()})`}
            </div>
            <div className="mt-0.5 text-[11.5px] text-[var(--ep-secondary)] truncate">
              Broadcasts OP_RETURN 0x6a5d reveal delivering tokens straight to{" "}
              <span className="font-semibold text-[var(--ep-ink)]">{recipientAddress}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
