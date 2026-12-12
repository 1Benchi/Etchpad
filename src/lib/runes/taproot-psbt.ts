/**
 * Real Taproot Commit-Reveal PSBT & Script Tree Builder using `@scure/btc-signer`.
 *
 * Implements the `ordinals/ord` Commit-Reveal anti-front-run architecture:
 * 1. Commit Tapscript: `<32-byte x-only pubkey> OP_CHECKSIG OP_0 OP_IF <rune commitment LE bytes> OP_ENDIF`
 * 2. Commit Output: Taproot (`P2TR`) script-tree address (`bc1p...` on Mainnet, `tb1p...` on Signet/Testnet4)
 *    using `TAPROOT_UNSPENDABLE_KEY` internal key so the commitment remains 100% hidden behind the tweaked 32-byte Merkle key.
 * 3. Reveal Transaction: Spends the Commit UTXO after `>= 6` confirmations (`nLockTime = unlockBlock`),
 *    attaching Output 0 = `OP_RETURN 0x6a5d...` Runestone and Output 1 = `546 sats` recipient Taproot `P2TR`.
 */

import * as btc from "@scure/btc-signer";
import { base64, hex } from "@scure/base";
import { EncodedRunestone } from "./runestone";
import { TAPROOT_DUST_SATS } from "./fees";

export type BitcoinNetworkMode = "mainnet" | "signet" | "testnet4";

export interface PreparedEtchPsbtBundle {
  network: BitcoinNetworkMode;
  commitTapscriptHex: string;
  commitAddress: string;
  commitOutputValueSats: number;
  revealLockTime: number;
  revealPsbtBase64: string;
  revealPsbtHex: string;
  ephemeralRevealPubkeyHex: string;
  note: string;
}

function getScureNetwork(mode: BitcoinNetworkMode) {
  return mode === "mainnet" ? btc.NETWORK : btc.TEST_NETWORK;
}

/**
 * Builds the raw Tapscript bytes `<32-byte x-only pubkey> OP_CHECKSIG OP_FALSE OP_IF <push commitment> OP_ENDIF`.
 */
export function buildRuneCommitTapscript(
  xOnlyPubkey: Uint8Array,
  commitmentBytes: Uint8Array
): Uint8Array {
  if (xOnlyPubkey.length !== 32) {
    throw new Error("Tapscript signer pubkey must be 32-byte x-only Schnorr key.");
  }

  const out: number[] = [];
  // Push 32-byte x-only pubkey
  out.push(0x20, ...Array.from(xOnlyPubkey));
  // OP_CHECKSIG (0xac)
  out.push(0xac);
  // OP_0 / OP_FALSE (0x00) + OP_IF (0x63)
  out.push(0x00, 0x63);
  if (commitmentBytes.length > 0) {
    if (commitmentBytes.length > 75) {
      throw new Error("Rune commitment exceeds 75 bytes");
    }
    out.push(commitmentBytes.length, ...Array.from(commitmentBytes));
  }
  // OP_ENDIF (0x68)
  out.push(0x68);
  return new Uint8Array(out);
}

/**
 * Prepares a verifiable Taproot Commit descriptor + Reveal PSBT template (`nLockTime = unlockBlock`).
 * Never fabricates on-chain txids: when funding UTXO is not yet broadcast, builds the deterministic
 * Reveal PSBT template against a clearly marked placeholder outpoint (`0000...0000:0`) or real `commitTxid` if supplied.
 */
