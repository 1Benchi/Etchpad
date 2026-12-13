import { NextResponse } from "next/server";
import { listProofLedgerEntries } from "@/lib/db/slots-and-proof-store";
import { SOLANA_CBBTC_MINT } from "@/lib/solana/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const entries = await listProofLedgerEntries(100);

  const etchpadMint =
    process.env.NEXT_PUBLIC_ETCHPAD_MINT?.trim() ||
    process.env.NEXT_PUBLIC_CA_ADDRESS?.trim() ||
    "";
  const solTreasury = process.env.NEXT_PUBLIC_SOL_TREASURY_ADDRESS?.trim() || "";
  const pumpfunUrl = process.env.NEXT_PUBLIC_PUMPFUN_URL?.trim() || "";
  const proThreshold = Number(process.env.NEXT_PUBLIC_ETCHPAD_PRO_THRESHOLD || "100000");

  // Compute totals strictly from real verified ledger rows — zero fabricated metrics
  let totalSolFeePool = 0;
  let totalCbBtcDistributedSats = 0;
  let totalEtchpadBurned = 0;

  for (const row of entries) {
    if (typeof row.solAmount === "number") totalSolFeePool += row.solAmount;
    if (typeof row.cbBtcSats === "number") totalCbBtcDistributedSats += row.cbBtcSats;
    if (typeof row.etchpadBurned === "number") totalEtchpadBurned += row.etchpadBurned;
  }

  return NextResponse.json({
    config: {
      etchpadMint: etchpadMint || null,
      solTreasuryAddress: solTreasury || null,
      pumpfunUrl: pumpfunUrl || (etchpadMint ? `https://pump.fun/coin/${etchpadMint}` : null),
      cbBtcSolanaMint: SOLANA_CBBTC_MINT,
      proThreshold: Number.isFinite(proThreshold) ? proThreshold : 100_000,
      sweepScheduleUtc: "00:00 UTC Daily",
    },
    metrics: {
      totalSolFeePool: Number(totalSolFeePool.toFixed(4)),
      totalCbBtcDistributedSats,
      totalEtchpadBurned,
      verifiedEventCount: entries.length,
    },
    entries,
  });
}
