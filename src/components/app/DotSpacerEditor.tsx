"use client";

import React from "react";
import { cleanRuneName, formatSpacedRune } from "@/lib/runes/ord-math";

interface DotSpacerEditorProps {
  cleanName: string;
  spacersMask: number;
  onChangeMask: (mask: number) => void;
}

export function DotSpacerEditor({
  cleanName,
  spacersMask,
  onChangeMask,
}: DotSpacerEditorProps) {
  const letters = cleanRuneName(cleanName).split("");

  if (letters.length === 0) return null;

  const maxSlots = Math.max(0, letters.length - 1);
  const fullMask = maxSlots > 0 ? (1 << maxSlots) - 1 : 0;

  const toggleBit = (idx: number) => {
    const next = (spacersMask ^ (1 << idx)) >>> 0;
    onChangeMask(next);
  };

  return (
    <div className="p-4 rounded-[14px] ep-app-track border">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <span className="text-[12.5px] font-semibold">Interactive Dot-Spacer Editor</span>
          <span className="ml-2 font-mono text-[11px] text-[var(--ep-muted)]">
            (mask: 0b{spacersMask.toString(2).padStart(Math.max(1, maxSlots), "0")} = {spacersMask})
          </span>
        </div>

        {maxSlots > 0 && (
          <div className="flex items-center gap-1.5 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => onChangeMask(fullMask)}
              className="px-2.5 py-1 rounded-full ep-app-surface border hover:border-[#FF4A1C] transition"
            >
              All •
            </button>
            <button
              type="button"
              onClick={() => onChangeMask(0)}
              className="px-2.5 py-1 rounded-full ep-app-surface border hover:border-[#FF4A1C] transition"
            >
              None
            </button>
          </div>
        )}
      </div>

      {/* Clickable Letter & Dot Tiles */}
      <div className="flex flex-wrap items-center gap-1.5 py-1">
        {letters.map((char, idx) => {
          const hasDotAfter = idx < maxSlots && ((spacersMask >>> idx) & 1) === 1;
          return (
            <React.Fragment key={`${char}-${idx}`}>
              <div className="w-10 h-11 sm:w-11 sm:h-12 rounded-xl ep-app-surface border flex items-center justify-center font-mono text-[18px] sm:text-[20px] font-bold shadow-sm select-none">
                {char}
              </div>

              {idx < maxSlots && (
                <button
                  type="button"
                  onClick={() => toggleBit(idx)}
                  title={`Toggle • spacer between ${letters[idx]} and ${letters[idx + 1]}`}
                  className={`w-7 h-9 rounded-lg font-mono text-[16px] font-bold flex items-center justify-center border transition ${
                    hasDotAfter
                      ? "bg-[#FF4A1C] text-white border-[#FF4A1C] shadow-[0_0_12px_rgba(255,74,28,0.35)]"
                      : "ep-app-surface border-dashed text-[var(--ep-muted)] hover:border-[#FF4A1C]"
                  }`}
                >
                  •
                </button>
              )}
            </React.Fragment>
          );
        })}
      </div>

      <div className="mt-2.5 text-[11.5px] font-mono text-[var(--ep-secondary)]">
        On-chain display:{" "}
        <span className="font-bold text-[var(--ep-ink)]">
          {formatSpacedRune(cleanName, spacersMask)}
        </span>{" "}
        <span className="text-[var(--ep-muted)]">
          (Spacers are cosmetic and do not alter unlock block)
        </span>
      </div>
    </div>
  );
}
