"use client";

import { useQuery } from "@tanstack/react-query";
import type { LiveSolanaPriceQuote } from "@/lib/solana/oracle";

export function useSolanaPrice() {
  return useQuery<LiveSolanaPriceQuote>({
    queryKey: ["solana-price"],
    queryFn: async () => {
      const res = await fetch("/api/solana/price");
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Solana Price HTTP ${res.status}`);
      }
      return res.json();
    },
    refetchInterval: 15_000,
    staleTime: 12_000,
    retry: 2,
  });
}
