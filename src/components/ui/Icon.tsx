import type { CSSProperties } from "react";
import { cn } from "@/lib/utils/cn";

/** Icons exported from the Figma component library (frame 4:2). */
export type IconName =
  | "alert-triangle"
  | "arrow-down"
  | "arrow-left"
  | "arrow-right"
  | "arrow-up"
  | "check"
  | "chevron-down"
  | "eye"
  | "image"
  | "info"
  | "loader"
  | "lock"
  | "menu"
  | "orbit"
  | "pan"
  | "pause"
  | "play"
  | "reset"
  | "reset-view"
  | "upload"
  | "x"
  | "x-circle"
  | "zoom-in";

type IconProps = {
  name: IconName;
  /** Rendered size in px. The source artwork is 20px. */
  size?: number;
  className?: string;
};

/**
 * Renders a Figma icon as a CSS mask so it takes `currentColor`
 * ("Recolor via stroke override" in the Figma component description).
 * Always decorative: pair it with visible or visually hidden text.
 */
export function Icon({ name, size = 16, className }: IconProps) {
  const style = {
    width: size,
    height: size,
    maskImage: `url(/icons/${name}.svg)`,
    WebkitMaskImage: `url(/icons/${name}.svg)`,
  } satisfies CSSProperties;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block shrink-0 bg-current [mask-size:100%_100%] [mask-repeat:no-repeat] [-webkit-mask-size:100%_100%]",
        className,
      )}
      style={style}
    />
  );
}
