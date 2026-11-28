import type { Surface } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";

/**
 * Step Block (Figma 13:1322). The top rule doubles as the progress line in
 * the "How it works" motion version.
 */
export function StepBlock({
  index,
  title,
  text,
  surface = "paper",
  as: Heading = "h3",
  className,
}: {
  index: string;
  title: string;
  text: string;
  surface?: Surface;
  as?: "h3" | "h4";
  className?: string;
}) {
  const paper = surface === "paper";
  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-t pt-4 pr-6",
        paper ? "border-ink-primary" : "border-on-depth-primary",
        className,
      )}
    >
      <p className={cn("type-label-m", paper ? "text-ink-primary" : "text-on-depth-primary")}>{index}</p>
      <Heading className={cn("type-heading-s", paper ? "text-ink-primary" : "text-on-depth-primary")}>
        {title}
      </Heading>
      <p className={cn("type-body-m", paper ? "text-ink-secondary" : "text-on-depth-secondary")}>{text}</p>
    </div>
  );
}
