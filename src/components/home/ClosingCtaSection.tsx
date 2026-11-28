/* eslint-disable @next/next/no-img-element -- decorative static SVG */
import { Section } from "@/components/layout/Section";
import { Button } from "@/components/ui/Button";
import { COMPOSER_ANCHOR } from "@/components/layout/nav";

/**
 * §06 Closing call to action (Figma desktop 16:1708, mobile 19:2954).
 * Both buttons go to the composer; the composer reads `data-composer-action`
 * to pick image mode or focus the examples.
 */
export function ClosingCtaSection() {
  return (
    <Section labelledBy="cta-title" className="overflow-hidden" innerClassName="pt-18 pb-18 lg:py-40">
      <img
        src="/figures/brand-curve.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute top-[223px] -left-[60px] w-[660px] max-w-none lg:top-[113.5px] lg:left-1/2 lg:w-[1100px] lg:-translate-x-1/2"
      />
      <div className="relative flex flex-col items-start gap-5 lg:items-center lg:gap-6 lg:text-center">
        <h2 id="cta-title" className="type-display-l-mobile max-w-[760px] text-ink-primary lg:type-display-l">
          Got a diagram that won’t make sense?
        </h2>
        <p className="type-body-l-mobile max-w-[600px] text-ink-secondary lg:type-body-l">
          Bring it here and explore it from every angle.
        </p>
        <div className="flex w-full flex-col gap-3 md:max-w-[400px] lg:mt-10 lg:w-auto lg:max-w-none lg:flex-row lg:gap-4">
          <Button href={COMPOSER_ANCHOR} data-composer-action="upload" size="L" icon="arrow-up" fullWidth className="lg:w-auto">
            Upload a diagram
          </Button>
          <Button
            href={COMPOSER_ANCHOR}
            data-composer-action="examples"
            variant="secondary"
            size="L"
            icon="arrow-up"
            fullWidth
            className="bg-paper-base lg:w-auto"
          >
            Try an example
          </Button>
        </div>
      </div>
    </Section>
  );
}
