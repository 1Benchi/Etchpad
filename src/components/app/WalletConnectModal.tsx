"use client";

import React, { useEffect, useState } from "react";
import { X, Wallet, Eye, CheckCircle2, AlertCircle, LogOut } from "lucide-react";
import { useEtchPad } from "@/components/providers/Providers";
import { detectInstalledWallets, WalletProviderId } from "@/lib/bitcoin/wallet";

const WALLET_OPTIONS: Array<{
  id: Exclude<WalletProviderId, "preview">;
  name: string;
  subtitle: string;
  tag: string;
}> = [
  {
    id: "xverse",
    name: "Xverse Wallet",
    subtitle: "Taproot Ordinals & Runes PSBT via sats-connect",
    tag: "TAPROOT",
  },
  {
    id: "unisat",
    name: "UniSat Wallet",
    subtitle: "Direct browser extension Runes & Taproot signing",
    tag: "RUNES",
  },
  {
    id: "leather",
    name: "Leather",
    subtitle: "Bitcoin Taproot P2TR & SegWit PSBT signing",
    tag: "P2TR",
  },
  {
    id: "okx",
    name: "OKX Web3 Wallet",
    subtitle: "Multi-chain Bitcoin Taproot & Runes DEX wallet",
    tag: "DEX",
  },
];

export function WalletConnectModal() {
  const {
    wallet,
    walletModalOpen,
    setWalletModalOpen,
    connectWallet,
    disconnectWallet,
    network,
  } = useEtchPad();

  const [installed, setInstalled] = useState<Record<string, boolean>>({});
  const [connectingId, setConnectingId] = useState<WalletProviderId | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (walletModalOpen) {
      setInstalled(detectInstalledWallets());
      setErrorMsg(null);
    }
  }, [walletModalOpen]);

  if (!walletModalOpen) return null;

  const handleSelect = async (id: WalletProviderId) => {
    setConnectingId(id);
    setErrorMsg(null);
    try {
      await connectWallet(id);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setConnectingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="w-full max-w-[440px] rounded-[20px] ep-app-surface border p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-[var(--ep-border)]">
          <div className="flex items-center gap-2.5">
            <Wallet className="w-4 h-4 text-[#FF4A1C]" />
            <h2 className="text-[16px] font-semibold">Connect Bitcoin Wallet</h2>
          </div>
          <button
            type="button"
            onClick={() => setWalletModalOpen(false)}
            className="w-8 h-8 rounded-full ep-app-track border flex items-center justify-center text-[var(--ep-secondary)] hover:text-[var(--ep-ink)] transition"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active Connection Summary */}
        {wallet && (
          <div className="mt-4 p-3.5 rounded-xl ep-app-track border">
            <div className="flex items-center justify-between text-[12px] font-mono">
              <span className="inline-flex items-center gap-1.5 text-[#22C55E] font-semibold uppercase">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {wallet.isPreview ? "Preview Session" : `${wallet.provider} Connected`}
              </span>
              <span className="text-[var(--ep-muted)] uppercase">{network}</span>
            </div>
            <div className="mt-1.5 font-mono text-[12px] break-all text-[var(--ep-secondary)]">
              {wallet.ordinalsAddress}
            </div>
            <button
              type="button"
              onClick={disconnectWallet}
              className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-mono text-[#FF4A1C] hover:underline"
            >
              <LogOut className="w-3.5 h-3.5" />
              Disconnect
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 p-3 rounded-xl bg-red-500/10 border border-red-500/35 flex items-start gap-2.5 text-[12.5px] text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 4 Bitcoin Wallets */}
        <div className="mt-4 space-y-2">
          {WALLET_OPTIONS.map((opt) => {
            const isDetected = installed[opt.id];
            const isBusy = connectingId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={connectingId !== null}
                onClick={() => handleSelect(opt.id)}
                className="w-full p-3.5 rounded-xl ep-app-track ep-app-hover border text-left flex items-center justify-between gap-3 transition disabled:opacity-60"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-semibold">{opt.name}</span>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded-full border border-[var(--ep-border)] text-[var(--ep-muted)]">
                      {opt.tag}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[12px] text-[var(--ep-secondary)]">
                    {opt.subtitle}
                  </div>
                </div>

                <span
                  className={`shrink-0 font-mono text-[11px] px-2.5 py-1 rounded-full ${
                    isBusy
                      ? "bg-[#FF4A1C] text-white"
                      : isDetected
                        ? "bg-[#22C55E]/15 text-[#22C55E] border border-[#22C55E]/30"
                        : "text-[var(--ep-muted)] border border-[var(--ep-border)]"
                  }`}
                >
                  {isBusy ? "Connecting…" : isDetected ? "Detected" : "Connect"}
                </span>
              </button>
            );
          })}
        </div>

        {/* Clean Preview Without Wallet Mode */}
        <div className="mt-4 pt-4 border-t border-[var(--ep-border)]">
          <button
            type="button"
            onClick={() => handleSelect("preview")}
            className="w-full h-11 rounded-full bg-[#FF4A1C]/12 hover:bg-[#FF4A1C]/20 border border-[#FF4A1C]/40 text-[#FF4A1C] font-semibold text-[13px] flex items-center justify-center gap-2 transition"
          >
            <Eye className="w-4 h-4" />
            <span>Preview without wallet (Explore &amp; Queue locally)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
