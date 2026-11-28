import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

export type TagStyle = "outline-paper" | "outline-depth" | "signal";

const styles: Record<TagStyle, string> = {
  "outline-paper": "border border-ink-muted text-ink-muted",
  "outline-depth": "border border-on-depth-muted text-on-depth-muted",
  signal: "bg-signal-base text-signal-ink",
};

/**
 * Tag (Figma 4:118). Outline = status (PROTOTYPE); Signal = ready/renderer.
 */
export function Tag({
  tone = "outline-paper",
  className,
  children,
}: {
  tone?: TagStyle;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "type-label-m inline-flex shrink-0 items-start whitespace-nowrap rounded-xs px-2 py-1",
        styles[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
