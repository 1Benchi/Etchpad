import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const ALLOWED_RPC_METHODS = new Set([
  "getLatestBlockhash",
  "isBlockhashValid",
  "getBalance",
  "getAccountInfo",
  "getMultipleAccounts",
  "getTokenAccountsByOwner",
  "getParsedTokenAccountsByOwner",
  "getTokenAccountBalance",
  "sendTransaction",
  "simulateTransaction",
  "getSignatureStatuses",
  "getTransaction",
  "getFeeForMessage",
  "getMinimumBalanceForRentExemption",
  "getRecentPrioritizationFees",
  "getSlot",
  "getBlockHeight",
  "getEpochInfo",
  "getVersion",
  "getGenesisHash",
]);

function getUpstreamEndpoints(): string[] {
  const isDevnet = process.env.NEXT_PUBLIC_SOLANA_NETWORK?.trim() === "devnet";
  if (isDevnet) {
    return ["https://api.devnet.solana.com"];
  }

  const candidates = [
    process.env.SOLANA_RPC_URL?.trim(),
    process.env.NEXT_PUBLIC_SOLANA_RPC_URL?.trim(),
    "https://solana-rpc.publicnode.com",
    "https://api.mainnet-beta.solana.com",
  ];

  const unique: string[] = [];
  for (const url of candidates) {
    if (url && url.startsWith("http") && !unique.includes(url)) {
      unique.push(url);
    }
  }
  return unique;
}

export async function POST(req: NextRequest) {
  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json(
      { jsonrpc: "2.0", error: { code: -32700, message: "Invalid JSON payload" }, id: null },
      { status: 400 }
    );
  }

  const calls = Array.isArray(payload) ? payload : [payload];
  if (calls.length === 0 || calls.length > 12) {
    return NextResponse.json(
      { jsonrpc: "2.0", error: { code: -32600, message: "Invalid RPC batch size" }, id: null },
      { status: 400 }
    );
  }

  for (const item of calls) {
    const method =
      typeof item === "object" && item !== null && "method" in item
        ? (item as { method?: unknown }).method
        : undefined;
    if (typeof method !== "string" || !ALLOWED_RPC_METHODS.has(method)) {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          error: { code: -32601, message: `RPC method not permitted: ${String(method)}` },
          id: null,
        },
        { status: 403 }
      );
    }
  }

  const bodyStr = JSON.stringify(payload);
  const upstreams = getUpstreamEndpoints();
  let lastError = "All Solana RPC endpoints timed out or rejected request";

  for (const upstream of upstreams) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 9000);
      const res = await fetch(upstream, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: bodyStr,
        signal: controller.signal,
        cache: "no-store",
      });
      clearTimeout(timer);

      if (!res.ok) {
        lastError = `${upstream} returned HTTP ${res.status}`;
        continue;
      }

      const data = await res.json();
      // If upstream returned a rate-limit JSON-RPC error (-32429 / 429), try next upstream
      if (
        !Array.isArray(data) &&
        data?.error &&
        (data.error.code === 429 || data.error.code === -32429 || data.error.code === -32005)
      ) {
        lastError = `${upstream} RPC error ${data.error.code}`;
        continue;
      }

      return NextResponse.json(data, { status: 200 });
    } catch (err) {
      lastError = `${upstream} fetch failed: ${(err as Error).message}`;
    }
  }

  return NextResponse.json(
    { jsonrpc: "2.0", error: { code: -32603, message: lastError }, id: null },
    { status: 502 }
  );
}
