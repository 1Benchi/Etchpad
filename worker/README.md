# EtchPad (`$ETCHPAD`) — Standalone 6-Block Commit-Reveal Sniper Worker

`worker/sniper.ts` is the standalone background daemon responsible for executing queued exact-block Bitcoin Runes launches using the official `ordinals/ord` Taproot Commit-Reveal anti-front-run flow (`COMMIT_CONFIRMATIONS = 6`).

## Safety Defaults (Signet Dry-Run)

By default, the worker runs with:
- `DRY_RUN=true`
- `NETWORK=signet`

It **never touches mainnet funds** unless you explicitly set `DRY_RUN=false` and `NETWORK=mainnet`, and it **never fabricates transaction hashes**.

## Execution Pipeline

1. **Sub-Second Block Subscription**: Connects to `Mempool.space` WebSockets (`wss://mempool.space/.../api/v1/ws`) with automatic 20-second `Blockstream` REST failover.
2. **`U - 12` Hidden Taproot Pre-Commit**: When tip height reaches `unlockBlock - 12`, builds the hidden Taproot `P2TR` script-tree descriptor concealing `Rune::commitment()` behind a 32-byte Schnorr tweaked Merkle root.
3. **`1/6 .. 6/6` Confirmation Seal**: Tracks on-chain confirmations across blocks `U - 12` → `U - 6`, advancing order state from `queued` → `pre_committed` → `armed`.
4. **`U - 1` Exact-Block Reveal + Capped RBF**: The instant block `U - 1` mines, prepares/broadcasts the `nLockTime = U` Reveal transaction carrying the `OP_RETURN 0x6a5d...` Runestone script, capping any RBF fee bump strictly at `min(order.maxRbfSatVb, MAX_GLOBAL_RBF_SAT_VB)`.

## Running Locally

From the project root:

```bash
npm run worker
```

Environment variables (configure in `.env` — never hardcode keys):

| Variable | Default | Description |
| --- | --- | --- |
| `DRY_RUN` | `true` | Simulates Taproot Commit & Reveal descriptors without broadcasting on-chain spends |
| `NETWORK` | `signet` | `signet`, `testnet4`, or `mainnet` |
| `ETCHPAD_API_URL` | `http://localhost:3000` | Base URL of the EtchPad Next.js API |
| `MAX_GLOBAL_RBF_SAT_VB` | `50` | Hard global safety ceiling (sat/vB) for automated RBF replacements |
| `WORKER_SCHNORR_PRIVKEY_HEX` | *(unset)* | Optional ephemeral Commit->Reveal witness key (only for live non-dry-run broadcasting) |
