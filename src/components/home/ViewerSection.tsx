import Image from "next/image";
import { Section } from "@/components/layout/Section";
import { Icon, type IconName } from "@/components/ui/Icon";
import { LetterMarker } from "@/components/ui/LetterMarker";
import { Notice } from "@/components/ui/Notice";
import { SectionEyebrow } from "@/components/ui/SectionEyebrow";
import { Tag } from "@/components/ui/Tag";
import { cn } from "@/lib/utils/cn";

const LEGEND = [
  { letter: "A", title: "Orbit · zoom · pan", desktop: "Drag to turn the model. Scroll to zoom in.", mobile: "Drag to turn the model. Pinch to zoom in." },
  { letter: "B", title: "Select a part", desktop: "Click any part to highlight it and read what it does.", mobile: "Tap any part to highlight it and read what it does." },
  { letter: "C", title: "Step through stages", desktop: "Move through the cycle one stage at a time.", mobile: "Move through the cycle one stage at a time." },
  { letter: "D", title: "Play · pause · speed", desktop: "Watch it run, freeze it, or slow it down.", mobile: "Watch it run, freeze it, or slow it down." },
  { letter: "E", title: "Labels", desktop: "Show or hide part names.", mobile: "Show or hide part names." },
  { letter: "F", title: "What’s simplified", desktop: "Every model notes what it leaves out.", mobile: "Every model notes what it leaves out." },
] as const;

const STAGES = ["1 Upstroke", "2 Power", "3 Exhaust", "4 Transfer"] as const;

const LIMITATION = "Illustrative model. Simplified gas flow and timing. Not a full physical simulation.";

const DEPICTION_DESCRIPTION =
  "The z-axis viewer showing a cut-away 3D two-stroke engine with its parts labelled and the piston selected. Camera controls let you rotate, zoom, pan and reset the view; a note says the model is illustrative. A side panel explains stage 2 of 4, ignition and power stroke, and describes the selected piston. A playback bar has pause, reset, speed and a four-stage track: upstroke, power, exhaust, transfer.";

/**
 * §03 Inside the viewer (Figma desktop 16:757, mobile 19:2081).
 * The product frame is a static, non-interactive depiction (handoff §5.3):
 * the canvas is the exported render, the chrome is inert markup, and the
 * whole figure carries one text alternative. Letter markers A–F map to the
 * legend below it.
 */
