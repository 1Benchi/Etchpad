import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { GeistPixelSquare } from "geist/font/pixel";
import "./globals.css";
import { Providers } from "@/components/providers/Providers";

export const metadata: Metadata = {
  metadataBase: new URL("https://etchpad.xyz"),
  title: "EtchPad ($ETCHPAD) — Live 4-Letter Bitcoin Runes Checker, Calendar & Sniper",
  description:
    "Own 4-letter names on Bitcoin, etched forever starting at Block 980,000. Precision ordinals/ord base-26 unlock scheduling and zero-leak Taproot commit-reveal execution.",
  icons: {
    icon: "/favicon.png",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    title: "EtchPad ($ETCHPAD) — 4-Letter Bitcoin Runes Launchpad",
    description:
      "Check 4-letter Rune unlock blocks, browse 270+ curated drops, and arm 6-block Commit-Shield auto-etch orders for Block 980,000.",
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
