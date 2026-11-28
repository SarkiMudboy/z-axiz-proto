import { cn } from "@/lib/utils/cn";
import type { Surface } from "./Button";

/**
 * Section eyebrow: `§0N` in mono, two spaces, the section name in ui/label.
 */
export function SectionEyebrow({
  index,
  children,
  surface = "paper",
  className,
}: {
  index: string;
  children: string;
  surface?: Surface;
  className?: string;
}) {
  return (
    <p
      className={cn(
        "type-ui-label",
        surface === "paper" ? "text-ink-secondary" : "text-on-depth-secondary",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "font-mono text-xs leading-5 font-normal tracking-[0.72px]",
          surface === "paper" ? "text-ink-muted" : "text-on-depth-muted",
        )}
      >
        §{index}
      </span>
      <span className="whitespace-pre">{"  "}</span>
      {children}
    </p>
  );
}
