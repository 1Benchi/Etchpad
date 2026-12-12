/**
 * Multi-Wallet Bitcoin Connector supporting Xverse (`sats-connect`), UniSat, Leather,
 * and OKX Wallet, plus a clean zero-friction "Preview Mode" for instant exploration.
 */

export type WalletProviderId = "xverse" | "unisat" | "leather" | "okx" | "preview";

export interface ConnectedBitcoinWallet {
  provider: WalletProviderId;
  ordinalsAddress: string; // Taproot bc1p... / tb1p...
  paymentAddress: string;
  publicKeyHex?: string;
  network: "mainnet" | "signet" | "testnet4";
  isPreview: boolean;
}

declare global {
  interface Window {
    unisat?: {
      requestAccounts: () => Promise<string[]>;
      getPublicKey: () => Promise<string>;
      signPsbt: (psbtHex: string, options?: { autoFinalized?: boolean }) => Promise<string>;
    };
    okxwallet?: {
      bitcoin?: {
        connect: () => Promise<{ address: string; publicKey: string }>;
        signPsbt: (psbtHex: string, options?: { autoFinalized?: boolean }) => Promise<string>;
      };
    };
    LeatherProvider?: {
      request: (method: string, params?: Record<string, unknown>) => Promise<{
        result?: {
          addresses?: Array<{
            address: string;
            type?: string;
            symbol?: string;
            publicKey?: string;
          }>;
          hex?: string;
        };
      }>;
    };
  }
}

export function detectInstalledWallets(): Record<Exclude<WalletProviderId, "preview">, boolean> {
  if (typeof window === "undefined") {
    return { xverse: false, unisat: false, leather: false, okx: false };
  }
  const w = window as unknown as Record<string, unknown>;
  return {
    xverse: Boolean(w.XverseProviders || w.BitcoinProvider),
    unisat: Boolean(window.unisat),
    leather: Boolean(window.LeatherProvider || w.HiroWalletProvider),
    okx: Boolean(window.okxwallet?.bitcoin),
  };
}

