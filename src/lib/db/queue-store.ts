/**
 * Queue Persistence Adapter for EtchPad Auto-Etch Sniper Orders.
 * - Uses Postgres / Neon via `@neondatabase/serverless` when `DATABASE_URL` is configured.
 * - Gracefully falls back to local JSON file store (`.data/queue.json` or `/tmp/etchpad-queue.json`)
 *   in local development or preview environments.
 */

import fs from "fs/promises";
import path from "path";
import os from "os";
import { neon } from "@neondatabase/serverless";
import { LaunchMode } from "../runes/runestone";

export type QueueOrderStatus =
  | "queued"
  | "pre_committed"
  | "armed"
  | "etched"
  | "cancelled";

export interface QueuedEtchOrder {
  id: string;
  ownerId: string; // Connected Bitcoin wallet address or preview session ID
  walletAddress: string; // Recipient Taproot bc1p... / tb1p... address
  network: "mainnet" | "signet" | "testnet4";
  cleanName: string;
  formattedName: string;
  spacersMask: number;
  symbol: string;
  divisibility: number;
  launchMode: LaunchMode;
  premineTokens: string;
  mintAmountTokens: string;
  mintCap: string;
  heightOffsetEnd: string;
  unlockBlock: number;
  preCommitTargetBlock: number; // U - 12
  feeTier: "economy" | "standard" | "sniper";
  targetSatVb: number;
  maxRbfSatVb: number;
  holderDiscount: boolean;
  estimatedTotalSats: number;
  estimatedTotalUsd: number;
  runestoneHex: string;
  commitmentHex: string;
  status: QueueOrderStatus;
  commitConfirmations: number; // 0..6
  commitTxid: string | null;
  revealTxid: string | null;
  paymentRail?: "btc" | "sol";
  solanaWallet?: string | null;
  solPaymentAmount?: number | null;
  solPaymentTxSig?: string | null;
  sourceSolanaMint?: string | null;
  prioritySlotBidEtchpad?: number | null;
  createdAt: string;
  updatedAt: string;
}

let pgInitialized = false;

async function getPostgresClient() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url || (!url.startsWith("postgres://") && !url.startsWith("postgresql://"))) {
    return null;
  }
  const sql = neon(url);
  if (!pgInitialized) {
    await sql`
      CREATE TABLE IF NOT EXISTS etchpad_queue_orders (
        id TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL,
        unlock_block INTEGER NOT NULL,
        status TEXT NOT NULL,
        payload JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    pgInitialized = true;
  }
  return sql;
}

async function resolveJsonStorePath(): Promise<string> {
  const localDir = path.join(process.cwd(), ".data");
  try {
    await fs.mkdir(localDir, { recursive: true });
    return path.join(localDir, "queue.json");
  } catch {
    const tmpDir = path.join(os.tmpdir(), "etchpad");
    await fs.mkdir(tmpDir, { recursive: true });
    return path.join(tmpDir, "queue.json");
  }
}

async function readJsonOrders(): Promise<QueuedEtchOrder[]> {
  const filePath = await resolveJsonStorePath();
  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QueuedEtchOrder[]) : [];
  } catch {
    return [];
  }
}

async function writeJsonOrders(orders: QueuedEtchOrder[]): Promise<void> {
  const filePath = await resolveJsonStorePath();
  await fs.writeFile(filePath, JSON.stringify(orders, null, 2), "utf8");
}

export async function listQueuedOrders(ownerId?: string): Promise<QueuedEtchOrder[]> {
  const sql = await getPostgresClient();
  if (sql) {
    const rows = ownerId
      ? await sql`SELECT payload FROM etchpad_queue_orders WHERE owner_id = ${ownerId} ORDER BY created_at DESC`
      : await sql`SELECT payload FROM etchpad_queue_orders ORDER BY unlock_block ASC, created_at ASC`;
    return rows.map((r) => r.payload as QueuedEtchOrder);
  }

  const all = await readJsonOrders();
  const filtered = ownerId ? all.filter((o) => o.ownerId === ownerId) : all;
  return filtered.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function getQueuedOrderById(id: string): Promise<QueuedEtchOrder | null> {
  const sql = await getPostgresClient();
  if (sql) {
    const rows = await sql`SELECT payload FROM etchpad_queue_orders WHERE id = ${id} LIMIT 1`;
    return rows[0] ? (rows[0].payload as QueuedEtchOrder) : null;
  }

  const all = await readJsonOrders();
  return all.find((o) => o.id === id) ?? null;
}

export async function saveQueuedOrder(order: QueuedEtchOrder): Promise<QueuedEtchOrder> {
  const sql = await getPostgresClient();
  if (sql) {
    await sql`
      INSERT INTO etchpad_queue_orders (id, owner_id, unlock_block, status, payload, created_at, updated_at)
      VALUES (${order.id}, ${order.ownerId}, ${order.unlockBlock}, ${order.status}, ${JSON.stringify(order)}::jsonb, NOW(), NOW())
      ON CONFLICT (id) DO UPDATE SET
        status = EXCLUDED.status,
        payload = EXCLUDED.payload,
        updated_at = NOW()
    `;
    return order;
  }

  const all = await readJsonOrders();
  const idx = all.findIndex((o) => o.id === order.id);
  if (idx >= 0) {
    all[idx] = order;
  } else {
    all.push(order);
  }
  await writeJsonOrders(all);
  return order;
}

export async function deleteQueuedOrder(id: string): Promise<boolean> {
  const sql = await getPostgresClient();
  if (sql) {
    await sql`DELETE FROM etchpad_queue_orders WHERE id = ${id}`;
    return true;
  }

  const all = await readJsonOrders();
  const next = all.filter((o) => o.id !== id);
  if (next.length === all.length) return false;
  await writeJsonOrders(next);
  return true;
}
