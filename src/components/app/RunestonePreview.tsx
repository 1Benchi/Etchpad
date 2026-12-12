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
          <h3 className="text-[14px] font-semibold">Live LEB128 Runestone OP_RETURN</h3>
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
              <Copy className="w-3 h-3" /> Copy Hex
            </>
          )}
        </button>
      </div>

      {/* Raw OP_RETURN Script Hex */}
      <div className="p-3.5 rounded-xl ep-app-track border font-mono text-[12px] break-all leading-relaxed">
        <span className="text-[#FF4A1C] font-bold">6a5d</span>
        <span>{encoded.scriptHex.slice(4)}</span>
      </div>

      {/* Decoded Tag/Value Pairs */}
      <div>
        <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--ep-muted)] mb-2">
          Encoded Runestone Varint Tags ({encoded.scriptBytes.length} bytes)
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-[11.5px]">
          {encoded.tagBreakdown.map((t) => (
            <div key={`${t.tag}-${t.tagId}`} className="p-2 rounded-lg ep-app-track border">
              <div className="text-[10px] text-[var(--ep-muted)]">
                TAG {t.tagId} · {t.tag.toUpperCase()}
              </div>
              <div className="font-semibold truncate" title={t.value}>
                {t.value}
              </div>
            </div>
          ))}
          <div className="p-2 rounded-lg ep-app-track border">
            <div className="text-[10px] text-[var(--ep-muted)]">TAPROOT COMMIT LE</div>
            <div className="font-semibold text-[#FF4A1C] truncate">
              0x{encoded.commitmentHex || "00"}
            </div>
          </div>
        </div>
      </div>

      {/* Exact vByte + Satoshi + USD Fee Breakdown */}
      <div className="pt-3 border-t border-[var(--ep-border)] space-y-1.5 font-mono text-[12px]">
        <div className="flex items-center justify-between text-[var(--ep-secondary)]">
          <span>Commit TX (~{cost.commitVbytes} vB @ {cost.feeRateSatVb} sat/vB)</span>
          <span>{cost.commitMinerFeeSats.toLocaleString()} sats</span>
        </div>
        <div className="flex items-center justify-between text-[var(--ep-secondary)]">
          <span>Reveal TX (~{cost.revealVbytes} vB @ {cost.feeRateSatVb} sat/vB)</span>
          <span>{cost.revealMinerFeeSats.toLocaleString()} sats</span>
        </div>
        <div className="flex items-center justify-between text-[var(--ep-secondary)]">
          <span>Taproot Recipient Dust Output</span>
          <span>{cost.recipientDustSats.toLocaleString()} sats</span>
        </div>
        <div className="flex items-center justify-between text-[var(--ep-secondary)]">
          <span>EtchPad Platform Fee</span>
          <span className={cost.platformFeeSats === 0 ? "text-[#22C55E] font-semibold" : ""}>
            {cost.platformFeeSats === 0
              ? "0 sats ($ETCHPAD Holder)"
              : `${cost.platformFeeSats.toLocaleString()} sats`}
          </span>
        </div>
        <div className="pt-2 border-t border-[var(--ep-border)] flex items-center justify-between text-[13.5px] font-bold">
          <span>Total Estimated Cost</span>
          <span className="text-[#FF4A1C]">
            {cost.totalSats.toLocaleString()} sats (~${cost.totalUsd.toFixed(2)})
          </span>
        </div>
      </div>
    </div>
  );
}
