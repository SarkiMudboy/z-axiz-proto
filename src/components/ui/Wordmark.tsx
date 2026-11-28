import Image from "next/image";
import { cn } from "@/lib/utils/cn";
import type { Surface } from "./Button";

/**
 * Logo/Wordmark (Figma 13:1051). Ink on paper, paper on depth.
 * 24px tall by default; the mobile header uses 20px.
 */
export function Wordmark({
  surface = "paper",
  height = 24,
  className,
}: {
  surface?: Surface;
  height?: number;
  className?: string;
}) {
  const width = Math.round((height * 83.4146) / 24 * 100) / 100;
  return (
    <Image
      src={surface === "paper" ? "/brand/wordmark-ink.svg" : "/brand/wordmark-paper.svg"}
      alt="z-axis"
      width={width}
      height={height}
      priority
      unoptimized
      className={cn("block", className)}
    />
  );
}
