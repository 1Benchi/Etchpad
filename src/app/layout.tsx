import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { GeistPixelSquare } from "geist/font/pixel";
import "./globals.css";
import { Providers } from "@/components/providers/Providers";

export const metadata: Metadata = {
  metadataBase: new URL("https://etchpad.xyz"),
  title: "EtchPad ($ETCHPAD) — Claim 4-Letter Bitcoin Names Forever",
  description:
    "Check 4-letter Bitcoin token names, see the exact day they unlock starting at Block 980,000, and claim yours safely without getting beat by bots.",
  icons: {
    icon: "/favicon.png",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "EtchPad ($ETCHPAD) — 4-Letter Bitcoin Name Launchpad",
    description:
      "Search any 4-letter name on Bitcoin, browse 270+ upcoming drops, and reserve your name with automatic anti-bot protection.",
    images: ["/images/block-980k-cascade.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} ${GeistPixelSquare.variable}`}
    >
      <body
        className={`${GeistSans.className} font-sans bg-[#0B0A0C] text-white antialiased selection:bg-[#FF4A1C]/30 selection:text-white`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
