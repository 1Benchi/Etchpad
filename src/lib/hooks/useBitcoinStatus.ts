"use client";

import { useQuery } from "@tanstack/react-query";
import type { LiveBitcoinStatus } from "@/lib/bitcoin/telemetry";

export function useBitcoinStatus() {
  return useQuery<LiveBitcoinStatus>({
    queryKey: ["bitcoin-status"],
    queryFn: async () => {
      const res = await fetch("/api/bitcoin/status");
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Telemetry HTTP ${res.status}`);
      }
      return res.json();
    },
    refetchInterval: 15_000,
    staleTime: 12_000,
    retry: 2,
  });
}
