import type { CSSProperties } from "react";
import { cn } from "@/lib/utils/cn";

/** Letter Marker (Figma 4:130): signal circle with an ink mono letter. */
export function LetterMarker({
  letter,
  className,
  style,
}: {
  letter: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      aria-hidden="true"
      style={style}
      className={cn(
        "type-label-m inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-signal-base tracking-normal text-signal-ink",
        className,
      )}
    >
      {letter}
    </span>
  );
}
