"use client";

import React, { useMemo } from "react";
import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import { PhantomWalletAdapter } from "@solana/wallet-adapter-phantom";
import { SolflareWalletAdapter } from "@solana/wallet-adapter-solflare";
import { clusterApiUrl } from "@solana/web3.js";
import "@solana/wallet-adapter-react-ui/styles.css";

export function SolanaWalletProvider({ children }: { children: React.ReactNode }) {
  const isDevnet = process.env.NEXT_PUBLIC_SOLANA_NETWORK?.trim() === "devnet";

  const endpoint = useMemo(() => {
    const customRpc = process.env.NEXT_PUBLIC_SOLANA_RPC_URL?.trim();
    if (
      customRpc &&
      customRpc.startsWith("http") &&
      !customRpc.includes("api.mainnet-beta.solana.com")
    ) {
      return customRpc;
    }
    if (isDevnet) {
      return clusterApiUrl("devnet");
    }
    // Route browser RPC calls through our Next.js server-side relay so custom domains never hit
    // api.mainnet-beta.solana.com browser Origin 403 blocks.
    if (typeof window !== "undefined") {
      return `${window.location.origin}/api/solana/rpc`;
    }
    return "https://solana-rpc.publicnode.com";
  }, [isDevnet]);

  const connectionConfig = useMemo(
    () => ({
      commitment: "confirmed" as const,
      wsEndpoint: isDevnet ? "wss://api.devnet.solana.com" : "wss://solana-rpc.publicnode.com",
    }),
    [isDevnet]
  );

  const wallets = useMemo(
    () => [new PhantomWalletAdapter(), new SolflareWalletAdapter()],
    []
  );

  return (
    <ConnectionProvider endpoint={endpoint} config={connectionConfig}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>{children}</WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
