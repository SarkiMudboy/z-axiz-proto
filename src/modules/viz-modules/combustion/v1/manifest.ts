import { z } from "zod";
import type { ModuleManifest } from "../../types";

export const CombustionConfig = z
  .object({
    /** Crank degrees before top dead centre at which the spark fires. */
    advance_deg: z.number().min(0).max(60).default(15),
    /** Crank degrees over which the spark flash and flame fade out. */
    duration_deg: z.number().min(5).max(90).default(40),
  })
  .strict();
export type CombustionConfig = z.infer<typeof CombustionConfig>;

/**
 * Combustion (PRD §9.4, P1). Illustrative: an animated spark at the plug just
 * before top dead centre and a short flame flash at the start of the power
 * stroke, timed to the crank angle. Not a combustion simulation.
 */
export const combustionV1: ModuleManifest<CombustionConfig> = {
  id: "combustion",
  name: "Combustion",
  description:
    "Fires an animated spark across the plug electrodes just before top dead centre and flashes the igniting mixture at the start of the power stroke.",
  version: "1.0",
  default_instance_id: "combustion",
  provides: ["process.combustion"],
  renderers: ["3d"],
  requires_interfaces: [{ id: "engine.combustion_chamber", version: 1 }],
  bindings: {
    chamber: { interface: "engine.combustion_chamber" },
    spark_plug: { interface: "engine.combustion_chamber" },
  },
  signals: { reads: ["crank_angle_deg"], provides: [] },
  dependencies: [{ id: "piston-crank-motion", major: 1 }],
  fidelity: "illustrative",
  implementation: { "3d": "combustion@1" },
  assumptions: ["The spark is shown slightly before top dead centre, as in a real engine; the flame is illustrative."],
  limitations: ["The spark and flame are illustrative, not a model of ignition or flame propagation."],
  config_schema: CombustionConfig,
};
