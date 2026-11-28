import { Button } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { cn } from "@/lib/utils/cn";

export type CanvasStateKind =
  | "loading"
  | "render_error"
  | "webgl_unavailable"
  | "missing_asset"
  | "unsupported_version";

const COPY: Record<Exclude<CanvasStateKind, "loading">, { icon: IconName; tone: string; title: string; text: string }> = {
  render_error: {
    icon: "x-circle",
    tone: "text-feedback-error-on-depth",
    title: "This visualization couldn’t be displayed.",
    text: "Something in the model couldn’t be drawn. We’ve recorded the problem.",
  },
  webgl_unavailable: {
    icon: "alert-triangle",
    tone: "text-feedback-warning-on-depth",
    title: "3D isn’t available in this browser.",
    text: "Your browser couldn’t start 3D graphics. Try another browser or device.",
  },
  missing_asset: {
    icon: "alert-triangle",
    tone: "text-feedback-warning-on-depth",
    title: "Part of this model is missing.",
    text: "A 3D file needed for this visualization didn’t load. We’ve recorded the problem.",
  },
  unsupported_version: {
    icon: "alert-triangle",
    tone: "text-feedback-warning-on-depth",
    title: "This visualization was made with a newer format.",
    text: "This version of z-axis can’t open it yet. Start a new visualization instead.",
  },
};

/**
 * Canvas State (Figma 41:1512): loading and error states for the viewer
 * canvas. Never shows internal errors; every error offers a way back.
 */
export function CanvasState({
  kind,
  onRetry,
  className,
}: {
  kind: CanvasStateKind;
  onRetry?: () => void;
  className?: string;
}) {
  if (kind === "loading") {
    return (
      <div role="status" className={cn("flex size-full flex-col items-center justify-center gap-4 bg-depth-canvas", className)}>
        <Icon name="loader" size={20} className="animate-spin text-on-depth-secondary" />
        <p className="type-label-m text-on-depth-muted">Preparing the interactive scene</p>
        <span className="relative h-0.5 w-50 overflow-hidden bg-depth-line-strong">
          <span className="absolute inset-y-0 left-0 w-1/3 animate-pulse bg-viz-combustion" />
        </span>
      </div>
    );
  }
  const copy = COPY[kind];
  const canRetry = onRetry && (kind === "render_error" || kind === "missing_asset");
  return (
    <div role="alert" className={cn("flex size-full flex-col items-center justify-center gap-4 bg-depth-canvas px-6 text-center", className)}>
      <Icon name={copy.icon} size={28} className={copy.tone} />
      <p className="type-heading-s text-on-depth-primary">{copy.title}</p>
      <p className="type-body-s max-w-[400px] text-on-depth-secondary">{copy.text}</p>
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        {canRetry && (
          <Button surface="depth" onClick={onRetry}>
            Try again
          </Button>
        )}
        <Button href="/#try" variant={canRetry ? "ghost" : "primary"} surface="depth">
          ← New visualization
        </Button>
      </div>
    </div>
  );
}
