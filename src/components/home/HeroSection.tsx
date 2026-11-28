import Image from "next/image";
import { Section } from "@/components/layout/Section";
import { Notice } from "@/components/ui/Notice";
import { SectionEyebrow } from "@/components/ui/SectionEyebrow";
import { ComposerPanel } from "./composer/ComposerPanel";

/**
 * §01 Hero + Composer (Figma desktop 14:29, mobile 17:1489).
 * Desktop: introduction and specimen figure (526) | composer (746), with a
 * 1px column divider. Mobile: single column, no specimen figure.
 */
export function HeroSection() {
  return (
    <Section id="try" topBorder={false} labelledBy="hero-title" innerClassName="pt-8 pb-16 lg:pt-16 lg:pb-24">
      <div className="grid gap-5 md:mx-auto md:max-w-[640px] lg:mx-0 lg:max-w-none lg:grid-cols-[minmax(0,526fr)_minmax(0,746fr)] lg:gap-6">
        <div className="relative flex flex-col justify-between gap-5 lg:gap-10 lg:after:absolute lg:after:inset-y-0 lg:after:-right-3 lg:after:w-px lg:after:bg-paper-line lg:after:content-['']">
          <div className="flex flex-col gap-5 lg:gap-6">
            <SectionEyebrow index="01">From the page to the model</SectionEyebrow>
            <h1
              id="hero-title"
              className="type-display-xl-mobile text-ink-primary lg:type-display-l xl:type-display-xl"
            >
              Turn STEM diagrams into interactive experiences.
            </h1>
            <p className="type-body-l-mobile max-w-[480px] text-ink-secondary lg:type-body-l">
              Upload a textbook illustration or enter a concept. Explore how it works through
              interactive 2D and 3D visualizations.
            </p>
            <Notice type="info" className="max-w-[480px]">
              z-axis is an early prototype and supports a small set of physics and mechanics
              concepts.
            </Notice>
          </div>

          <figure className="hidden lg:block">
            <Image
              src="/figures/hero-specimen.svg"
              alt="Textbook-style cross-section of a two-stroke engine, labelled: spark plug, cylinder, piston, exhaust port, connecting rod and crankshaft."
              width={526}
              height={276}
              priority
              unoptimized
              className="h-auto w-full"
            />
            <figcaption className="sr-only">Fig. 01 — Two-stroke engine, cross-section</figcaption>
          </figure>
        </div>

        {/* 12px spacer between the notice and the composer on mobile (Figma 17:1499). */}
        <div className="mt-3 min-w-0 lg:mt-0">
          <ComposerPanel />
        </div>
      </div>
    </Section>
  );
}
