/**
 * Renderer-independent module runtime. Turns a validated specification into
 * the signals templates and modules read each frame (PRD §21.4).
 *
 * Templates consume signals by name, never a module's internals: the engine
 * scene asks for crank-train signals, and gets them from whichever module
 * provides them. A stored 1.0 engine spec (template two-stroke-engine@1.0,
 * which predates modules) gets the same signals from its rotation and
 * slider_crank behaviours, so both render through one path.
 */
import type { Behavior, VisualizationSpec } from "@/modules/visualization/specification/schema";
import { pinHeight, rodAngle, crankAngleAt } from "@/modules/visualization/behaviours/slider-crank";
import { pistonCrankSignals, type CrankTrainSignals } from "./piston-crank-motion/v1/logic";
import { PistonCrankConfig } from "./piston-crank-motion/v1/manifest";
import { getModule } from "./registry";

export type CrankTrain = {
  crank_radius: number;
  rod_length: number;
  /** Crank turns counter-clockwise seen from the front. */
  ccw: boolean;
  signalsAt(phase: number): CrankTrainSignals;
};

/** Signal providers by trusted implementation key. */
const CRANK_PROVIDERS: Record<string, (config: Record<string, unknown>) => CrankTrain> = {
  "piston-crank-motion@1": (raw) => {
    const config = PistonCrankConfig.parse(raw);
    return {
      crank_radius: config.crank_radius,
      rod_length: config.rod_length,
      ccw: config.direction === "ccw",
      signalsAt: (phase) => pistonCrankSignals(config, phase),
    };
  },
};

/** The crank train driving an engine scene, or null if nothing drives it. */
export function crankTrainFor(spec: VisualizationSpec, behaviors: readonly Behavior[]): CrankTrain | null {
  for (const m of spec.modules) {
    const manifest = getModule(m.module.id, m.module.version);
    const key = manifest?.implementation[spec.renderer];
    if (manifest?.signals.provides.includes("crank_angle_deg") && key && CRANK_PROVIDERS[key]) {
      return CRANK_PROVIDERS[key](m.config);
    }
  }
  // Template 1.0: rotation + slider_crank behaviours.
  const sc = behaviors.find((b) => b.type === "slider_crank");
  const rot = behaviors.find((b) => b.type === "rotation");
  if (sc?.type !== "slider_crank" || rot?.type !== "rotation") return null;
  const { crank_radius: r, rod_length: l } = sc.params;
  const { revolutions_per_cycle, start_angle_deg, direction } = rot.params;
  return {
    crank_radius: r,
    rod_length: l,
    ccw: direction === "ccw",
    signalsAt(phase) {
      const theta = crankAngleAt(phase, { revolutionsPerCycle: revolutions_per_cycle, startAngleDeg: start_angle_deg });
      return { crank_angle_deg: theta, crank_radius: r, rod_length: l, pin_height: pinHeight(theta, r, l), rod_angle_rad: rodAngle(theta, r, l) };
    },
  };
}

/** Assumptions to show: the spec's own plus each module's, without repeats. */
export function effectiveAssumptions(spec: VisualizationSpec): string[] {
  const out = [...spec.assumptions];
  for (const m of spec.modules) {
    for (const a of getModule(m.module.id, m.module.version)?.assumptions ?? []) if (!out.includes(a)) out.push(a);
  }
  return out;
}
