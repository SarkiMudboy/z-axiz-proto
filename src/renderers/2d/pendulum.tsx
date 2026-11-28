import { useSyncExternalStore } from "react";
import { bobPosition, pendulumAngle } from "@/modules/visualization/behaviours/pendulum";
import type { DrawingProps } from "./viewport";
import { LeaderLabel, MONO, Selectable } from "./viewport";

const SIGNAL = "var(--color-signal-base)";
const LINE = "var(--color-on-depth-primary)";
const MUTED = "var(--color-on-depth-muted)";

/**
 * Simple pendulum drawing (template simple-pendulum, Figma 43:26311).
 * The angle comes only from the trusted harmonic_motion behaviour.
 */
export function PendulumDrawing({
  spec,
  behaviors,
  objects,
  stage,
  clock,
  selectedId,
  onSelect,
  labelsVisible,
  viewport,
  compact,
}: DrawingProps) {
  const phase = useSyncExternalStore(clock.subscribe, clock.getPhase, clock.getPhase);
  const motion = behaviors.find((b) => b.type === "harmonic_motion");
  if (motion?.type !== "harmonic_motion") return null;

  const { length_m: L, amplitude_deg: A } = motion.params;
  const byType = (t: string) => spec.objects.find((o) => o.type === t);
  const pivotObj = byType("pivot")!;
  const bobObj = byType("bob")!;
  const armObj = byType("arm")!;
  const eqObj = byType("equilibrium_line");
  const ampObj = byType("amplitude_indicator");
  const visible = (id?: string) => !!id && objects.visible.get(id) !== false;
  const pivotWorld = (objects.properties.get(pivotObj.id)?.position as [number, number]) ?? [0, 0];
  const bobRadius = (objects.properties.get(bobObj.id)?.radius_m as number) ?? 0.07;

  const theta = pendulumAngle(phase, A);
  const toPx = viewport.toPx;
  const at = (angle: number, r = L): [number, number] => {
    const [x, y] = bobPosition(r, angle);
    return toPx([pivotWorld[0] + x, pivotWorld[1] + y]);
  };
  const pivot = toPx(pivotWorld);
  const bob = at(theta);
  const ghost = at(-((A * Math.PI) / 180));
  const rBob = Math.max(bobRadius * viewport.scale, 8);
  const sel = (id: string) => selectedId === id;
  const labelFor = (id: string) => spec.labels.find((l) => l.target === id)?.text;
  const fs = compact ? 10 : 12;

  // Swing arc between the two extremes, and the angle indicator.
  const Arad = (A * Math.PI) / 180;
  const arcR = L * viewport.scale;
  const ampR = Math.max(arcR * 0.32, 44);
  const arcPath = (r: number, a0: number, a1: number) => {
    const p0 = [pivot[0] + r * Math.sin(a0), pivot[1] + r * Math.cos(a0)];
    const p1 = [pivot[0] + r * Math.sin(a1), pivot[1] + r * Math.cos(a1)];
    const sweep = a1 > a0 ? 0 : 1;
    return `M ${p0[0]} ${p0[1]} A ${r} ${r} 0 0 ${sweep} ${p1[0]} ${p1[1]}`;
  };
  const thetaDeg = Math.abs((theta * 180) / Math.PI);

  return (
    <g>
      {/* Pivot support: hatched ceiling */}
      <g aria-hidden="true" stroke={LINE} strokeWidth={1}>
        <line x1={pivot[0] - 80} x2={pivot[0] + 80} y1={pivot[1] - 6} y2={pivot[1] - 6} />
        {Array.from({ length: 16 }, (_, i) => (
          <line key={i} x1={pivot[0] - 80 + i * 10} y1={pivot[1] - 6} x2={pivot[0] - 72 + i * 10} y2={pivot[1] - 14} />
        ))}
      </g>

      {/* Equilibrium line */}
      {eqObj && visible(eqObj.id) && (
        <Selectable id={eqObj.id} name={eqObj.name} onSelect={onSelect}>
          <line x1={pivot[0]} y1={pivot[1]} x2={pivot[0]} y2={pivot[1] + arcR * 1.08} stroke="transparent" strokeWidth={14} />
          <line
            x1={pivot[0]}
            y1={pivot[1]}
            x2={pivot[0]}
            y2={pivot[1] + arcR * 1.08}
            stroke={sel(eqObj.id) ? SIGNAL : MUTED}
            strokeDasharray="4 4"
            strokeWidth={1}
          />
        </Selectable>
      )}

      {/* Swing extent: opposite extreme and the arc the bob follows. Hidden
          while the pendulum is held at rest on the equilibrium line. */}
      {A > 0 && !(stage.playback.mode === "hold" && Math.abs(theta) < 0.002) && (
        <g aria-hidden="true" stroke={MUTED} fill="none">
          <line x1={pivot[0]} y1={pivot[1]} x2={ghost[0]} y2={ghost[1]} strokeWidth={1} opacity={0.6} />
          <circle cx={ghost[0]} cy={ghost[1]} r={rBob} strokeWidth={1} opacity={0.7} />
          <path d={arcPath(arcR, -Arad, Arad)} strokeDasharray="1 4" strokeLinecap="round" strokeWidth={1.5} />
        </g>
      )}

      {/* Amplitude / angle indicator */}
      {ampObj && visible(ampObj.id) && Math.abs(theta) > 0.002 && (
        <Selectable id={ampObj.id} name={ampObj.name} onSelect={onSelect}>
          <path d={arcPath(ampR, 0, theta)} fill="none" stroke="transparent" strokeWidth={14} />
          <path d={arcPath(ampR, 0, theta)} fill="none" stroke={SIGNAL} strokeWidth={sel(ampObj.id) ? 3 : 2} />
          <text
            x={pivot[0] + (ampR + 14) * Math.sin(theta / 2) + (theta >= 0 ? 6 : -6)}
            y={pivot[1] + (ampR + 14) * Math.cos(theta / 2)}
            dy="0.35em"
            textAnchor={theta >= 0 ? "start" : "end"}
            fill={LINE}
            style={{ fontFamily: MONO, fontSize: fs, letterSpacing: fs * 0.06 }}
          >
            θ = {thetaDeg.toFixed(thetaDeg < 10 ? 1 : 0)}°
          </text>
        </Selectable>
      )}

      {/* Arm */}
      {visible(armObj.id) && (
        <Selectable id={armObj.id} name={armObj.name} onSelect={onSelect}>
          <line x1={pivot[0]} y1={pivot[1]} x2={bob[0]} y2={bob[1]} stroke="transparent" strokeWidth={16} />
          <line x1={pivot[0]} y1={pivot[1]} x2={bob[0]} y2={bob[1]} stroke={sel(armObj.id) ? SIGNAL : LINE} strokeWidth={2} />
          <text
            x={(pivot[0] + bob[0]) / 2 + 26}
            y={(pivot[1] + bob[1]) / 2 + 20}
            fill={MUTED}
            style={{ fontFamily: MONO, fontSize: fs, letterSpacing: fs * 0.06 }}
          >
            L = {L.toFixed(2)} M
          </text>
        </Selectable>
      )}

      {/* Pivot */}
      {visible(pivotObj.id) && (
        <Selectable id={pivotObj.id} name={pivotObj.name} onSelect={onSelect}>
          <circle cx={pivot[0]} cy={pivot[1]} r={14} fill="transparent" />
          <circle cx={pivot[0]} cy={pivot[1]} r={5} fill="var(--color-depth-canvas)" stroke={sel(pivotObj.id) ? SIGNAL : LINE} strokeWidth={1.5} />
        </Selectable>
      )}

      {/* Bob */}
      {visible(bobObj.id) && (
        <Selectable id={bobObj.id} name={bobObj.name} onSelect={onSelect}>
          {sel(bobObj.id) && <circle cx={bob[0]} cy={bob[1]} r={rBob + 7} fill="none" stroke={SIGNAL} strokeWidth={2} />}
          <circle cx={bob[0]} cy={bob[1]} r={rBob} fill={LINE} />
        </Selectable>
      )}

      {/* Labels */}
      {labelsVisible && (
        <g>
          {labelFor(pivotObj.id) && (
            <LeaderLabel text={labelFor(pivotObj.id)!} at={[pivot[0] + 14, pivot[1] - 22]} align="start" muted selected={sel(pivotObj.id)} compact={compact} />
          )}
          {labelFor(bobObj.id) && (
            <LeaderLabel text={labelFor(bobObj.id)!} at={[bob[0] + rBob + 10, bob[1]]} align="start" muted selected={sel(bobObj.id)} compact={compact} />
          )}
          {eqObj && labelFor(eqObj.id) && visible(eqObj.id) && (
            <LeaderLabel
              text={labelFor(eqObj.id)!}
              at={[pivot[0], pivot[1] + arcR * 1.08 + 14]}
              align="middle"
              muted
              selected={sel(eqObj.id)}
              compact={compact}
            />
          )}
        </g>
      )}
    </g>
  );
}
