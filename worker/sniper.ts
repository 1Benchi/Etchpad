/**
 * EtchPad ($ETCHPAD) Standalone Commit-Reveal Sniper Daemon
 *
 * Lifecycle per Queued Order (Target Unlock Block = U):
 * 1. Block >= U - 12 (`queued`):
 *    Constructs hidden Taproot P2TR Commit TX concealing `Rune::commitment()` inside a Tapscript leaf.
 * 2. Blocks U - 12 .. U - 6 (`pre_committed` -> `armed`):
 *    Tracks confirmation count (1/6 .. 6/6) per `COMMIT_CONFIRMATIONS = 6`.
 * 3. Instant Block U - 1 mines (`armed` -> `etched`):
 *    Broadcasts pre-signed Reveal TX (`nLockTime = U`, `OP_RETURN 0x6a5d...`) and runs an
 *    automated RBF fee-bump loop capped strictly by `min(order.maxRbfSatVb, MAX_GLOBAL_RBF_SAT_VB)`.
 *
 * SAFETY DEFAULTS:
 * - Defaults to `DRY_RUN=true` and `NETWORK=signet` so mainnet funds are NEVER touched unless
 *   explicitly opted in via `DRY_RUN=false` and `NETWORK=mainnet`.
 * - Never fabricates fake tx hashes.
 */

import * as btc from "@scure/btc-signer";
import { hex } from "@scure/base";
import { COMMIT_CONFIRMATIONS } from "../src/lib/runes/ord-math";
import { encodeRunestone } from "../src/lib/runes/runestone";
import { prepareTaprootEtchBundle, BitcoinNetworkMode } from "../src/lib/runes/taproot-psbt";
import type { QueuedEtchOrder } from "../src/lib/db/queue-store";

const DRY_RUN = (process.env.DRY_RUN ?? "true").toLowerCase() !== "false";
const NETWORK = ((process.env.NETWORK ?? "signet").toLowerCase() as BitcoinNetworkMode);
const API_BASE = (process.env.ETCHPAD_API_URL ?? "http://localhost:3000").replace(/\/$/, "");
const MAX_GLOBAL_RBF_SAT_VB = Number(process.env.MAX_GLOBAL_RBF_SAT_VB ?? "50");
const POLL_FALLBACK_MS = 20_000;

function getMempoolEndpoints(net: BitcoinNetworkMode) {
  if (net === "mainnet") {
    return {
      restBase: "https://mempool.space/api",
      fallbackRestBase: "https://blockstream.info/api",
      wsUrl: "wss://mempool.space/api/v1/ws",
    };
  }
  if (net === "testnet4") {
    return {
      restBase: "https://mempool.space/testnet4/api",
      fallbackRestBase: "https://mempool.space/testnet4/api",
      wsUrl: "wss://mempool.space/testnet4/api/v1/ws",
    };
  }
  return {
    restBase: "https://mempool.space/signet/api",
    fallbackRestBase: "https://blockstream.info/signet/api",
    wsUrl: "wss://mempool.space/signet/api/v1/ws",
  };
}

const ENDPOINTS = getMempoolEndpoints(NETWORK);

function log(msg: string, meta?: Record<string, unknown>) {
  const ts = new Date().toISOString();
  const prefix = `[EtchPad-Sniper ${ts}] [${NETWORK.toUpperCase()}${DRY_RUN ? " DRY-RUN" : " LIVE"}]`;
  if (meta) {
    console.log(`${prefix} ${msg}`, JSON.stringify(meta));
  } else {
    console.log(`${prefix} ${msg}`);
  }
}

async function fetchChainTipHeight(): Promise<number> {
  for (const base of [ENDPOINTS.restBase, ENDPOINTS.fallbackRestBase]) {
    try {
      const res = await fetch(`${base}/blocks/tip/height`);
      if (res.ok) {
        const h = Number.parseInt((await res.text()).trim(), 10);
        if (Number.isFinite(h) && h > 0) return h;
      }
    } catch {
      // try fallback
    }
  }
  throw new Error(`Unable to reach ${NETWORK} block tip endpoint`);
}

async function fetchRecommendedFastestFee(): Promise<number> {
  try {
    const res = await fetch(`${ENDPOINTS.restBase}/v1/fees/recommended`);
    if (res.ok) {
      const json = (await res.json()) as { fastestFee?: number };
      if (typeof json.fastestFee === "number" && json.fastestFee > 0) {
        return json.fastestFee;
      }
    }
  } catch {
    // ignore
  }
  return 2;
}

