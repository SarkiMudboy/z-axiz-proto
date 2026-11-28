import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { HeroSection } from "@/components/home/HeroSection";
import { HowItWorksSection } from "@/components/home/HowItWorksSection";
import { ViewerSection } from "@/components/home/ViewerSection";
import { ConceptsSection } from "@/components/home/ConceptsSection";
import { LimitsSection } from "@/components/home/LimitsSection";
import { ClosingCtaSection } from "@/components/home/ClosingCtaSection";

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="outline-none">
        <span id="top" />
        <HeroSection />
        <HowItWorksSection />
        <ViewerSection />
        <ConceptsSection />
        <LimitsSection />
        <ClosingCtaSection />
      </main>
      <SiteFooter />
    </>
  );
}
