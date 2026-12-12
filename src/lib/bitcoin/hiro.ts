/**
 * Hiro Bitcoin Runes API Lookup Client with graceful timeout, rate-limit handling,
 * and 60-second server cache. Never fabricates etching statuses or tx hashes.
 */

import { cleanRuneName } from "../runes/ord-math";

export type HiroAvailabilityStatus = "TAKEN" | "AVAILABLE_OR_LOCKED" | "UNKNOWN";

export interface HiroEtchingRecord {
  id: string;
  name: string;
  spacedName: string;
  number: number;
  symbol: string;
  divisibility: number;
  turbo: boolean;
  txId: string | null;
  etchBlockHeight: number | null;
}

export interface HiroCheckResult {
  cleanName: string;
  status: HiroAvailabilityStatus;
  etching: HiroEtchingRecord | null;
  checkedAt: string;
  note?: string;
}

const hiroCache = new Map<string, { result: HiroCheckResult; expiresAt: number }>();
const HIRO_CACHE_TTL_MS = 60_000;

export async function checkHiroRuneExistence(rawName: string): Promise<HiroCheckResult> {
  const cleanName = cleanRuneName(rawName);
  const now = Date.now();
  const cached = hiroCache.get(cleanName);
  if (cached && cached.expiresAt > now) {
    return cached.result;
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  const apiKey = process.env.HIRO_API_KEY?.trim();
  if (apiKey) {
    headers["x-api-key"] = apiKey;
    headers["x-hiro-api-key"] = apiKey;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    const url = `https://api.hiro.so/runes/v1/etchings/${encodeURIComponent(cleanName)}`;
    const res = await fetch(url, {
      headers,
      signal: controller.signal,
      next: { revalidate: 60 },
    });

    if (res.status === 404) {
      const notTaken: HiroCheckResult = {
        cleanName,
        status: "AVAILABLE_OR_LOCKED",
        etching: null,
        checkedAt: new Date().toISOString(),
      };
      hiroCache.set(cleanName, { result: notTaken, expiresAt: now + HIRO_CACHE_TTL_MS });
      return notTaken;
    }

    if (res.ok) {
      const data = (await res.json()) as {
        id?: string;
        name?: string;
        spaced_name?: string;
        number?: number;
        symbol?: string;
        divisibility?: number;
        turbo?: boolean;
        location?: {
          tx_id?: string;
          block_height?: number;
        };
      };

      const taken: HiroCheckResult = {
        cleanName,
        status: "TAKEN",
        etching: {
          id: data.id ?? "",
          name: data.name ?? cleanName,
          spacedName: data.spaced_name ?? cleanName,
          number: data.number ?? 0,
          symbol: data.symbol ?? "¤",
          divisibility: data.divisibility ?? 0,
          turbo: Boolean(data.turbo),
          txId: data.location?.tx_id ?? null,
          etchBlockHeight: data.location?.block_height ?? null,
        },
        checkedAt: new Date().toISOString(),
      };
      hiroCache.set(cleanName, { result: taken, expiresAt: now + HIRO_CACHE_TTL_MS * 5 });
      return taken;
    }

    return {
      cleanName,
      status: "UNKNOWN",
      etching: null,
      checkedAt: new Date().toISOString(),
      note: res.status === 429 ? "Hiro API rate limit reached" : `Hiro HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      cleanName,
      status: "UNKNOWN",
      etching: null,
      checkedAt: new Date().toISOString(),
      note: `Hiro lookup timeout or network error: ${(err as Error).message}`,
    };
  } finally {
    clearTimeout(timer);
  }
}
