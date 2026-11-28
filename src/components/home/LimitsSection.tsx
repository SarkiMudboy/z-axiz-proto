/* eslint-disable @next/next/no-img-element -- small static SVG thumbnail */
import type { ReactNode } from "react";
import { Section } from "@/components/layout/Section";
import { CornerTicks } from "@/components/ui/CornerTicks";
import { Icon } from "@/components/ui/Icon";
import { LetterMarker } from "@/components/ui/LetterMarker";
import { Notice } from "@/components/ui/Notice";
import { SectionEyebrow } from "@/components/ui/SectionEyebrow";
import { cn } from "@/lib/utils/cn";

type Principle = {
  letter: "A" | "B" | "C" | "D";
  index: string;
  title: string;
  text: string;
  /** Desktop callout top within the 785px specimen (Figma 59:45364). */
  top: number;
  side: "left" | "right";
};

const PRINCIPLES: readonly Principle[] = [
  {
    letter: "A",
    index: "[01]",
    title: "Simplifications are labelled",
    text: "Every model says what it leaves out. An ideal pendulum has no friction, and the viewer tells you so.",
    top: 73,
    side: "left",
  },
  {
    letter: "B",
    index: "[02]",
    title: "It won’t guess",
    text: "If it can’t confidently identify a concept, it says so instead of inventing a visualization.",
    top: 219,
    side: "right",
  },
  {
    letter: "C",
    index: "[03]",
    title: "Built from tested parts",
    text: "Models are assembled from tested templates and behaviours. No AI-written code runs in your browser.",
    top: 391,
    side: "left",
  },
  {
    letter: "D",
    index: "[04]",
    title: "Your uploads stay private",
    text: "Images are processed only to build your visualization. They’re never made public or used for anything else.",
    top: 621,
    side: "right",
  },
];

/**
 * §05 Clear about what it knows (Figma desktop 16:1522, mobile 19:2757).
 * Desktop (xl+): annotated specimen — a 540px board of in-app examples with
 * four callouts on leader lines. Below xl: each principle followed by its
 * example (Figma 59:45411).
 */
