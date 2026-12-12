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
        AUTOMATIC ANTI-BOT PROTECTION
      </div>
      <h3 className="mt-1 text-[15px] font-semibold">
        How EtchPad Safely Claims Your Name in 3 Steps
      </h3>

      <div className="mt-4 space-y-3 font-mono text-[12px]">
        <div className="p-3.5 rounded-xl ep-app-track border flex items-start gap-3">
          <div className="w-7 h-7 rounded-full bg-[#FF4A1C]/15 text-[#FF4A1C] flex items-center justify-center shrink-0 mt-0.5">
            <Lock className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="font-semibold">
              Step 1: Private Reservation{" "}
              {isUnlockedNow ? "(Starts Right Away)" : `(2 Hours Early · Block #${preCommitBlock.toLocaleString()})`}
            </div>
            <div className="mt-0.5 text-[11.5px] text-[var(--ep-secondary)]">
              We lock in your request secretly so bots watching Bitcoin cannot see which name you
              are claiming.
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl ep-app-track border flex items-start gap-3">
          <div className="w-7 h-7 rounded-full bg-[#FF4A1C]/15 text-[#FF4A1C] flex items-center justify-center shrink-0 mt-0.5">
            <ShieldCheck className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="font-semibold">
              Step 2: 6-Block Safety Wait{" "}
              {isUnlockedNow
                ? "(~1 Hour on Bitcoin)"
                : `(Blocks #${preCommitBlock.toLocaleString()} → #${sealedBlock.toLocaleString()})`}
            </div>
            <div className="mt-0.5 text-[11.5px] text-[var(--ep-secondary)]">
              Bitcoin confirms your private reservation across 6 blocks, guaranteeing nobody can
              jump ahead of you.
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl ep-app-track border border-[#22C55E]/35 flex items-start gap-3">
          <div className="w-7 h-7 rounded-full bg-[#22C55E]/15 text-[#22C55E] flex items-center justify-center shrink-0 mt-0.5">
            <Zap className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-[#22C55E]">
              Step 3: Instant Claim &amp; Delivery{" "}
              {isUnlockedNow ? "(After 6th Block)" : `(Block #${unlockBlock.toLocaleString()})`}
            </div>
            <div className="mt-0.5 text-[11.5px] text-[var(--ep-secondary)] truncate">
              Your new token goes live on Bitcoin and is sent directly to{" "}
              <span className="font-semibold text-[var(--ep-ink)]">{recipientAddress}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
