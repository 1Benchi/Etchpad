"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  connectBitcoinWallet,
  ConnectedBitcoinWallet,
  WalletProviderId,
} from "@/lib/bitcoin/wallet";
import { SolanaWalletProvider } from "./SolanaWalletProvider";

export type AppThemeMode = "dark" | "light";
export type NetworkMode = "mainnet" | "signet";

interface EtchPadContextValue {
  wallet: ConnectedBitcoinWallet | null;
  walletModalOpen: boolean;
  setWalletModalOpen: (open: boolean) => void;
  connectWallet: (provider: WalletProviderId) => Promise<ConnectedBitcoinWallet>;
  disconnectWallet: () => void;
  network: NetworkMode;
  setNetwork: (net: NetworkMode) => void;
  appTheme: AppThemeMode;
  toggleAppTheme: () => void;
  ownerId: string;
}

const EtchPadContext = createContext<EtchPadContextValue | null>(null);

export function useEtchPad() {
  const ctx = useContext(EtchPadContext);
  if (!ctx) {
    throw new Error("useEtchPad must be used inside Providers");
  }
  return ctx;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  const defaultNet =
    process.env.NEXT_PUBLIC_BITCOIN_NETWORK === "signet" ? "signet" : "mainnet";

  const [wallet, setWallet] = useState<ConnectedBitcoinWallet | null>(null);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [network, setNetworkState] = useState<NetworkMode>(defaultNet);
  const [appTheme, setAppTheme] = useState<AppThemeMode>("dark");
  const [sessionOwnerId, setSessionOwnerId] = useState<string>("preview_local");

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem("ep_app_theme") as AppThemeMode | null;
      if (savedTheme === "dark" || savedTheme === "light") {
        setAppTheme(savedTheme);
      }

      const savedNet = window.localStorage.getItem("ep_network") as NetworkMode | null;
      if (savedNet === "mainnet" || savedNet === "signet") {
        setNetworkState(savedNet);
      }

      let sid = window.localStorage.getItem("ep_owner_session");
      if (!sid) {
        sid = `session_${Math.random().toString(36).slice(2, 11)}`;
        window.localStorage.setItem("ep_owner_session", sid);
      }
      setSessionOwnerId(sid);

      const savedWallet = window.localStorage.getItem("ep_connected_wallet");
      if (savedWallet) {
        setWallet(JSON.parse(savedWallet) as ConnectedBitcoinWallet);
      }
    } catch {
      // Ignore localStorage restrictions
    }
  }, []);

  const setNetwork = useCallback((net: NetworkMode) => {
    setNetworkState(net);
    try {
      window.localStorage.setItem("ep_network", net);
    } catch {
      // ignore
    }
  }, []);

  const toggleAppTheme = useCallback(() => {
    setAppTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      try {
        window.localStorage.setItem("ep_app_theme", next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const connectWallet = useCallback(
    async (provider: WalletProviderId) => {
      const connected = await connectBitcoinWallet(provider, network);
      setWallet(connected);
      try {
        window.localStorage.setItem("ep_connected_wallet", JSON.stringify(connected));
      } catch {
        // ignore
      }
      setWalletModalOpen(false);
      return connected;
    },
    [network]
  );

  const disconnectWallet = useCallback(() => {
    setWallet(null);
    try {
      window.localStorage.removeItem("ep_connected_wallet");
    } catch {
      // ignore
    }
  }, []);

  const ownerId = useMemo(() => {
    if (wallet && !wallet.isPreview && wallet.ordinalsAddress) {
      return wallet.ordinalsAddress;
    }
    return sessionOwnerId;
  }, [wallet, sessionOwnerId]);

  const value = useMemo<EtchPadContextValue>(
    () => ({
      wallet,
      walletModalOpen,
      setWalletModalOpen,
      connectWallet,
      disconnectWallet,
      network,
      setNetwork,
      appTheme,
      toggleAppTheme,
      ownerId,
    }),
    [
      wallet,
      walletModalOpen,
      connectWallet,
      disconnectWallet,
      network,
      setNetwork,
      appTheme,
      toggleAppTheme,
      ownerId,
    ]
  );

  return (
    <QueryClientProvider client={queryClient}>
      <SolanaWalletProvider>
        <EtchPadContext.Provider value={value}>{children}</EtchPadContext.Provider>
      </SolanaWalletProvider>
    </QueryClientProvider>
  );
}
