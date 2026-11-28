import { cn } from "@/lib/utils/cn";
import type { Surface } from "./Button";

const corners = [
  "-top-2 -left-2 border-t border-l",
  "-top-2 -right-2 border-t border-r",
  "-bottom-2 -left-2 border-b border-l",
  "-bottom-2 -right-2 border-b border-r",
] as const;

/**
 * Corner Ticks (Figma 4:129): drafting registration marks. Place inside a
 * `relative` element; each 12px tick sits 8px outside its corner.
 * Built in CSS (rather than the SVG export) so it resizes with the frame.
 */
export function CornerTicks({
  surface = "paper",
  className,
}: {
  surface?: Surface;
  className?: string;
}) {
  return (
    <span aria-hidden="true" className={cn("pointer-events-none absolute inset-0", className)}>
      {corners.map((c) => (
        <span
          key={c}
          className={cn(
            "absolute size-3",
            c,
            surface === "paper" ? "border-ink-primary" : "border-on-depth-primary",
          )}
        />
      ))}
    </span>
  );
}
