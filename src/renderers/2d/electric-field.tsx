import { useMemo, useSyncExternalStore } from "react";
import { pointAlong, traceFieldLines, type PointCharge } from "@/modules/visualization/behaviours/electric-field";
import type { Scene2D } from "@/modules/visualization/specification/schema";
import type { DrawingProps } from "./viewport";
import { LeaderLabel, MONO, Selectable } from "./viewport";

const SIGNAL = "var(--color-signal-base)";
const LINE = "var(--color-viz-field-line)";

/**
 * Electric field drawing (template electric-field, Figma 43:25987).
 * Field lines come only from the trusted vector_field behaviour.
 */
export function ElectricFieldDrawing({
  spec,
  behaviors,
  objects,
  clock,
  selectedId,
  onSelect,
  labelsVisible,
  viewport,
  compact,
}: DrawingProps) {
  const field = behaviors.find((b) => b.type === "vector_field");
  const scene = spec.scene as Scene2D;
  const visible = (id: string) => objects.visible.get(id) !== false;

  const charges: PointCharge[] = useMemo(() => {
    if (field?.type !== "vector_field") return [];
    return field.params.sources
      .filter((id) => objects.visible.get(id) !== false)
      .map((id) => {
        const p = objects.properties.get(id) as { charge: number; position: [number, number]; radius: number };
        return { id, q: p.charge, position: p.position, radius: p.radius };
      });
  }, [field, objects]);

  const lines = useMemo(
    () =>
      field?.type === "vector_field"
        ? traceFieldLines(charges, { bounds: scene.bounds, linesPerUnitCharge: field.params.lines_per_unit_charge })
        : [],
    [charges, field, scene.bounds],
  );

  const phase = useSyncExternalStore(clock.subscribe, clock.getPhase, clock.getPhase);
  if (field?.type !== "vector_field") return null;

  const linesObj = spec.objects.find((o) => o.type === "field_lines");
  const arrowsObj = spec.objects.find((o) => o.type === "direction_arrows");
  const toPx = viewport.toPx;
  const sel = (id?: string) => !!id && selectedId === id;
  const path = (pts: [number, number][]) => pts.map((p, i) => `${i ? "L" : "M"}${toPx(p).join(" ")}`).join("");
  const fs = compact ? 10 : 12;

  return (
    <g>
      {linesObj && visible(linesObj.id) && (
        <Selectable id={linesObj.id} name={linesObj.name} onSelect={onSelect}>
          {lines.map((l, i) => (
            <path key={`hit${i}`} d={path(l.points)} fill="none" stroke="transparent" strokeWidth={10} />
          ))}
          {lines.map((l, i) => (
            <path
              key={i}
              d={path(l.points)}
              fill="none"
              stroke={sel(linesObj.id) ? SIGNAL : LINE}
              strokeWidth={1}
              opacity={0.9}
            />
          ))}
        </Selectable>
      )}

      {arrowsObj && visible(arrowsObj.id) && (
        <Selectable id={arrowsObj.id} name={arrowsObj.name} onSelect={onSelect}>
          {lines.map((l, i) => {
            const { p, dir } = pointAlong(l.points, l.to ? 0.5 : 0.35);
            const [x, y] = toPx(p);
            // Screen y is flipped relative to world y.
            const angle = (Math.atan2(-dir[1], dir[0]) * 180) / Math.PI;
            return (
              <g key={i} transform={`translate(${x} ${y}) rotate(${angle})`}>
                <circle r={9} fill="transparent" />
                <path
                  d="M -4 -4 L 1 0 L -4 4"
                  fill="none"
                  stroke={sel(arrowsObj.id) ? SIGNAL : LINE}
                  strokeWidth={sel(arrowsObj.id) ? 1.75 : 1.25}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            );
          })}
          {/* Flow markers move along each line in the field direction. */}
          {field.params.flow &&
            lines.map((l, i) => {
              const { p } = pointAlong(l.points, (phase + i * 0.137) % 1);
              const [x, y] = toPx(p);
              return <circle key={`f${i}`} cx={x} cy={y} r={1.6} fill="var(--color-on-depth-secondary)" opacity={0.8} />;
            })}
        </Selectable>
      )}

      {charges.map((c) => {
        const obj = spec.objects.find((o) => o.id === c.id)!;
        const [x, y] = toPx(c.position);
        const r = Math.max(c.radius * viewport.scale, 10);
        const positive = c.q > 0;
        return (
          <Selectable key={c.id} id={c.id} name={obj.name} onSelect={onSelect}>
            {sel(c.id) && <circle cx={x} cy={y} r={r + 6} fill="none" stroke={SIGNAL} strokeWidth={2} />}
            <circle cx={x} cy={y} r={r} fill={positive ? "var(--color-viz-charge-positive)" : "var(--color-viz-charge-negative)"} />
            <g stroke="#ffffff" strokeWidth={1.75} strokeLinecap="round">
              <line x1={x - r * 0.45} x2={x + r * 0.45} y1={y} y2={y} />
              {positive && <line x1={x} x2={x} y1={y - r * 0.45} y2={y + r * 0.45} />}
            </g>
            <text
              x={x}
              y={y + r + 14}
              textAnchor="middle"
              fill="var(--color-on-depth-secondary)"
              style={{ fontFamily: MONO, fontSize: fs - 1, letterSpacing: 0.6, textTransform: "uppercase" }}
            >
              {positive ? "+" : "−"}q{Math.abs(c.q) > 1 ? ` ×${Math.abs(c.q)}` : ""}
            </text>
          </Selectable>
        );
      })}

      {labelsVisible &&
        spec.labels.map((label) => {
          const c = charges.find((ch) => ch.id === label.target);
          if (!c) return null;
          const [x, y] = toPx(c.position);
          const r = Math.max(c.radius * viewport.scale, 10);
          const left = label.side === "left" || (label.side === "auto" && c.position[0] < 0);
          const offset = compact ? 70 : 120;
          return (
            <LeaderLabel
              key={label.id}
              text={label.text}
              at={[left ? x - r - offset : x + r + offset, y - 34]}
              anchor={[left ? x - r * 0.7 : x + r * 0.7, y - r * 0.7]}
              align={left ? "end" : "start"}
              selected={sel(c.id)}
              compact={compact}
            />
          );
        })}
    </g>
  );
}
