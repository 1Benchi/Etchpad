"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  Calendar,
  Flame,
  ListOrdered,
  Layers,
  BookOpen,
  Sun,
  Moon,
  Wallet,
  Menu,
  X,
  Coins,
  ArrowUpLeft,
} from "lucide-react";
import { useEtchPad } from "@/components/providers/Providers";
import { useBitcoinStatus } from "@/lib/hooks/useBitcoinStatus";
import { calculateEtchCost } from "@/lib/runes/fees";
import { WalletConnectModal } from "./WalletConnectModal";
import type { QueuedEtchOrder } from "@/lib/db/queue-store";

const NAV_ITEMS = [
  { label: "Name Checker", href: "/app/checker", icon: Search },
  { label: "Drop Calendar", href: "/app/calendar", icon: Calendar },
  { label: "Launch Studio", href: "/app/studio", icon: Flame },
  { label: "My Queue", href: "/app/queue", icon: ListOrdered, hasBadge: true },
  { label: "Bulk Scanner", href: "/app/bulk", icon: Layers },
  { label: "Roadmap & Docs", href: "/app/docs", icon: BookOpen },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const {
    wallet,
    setWalletModalOpen,
    network,
    setNetwork,
    appTheme,
    toggleAppTheme,
    ownerId,
  } = useEtchPad();

  const { data: btcStatus } = useBitcoinStatus();

  const { data: queueData } = useQuery<{ orders: QueuedEtchOrder[] }>({
    queryKey: ["queue-orders", ownerId],
    queryFn: async () => {
      const res = await fetch(`/api/queue?ownerId=${encodeURIComponent(ownerId)}`);
      if (!res.ok) return { orders: [] };
      return res.json();
    },
    refetchInterval: 15_000,
  });

  const activeQueueCount =
    queueData?.orders?.filter((o) => o.status !== "cancelled").length ?? 0;

  const liveEtchCost = btcStatus
    ? calculateEtchCost({
        feeRateSatVb: btcStatus.fees.standard,
        btcUsd: btcStatus.btcUsd,
        holderDiscount: true,
      })
    : null;

  const currentNav =
    NAV_ITEMS.find((n) => pathname?.startsWith(n.href)) ?? NAV_ITEMS[2];

  const truncatedAddr = wallet
    ? wallet.isPreview
      ? "Preview Session"
      : `${wallet.ordinalsAddress.slice(0, 6)}…${wallet.ordinalsAddress.slice(-4)}`
    : "Connect Wallet";

  const SidebarContent = (
    <div className="h-full flex flex-col justify-between p-3.5">
      <div>
        {/* Brand Header */}
        <div className="px-2 py-1.5 flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2.5 group"
            onClick={() => setMobileDrawerOpen(false)}
          >
            <img
              src="/images/etchpad-logo.png"
              alt="EtchPad logo"
              width={28}
              height={28}
              className="w-7 h-7 rounded-md object-cover ring-1 ring-black/10"
            />
            <span className="text-[16.5px] font-bold tracking-[-0.02em]">EtchPad</span>
          </Link>
          <Link
            href="/"
            title="Back to Landing Page"
            className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--ep-muted)] hover:text-[var(--ep-ink)] transition"
          >
            <ArrowUpLeft className="w-3.5 h-3.5" />
            Home
          </Link>
        </div>

        {/* Live Mainnet Status Card */}
        <div className="mt-3.5 p-3 rounded-[14px] ep-app-track border font-mono text-[11.5px]">
          <div className="flex items-center justify-between pb-2 border-b border-[var(--ep-border)]">
            <span className="flex items-center gap-1.5 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
              MAINNET LIVE
            </span>
            <span className="text-[var(--ep-muted)]">
              {btcStatus ? `#${btcStatus.height.toLocaleString()}` : "Syncing…"}
            </span>
          </div>

          <div className="mt-2 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[var(--ep-muted)]">Rec. Fee</span>
              <span className="font-semibold">
                {btcStatus ? `${btcStatus.fees.standard} sat/vB` : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--ep-muted)]">BTC / USD</span>
              <span className="font-semibold">
                {btcStatus ? `$${btcStatus.btcUsd.toLocaleString()}` : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[var(--ep-muted)]">Min Unlocked</span>
              <span
                className="font-semibold text-[#FF4A1C] truncate max-w-[105px]"
                title={btcStatus?.minUnlockedRune}
              >
                {btcStatus ? btcStatus.minUnlockedRune : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-[var(--ep-border)]">
              <span className="text-[var(--ep-muted)]">Est. Etch</span>
              <span className="font-semibold text-[#22C55E]">
                {liveEtchCost ? (
                  <>
                    ${liveEtchCost.totalUsd.toFixed(2)}{" "}
                    <span className="text-[10px] text-[var(--ep-muted)] line-through">$600</span>
                  </>
                ) : (
                  "—"
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Module Navigation */}
        <nav className="mt-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileDrawerOpen(false)}
                className={`h-10 px-3 rounded-xl flex items-center justify-between text-[13.5px] font-medium transition ${
                  active
                    ? "bg-[#FF4A1C] text-white shadow-sm"
                    : "text-[var(--ep-secondary)] ep-app-hover hover:text-[var(--ep-ink)]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.hasBadge && activeQueueCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full font-mono text-[11px] font-bold ${
                      active
                        ? "bg-black/25 text-white"
                        : "bg-[#FF4A1C]/15 text-[#FF4A1C]"
                    }`}
                  >
                    {activeQueueCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom $ETCHPAD Utility Card */}
      <div className="mt-4 p-3.5 rounded-[14px] bg-gradient-to-br from-[#FF4A1C]/14 via-[#FF4A1C]/6 to-transparent border border-[#FF4A1C]/30">
        <div className="flex items-center gap-1.5 font-mono text-[11.5px] font-bold text-[#FF4A1C]">
          <Coins className="w-3.5 h-3.5" />
          <span>$ETCHPAD PERKS</span>
        </div>
        <p className="mt-1.5 text-[12px] leading-[1.45] text-[var(--ep-secondary)]">
          Hold <span className="font-mono font-semibold text-[var(--ep-ink)]">$ETCHPAD</span> for
          0% platform fee, 50-name bulk scans, and priority RBF bumping.
        </p>
      </div>
    </div>
  );

  return (
    <div data-app-theme={appTheme} className="min-h-screen ep-app-canvas flex">
      {/* Desktop Persistent 240px Sidebar */}
      <aside className="hidden lg:block w-[240px] shrink-0 ep-app-surface border-r sticky top-0 h-screen overflow-y-auto">
        {SidebarContent}
      </aside>

      {/* Mobile Collapsible Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative z-10 w-[268px] max-w-[82vw] h-full ep-app-surface border-r overflow-y-auto">
            <div className="flex justify-end p-2 border-b border-[var(--ep-border)]">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="w-8 h-8 rounded-full ep-app-track border flex items-center justify-center"
                aria-label="Close navigation drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top App Bar */}
        <header className="sticky top-0 z-30 h-[60px] px-3.5 sm:px-6 ep-app-surface border-b flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden w-9 h-9 rounded-full ep-app-track border flex items-center justify-center shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>

            <Link href="/" className="lg:hidden shrink-0">
              <img
                src="/images/etchpad-logo.png"
                alt="EtchPad"
                className="w-6 h-6 rounded object-cover"
              />
            </Link>

            <div className="truncate">
              <span className="text-[14.5px] sm:text-[15.5px] font-semibold">
                {currentNav.label}
              </span>
            </div>
          </div>

          {/* Right Controls: Network Mode + Theme Toggle + Wallet Connect */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Network Indicator / Switcher */}
            <button
              type="button"
              onClick={() => setNetwork(network === "mainnet" ? "signet" : "mainnet")}
              title="Toggle Bitcoin Mainnet vs Signet Dry-Run Mode"
              className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-full ep-app-track border font-mono text-[11.5px] transition hover:border-[#FF4A1C]/50"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  network === "mainnet" ? "bg-[#22C55E]" : "bg-[#FFB56B]"
                }`}
              />
              <span>{network === "mainnet" ? "Bitcoin Mainnet" : "Signet Test"}</span>
            </button>

            {/* 1-Click Dark Obsidian <-> Calm Light Fintech Mode Toggle */}
            <button
              type="button"
              onClick={toggleAppTheme}
              title={
                appTheme === "dark"
                  ? "Switch to Calm Light Fintech Mode"
                  : "Switch to Dark Obsidian Mode"
              }
              aria-label="Toggle theme"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-full ep-app-track border flex items-center justify-center text-[var(--ep-secondary)] hover:text-[var(--ep-ink)] transition"
            >
              {appTheme === "dark" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {/* Connected Bitcoin Wallet Pill */}
            <button
              type="button"
              onClick={() => setWalletModalOpen(true)}
              className={`inline-flex items-center gap-2 h-8 sm:h-9 px-3.5 sm:px-4 rounded-full text-[12.5px] font-semibold transition ${
                wallet
                  ? "ep-app-track border hover:border-[#FF4A1C]"
                  : "bg-[#FF4A1C] hover:bg-[#E63E12] text-white"
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              <span className="font-mono">{truncatedAddr}</span>
            </button>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1220px] w-full mx-auto">
          {children}
        </main>
      </div>

      <WalletConnectModal />
    </div>
  );
}