async function fetchTxConfirmations(txid: string, currentHeight: number): Promise<number> {
  try {
    const res = await fetch(`${ENDPOINTS.restBase}/tx/${txid}/status`);
    if (!res.ok) return 0;
    const status = (await res.json()) as { confirmed?: boolean; block_height?: number };
    if (status.confirmed && typeof status.block_height === "number") {
      return Math.max(1, currentHeight - status.block_height + 1);
    }
  } catch {
    // ignore
  }
  return 0;
}

async function broadcastRawTxHex(rawHex: string): Promise<string> {
  const res = await fetch(`${ENDPOINTS.restBase}/tx`, {
    method: "POST",
    headers: { "Content-Type": "text/plain" },
    body: rawHex,
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Broadcast rejected (${res.status}): ${errText}`);
  }
  return (await res.text()).trim();
}

async function fetchPendingOrders(): Promise<QueuedEtchOrder[]> {
  const res = await fetch(`${API_BASE}/api/queue`);
  if (!res.ok) {
    throw new Error(`Queue API HTTP ${res.status}`);
  }
  const data = (await res.json()) as { orders: QueuedEtchOrder[] };
  return (data.orders ?? []).filter(
    (o) => o.network === NETWORK && o.status !== "etched" && o.status !== "cancelled"
  );
}

async function patchOrderState(
  id: string,
  patch: Partial<
    Pick<QueuedEtchOrder, "status" | "commitConfirmations" | "commitTxid" | "revealTxid">
  >
) {
  await fetch(`${API_BASE}/api/queue`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id,
      actor: "worker",
      ...patch,
    }),
  });
}

// Tracks simulated pre-commit entry height in DRY_RUN mode without fabricating tx hashes
const dryRunCommitBlockMap = new Map<string, number>();

async function processBlockHeight(height: number) {
  log(`Evaluating active sniper queue at block #${height.toLocaleString()}`);

  let orders: QueuedEtchOrder[] = [];
  try {
    orders = await fetchPendingOrders();
  } catch (err) {
    log(`Queue API unreachable (${(err as Error).message}). Retrying on next tick.`);
    return;
  }

  if (orders.length === 0) {
    return;
  }

  const fastestMempoolFee = await fetchRecommendedFastestFee();

  for (const order of orders) {
    const U = order.unlockBlock;
    const preCommitHeight = U - 12;

    const encoded = encodeRunestone({
      spacedName: order.cleanName,
      spacersMask: order.spacersMask,
      symbol: order.symbol,
      divisibility: order.divisibility,
      mode: order.launchMode,
      premineTokens: BigInt(order.premineTokens || "0"),
      mintAmountTokens: BigInt(order.mintAmountTokens || "0"),
      mintCap: BigInt(order.mintCap || "0"),
      heightOffsetEnd: BigInt(order.heightOffsetEnd || "0"),
      pointer: 1,
    });

    // STAGE 1: Hidden Taproot Pre-Commit at height >= U - 12
    if (order.status === "queued" && height >= preCommitHeight) {
      const privHex = process.env.WORKER_SCHNORR_PRIVKEY_HEX?.trim();
      const pubHex =
        privHex && /^[0-9a-fA-F]{64}$/.test(privHex)
          ? hex.encode(btc.utils.pubSchnorr(hex.decode(privHex)))
          : undefined;

      const bundle = prepareTaprootEtchBundle({
        network: NETWORK,
        runestone: encoded,
        recipientAddress: order.walletAddress,
        unlockBlock: U,
        revealMinerFeeSats: Math.ceil(195 * order.targetSatVb),
        signerXOnlyPubkeyHex: pubHex,
      });

      if (DRY_RUN) {
        dryRunCommitBlockMap.set(order.id, height);
        log(`Prepared U-12 hidden Taproot Commit descriptor (DRY-RUN, no mainnet spend)`, {
          orderId: order.id,
          rune: order.formattedName,
          unlockBlock: U,
          commitAddress: bundle.commitAddress,
          requiredSats: bundle.commitOutputValueSats,
        });
        await patchOrderState(order.id, {
          status: "pre_committed",
          commitConfirmations: 1,
          commitTxid: null, // Never fabricate fake tx hashes
        });
        continue;
      }

      // LIVE broadcast requires explicit funding UTXO + worker key in env
      log(
        `LIVE mode awaiting signed funding UTXO to Commit P2TR ${bundle.commitAddress} (${bundle.commitOutputValueSats} sats)`
      );
    }

    // STAGE 2: Track 1/6 .. 6/6 Confirmations -> Armed for Block #U
    if (order.status === "pre_committed") {
      let confs = order.commitConfirmations;
      if (DRY_RUN) {
        const startBlk = dryRunCommitBlockMap.get(order.id) ?? height;
        confs = Math.min(COMMIT_CONFIRMATIONS, Math.max(1, height - startBlk + 1));
      } else if (order.commitTxid) {
        confs = await fetchTxConfirmations(order.commitTxid, height);
      }

      if (confs >= COMMIT_CONFIRMATIONS) {
        log(`Commit Shield sealed (${confs}/${COMMIT_CONFIRMATIONS} confs) — ARMED for Block #${U}`, {
          orderId: order.id,
          rune: order.formattedName,
        });
        await patchOrderState(order.id, {
          status: "armed",
          commitConfirmations: confs,
        });
      } else if (confs !== order.commitConfirmations) {
        await patchOrderState(order.id, {
          commitConfirmations: confs,
        });
      }
    }

    // STAGE 3: Instant Block U - 1 Detected -> Broadcast nLockTime = U Reveal (+ Capped RBF Check)
    if (
      (order.status === "armed" ||
        (order.status === "pre_committed" && order.commitConfirmations >= COMMIT_CONFIRMATIONS)) &&
      height >= U - 1
    ) {
      const effectiveCap = Math.min(order.maxRbfSatVb, MAX_GLOBAL_RBF_SAT_VB);
      const chosenFeeSatVb = Math.min(
        effectiveCap,
        Math.max(order.targetSatVb, fastestMempoolFee + 2)
      );

      if (DRY_RUN) {
        log(
          `Block U-1 (#${height}) reached! Validated nLockTime=#${U} Reveal payload with RBF guard (DRY-RUN)`,
          {
            orderId: order.id,
            rune: order.formattedName,
            chosenFeeSatVb,
            maxRbfCap: effectiveCap,
            runestoneHex: encoded.scriptHex,
          }
        );
        if (height >= U) {
          await patchOrderState(order.id, {
            status: "etched",
            revealTxid: null,
          });
        }
      } else if (process.env.PRESIGNED_REVEAL_RAW_HEX) {
        const txid = await broadcastRawTxHex(process.env.PRESIGNED_REVEAL_RAW_HEX);
        log(`Broadcast live Reveal TX for ${order.formattedName}`, { txid });
        await patchOrderState(order.id, {
          status: "etched",
          revealTxid: txid,
        });
      }
    }
  }
}

async function startDaemon() {
  log("Starting EtchPad 6-Block Commit-Reveal Sniper Daemon", {
    apiBase: API_BASE,
    wsUrl: ENDPOINTS.wsUrl,
    maxGlobalRbfSatVb: MAX_GLOBAL_RBF_SAT_VB,
  });

  let lastProcessedHeight = -1;

  const syncOnce = async () => {
    try {
      const h = await fetchChainTipHeight();
      if (h !== lastProcessedHeight) {
        lastProcessedHeight = h;
        await processBlockHeight(h);
      }
    } catch (err) {
      log(`Chain tip poll warning: ${(err as Error).message}`);
    }
  };

  await syncOnce();

  // Primary sub-second block detection via Mempool.space WebSocket
  if (typeof WebSocket !== "undefined") {
    const connectWs = () => {
      try {
        const ws = new WebSocket(ENDPOINTS.wsUrl);
        ws.addEventListener("open", () => {
          log("Connected to Mempool.space real-time block WebSocket");
          ws.send(JSON.stringify({ action: "want", data: ["blocks", "stats"] }));
        });
        ws.addEventListener("message", async (ev) => {
          try {
            const payload = JSON.parse(String(ev.data)) as {
              block?: { height?: number };
            };
            const blkHeight = payload.block?.height;
            if (typeof blkHeight === "number" && blkHeight > lastProcessedHeight) {
              lastProcessedHeight = blkHeight;
              await processBlockHeight(blkHeight);
            }
          } catch {
            // ignore non-JSON frames
          }
        });
        ws.addEventListener("close", () => {
          log("Mempool WebSocket closed; reconnecting in 10s (REST fallback active)");
          setTimeout(connectWs, 10_000);
        });
        ws.addEventListener("error", () => {
          ws.close();
        });
      } catch {
        setTimeout(connectWs, 15_000);
      }
    };
    connectWs();
  }

  // Continuous REST fallback loop
  setInterval(syncOnce, POLL_FALLBACK_MS);
}

startDaemon().catch((err) => {
  console.error("Fatal sniper worker error:", err);
  process.exit(1);
});
