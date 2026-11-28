/**
 * Renderer-independent runtime for a validated specification.
 *
 * Given the spec, the current parameter values and the active stage, these
 * pure functions resolve what any renderer needs: effective behaviour
 * parameters, object properties and visibility, cycle duration and stage
 * timing. Renderers only draw; they never interpret the spec on their own.
 */
import { pendulumPeriod } from "../behaviours/pendulum";
import type {
  Behavior,
  LearningStage,
  PropertyValue,
  VisualizationSpec,
} from "../specification/schema";

export type ParameterValues = Record<string, number | string>;

/** Default values for every interactive parameter. */
export function defaultParameterValues(spec: VisualizationSpec): ParameterValues {
  return Object.fromEntries(spec.interactions.parameters.map((p) => [p.id, p.default]));
}

/** Values after applying a stage's parameter overrides. */
export function valuesForStage(current: ParameterValues, stage: LearningStage): ParameterValues {
  return { ...current, ...stage.parameters };
}

/** Behaviours with range-parameter values applied. */
export function resolveBehaviors(spec: VisualizationSpec, values: ParameterValues): Behavior[] {
  return spec.behaviors.map((b) => {
    const overrides: Record<string, number> = {};
    for (const p of spec.interactions.parameters) {
      if (p.kind === "range" && p.target.behavior_id === b.id && typeof values[p.id] === "number") {
        overrides[p.target.param] = values[p.id] as number;
      }
    }
    return Object.keys(overrides).length ? ({ ...b, params: { ...b.params, ...overrides } } as Behavior) : b;
  });
}

export type ResolvedObjects = {
  properties: Map<string, Record<string, PropertyValue>>;
  visible: Map<string, boolean>;
};

/**
 * Object properties and visibility, applied in order: the object's defaults,
 * choice-parameter options, the stage's visibility overrides, then
 * `visibility` behaviours (which show targets only during their stages).
 */
export function resolveObjects(
  spec: VisualizationSpec,
  values: ParameterValues,
  stage: LearningStage | undefined,
): ResolvedObjects {
  const properties = new Map(spec.objects.map((o) => [o.id, { ...o.properties }]));
  const visible = new Map(spec.objects.map((o) => [o.id, o.initially_visible]));

  for (const p of spec.interactions.parameters) {
    if (p.kind !== "choice") continue;
    const option = p.options.find((o) => o.value === values[p.id]) ?? p.options.find((o) => o.value === p.default);
    for (const [id, override] of Object.entries(option?.objects ?? {})) {
      if (override.visible !== undefined) visible.set(id, override.visible);
      if (override.properties) properties.set(id, { ...properties.get(id), ...override.properties });
    }
  }
  if (stage) {
    for (const [id, v] of Object.entries(stage.visibility)) visible.set(id, v);
  }
  for (const b of spec.behaviors) {
    if (b.type !== "visibility") continue;
    const on = !!stage && b.params.stages.includes(stage.id);
    for (const id of b.targets) visible.set(id, on);
  }
  return { properties, visible };
}

/** One animation cycle at 1× speed, in seconds. */
export function cycleSeconds(spec: VisualizationSpec, behaviors: readonly Behavior[]): number {
  const animation = spec.animations[0];
  if (!animation) return 1;
  if (animation.duration.kind === "fixed") return animation.duration.seconds;
  const { behavior_id } = animation.duration;
  const b = behaviors.find((x) => x.id === behavior_id);
  return b?.type === "harmonic_motion" ? pendulumPeriod(b.params.length_m, b.params.gravity_ms2) : 1;
}

/** True when the spec has a continuous cycle split into segment stages. */
export function usesSegments(spec: VisualizationSpec): boolean {
  return spec.learning_stages.some((s) => s.playback.mode === "segment");
}

/** Index of the segment stage containing a cycle phase. */
export function segmentStageAt(spec: VisualizationSpec, phase: number): number {
  const i = spec.learning_stages.findIndex(
    (s) => s.playback.mode === "segment" && phase >= s.playback.start && phase < s.playback.end,
  );
  return i === -1 ? spec.learning_stages.length - 1 : i;
}

/** Where a stage starts in the cycle. */
export function stageStartPhase(stage: LearningStage): number {
  return stage.playback.mode === "hold" ? stage.playback.at : stage.playback.start;
}

/** Progress (0–1) through a stage at a cycle phase, for the stage track. */
export function stageProgress(stage: LearningStage, phase: number): number {
  if (stage.playback.mode === "hold") return 1;
  const { start, end } = stage.playback;
  return Math.min(Math.max((phase - start) / (end - start), 0), 1);
}

/** Wraps a phase into a loop stage's range. */
export function wrapToStage(stage: LearningStage, phase: number): number {
  if (stage.playback.mode !== "loop") return phase;
  const { start, end } = stage.playback;
  const span = end - start;
  return start + ((((phase - start) % span) + span) % span);
}

/** "0:01.4" */
export function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
}
