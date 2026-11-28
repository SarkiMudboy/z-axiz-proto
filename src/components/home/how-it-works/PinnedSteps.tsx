"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { CornerTicks } from "@/components/ui/CornerTicks";
import { cn } from "@/lib/utils/cn";
import type { HowStep } from "./steps";

/**
 * "How it works" pinned sequence (Figma motion keyframes 20:4825, 20:4862,
 * 20:4895, 20:4932): the stage pins for about one viewport of scroll per
 * step. Steps 03–04 switch the band to the depth surface.
 *
 * Rendered only at xl and when reduced motion is not requested (CSS); the
 * static four-panel strip is the fallback everywhere else.
 */
export function PinnedSteps({ steps }: { steps: readonly HowStep[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = track.getBoundingClientRect();
      const scrollable = rect.height - window.innerHeight;
      const progress = scrollable > 0 ? Math.min(Math.max(-rect.top / scrollable, 0), 0.9999) : 0;
      setCurrent(Math.floor(progress * steps.length));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [steps.length]);

  const depth = current >= 2;

  return (
    <div
      ref={trackRef}
      className={cn(
        "relative hidden transition-colors duration-400 ease-standard xl:motion-safe:block",
        depth ? "bg-depth-base" : "bg-paper-base",
      )}
      // One viewport of scroll per step: scrollable distance = height − 100vh.
      style={{ height: `${(steps.length + 1) * 100}vh` }}
    >
      {/* One viewport-tall trigger per step; the header reads data-surface. */}
      {steps.map((step, i) => (
        <div
          key={step.index}
          aria-hidden="true"
          data-surface={i >= 2 ? "depth" : "paper"}
          className="absolute inset-x-0"
          style={{ top: `${i * 100}vh`, height: i === steps.length - 1 ? "200vh" : "100vh" }}
        />
      ))}

      <div className="sticky top-[var(--header-h)] flex h-[calc(100vh-var(--header-h))] items-center">
        <div className="page-container grid grid-cols-[306px_minmax(0,720px)] items-center gap-[102px]">
          <ol className="grid" aria-label="How it works, step by step">
            {steps.map((step, i) => (
              <li
                key={step.index}
                aria-current={i === current ? "step" : undefined}
                className={cn(
                  "col-start-1 row-start-1 flex flex-col gap-4 transition-opacity duration-400 ease-standard",
                  i === current ? "opacity-100" : "pointer-events-none opacity-0",
                )}
              >
                <p className={cn("type-label-m", depth ? "text-on-depth-primary" : "text-ink-primary")}>
                  {step.index}
                </p>
                <h3 className={cn("type-display-m", depth ? "text-on-depth-primary" : "text-ink-primary")}>
                  {step.title}
                </h3>
                <p className={cn("type-body-m", depth ? "text-on-depth-secondary" : "text-ink-secondary")}>
                  {step.text}
                </p>
              </li>
            ))}
          </ol>

          <div
            className="flex flex-col gap-[60px]"
            style={{ width: "min(720px, calc((100vh - var(--header-h) - 150px) * 720 / 560))" }}
          >
            <div
              className={cn(
                "relative aspect-[720/560] border transition-colors duration-400 ease-standard",
                depth ? "border-depth-line-strong bg-depth-base" : "border-paper-line-strong bg-paper-raised",
              )}
            >
              <CornerTicks surface={depth ? "depth" : "paper"} className="-m-px" />
              <div className="absolute inset-0 overflow-hidden">
                {steps.map((step, i) => (
                  <Image
                    key={step.figure}
                    src={`/figures/${step.figure}.png`}
                    alt={i === current ? step.alt : ""}
                    aria-hidden={i === current ? undefined : true}
                    width={648}
                    height={960}
                    sizes="376px"
                    className={cn(
                      "absolute top-[-1px] left-1/2 h-[99.43%] w-auto -translate-x-1/2 transition-opacity duration-400 ease-standard [clip-path:inset(0_0_0_2px)]",
                      i === current ? "opacity-100" : "opacity-0",
                    )}
                  />
                ))}
              </div>
            </div>

            <div aria-hidden="true" className="grid grid-cols-4 gap-4">
              {steps.map((step, i) => (
                <div key={step.index} className="flex flex-col gap-2">
                  <span
                    className={cn(
                      "type-label-m",
                      i <= current
                        ? depth
                          ? "text-on-depth-primary"
                          : "text-ink-primary"
                        : depth
                          ? "text-on-depth-muted"
                          : "text-ink-muted",
                    )}
                  >
                    [{String(i + 1).padStart(2, "0")}]
                  </span>
                  <span
                    className={cn(
                      "h-0.5 w-full transition-colors duration-400 ease-standard",
                      i <= current
                        ? depth
                          ? "bg-signal-base"
                          : "bg-ink-primary"
                        : depth
                          ? "bg-depth-line-strong"
                          : "bg-paper-line-strong",
                    )}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
