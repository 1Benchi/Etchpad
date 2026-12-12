/**
 * Exact Taproot Commit + Reveal vByte & sats/USD etch cost estimator.
 * Compares live sub-2 sat/vB Bitcoin fees (~$1-$2) against the ~$600 April 2024 launch window.
 */

export const TAPROOT_DUST_SATS = 546;
export const APRIL_2024_BENCHMARK_USD = 600;
export const STANDARD_PLATFORM_FEE_SATS = 1_500;

export interface EtchFeeBreakdown {
  feeRateSatVb: number;
  commitVbytes: number;
  revealVbytes: number;
  totalVbytes: number;
  commitMinerFeeSats: number;
  revealMinerFeeSats: number;
  totalMinerFeeSats: number;
  recipientDustSats: number;
  platformFeeSats: number;
  totalSats: number;
  minerAndDustUsd: number;
  totalUsd: number;
  savingsVsApril2024Pct: number;
}

/**
 * Computes exact virtual bytes (vBytes), miner fees, Runestone output overhead, dust,
 * and USD equivalent for a 2-transaction Taproot Commit-Reveal Rune etching.
 *
 * - Commit TX: 1 Taproot key-path input (~57.5 vB) + 1 Taproot script-path commit output (43 vB)
 *   + 1 Taproot change output (43 vB) + header (10.5 vB) = ~154 vB.
 * - Reveal TX: 1 Taproot script-path input revealing commitment script + control block (~106 vB)
 *   + 1 OP_RETURN Runestone output (`9 + runestoneScriptLength` vB)
 *   + 1 Taproot recipient output (43 vB) + optional platform fee output + header (10.5 vB) = ~180-220 vB.
 */
export function calculateEtchCost(params: {
  feeRateSatVb: number;
  btcUsd: number;
  runestoneScriptLength?: number;
  holderDiscount?: boolean;
}): EtchFeeBreakdown {
  const rate = Math.max(0.5, params.feeRateSatVb);
  const scriptLen = params.runestoneScriptLength ?? 22;

  const commitVbytes = 154;
  const platformFeeSats = params.holderDiscount ? 0 : STANDARD_PLATFORM_FEE_SATS;
  const extraOutputVbytes = platformFeeSats > 0 ? 43 : 0;
  const revealVbytes = Math.ceil(10.5 + 106 + (9 + scriptLen) + 43 + extraOutputVbytes);
  const totalVbytes = commitVbytes + revealVbytes;

  const commitMinerFeeSats = Math.ceil(commitVbytes * rate);
  const revealMinerFeeSats = Math.ceil(revealVbytes * rate);
  const totalMinerFeeSats = commitMinerFeeSats + revealMinerFeeSats;
  const recipientDustSats = TAPROOT_DUST_SATS;

  const totalSats = totalMinerFeeSats + recipientDustSats + platformFeeSats;
  const satsToUsd = (sats: number) => (sats / 100_000_000) * params.btcUsd;

  const minerAndDustUsd = satsToUsd(totalMinerFeeSats + recipientDustSats);
  const totalUsd = satsToUsd(totalSats);

  const savingsVsApril2024Pct = Math.max(
    0,
    Math.min(99.9, ((APRIL_2024_BENCHMARK_USD - totalUsd) / APRIL_2024_BENCHMARK_USD) * 100)
  );

  return {
    feeRateSatVb: Number(rate.toFixed(2)),
    commitVbytes,
    revealVbytes,
    totalVbytes,
    commitMinerFeeSats,
    revealMinerFeeSats,
    totalMinerFeeSats,
    recipientDustSats,
    platformFeeSats,
    totalSats,
    minerAndDustUsd,
    totalUsd,
    savingsVsApril2024Pct,
  };
}
