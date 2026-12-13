"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { useBitcoinStatus } from "@/lib/hooks/useBitcoinStatus";
import { SolanaConnectButton } from "@/components/app/SolanaConnectButton";

const NAV_LINKS = [
  { label: "Checker", href: "/app/checker" },
  { label: "Calendar", href: "/app/calendar" },
  { label: "Studio", href: "/app/studio" },
  { label: "Proof", href: "/app/proof" },
  { label: "Bulk Check", href: "/app/bulk" },
  { label: "Guide", href: "/app/docs" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: btcStatus, isError } = useBitcoinStatus();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-50 h-[62px] transition-all duration-300 ${
          scrolled || mobileOpen
            ? "bg-[#0B0A0C]/88 backdrop-blur-xl border-b border-[#221F20]"
            : "bg-transparent border-b border-transparent"
        }`}
      >
        <div className="max-w-[1120px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3">
          {/* Left: Verbatim Uploaded Brand Logo + Wordmark */}
          <Link
            href="/"
            className="flex items-center gap-2.5 shrink-0 group focus:outline-none"
          >
            <img
              src="/images/etchpad-logo.png"
              alt="EtchPad logo"
              width={28}
              height={28}
              className="w-7 h-7 rounded-md object-cover ring-1 ring-white/15 group-hover:ring-[#FF4A1C]/60 transition"
            />
            <span className="text-[17px] font-semibold tracking-[-0.02em] text-white">
              EtchPad
            </span>
          </Link>

          {/* Center Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-6">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-[13px] font-medium text-[#A19B99] hover:text-white transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Right Telemetry Pill + Connect Phantom + Open App CTA */}
          <div className="flex items-center gap-2">
            <Link
              href="/app/calendar"
              className="hidden xl:inline-flex items-center gap-2 h-8 px-3 rounded-full bg-[#121114]/90 border border-[#221F20] hover:border-[#3A3536] text-[11.5px] font-mono text-[#A19B99] hover:text-white transition"
              title="Live Bitcoin Mainnet Tip Height & Mempool Standard Fee"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  btcStatus
                    ? "bg-[#22C55E] shadow-[0_0_8px_#22C55E]"
                    : isError
                      ? "bg-[#FF521B]"
                      : "bg-[#FFB56B] animate-pulse"
                }`}
              />
              {btcStatus ? (
                <span>
                  #{btcStatus.height.toLocaleString()} · {btcStatus.fees.standard} sat/vB
                </span>
              ) : (
                <span>Syncing tip…</span>
              )}
            </Link>

            <div className="hidden sm:block">
              <SolanaConnectButton variant="navbar" />
            </div>

            <Link
              href="/app/studio"
              className="inline-flex items-center justify-center h-8 sm:h-9 px-3.5 sm:px-4 rounded-full bg-white text-[#0B0A0C] hover:bg-white/90 text-[12.5px] sm:text-[13px] font-semibold tracking-[-0.01em] transition shadow-sm"
            >
              Open app
            </Link>

            {/* Circular Hamburger on Mobile */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#121114] border border-[#221F20] text-white hover:border-[#3A3536] transition"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Frosted Obsidian Top-Sheet Drawer */}
      {mobileOpen && (
        <div className="fixed inset-x-0 top-[62px] z-40 lg:hidden bg-[#0B0A0C]/95 backdrop-blur-2xl border-b border-[#221F20] px-4 pt-3 pb-6 shadow-2xl">
          <div className="mb-3 px-3.5 py-2.5 rounded-xl bg-[#121114] border border-[#221F20] flex items-center justify-between text-[12px] font-mono">
            <span className="flex items-center gap-2 text-[#A19B99]">
              <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
              {btcStatus ? `Block #${btcStatus.height.toLocaleString()}` : "Syncing mainnet…"}
            </span>
            <span className="text-white">
              {btcStatus
                ? `${btcStatus.fees.standard} sat/vB · $${btcStatus.btcUsd.toLocaleString()}`
                : "Live telemetry"}
            </span>
          </div>

          <div className="mb-3 sm:hidden flex justify-center">
            <SolanaConnectButton variant="navbar" />
          </div>

          <div className="divide-y divide-[#221F20] border-y border-[#221F20]">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="h-[52px] flex items-center justify-between px-2 text-[15px] font-medium text-white hover:text-[#FFB56B] transition"
              >
                <span>{item.label}</span>
                <ArrowUpRight className="w-4 h-4 text-[#6D6765]" />
              </Link>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Link
              href="/app/studio"
              onClick={() => setMobileOpen(false)}
              className="h-11 rounded-full bg-[#FF4A1C] hover:bg-[#E63E12] text-white font-semibold text-[13.5px] flex items-center justify-center transition"
            >
              Launch Studio
            </Link>
            <Link
              href="/app/proof"
              onClick={() => setMobileOpen(false)}
              className="h-11 rounded-full bg-[#121114] border border-[#221F20] text-white font-medium text-[13.5px] flex items-center justify-center transition"
            >
              cbBTC /proof
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
