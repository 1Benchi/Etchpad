"use client";

import React, { useState } from "react";
import { Download } from "lucide-react";
import { downloadUnlockCardPng, UnlockCardPayload } from "@/lib/canvas/unlock-card";

export function UnlockCardButton({
  payload,
  className = "",
}: {
  payload: UnlockCardPayload;
  className?: string;
}) {
  const [busy, setBusy] = useState(false);

  const onClick = async () => {
    setBusy(true);
    try {
      await downloadUnlockCardPng(payload);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className={`inline-flex items-center gap-2 h-10 px-4 rounded-full ep-app-track border hover:border-[#FF4A1C] font-medium text-[12.5px] transition disabled:opacity-60 ${className}`}
    >
      <Download className="w-3.5 h-3.5 text-[#FF4A1C]" />
      <span>{busy ? "Generating 1600×900 PNG…" : "Download X Unlock Card"}</span>
    </button>
  );
}
