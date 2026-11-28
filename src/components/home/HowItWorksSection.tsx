import Image from "next/image";
import { Section } from "@/components/layout/Section";
import { CornerTicks } from "@/components/ui/CornerTicks";
import { SectionEyebrow } from "@/components/ui/SectionEyebrow";
import { StepBlock } from "./StepBlock";
import { PinnedSteps } from "./how-it-works/PinnedSteps";
import { HOW_STEPS, type HowStep } from "./how-it-works/steps";

const STEPS = HOW_STEPS;

/**
 * §02 How it works (Figma desktop 14:272, mobile 17:1653 + 17:1657).
 * Desktop: heading row, four-panel transformation strip, four step blocks.
 * Mobile: figure + step pairs; steps 03–04 continue on a depth band.
 */
export function HowItWorksSection() {
  return (
    <>
      <Section id="how-it-works" labelledBy="how-title" innerClassName="pt-18 pb-12 lg:py-32 xl:motion-safe:pb-0">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <div className="flex flex-col gap-5 lg:max-w-[746px] lg:gap-6">
            <SectionEyebrow index="02">How it works</SectionEyebrow>
            <h2 id="how-title" className="type-display-l-mobile text-ink-primary lg:type-display-l">
              It reads the diagram before it draws anything.
            </h2>
          </div>
          <p className="type-body-l-mobile text-ink-secondary lg:type-body-l lg:w-[416px] lg:shrink-0">
            Your diagram goes through four steps before it becomes a model you can explore. Different
            drawings of the same idea lead to the same tested model.
          </p>
        </div>

        {/* Desktop: transformation strip + step row. At xl with motion allowed,
            the pinned sequence below replaces it. */}
        <div className="hidden lg:block xl:motion-safe:hidden">
          <div className="relative mt-16 grid grid-cols-4">
            {/* Strip outline (14:284) is drawn over the panels, not around them. */}
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 border border-paper-line-strong" />
            <CornerTicks />
            {STEPS.map((step) => (
              <Image
                key={step.figure}
                src={`/figures/${step.figure}.png`}
                alt={step.alt}
                width={648}
                height={960}
                sizes="(min-width: 1440px) 324px, 25vw"
                className="h-auto w-full"
              />
            ))}
          </div>
          <ol className="mt-16 grid grid-cols-4">
            {STEPS.map((step) => (
              <li key={step.index}>
                <StepBlock index={step.index} title={step.title} text={step.text} />
              </li>
            ))}
          </ol>
        </div>

        {/* Mobile: steps 01–02 on paper */}
        <ol className="mt-17 flex flex-col gap-5 lg:hidden">
          {STEPS.slice(0, 2).map((step) => (
            <MobileStep key={step.index} step={step} surface="paper" />
          ))}
        </ol>
      </Section>

      <PinnedSteps steps={HOW_STEPS} />

      {/* Mobile: steps 03–04 continue on depth */}
      <div data-surface="depth" className="bg-depth-base lg:hidden">
        <ol start={3} className="page-container flex flex-col gap-12 pt-12 pb-18 md:max-w-[720px]">
          {STEPS.slice(2).map((step) => (
            <MobileStep key={step.index} step={step} surface="depth" />
          ))}
        </ol>
      </div>
    </>
  );
}

function MobileStep({
  step,
  surface,
}: {
  step: HowStep;
  surface: "paper" | "depth";
}) {
  return (
    <li className="flex flex-col gap-4 md:max-w-[640px]">
      <Image
        src={`/figures/${step.figure}-mobile.png`}
        alt={step.alt}
        width={700}
        height={520}
        sizes="(min-width: 768px) 640px, calc(100vw - 40px)"
        className="h-auto w-full"
      />
      <StepBlock index={step.index} title={step.title} text={step.text} surface={surface} />
    </li>
  );
}
