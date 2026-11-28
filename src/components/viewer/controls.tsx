import { useId, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { cn } from "@/lib/utils/cn";

/** Toggle (Figma 40:1289): on = signal track. */
export function Toggle({
  checked,
  onChange,
  label,
  compact = false,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "focus-ring relative shrink-0 rounded-full transition-colors duration-120",
        compact ? "h-4 w-7" : "h-4.5 w-8",
        checked ? "bg-signal-base" : "bg-depth-line-strong",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 rounded-full bg-ink-primary transition-transform duration-120 ease-out",
          compact ? "left-0.5 size-3" : "left-0.5 size-3.5",
          checked && (compact ? "translate-x-3" : "translate-x-3.5"),
          !checked && "bg-on-depth-muted",
        )}
      />
    </button>
  );
}

/** Slider (Figma 40:1323) on a native range input. */
export function Slider({
  label,
  value,
  min,
  max,
  step,
  format,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
}) {
  const id = useId();
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-start justify-between">
        <label htmlFor={id} className="type-label-m text-on-depth-muted">
          {label}
        </label>
        <output htmlFor={id} className="type-data-m text-on-depth-primary">
          {format(value)}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        onChange={(e) => onChange(Number(e.target.value))}
        className="viewer-range"
        style={{ ["--fill" as string]: `${fill}%` }}
      />
      <div aria-hidden="true" className="type-label-m flex justify-between text-on-depth-muted">
        <span>{format(min)}</span>
        <span>{format(max)}</span>
      </div>
    </div>
  );
}

/** Choice control for depth surfaces (Figma 43:25987 "Adjust"). */
export function DepthSegmented<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
}: {
  name: string;
  legend: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div className="flex rounded-xs bg-depth-overlay">
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              "focus-ring-within type-ui-label flex h-10 min-w-0 flex-1 cursor-pointer items-center justify-center rounded-xs px-2 text-center whitespace-nowrap transition-colors duration-120",
              o.value === value ? "bg-on-depth-primary text-ink-primary" : "text-on-depth-secondary hover:text-on-depth-primary",
            )}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={o.value === value}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** 36px square control on the playback bar. */
export function SquareButton({
  icon,
  label,
  onClick,
  filled = false,
  disabled,
  size = 36,
}: {
  icon: IconName;
  label: string;
  onClick: () => void;
  filled?: boolean;
  disabled?: boolean;
  size?: number;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      style={{ width: size, height: size }}
      className={cn(
        "focus-ring flex shrink-0 items-center justify-center rounded-xs transition-colors duration-120 disabled:opacity-40",
        filled
          ? "bg-on-depth-primary text-ink-primary hover:bg-signal-base"
          : "border border-depth-line-strong text-on-depth-primary hover:bg-depth-overlay focus-ring-bordered",
      )}
    >
      <Icon name={icon} />
    </button>
  );
}

/** Camera Controls (Figma 40:1499). */
export function CameraControls({
  mode,
  onReset,
  onZoom,
}: {
  mode: "3d" | "2d" | "icons";
  onReset: () => void;
  onZoom: (direction: 1 | -1) => void;
}) {
  const hint = (icon: IconName, text: string, title: string) =>
    mode === "icons" ? null : (
      <span className="flex items-center gap-1.5" title={title}>
        <Icon name={icon} className="text-on-depth-primary" />
        {text}
      </span>
    );
  const iconButton = (icon: IconName, label: string, onClick: () => void) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="focus-ring flex size-9 items-center justify-center rounded-xs text-on-depth-primary hover:bg-depth-overlay"
    >
      <Icon name={icon} />
    </button>
  );

  if (mode === "icons") {
    // Mobile (Figma 40:1472): rotate and pan are gesture hints; zoom and
    // reset are buttons.
    return (
      <div className="flex items-center gap-1 rounded-s border border-depth-line bg-depth-raised p-1">
        <span aria-hidden="true" className="flex size-9 items-center justify-center text-on-depth-primary">
          <Icon name="orbit" />
        </span>
        {iconButton("zoom-in", "Zoom in", () => onZoom(1))}
        <span aria-hidden="true" className="flex size-9 items-center justify-center text-on-depth-primary">
          <Icon name="pan" />
        </span>
        {iconButton("reset-view", "Reset view", onReset)}
      </div>
    );
  }
  return (
    <div className="type-label-m flex items-center gap-3.5 rounded-s border border-depth-line bg-depth-raised px-3 py-1 text-on-depth-secondary">
      {mode === "3d" && hint("orbit", "Rotate", "Drag to rotate")}
      <button
        type="button"
        onClick={() => onZoom(1)}
        className="focus-ring flex h-7 items-center gap-1.5 rounded-xs uppercase hover:text-on-depth-primary"
        title="Scroll or pinch to zoom; click to zoom in"
      >
        <Icon name="zoom-in" className="text-on-depth-primary" />
        Zoom
      </button>
      {hint("pan", "Pan", mode === "3d" ? "Right-drag or two-finger drag to pan" : "Drag to pan")}
      <button
        type="button"
        onClick={onReset}
        className="focus-ring flex h-7 items-center gap-1.5 rounded-xs uppercase hover:text-on-depth-primary"
      >
        <Icon name="reset-view" className="text-on-depth-primary" />
        Reset view
      </button>
    </div>
  );
}

/** Renderer Notice (Figma 40:1500): dismissible. */
export function RendererNotice({ children, onDismiss }: { children: ReactNode; onDismiss: () => void }) {
  return (
    <div role="status" className="flex min-h-10 items-center gap-2.5 rounded-s border border-depth-line-strong bg-depth-overlay py-1.5 pr-2.5 pl-3.5">
      <Icon name="info" className="text-on-depth-muted" />
      <p className="type-body-s min-w-0 flex-1 text-on-depth-secondary">{children}</p>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={onDismiss}
        className="focus-ring flex size-7 shrink-0 items-center justify-center rounded-xs text-on-depth-secondary hover:text-on-depth-primary"
      >
        <Icon name="x" size={14} />
      </button>
    </div>
  );
}
