import React from "react";
import { Navbar } from "@/components/landing/Navbar";
import { HeroBookend } from "@/components/landing/HeroBookend";
import { EcosystemMarquee } from "@/components/landing/EcosystemMarquee";
import { SolanaRailSection } from "@/components/landing/SolanaRailSection";
import { CommitShieldDemo } from "@/components/landing/CommitShieldDemo";
import { BlockCascadeSection } from "@/components/landing/BlockCascadeSection";
import { FeatureTabsSection } from "@/components/landing/FeatureTabsSection";
import { StudioChoreography } from "@/components/landing/StudioChoreography";
import { FaqAccordion } from "@/components/landing/FaqAccordion";
import { FinalCtaBookend } from "@/components/landing/FinalCtaBookend";
import { Footer } from "@/components/landing/Footer";
import { RevealOnScroll } from "@/components/landing/RevealOnScroll";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#070608] text-white">
      <div className="ep-desktop-sitebox min-h-screen">
        {/* 1. Fixed Top Navbar */}
        <Navbar />

        <main>
          {/* 2. Hero Fiery Bookend Card */}
          <RevealOnScroll>
            <HeroBookend />
          </RevealOnScroll>

          {/* 3. Traction & Ecosystem Marquee */}
          <RevealOnScroll>
            <EcosystemMarquee />
          </RevealOnScroll>

          {/* 3B. Compact Solana <-> Bitcoin + Daily cbBTC Architectural Band */}
          <RevealOnScroll>
            <SolanaRailSection />
          </RevealOnScroll>

          {/* 4. Interactive Problem & Commit-Shield Proof Demo */}
          <RevealOnScroll>
            <CommitShieldDemo />
          </RevealOnScroll>

          {/* 5. Core Engine Cascade + Live Next Block Stream + 4-Column Architectural Strip */}
          <RevealOnScroll>
            <BlockCascadeSection />
          </RevealOnScroll>

          {/* 6. Interactive 4-Tab Feature Showcase */}
          <RevealOnScroll>
            <FeatureTabsSection />
          </RevealOnScroll>

          {/* 7. Launch Studio & Mempool Choreography Showcase */}
          <RevealOnScroll>
            <StudioChoreography />
          </RevealOnScroll>

          {/* 8. Hairline FAQ Accordion */}
          <RevealOnScroll>
            <FaqAccordion />
          </RevealOnScroll>

          {/* 9. Final Fiery Bookend CTA Card */}
          <RevealOnScroll>
            <FinalCtaBookend />
          </RevealOnScroll>
        </main>

        {/* Clean Obsidian Footer */}
        <Footer />
      </div>
    </div>
  );
}
