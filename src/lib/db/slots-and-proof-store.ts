/**
 * Persistence Adapter for:
 * 1. `$ETCHPAD` Priority Sniper Slots (`/api/slots`) — tracks #1 bidder per contested 4-letter Rune,
 *    100% refund + 5% outbid rebate accounting, and 50% burn / 50% cbBTC pool split.
 * 2. Cross-Chain Solana <-> Bitcoin `/app/proof` Ledger (`/api/proof`) — stores ONLY real verified
 *    events (never fabricates SOL volume, tx hashes, or cbBTC payouts).
 */

import fs from "fs/promises";
import path from "path";
import os from "os";
import { neon } from "@neondatabase/serverless";

export const MIN_INITIAL_SLOT_BID_ETCHPAD = 25_000;
export const MIN_OUTBID_INCREMENT_PCT = 0.1; // +10% minimum increment
export const OUTBID_REBATE_PCT = 0.05; // 5% outbid rebate

export interface PrioritySlotBid {
  id: string;
  cleanRune: string;
  unlockBlock: number;
  bidderSolanaWallet: string;
  taprootReceivingAddress: string;
  bidAmountEtchpad: number;
  burnAllocationEtchpad: number; // 50%
  cbBtcAllocationEtchpad: number; // 50%
  previousLeaderWallet: string | null;
  previousLeaderRefundEtchpad: number;
  previousLeaderRebateEtchpad: number; // 5% rebate
  solanaTxSignature: string | null;
  network: "mainnet-beta" | "devnet";
  createdAt: string;
}

export type ProofEventType =
  | "SOL_ETCH_FEE"
  | "SLOT_BURN"
  | "BTC_REVEAL_TX"
  | "DAILY_CBBTC_DROP";

export interface CrossChainProofEntry {
  id: string;
  timestamp: string;
  eventType: ProofEventType;
  runeName: string | null;
  amountLabel: string;
  solAmount?: number;
  cbBtcSats?: number;
  etchpadBurned?: number;
  solanaTxSig: string | null;
  bitcoinTxid: string | null;
  note: string;
}

let tablesInitialized = false;

async function getPg() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url || (!url.startsWith("postgres://") && !url.startsWith("postgresql://"))) {
    return null;
  }
  const sql = neon(url);
  if (!tablesInitialized) {
    await sql`
      CREATE TABLE IF NOT EXISTS etchpad_priority_slots (
        clean_rune TEXT PRIMARY KEY,
        unlock_block INTEGER NOT NULL,
        bid_amount NUMERIC NOT NULL,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    await sql`
      CREATE TABLE IF NOT EXISTS etchpad_proof_ledger (
        id TEXT PRIMARY KEY,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        payload JSONB NOT NULL
      )
    `;
    tablesInitialized = true;
  }
  return sql;
}

async function resolveJsonFile(filename: string): Promise<string> {
  const localDir = path.join(process.cwd(), ".data");
  try {
    await fs.mkdir(localDir, { recursive: true });
    return path.join(localDir, filename);
  } catch {
    const tmpDir = path.join(os.tmpdir(), "etchpad");
    await fs.mkdir(tmpDir, { recursive: true });
    return path.join(tmpDir, filename);
  }
}

async function readJsonArray<T>(filename: string): Promise<T[]> {
  const fp = await resolveJsonFile(filename);
  try {
    const raw = await fs.readFile(fp, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

async function writeJsonArray<T>(filename: string, items: T[]): Promise<void> {
  const fp = await resolveJsonFile(filename);
  await fs.writeFile(fp, JSON.stringify(items, null, 2), "utf8");
}

export async function listTopPrioritySlots(cleanRune?: string): Promise<PrioritySlotBid[]> {
  const sql = await getPg();
  if (sql) {
    const rows = cleanRune
      ? await sql`SELECT payload FROM etchpad_priority_slots WHERE clean_rune = ${cleanRune} LIMIT 1`
      : await sql`SELECT payload FROM etchpad_priority_slots ORDER BY bid_amount DESC`;
    return rows.map((r) => r.payload as PrioritySlotBid);
  }

  const all = await readJsonArray<PrioritySlotBid>("slots.json");
  if (cleanRune) {
    return all.filter((s) => s.cleanRune === cleanRune);
  }
  return all.sort((a, b) => b.bidAmountEtchpad - a.bidAmountEtchpad);
}

export async function upsertTopPrioritySlot(slot: PrioritySlotBid): Promise<PrioritySlotBid> {
  const sql = await getPg();
  if (sql) {
    await sql`
      INSERT INTO etchpad_priority_slots (clean_rune, unlock_block, bid_amount, payload, updated_at)
      VALUES (${slot.cleanRune}, ${slot.unlockBlock}, ${slot.bidAmountEtchpad}, ${JSON.stringify(slot)}::jsonb, NOW())
      ON CONFLICT (clean_rune) DO UPDATE SET
        bid_amount = EXCLUDED.bid_amount,
        payload = EXCLUDED.payload,
        updated_at = NOW()
    `;
    return slot;
  }

  const all = await readJsonArray<PrioritySlotBid>("slots.json");
  const idx = all.findIndex((s) => s.cleanRune === slot.cleanRune);
  if (idx >= 0) {
    all[idx] = slot;
  } else {
    all.push(slot);
  }
  await writeJsonArray("slots.json", all);
  return slot;
}

export async function listProofLedgerEntries(limit = 50): Promise<CrossChainProofEntry[]> {
  const sql = await getPg();
  if (sql) {
    const rows = await sql`
      SELECT payload FROM etchpad_proof_ledger
      ORDER BY created_at DESC
      LIMIT ${limit}
    `;
    return rows.map((r) => r.payload as CrossChainProofEntry);
  }

  const all = await readJsonArray<CrossChainProofEntry>("proof.json");
  return all
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, limit);
}

export async function appendProofLedgerEntry(
  entry: CrossChainProofEntry
): Promise<CrossChainProofEntry> {
  const sql = await getPg();
  if (sql) {
    await sql`
      INSERT INTO etchpad_proof_ledger (id, created_at, payload)
      VALUES (${entry.id}, NOW(), ${JSON.stringify(entry)}::jsonb)
      ON CONFLICT (id) DO NOTHING
    `;
    return entry;
  }

  const all = await readJsonArray<CrossChainProofEntry>("proof.json");
  all.unshift(entry);
  await writeJsonArray("proof.json", all.slice(0, 500));
  return entry;
}
