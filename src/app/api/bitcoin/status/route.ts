import { NextResponse } from "next/server";
import { fetchLiveBitcoinStatus } from "@/lib/bitcoin/telemetry";

export const revalidate = 15;

export async function GET() {
  try {
    const status = await fetchLiveBitcoinStatus();
    return NextResponse.json(status, {
      headers: {
        "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "Failed to fetch live Bitcoin mainnet telemetry",
        details: (err as Error).message,
      },
      { status: 503 }
    );
  }
}
