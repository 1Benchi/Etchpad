"use client";

import { useQuery } from "@tanstack/react-query";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { isSolanaMintAddress } from "@/lib/solana/utils";

export interface EtchpadHolderState {
  connected: boolean;
  solanaAddress: string | null;
  solBalance: number;
  etchpadBalance: number;
  proThreshold: number;
  mintConfigured: boolean;
  etchpadMint: string | null;
  isHolder: boolean;
  isCbBtcEligible: boolean;
  eligibilitySummary: string;
  isLoading: boolean;
}

export function useEtchpadBalance(): EtchpadHolderState {
  const { connection } = useConnection();
  const { publicKey, connected } = useWallet();

  const rawMint =
    process.env.NEXT_PUBLIC_ETCHPAD_MINT?.trim() ||
    process.env.NEXT_PUBLIC_CA_ADDRESS?.trim() ||
    "";
  const mintConfigured = isSolanaMintAddress(rawMint);
  const proThreshold = Number(process.env.NEXT_PUBLIC_ETCHPAD_PRO_THRESHOLD || "100000");

  const walletStr = publicKey?.toBase58() ?? null;

  const query = useQuery({
    queryKey: ["solana-etchpad-balance", walletStr, rawMint],
    enabled: Boolean(connected && publicKey),
    queryFn: async () => {
      if (!publicKey) return { solBalance: 0, etchpadBalance: 0 };

      let solBalance = 0;
      try {
        const lamports = await connection.getBalance(publicKey, "confirmed");
        solBalance = Number((lamports / LAMPORTS_PER_SOL).toFixed(4));
      } catch {
        solBalance = 0;
      }

      let etchpadBalance = 0;
      if (mintConfigured) {
        try {
          const mintPk = new PublicKey(rawMint);
          const accounts = await connection.getParsedTokenAccountsByOwner(
            publicKey,
            { mint: mintPk },
            "confirmed"
          );
          for (const item of accounts.value) {
            const uiAmt =
              item.account.data.parsed?.info?.tokenAmount?.uiAmount ?? 0;
            if (typeof uiAmt === "number" && Number.isFinite(uiAmt)) {
              etchpadBalance += uiAmt;
            }
          }
        } catch {
          etchpadBalance = 0;
        }
      }

      return {
        solBalance,
        etchpadBalance: Math.floor(etchpadBalance),
      };
    },
    refetchInterval: 25_000,
    staleTime: 15_000,
  });

  const solBalance = query.data?.solBalance ?? 0;
  const etchpadBalance = query.data?.etchpadBalance ?? 0;
  const isHolder = mintConfigured && etchpadBalance >= proThreshold;
  const isCbBtcEligible = isHolder;

  const eligibilitySummary = !mintConfigured
    ? `Launching on Solana · Hold >= ${proThreshold.toLocaleString()} $ETCHPAD for 24h to stack daily cbBTC (LP/curve/dev excluded)`
    : isHolder
      ? `Pro Holder Active (>= ${proThreshold.toLocaleString()} $ETCHPAD) · 0% Fee + Daily cbBTC Eligible after 24h hold`
      : `Hold >= ${proThreshold.toLocaleString()} $ETCHPAD for 24h to unlock 0% fee & daily 00:00 UTC cbBTC drops`;

  return {
    connected,
    solanaAddress: walletStr,
    solBalance,
    etchpadBalance,
    proThreshold,
    mintConfigured,
    etchpadMint: mintConfigured ? rawMint : null,
    isHolder,
    isCbBtcEligible,
    eligibilitySummary,
    isLoading: query.isLoading,
  };
}
