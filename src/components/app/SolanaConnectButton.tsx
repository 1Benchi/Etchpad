"use client";

import React from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { Sparkles, LogOut } from "lucide-react";
import { useEtchpadBalance } from "@/lib/hooks/useEtchpadBalance";

interface SolanaConnectButtonProps {
  variant?: "navbar" | "app";
}

export function SolanaConnectButton({ variant = "app" }: SolanaConnectButtonProps) {
  const { connected, disconnect } = useWallet();
  const { setVisible } = useWalletModal();
  const { solanaAddress, solBalance, isHolder } = useEtchpadBalance();

  const shortAddr = solanaAddress
    ? `${solanaAddress.slice(0, 4)}…${solanaAddress.slice(-4)}`
    : "";

  if (!connected || !solanaAddress) {
    return (
      <button
        type="button"
        onClick={() => setVisible(true)}
        className={
          variant === "navbar"
            ? "inline-flex items-center gap-1.5 h-8 sm:h-9 px-3.5 rounded-full bg-[#121114] hover:bg-[#18161A] border border-[#221F20] hover:border-[#FF4A1C]/60 text-white text-[12.5px] font-medium transition"
            : "inline-flex items-center gap-1.5 h-8 sm:h-9 px-3.5 rounded-full bg-[#FF4A1C] hover:bg-[#E63E12] text-white text-[12.5px] font-semibold transition"
        }
      >
        <img
          src="/images/solana-coin.png"
          alt=""
          className="w-4 h-4 rounded-full object-cover shrink-0"
        />
        <span>Connect Solana</span>
      </button>
    );
  }

  return (
    <div className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={() => setVisible(true)}
        title={`Solana Wallet: ${solanaAddress} (${solBalance} SOL)`}
        className={
          variant === "navbar"
            ? "inline-flex items-center gap-1.5 h-8 sm:h-9 px-3 rounded-full bg-[#121114] border border-[#FF4A1C]/45 text-white font-mono text-[11.5px] transition"
            : "inline-flex items-center gap-1.5 h-8 sm:h-9 px-3 rounded-full ep-app-track border border-[#FF4A1C]/45 font-mono text-[11.5px] transition"
        }
      >
        <span className="text-[#22C55E]">◎</span>
        <span>{shortAddr}</span>
        {isHolder ? (
          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-full bg-[#FFB56B]/20 text-[#FFB56B] text-[10px] font-bold">
            <Sparkles className="w-2.5 h-2.5" /> PRO
          </span>
        ) : (
          <span className="hidden sm:inline text-[#A19B99]">{solBalance} SOL</span>
        )}
      </button>

      <button
        type="button"
        onClick={() => disconnect()}
        title="Disconnect Solana wallet"
        aria-label="Disconnect Solana wallet"
        className={
          variant === "navbar"
            ? "w-8 h-8 rounded-full bg-[#121114] border border-[#221F20] hover:border-[#FF4A1C] text-[#A19B99] hover:text-white flex items-center justify-center transition"
            : "w-8 h-8 rounded-full ep-app-track border hover:border-[#FF4A1C] text-[var(--ep-muted)] hover:text-[var(--ep-ink)] flex items-center justify-center transition"
        }
      >
        <LogOut className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