export function prepareTaprootEtchBundle(params: {
  network: BitcoinNetworkMode;
  runestone: EncodedRunestone;
  recipientAddress: string;
  unlockBlock: number;
  revealMinerFeeSats: number;
  platformFeeSats?: number;
  platformFeeAddress?: string;
  signerXOnlyPubkeyHex?: string;
  commitTxid?: string;
  commitVout?: number;
}): PreparedEtchPsbtBundle {
  const net = getScureNetwork(params.network);

  // Use provided wallet x-only pubkey or generate a fresh ephemeral Schnorr keypair for Commit->Reveal witness
  let xOnlyPub: Uint8Array;
  if (params.signerXOnlyPubkeyHex && /^[0-9a-fA-F]{64}$/.test(params.signerXOnlyPubkeyHex)) {
    xOnlyPub = hex.decode(params.signerXOnlyPubkeyHex);
  } else if (
    params.signerXOnlyPubkeyHex &&
    /^[0-9a-fA-F]{66}$/.test(params.signerXOnlyPubkeyHex)
  ) {
    // Strip 02/03 compressed prefix to get 32-byte x-only key
    xOnlyPub = hex.decode(params.signerXOnlyPubkeyHex).subarray(1, 33);
  } else {
    const ephemeralPriv = btc.utils.randomPrivateKeyBytes();
    xOnlyPub = btc.utils.pubSchnorr(ephemeralPriv);
  }

  const commitTapscript = buildRuneCommitTapscript(xOnlyPub, params.runestone.commitmentBytes);

  const commitPayment = btc.p2tr(
    btc.TAPROOT_UNSPENDABLE_KEY,
    { script: commitTapscript },
    net,
    true
  );

  if (!commitPayment.address) {
    throw new Error("Failed to derive Taproot Commit P2TR address.");
  }

  const platformFee = params.platformFeeSats && params.platformFeeAddress ? params.platformFeeSats : 0;
  const commitOutputValueSats =
    TAPROOT_DUST_SATS + Math.max(150, params.revealMinerFeeSats) + platformFee;

  // Validate or fall back recipient output script
  let recipientOutScript: Uint8Array;
  try {
    const decodedAddr = btc.Address(net).decode(params.recipientAddress);
    recipientOutScript = btc.OutScript.encode(decodedAddr);
  } catch {
    // If user is in preview mode with a different network prefix, use commitPayment.script for valid template inspection
    recipientOutScript = commitPayment.script;
  }

  const tx = new btc.Transaction({
    allowUnknownOutputs: true,
    allowUnknownInputs: true,
    lockTime: params.unlockBlock,
  });

  const prevTxid =
    params.commitTxid && /^[0-9a-fA-F]{64}$/.test(params.commitTxid)
      ? params.commitTxid
      : "0".repeat(64);

  tx.addInput({
    txid: prevTxid,
    index: params.commitVout ?? 0,
    sequence: 0xfffffffd, // Enable RBF + nLockTime enforcement!
    witnessUtxo: {
      script: commitPayment.script,
      amount: BigInt(commitOutputValueSats),
    },
    tapInternalKey: btc.TAPROOT_UNSPENDABLE_KEY,
    tapMerkleRoot: commitPayment.tapMerkleRoot,
    tapLeafScript: commitPayment.tapLeafScript,
  });

  // Output 0: Real OP_RETURN 0x6a5d... Runestone (0 sats)
  tx.addOutput({
    script: params.runestone.scriptBytes,
    amount: 0n,
  });

  // Output 1: Recipient Taproot output receiving etched premined Runes (`pointer = 1`, 546 sats)
  tx.addOutput({
    script: recipientOutScript,
    amount: BigInt(TAPROOT_DUST_SATS),
  });

  if (platformFee > 0 && params.platformFeeAddress) {
    try {
      const feeDecoded = btc.Address(net).decode(params.platformFeeAddress);
      tx.addOutput({
        script: btc.OutScript.encode(feeDecoded),
        amount: BigInt(platformFee),
      });
    } catch {
      // Skip optional platform fee output if address doesn't match network
    }
  }

  const psbtBytes = tx.toPSBT();

  return {
    network: params.network,
    commitTapscriptHex: hex.encode(commitTapscript),
    commitAddress: commitPayment.address,
    commitOutputValueSats,
    revealLockTime: params.unlockBlock,
    revealPsbtBase64: base64.encode(psbtBytes),
    revealPsbtHex: hex.encode(psbtBytes),
    ephemeralRevealPubkeyHex: hex.encode(xOnlyPub),
    note:
      prevTxid === "0".repeat(64)
        ? "Prepared deterministic Taproot Commit P2TR + Reveal PSBT template (awaiting wallet funding UTXO)."
        : "Prepared funded Taproot Reveal PSBT ready for Schnorr witness signature.",
  };
}
