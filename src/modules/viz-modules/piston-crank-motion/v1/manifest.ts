import { z } from "zod";
import type { ValidationIssue } from "@/modules/templates/types";
import type { ModuleManifest } from "../../types";

export const PistonCrankConfig = z
  .object({
    /** Crank throw: half the stroke. */
    crank_radius: z.number().min(0.05).max(10).default(0.42),
    /** Centre-to-centre length of the connecting rod. */
    rod_length: z.number().min(0.1).max(20).default(1.55),
    /** Crank angle (degrees after top dead centre) when the cycle starts. */
    start_angle_deg: z.number().min(0).max(360).default(180),
    revolutions_per_cycle: z.number().int().min(1).max(4).default(1),
    /** Seen from the front. */
    direction: z.enum(["cw", "ccw"]).default("cw"),
  })
  .strict();
export type PistonCrankConfig = z.infer<typeof PistonCrankConfig>;

/**
 * Piston and crankshaft motion (PRD §9.4, P0). Exact slider-crank kinematics:
 * educational fidelity, because it models geometry, not forces.
 * Provides the crank signals other engine modules read.
 */
export const pistonCrankMotionV1: ModuleManifest<PistonCrankConfig> = {
  id: "piston-crank-motion",
  name: "Piston and crankshaft motion",
  description:
    "Turns the crankshaft and drives the piston through the connecting rod with exact slider-crank kinematics. Provides the crank angle other engine modules follow.",
  version: "1.0",
  default_instance_id: "motion",
  provides: ["motion.piston_crank"],
  renderers: ["3d"],
  requires_interfaces: [{ id: "engine.crank_train", version: 1 }],
  bindings: {
    crank: { interface: "engine.crank_train" },
    rod: { interface: "engine.crank_train" },
    piston: { interface: "engine.crank_train" },
    cylinder: { interface: "engine.crank_train" },
  },
  signals: { reads: ["cycle_phase"], provides: ["crank_angle_deg", "crank_radius", "rod_length", "pin_height", "rod_angle_rad"] },
  dependencies: [],
  fidelity: "educational",
  implementation: { "3d": "piston-crank-motion@1" },
  assumptions: ["The crank turns at a steady speed; real engines speed up and slow down slightly within each turn."],
  limitations: [],
  config_schema: PistonCrankConfig,
  rules({ config, bound, path }) {
    const issues: ValidationIssue[] = [];
    // Real engines run l/r ≈ 3.5–4.5; below ~2.5 the rod angle is unrealistic.
    if (config.rod_length / config.crank_radius < 2.5) {
      issues.push({ path: `${path}.config.rod_length`, code: "rule", message: "The connecting rod must be at least 2.5× the crank radius." });
    }
    const cylinder = bound.cylinder as { properties: Record<string, unknown> } | undefined;
    const piston = bound.piston as { properties: Record<string, unknown> } | undefined;
    const height = cylinder?.properties.height;
    const pistonHeight = piston?.properties.height;
    if (typeof height === "number" && typeof pistonHeight === "number" && 2 * config.crank_radius + pistonHeight > height) {
      issues.push({ path: `${path}.config.crank_radius`, code: "rule", message: "The cylinder is too short for the stroke plus the piston." });
    }
    return issues;
  },
};
