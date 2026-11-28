import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import type { Surface } from "@/components/ui/Button";

/**
 * Full-bleed page section. Sets the surface colour, the hairline top border,
 * the desktop "rails" (1px verticals 24px outside the content column) and
 * exposes `data-surface` so the sticky header can match the section below it.
 */
export function Section({
  id,
  surface = "paper",
  topBorder = true,
  labelledBy,
  className,
  innerClassName,
  children,
}: {
  id?: string;
  surface?: Surface;
  topBorder?: boolean;
  labelledBy?: string;
  className?: string;
  innerClassName?: string;
  children: ReactNode;
}) {
  const line = surface === "paper" ? "bg-paper-line" : "bg-depth-line";
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      data-surface={surface}
      className={cn(
        "relative",
        surface === "paper" ? "bg-paper-base text-ink-primary" : "bg-depth-base text-on-depth-primary",
        topBorder && (surface === "paper" ? "border-t border-paper-line" : "border-t border-depth-line"),
        className,
      )}
    >
      <div className={cn("page-container relative", innerClassName)}>
        <span
          aria-hidden="true"
          className={cn("absolute inset-y-0 hidden w-px lg:block", line)}
          style={{ left: "calc(var(--gutter) - 24px)" }}
        />
        <span
          aria-hidden="true"
          className={cn("absolute inset-y-0 hidden w-px lg:block", line)}
          style={{ right: "calc(var(--gutter) - 24px)" }}
        />
        {children}
      </div>
    </section>
  );
}
