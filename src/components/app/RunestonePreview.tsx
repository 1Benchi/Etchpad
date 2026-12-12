"use client";

import React, { useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";
import type { EncodedRunestone } from "@/lib/runes/runestone";
import type { EtchFeeBreakdown } from "@/lib/runes/fees";

interface RunestonePreviewProps {
  encoded: EncodedRunestone;
  cost: EtchFeeBreakdown;
}

export function RunestonePreview({ encoded, cost }: RunestonePreviewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(encoded.scriptHex);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="rounded-[16px] ep-app-surface border p-5 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-[var(--ep-border)]">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-[#FF4A1C]" />
          <h3 className="text-[14px] font-semibold">Live Token Summary &amp; Cost</h3>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full ep-app-track border font-mono text-[11px] hover:border-[#FF4A1C] transition"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-[#22C55E]" /> Copied
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" /> Copy Data
            </>
          )}
        </button>
      </div>

      {/* Raw OP_RETURN Script Hex */}
      <div>
        <div className="text-[11px] text-[var(--ep-muted)] mb-1.5">
          Auto-generated Bitcoin token code (we handle this for you):
        </div>
        <div className="p-3.5 rounded-xl ep-app-track border font-mono text-[12px] break-all leading-relaxed">
          <span className="text-[#FF4A1C] font-bold">6a5d</span>
          <span>{encoded.scriptHex.slice(4)}</span>
        </div>
      </div>

      {/* Decoded Tag/Value Pairs */}
      <div>
        <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ep-muted)] mb-2">
          Included Token Settings ({encoded.scriptBytes.length} bytes)
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-[11.5px]">
          {encoded.tagBreakdown.map((t) => (
            <div key={`${t.tag}-${t.tagId}`} className="p-2 rounded-lg ep-app-track border">
              <div className="text-[10px] text-[var(--ep-muted)]">{t.tag.toUpperCase()}</div>
              <div className="font-semibold truncate" title={t.value}>
                {t.value}
              </div>
            </div>
          ))}
          <div className="p-2 rounded-lg ep-app-track border">
            <div className="text-[10px] text-[var(--ep-muted)]">PRIVATE LOCK ID</div>
            <div className="font-semibold text-[#FF4A1C] truncate">
              0x{encoded.commitmentHex || "00"}
            </div>
          </div>
        </div>
      </div>

      {/* Plain-English Cost Breakdown */}
      <div className="pt-3 border-t border-[var(--ep-border)] space-y-1.5 font-mono text-[12px]">
        <div className="flex items-center justify-between text-[var(--ep-secondary)]">
          <span>Step 1: Private Lock Network Fee</span>
          <span>{cost.commitMinerFeeSats.toLocaleString()} sats</span>
        </div>
        <div className="flex items-center justify-between text-[var(--ep-secondary)]">
          <span>Step 2: Final Claim Network Fee</span>
          <span>{cost.revealMinerFeeSats.toLocaleString()} sats</span>
        </div>
        <div className="flex items-center justify-between text-[var(--ep-secondary)]">
          <span>Token Delivery Deposit (sent to your wallet)</span>
          <span>{cost.recipientDustSats.toLocaleString()} sats</span>
        </div>
        <div className="flex items-center justify-between text-[var(--ep-secondary)]">
          <span>EtchPad Service Fee</span>
          <span className={cost.platformFeeSats === 0 ? "text-[#22C55E] font-semibold" : ""}>
            {cost.platformFeeSats === 0
              ? "FREE ($ETCHPAD Holder)"
              : `${cost.platformFeeSats.toLocaleString()} sats`}
          </span>
        </div>
        <div className="pt-2 border-t border-[var(--ep-border)] flex items-center justify-between text-[13.5px] font-bold">
          <span>Estimated Total Cost</span>
          <span className="text-[#FF4A1C]">
            ~${cost.totalUsd.toFixed(2)} ({cost.totalSats.toLocaleString()} sats)
          </span>
        </div>
      </div>
    </div>
  );
}