export async function connectBitcoinWallet(
  provider: WalletProviderId,
  network: "mainnet" | "signet" | "testnet4" = "mainnet"
): Promise<ConnectedBitcoinWallet> {
  if (provider === "preview") {
    let sessionId = "preview";
    if (typeof window !== "undefined") {
      const stored = window.localStorage.getItem("ep_preview_session");
      if (stored) {
        sessionId = stored;
      } else {
        sessionId = Math.random().toString(36).slice(2, 10);
        window.localStorage.setItem("ep_preview_session", sessionId);
      }
    }
    const prefix = network === "mainnet" ? "bc1p" : "tb1p";
    const previewAddr = `${prefix}etchpad0preview0session0${sessionId.padEnd(18, "0").slice(0, 18)}`;
    return {
      provider: "preview",
      ordinalsAddress: previewAddr,
      paymentAddress: previewAddr,
      network,
      isPreview: true,
    };
  }

  if (typeof window === "undefined") {
    throw new Error("Wallet connection requires a browser environment.");
  }

  if (provider === "unisat") {
    if (!window.unisat) {
      throw new Error("UniSat Wallet extension not detected. Install UniSat or use Preview mode.");
    }
    const accounts = await window.unisat.requestAccounts();
    if (!accounts?.length) {
      throw new Error("No Bitcoin account returned by UniSat.");
    }
    const pubKey = await window.unisat.getPublicKey().catch(() => undefined);
    return {
      provider: "unisat",
      ordinalsAddress: accounts[0],
      paymentAddress: accounts[0],
      publicKeyHex: pubKey,
      network,
      isPreview: false,
    };
  }

  if (provider === "okx") {
    const okxBtc = window.okxwallet?.bitcoin;
    if (!okxBtc) {
      throw new Error("OKX Wallet extension not detected. Install OKX Wallet or use Preview mode.");
    }
    const res = await okxBtc.connect();
    return {
      provider: "okx",
      ordinalsAddress: res.address,
      paymentAddress: res.address,
      publicKeyHex: res.publicKey,
      network,
      isPreview: false,
    };
  }

  if (provider === "leather") {
    if (!window.LeatherProvider) {
      throw new Error("Leather Wallet extension not detected. Install Leather or use Preview mode.");
    }
    const res = await window.LeatherProvider.request("getAddresses");
    const addrs = res?.result?.addresses ?? [];
    const taproot = addrs.find((a) => a.type === "p2tr" || a.address.startsWith("bc1p") || a.address.startsWith("tb1p"));
    const payment = addrs.find((a) => a.type === "p2wpkh") ?? taproot ?? addrs[0];
    if (!taproot && !payment) {
      throw new Error("No Bitcoin addresses returned by Leather.");
    }
    return {
      provider: "leather",
      ordinalsAddress: (taproot ?? payment)!.address,
      paymentAddress: (payment ?? taproot)!.address,
      publicKeyHex: (taproot ?? payment)!.publicKey,
      network,
      isPreview: false,
    };
  }

  // Xverse via official `sats-connect`
  const satsConnect = await import("sats-connect");
  const Wallet = satsConnect.default;
  const AddressPurpose = satsConnect.AddressPurpose;

  const response = await Wallet.request("getAccounts", {
    purposes: [AddressPurpose.Ordinals, AddressPurpose.Payment],
    message: "Connect to EtchPad ($ETCHPAD) for Taproot Runes etching & queue management",
  });

  if (response.status === "success") {
    const accounts = response.result;
    const ord = accounts.find((a) => a.purpose === AddressPurpose.Ordinals) ?? accounts[0];
    const pay = accounts.find((a) => a.purpose === AddressPurpose.Payment) ?? ord;
    if (!ord) {
      throw new Error("No Taproot Ordinals address returned by Xverse.");
    }
    return {
      provider: "xverse",
      ordinalsAddress: ord.address,
      paymentAddress: pay.address,
      publicKeyHex: ord.publicKey,
      network,
      isPreview: false,
    };
  }

  throw new Error(response.error?.message || "Xverse connection cancelled or extension not found.");
}

/**
 * Prompts the user's connected Bitcoin wallet to sign a BIP-174 PSBT (hex/base64).
 * Never fabricates signatures or tx hashes.
 */
export async function requestWalletPsbtSignature(params: {
  wallet: ConnectedBitcoinWallet;
  psbtHex: string;
  psbtBase64: string;
}): Promise<{ signedPsbt: string; format: "hex" | "base64" }> {
  const { wallet, psbtHex, psbtBase64 } = params;

  if (wallet.isPreview) {
    throw new Error(
      "Preview Mode cannot broadcast live Mainnet transactions. Connect Xverse, UniSat, Leather, or OKX Wallet to sign."
    );
  }

  if (wallet.provider === "unisat" && window.unisat) {
    const signedHex = await window.unisat.signPsbt(psbtHex, { autoFinalized: false });
    return { signedPsbt: signedHex, format: "hex" };
  }

  if (wallet.provider === "okx" && window.okxwallet?.bitcoin) {
    const signedHex = await window.okxwallet.bitcoin.signPsbt(psbtHex, { autoFinalized: false });
    return { signedPsbt: signedHex, format: "hex" };
  }

  if (wallet.provider === "leather" && window.LeatherProvider) {
    const res = await window.LeatherProvider.request("signPsbt", {
      hex: psbtHex,
      broadcast: false,
    });
    const outHex = res?.result?.hex;
    if (!outHex) throw new Error("Leather did not return a signed PSBT.");
    return { signedPsbt: outHex, format: "hex" };
  }

  const satsConnect = await import("sats-connect");
  const Wallet = satsConnect.default;
  const res = await Wallet.request("signPsbt", {
    psbt: psbtBase64,
    signInputs: {
      [wallet.ordinalsAddress]: [0],
    },
    broadcast: false,
  });

  if (res.status === "success") {
    return { signedPsbt: res.result.psbt, format: "base64" };
  }

  throw new Error(res.error?.message || "PSBT signing rejected by wallet.");
}
