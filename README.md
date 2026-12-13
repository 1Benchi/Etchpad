# EtchPad (`$ETCHPAD`)

**The Live 4-Letter Bitcoin Runes Name Checker, Drop Calendar & Automated 6-Block Commit-Reveal Launchpad for Bitcoin Block `980,000`.**

## Core Architecture

- **Exact `ordinals/ord` Base-26 Protocol Math (`src/lib/runes/ord-math.ts`)**: 128-bit `BigInt` bijective base-26 encoding (`runeFromName`, `nameFromRune`, `minimumAtHeight`, `unlockHeight`) verified 100% against all 17 canonical `ord` reference test vectors (`AGENT` → `#979,840`, `ZZZZ` → `#980,000`, `ZERO` → `#980,552`, `AAAA` → `#997,499`, `ZZZ` → `#997,500`).
- **Real LEB128 Runestone `OP_RETURN` Compiler (`src/lib/runes/runestone.ts`)**: Encodes authentic `OP_RETURN (0x6a) OP_13 (0x5d)` varint tag/value scripts and little-endian `Rune::commitment()` byte arrays.
- **Taproot Commit-Reveal PSBT Builder (`src/lib/runes/taproot-psbt.ts`)**: Derives hidden Taproot `P2TR` script-path commitments (`COMMIT_CONFIRMATIONS = 6`) and `nLockTime = unlockBlock` BIP-174 Reveal PSBTs using `@scure/btc-signer`.
- **6 Core Web3 Modules (`/app/*`)**: Instant Name Checker + 1600×900 X Unlock Card PNG exporter, 270+ Curated 4-Letter Drop Calendar + Live Next Block Stream, 3-Step Launch & Auto-Etch Queue Studio, My Queue & Launches Dashboard, 50-Name Bulk Scanner + CSV Export, and Protocol Docs & Phase 2 Roadmap.
- **Standalone Sniper Worker (`/worker`)**: Real-time Mempool.space WebSocket + Blockstream REST daemon (`NETWORK=signet` / `DRY_RUN=true` safe defaults).

## Environment Variables

Copy `.env.example` to `.env.local` (or configure in Vercel Project Settings):

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_CA_ADDRESS` | Public `$ETCHPAD` contract / token address |
| `NEXT_PUBLIC_SOLANA_NETWORK` | `mainnet-beta` (default) or `devnet` |
| `NEXT_PUBLIC_SOLANA_RPC_URL` | Solana RPC endpoint (defaults to `https://api.mainnet-beta.solana.com`) |
| `NEXT_PUBLIC_ETCHPAD_MINT` | `$ETCHPAD` SPL Mint Address on Solana |
| `NEXT_PUBLIC_SOL_TREASURY_ADDRESS` | Solana treasury address receiving Pay-in-SOL etch orders |
| `NEXT_PUBLIC_ETCHPAD_PRO_THRESHOLD` | Minimum `$ETCHPAD` balance (default `100000`) for 0% fee & daily `cbBTC` |
| `NEXT_PUBLIC_PUMPFUN_URL` | Optional Pump.fun link for `$ETCHPAD` |
| `NEXT_PUBLIC_BITCOIN_NETWORK` | `mainnet` (default) or `signet` |
| `HIRO_API_KEY` | Optional Hiro API key for higher rate limits on live Rune existence lookups |
| `DATABASE_URL` | Optional Neon / Vercel Postgres connection URL for production queue persistence |

## Local Development

```bash
npm install
npm test
npm run dev
```