export function ViewerSection() {
  return (
    <Section id="viewer" surface="depth" labelledBy="viewer-title" innerClassName="pt-18 pb-18 lg:py-32">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
        <div className="flex flex-col gap-5 lg:max-w-[636px] lg:gap-6">
          <SectionEyebrow index="03" surface="depth">
            The viewer
          </SectionEyebrow>
          <h2 id="viewer-title" className="type-display-l-mobile text-on-depth-primary lg:type-display-l">
            Turn it, pause it, ask what each part does.
          </h2>
          <p className="type-body-l-mobile text-on-depth-secondary lg:type-body-l lg:max-w-[560px]">
            Every visualization is a working model, not a recording. Explore at your own pace, with a
            plain-language explanation for each stage.
          </p>
        </div>
        <p className="type-body-s text-on-depth-muted lg:type-body-m lg:w-[416px] lg:shrink-0">
          Useful in class too. Teachers and tutors can open any example to demonstrate a concept.
        </p>
      </div>

      <figure className="mt-13 lg:mt-16">
        <figcaption className="sr-only">{DEPICTION_DESCRIPTION}</figcaption>
        <DesktopDepiction />
        <MobileDepiction />
      </figure>

      {/* Column proportions from Figma 16:1334 (first column has no left padding). */}
      <ul className="mt-5 flex flex-col lg:mt-16 lg:grid lg:grid-cols-3 lg:gap-y-8 xl:grid-cols-[201.83fr_repeat(5,218.83fr)] xl:gap-y-0">
        {LEGEND.map((item, i) => (
          <li
            key={item.letter}
            className={cn(
              "flex flex-col gap-2 border-t border-depth-line py-4 lg:min-w-0 lg:border-t-0 lg:py-0",
              i === 0 ? "lg:pr-4" : i === 3 ? "lg:pr-4 xl:border-l xl:px-4" : "lg:border-l lg:px-4",
            )}
          >
            <div className="flex items-center gap-2">
              <LetterMarker letter={item.letter} />
              <h3 className="type-label-m text-on-depth-primary xl:whitespace-nowrap">{item.title}</h3>
            </div>
            <p className="type-body-s text-on-depth-secondary">
              <span className="lg:hidden">{item.mobile}</span>
              <span className="hidden lg:inline">{item.desktop}</span>
            </p>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/* --------------------------------------------------------------------------
 * Desktop depiction (16:764): 1296 × 744. Positions are percentages of the
 * frame so it scales with the column below 1440.
 * ------------------------------------------------------------------------ */

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

function DesktopDepiction() {
  const W = 1296;
  const H = 744;
  const markers = [
    { l: "A", x: 355, y: 608 },
    { l: "B", x: 169, y: 302.5 },
    { l: "C", x: 910, y: 70 },
    { l: "D", x: 8, y: 670 },
    { l: "E", x: 1136, y: 18 },
    { l: "F", x: 560, y: 586 },
  ];
  return (
    <div aria-hidden="true" className="relative hidden xl:block">
      <div className="overflow-hidden rounded-s border border-depth-line-strong bg-depth-raised">
        {/* Top bar */}
        <div className="flex h-14 items-center justify-between border-b border-depth-line px-5">
          <div className="flex items-center gap-4">
            <span className="type-label-button flex items-center gap-1.5 text-on-depth-secondary">
              <Icon name="arrow-left" />
              Back
            </span>
            <span className="h-5 w-px bg-depth-line-strong" />
            <span className="type-ui-title text-on-depth-primary">Two-stroke engine</span>
            <Tag tone="outline-depth">Mechanics</Tag>
            <Tag tone="signal">3D</Tag>
          </div>
          <span className="type-label-button flex items-center gap-2 text-on-depth-secondary">
            <Icon name="eye" />
            Labels
            {/* eslint-disable-next-line @next/next/no-img-element -- static toggle artwork */}
            <img src="/icons/toggle-on.svg" alt="" width={32} height={18} />
          </span>
        </div>

        <div className="grid grid-cols-[minmax(0,920fr)_minmax(0,376fr)]">
          <Image
            src="/figures/viewer-canvas.png"
            alt=""
            width={1840}
            height={1248}
            sizes="(min-width: 1440px) 920px, 64vw"
            className="h-full w-full object-cover"
          />
          <LearningPanel />
        </div>

        <PlaybackBar />
      </div>

      {markers.map((m) => (
        <LetterMarker
          key={m.l}
          letter={m.l}
          className="absolute"
          // Figma coordinates on the product frame, as percentages so the
          // markers stay on their targets when the frame scales.
          style={{ left: pct(m.x, W), top: pct(m.y, H) }}
        />
      ))}
    </div>
  );
}

function LearningPanel() {
  return (
    <div className="flex flex-col gap-4 border-l border-depth-line bg-depth-raised p-6">
      <div className="flex items-center justify-between">
        <span className="type-label-m text-on-depth-muted">Stage 2 of 4</span>
        {/* eslint-disable-next-line @next/next/no-img-element -- static pagination artwork */}
        <img src="/icons/stage-dots-2of4.svg" alt="" width={44} height={8} />
      </div>
      <p className="type-heading-s text-on-depth-primary">Ignition and power stroke</p>
      <p className="type-body-s text-on-depth-secondary">
        The spark plug ignites the compressed fuel–air mixture. The expanding gas pushes the piston
        down, which turns the crankshaft through the connecting rod.
      </p>
      <div className="flex gap-3">
        <FakeButton tone="secondary">← Previous</FakeButton>
        <FakeButton tone="primary" icon="arrow-right">
          Next
        </FakeButton>
      </div>
      <span className="h-px bg-depth-line" />
      <span className="type-label-m text-signal-base">Selected</span>
      <p className="type-heading-s text-on-depth-primary">Piston</p>
      <p className="type-body-s text-on-depth-secondary">
        Slides up and down inside the cylinder. As it moves, it opens and closes the ports, so it also
        does the job of a valve.
      </p>
      <dl className="flex flex-col">
        {[
          ["Type", "Moving part"],
          ["Motion", "Up and down"],
          ["Connected to", "Connecting rod"],
        ].map(([k, v]) => (
          <div key={k} className="flex items-start border-t border-depth-line py-2">
            <dt className="type-label-m w-30 shrink-0 text-on-depth-muted">{k}</dt>
            <dd className="type-data-m min-w-0 flex-1 text-on-depth-primary">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function PlaybackBar() {
  return (
    <div className="flex h-16 items-center gap-4 border-t border-depth-line bg-depth-raised px-5">
      <IconBox icon="pause" />
      <IconBox icon="reset" />
      <span className="flex h-9 w-15 items-center gap-1 rounded-xs border border-depth-line-strong px-2.5 text-on-depth-primary">
        <span className="type-data-m">1×</span>
        <Icon name="chevron-down" size={14} />
      </span>
      <div className="flex min-w-0 flex-1 gap-1">
        {STAGES.map((s, i) => (
          <div key={s} className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className={cn("type-label-m truncate", i === 1 ? "text-on-depth-primary" : "text-on-depth-muted")}>
              {s}
            </span>
            <span
              className={cn(
                "h-[3px] w-full",
                i === 0 ? "bg-on-depth-secondary" : i === 1 ? "bg-signal-base" : "bg-depth-line-strong",
              )}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function IconBox({ icon, bare = false }: { icon: IconName; bare?: boolean }) {
  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-xs text-on-depth-primary",
        !bare && "border border-depth-line-strong",
      )}
    >
      <Icon name={icon} />
    </span>
  );
}

function FakeButton({
  tone,
  icon,
  className,
  children,
}: {
  tone: "primary" | "secondary";
  icon?: IconName;
  className?: string;
  children: string;
}) {
  return (
    <span
      className={cn(
        "type-label-button flex h-11 items-center justify-center gap-2.5 rounded-xs px-5 whitespace-nowrap",
        tone === "primary"
          ? "bg-on-depth-primary text-ink-primary"
          : "border border-on-depth-primary text-on-depth-primary",
        className,
      )}
    >
      {children}
      {icon && <Icon name={icon} />}
    </span>
  );
}

/* --------------------------------------------------------------------------
 * Mobile depiction (19:2087): stacked frame with a bottom-sheet panel.
 * ------------------------------------------------------------------------ */

function MobileDepiction() {
  return (
    <div aria-hidden="true" className="relative mx-auto max-w-[480px] lg:max-w-[600px] xl:hidden">
      <div className="overflow-hidden rounded-s border border-depth-line-strong bg-depth-raised">
        <div className="relative flex h-12 items-center justify-between border-b border-depth-line px-3.5">
          <span className="flex items-center gap-2.5">
            <Icon name="arrow-left" className="text-on-depth-secondary" />
            <span className="type-ui-label text-on-depth-primary">Two-stroke engine</span>
            <Tag tone="signal">3D</Tag>
          </span>
          <span className="flex items-center gap-1.5 text-on-depth-secondary">
            <Icon name="eye" />
            {/* eslint-disable-next-line @next/next/no-img-element -- static toggle artwork */}
            <img src="/icons/toggle-on.svg" alt="" width={28} height={16} />
          </span>
          <LetterMarker letter="E" className="absolute top-3.5 right-[19%]" />
        </div>

        <div className="relative">
          <Image
            src="/figures/viewer-canvas-mobile.png"
            alt=""
            width={696}
            height={600}
            sizes="(min-width: 1024px) 600px, (min-width: 480px) 480px, calc(100vw - 40px)"
            className="h-auto w-full"
          />
          <LetterMarker letter="B" className="absolute top-[26%] left-[3.7%]" />
          <LetterMarker letter="A" className="absolute top-[77.5%] left-[48.5%]" />
        </div>

        <div className="relative">
          <Notice type="warning" surface="depth" className="rounded-none px-5 py-3">
            {LIMITATION}
          </Notice>
          <LetterMarker letter="F" className="absolute -top-2.5 right-0" />
        </div>

        <div className="relative flex h-14 items-center gap-2 border-t border-depth-line px-3">
          <IconBox icon="pause" />
          <IconBox icon="reset" />
          <span className="type-data-m px-2 text-on-depth-primary">1×</span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="type-label-m text-on-depth-primary">2 Power</span>
            <span className="grid grid-cols-4 gap-[3px]">
              <span className="h-[3px] bg-on-depth-secondary" />
              <span className="h-[3px] bg-signal-base" />
              <span className="h-[3px] bg-depth-line-strong" />
              <span className="h-[3px] bg-depth-line-strong" />
            </span>
          </div>
          <LetterMarker letter="D" className="absolute -top-2.5 right-0" />
        </div>

        <div className="relative flex flex-col gap-3.5 rounded-t-m border-t border-depth-line bg-depth-overlay px-5 pt-3 pb-6">
          <span className="h-1 w-9 rounded-full bg-depth-line-strong" />
          <div className="mt-1 flex items-center justify-between">
            <span className="type-label-m text-on-depth-muted">Stage 2 of 4</span>
            {/* eslint-disable-next-line @next/next/no-img-element -- static pagination artwork */}
            <img src="/icons/stage-dots-2of4.svg" alt="" width={44} height={8} />
          </div>
          <p className="type-heading-s-mobile text-on-depth-primary">Ignition and power stroke</p>
          <p className="type-body-s text-on-depth-secondary">
            The spark plug ignites the compressed fuel–air mixture. The expanding gas pushes the piston
            down, which turns the crankshaft through the connecting rod.
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <FakeButton tone="secondary">← Previous</FakeButton>
            <FakeButton tone="primary" icon="arrow-right">
              Next
            </FakeButton>
          </div>
          <span className="h-px bg-depth-line" />
          <span className="type-label-m text-signal-base">Selected · Piston</span>
          <p className="type-body-s text-on-depth-secondary">
            Slides up and down inside the cylinder. As it moves, it opens and closes the ports, so it
            also does the job of a valve.
          </p>
          <LetterMarker letter="C" className="absolute top-2.5 right-0" />
        </div>
      </div>
    </div>
  );
}
