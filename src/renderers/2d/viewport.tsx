import type { KeyboardEvent, ReactNode } from "react";
import type { RendererProps } from "../types";

export type Viewport = {
  width: number;
  height: number;
  /** Pixels per world unit. */
  scale: number;
  toPx: (p: [number, number]) => [number, number];
};

export type DrawingProps = RendererProps & { viewport: Viewport };

export const MONO = "var(--font-geist-mono), ui-monospace, monospace";

/** Mono uppercase scene label with an optional leader line (Figma labels). */
export function LeaderLabel({
  text,
  at,
  anchor,
  align,
  selected,
  muted,
  compact,
}: {
  text: string;
  /** Where the text sits. */
  at: [number, number];
  /** Where the leader ends; omit for a plain label. */
  anchor?: [number, number];
  align: "start" | "end" | "middle";
  selected?: boolean;
  muted?: boolean;
  compact?: boolean;
}) {
  const color = selected ? "var(--color-signal-base)" : muted ? "var(--color-on-depth-muted)" : "var(--color-on-depth-primary)";
  const fontSize = compact ? 10 : 12;
  const gap = 8;
  const lineStart: [number, number] | null = anchor
    ? [align === "end" ? at[0] + gap : align === "start" ? at[0] - gap : at[0], at[1]]
    : null;
  return (
    <g aria-hidden="true" pointerEvents="none">
      {anchor && lineStart && (
        <>
          <polyline
            points={`${lineStart[0]},${lineStart[1]} ${anchor[0]},${lineStart[1]} ${anchor[0]},${anchor[1]}`}
            fill="none"
            stroke={selected ? "var(--color-signal-base)" : "var(--color-on-depth-secondary)"}
            strokeWidth={1}
            opacity={0.8}
          />
          <circle cx={anchor[0]} cy={anchor[1]} r={2.5} fill={selected ? "var(--color-signal-base)" : "var(--color-on-depth-primary)"} />
        </>
      )}
      <text
        x={at[0]}
        y={at[1]}
        dy="0.35em"
        textAnchor={align}
        fill={color}
        // Halo in the canvas colour keeps labels legible over field lines.
        stroke="var(--color-depth-canvas)"
        strokeWidth={4}
        paintOrder="stroke"
        style={{ fontFamily: MONO, fontSize, letterSpacing: fontSize * 0.06, textTransform: "uppercase" }}
      >
        {text}
      </text>
    </g>
  );
}

/** Clickable, keyboard-reachable wrapper for a scene part. */
export function Selectable({
  id,
  name,
  onSelect,
  children,
}: {
  id: string;
  name: string;
  onSelect: (id: string) => void;
  children: ReactNode;
}) {
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(id);
    }
  };
  return (
    <g
      role="button"
      tabIndex={-1}
      aria-label={name}
      className="cursor-pointer outline-none"
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => {
        e.stopPropagation();
        onSelect(id);
      }}
      onKeyDown={onKeyDown}
    >
      {children}
    </g>
  );
}
