import { z } from "zod";
import type { ModuleManifest } from "../../types";

export const GAS_PHASES = ["intake", "compression", "combustion", "exhaust", "transfer"] as const;
export type GasPhase = (typeof GAS_PHASES)[number];

export const GasFlowConfig = z
  .object({
    /** Which gas regions to show. */
    phases: z.array(z.enum(GAS_PHASES)).min(1).max(5).default([...GAS_PHASES]),
  })
  .strict();
export type GasFlowConfig = z.infer<typeof GasFlowConfig>;

/**
 * Gas flow (PRD §9.4, P0). Illustrative: coloured regions timed to the crank
 * angle and the ports' opening angles, not a gas simulation.
 */
export const gasFlowV1: ModuleManifest<GasFlowConfig> = {
  id: "gas-flow",
  name: "Gas flow",
  description:
    "Shows fresh mixture and burnt gas as coloured regions in the cylinder, crankcase and ports, timed to the crank angle and port openings.",
  version: "1.0",
  default_instance_id: "gas",
  provides: ["flow.gas"],
  renderers: ["3d"],
  requires_interfaces: [
    { id: "engine.gas_volumes", version: 1 },
    { id: "engine.ports", version: 1 },
  ],
  bindings: {
    chamber: { interface: "engine.gas_volumes" },
    crankcase: { interface: "engine.gas_volumes" },
    exhaust_port: { interface: "engine.ports" },
    transfer_port: { interface: "engine.ports" },
  },
  signals: { reads: ["crank_angle_deg"], provides: [] },
  dependencies: [{ id: "piston-crank-motion", major: 1 }],
  fidelity: "illustrative",
  implementation: { "3d": "gas-flow@1" },
  assumptions: ["Gas flow is shown as coloured regions, not simulated."],
  limitations: [],
  config_schema: GasFlowConfig,
};
