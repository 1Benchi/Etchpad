import { NextResponse } from "next/server";
import { fetchLiveSolanaPrice } from "@/lib/solana/oracle";

export const revalidate = 15;

export async function GET() {
  try {
    const quote = await fetchLiveSolanaPrice();
    return NextResponse.json(quote, {
      headers: {
        "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "Unable to fetch live SOL/USD & BTC/USD prices",
        details: (err as Error).message,
      },
      { status: 503 }
    );
  }
}