export function LimitsSection() {
  return (
    <Section id="limits" labelledBy="limits-title" innerClassName="pt-18 pb-18 lg:py-32">
      <div className="flex flex-col gap-5 lg:max-w-[746px] lg:gap-6">
        <SectionEyebrow index="05">Limits &amp; privacy</SectionEyebrow>
        <h2 id="limits-title" className="type-display-l-mobile text-ink-primary lg:type-display-l">
          Clear about what it knows, and what it doesn’t.
        </h2>
      </div>

      {/* Desktop: annotated specimen */}
      <figure className="relative mt-16 hidden h-[785px] xl:block" aria-labelledby="limits-fig">
        <div className="absolute top-0 left-1/2 w-[540px] -translate-x-1/2">
          <div className="relative flex flex-col gap-7 rounded-m border border-paper-line-strong bg-paper-raised p-7">
            <CornerTicks />
            <p id="limits-fig" className="type-label-m text-ink-muted">
              Fig. 05 — What it looks like in the app
            </p>
            {PRINCIPLES.map((p) => (
              <ExampleBlock key={p.letter} letter={p.letter} />
            ))}
          </div>
        </div>

        {PRINCIPLES.map((p) => (
          <div
            key={p.letter}
            className="absolute"
            style={{
              top: p.top,
              ...(p.side === "left" ? { left: 0 } : { right: 0 }),
              width: "calc((100% - 540px) / 2 - 72px)",
            }}
          >
            <div className="flex items-start gap-3">
              <LetterMarker letter={p.letter} />
              <PrincipleText principle={p} />
            </div>
            {/* Leader: 72px hairline to the board edge, ending in a 5px dot. */}
            <span
              aria-hidden="true"
              className={cn("absolute top-2.5 h-px w-18 bg-ink-primary", p.side === "left" ? "left-full" : "right-full")}
            >
              <span
                className={cn(
                  "absolute top-1/2 size-[5px] -translate-y-1/2 rounded-full bg-ink-primary",
                  p.side === "left" ? "-right-[2.5px]" : "-left-[2.5px]",
                )}
              />
            </span>
          </div>
        ))}
      </figure>

      {/* Below xl: principle + example, stacked */}
      <div className="mt-5 xl:hidden">
        <p className="type-label-m text-ink-muted">Fig. 05 — What it looks like in the app</p>
        <ol className="mt-5 md:max-w-[640px]">
          {PRINCIPLES.map((p) => (
            <li key={p.letter} className="flex flex-col gap-3.5 border-t border-paper-line py-6">
              <div className="flex items-start gap-2.5">
                <LetterMarker letter={p.letter} />
                <PrincipleText principle={p} mobile />
              </div>
              <div className="pl-7.5">
                <ExampleBlock letter={p.letter} mobile />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}

function PrincipleText({ principle, mobile = false }: { principle: Principle; mobile?: boolean }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      <p className="type-label-m text-ink-muted">{principle.index}</p>
      <h3 className={cn("text-ink-primary", mobile ? "type-heading-s-mobile" : "type-heading-s")}>
        {principle.title}
      </h3>
      <p className="type-body-m text-ink-secondary">{principle.text}</p>
    </div>
  );
}

const EXAMPLE_LABEL = {
  A: "A · In the viewer",
  B: "B · When we’re not sure",
  C: "C · In the viewer — source",
  D: "D · In the form",
} as const;

/** One example from the specimen board. Buttons and links are depictions. */
function ExampleBlock({ letter, mobile = false }: { letter: Principle["letter"]; mobile?: boolean }) {
  return (
    <div className="flex flex-col gap-2.5">
      <p className="type-label-m text-ink-muted">{EXAMPLE_LABEL[letter]}</p>
      {EXAMPLES[letter](mobile)}
    </div>
  );
}

const EXAMPLES: Record<Principle["letter"], (mobile: boolean) => ReactNode> = {
  A: (mobile) => (
    <div className={cn("rounded-s bg-depth-canvas", mobile ? "p-3" : "p-3.5")}>
      <Notice type="warning" surface="depth">
        Illustrative model. Simplified gas flow and timing. Not a full physical simulation.
      </Notice>
    </div>
  ),
  B: (mobile) => (
    <>
      <Notice type="warning">
        We couldn’t confidently create a visualization for this input yet. Try adding more context or
        choosing a supported topic.
      </Notice>
      <div aria-hidden="true" className="flex items-center gap-3">
        <span className="type-label-button flex h-11 items-center rounded-xs border border-ink-primary px-5 text-ink-primary">
          Add context
        </span>
        <span className="type-label-button flex h-11 items-center gap-2.5 px-1 text-ink-primary">
          {mobile ? "Supported topics" : "See supported topics"}
          <Icon name="arrow-down" />
        </span>
      </div>
    </>
  ),
  C: () => (
    <div className="flex flex-col gap-3 rounded-s bg-depth-raised p-5">
      <p className="type-label-m text-on-depth-muted">Source</p>
      <div className="flex items-center gap-2.5">
        <div className="flex h-11 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xs bg-paper-base">
          <img src="/figures/engine-section.svg" alt="" width={42} height={40} />
        </div>
        <div className="type-body-s flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-on-depth-primary">engine-diagram.png</p>
          <p className="text-on-depth-muted">“Explain how this engine works.”</p>
        </div>
      </div>
      <p className="type-body-s text-on-depth-secondary">Interpreted as: Two-stroke engine (template v1)</p>
      <p className="type-body-s text-on-depth-primary underline decoration-on-depth-muted underline-offset-[3px]">
        Not what you meant? Start again with more context.
      </p>
    </div>
  ),
  D: () => (
    <Notice type="privacy">Your image is only used to build your visualization and is never made public.</Notice>
  ),
};
