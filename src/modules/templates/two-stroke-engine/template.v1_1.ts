import { z } from "zod";
import type { TemplateDefinition, ValidationIssue } from "../types";

/**
 * Two-stroke engine template, version 1.1 (PRD §9.1). Piston-ported,
 * crankcase-scavenged, with a reed-valve intake. Dimensions are relative
 * (bore = 1 is typical).
 *
 * The template provides the engine's structure: parts, labels, stages,
 * camera and port geometry. It implements the engine interfaces, so motion
 * and gas flow come from modules bound to them (piston-crank-motion,
 * gas-flow), and any later engine template can reuse those modules.
 *
 * Differences from 1.0: no `gas` component and no rotation / slider_crank
 * behaviours; the crank geometry lives in the piston-crank-motion config.
 */
export const twoStrokeEngineTemplateV1_1: TemplateDefinition = {
  id: "two-stroke-engine",
  version: "1.1",
  name: "Two-stroke engine",
  subject: "Mechanics",
  concepts: ["two-stroke-engine"],
  renderers: ["3d"],
  capabilities: {
    core: ["structure.parts", "process.stages"],
    // Without crank motion the engine is a static model, so a module
    // providing it is always composed in.
    requires: ["motion.piston_crank"],
  },
  interfaces: [
    { id: "engine.crank_train", version: 1 },
    { id: "engine.gas_volumes", version: 1 },
    { id: "engine.ports", version: 1 },
    { id: "engine.combustion_chamber", version: 1 },
  ],
  fidelity: "educational",
  components: {
    cylinder: {
      name: "Cylinder",
      properties: z
        .object({
          bore: z.number().min(0.5).max(2),
          /** Height of the barrel from the crankcase top to the head. */
          height: z.number().min(1).max(4),
          fins: z.number().int().min(0).max(14),
        })
        .strict(),
      anchors: ["chamber", "barrel"],
      min: 1,
      max: 1,
    },
    piston: {
      name: "Piston",
      properties: z
        .object({
          height: z.number().min(0.3).max(1.5),
          /** Wrist pin to crown distance. */
          pin_to_crown: z.number().min(0.1).max(1),
        })
        .strict(),
      min: 1,
      max: 1,
    },
    connecting_rod: { name: "Connecting rod", properties: z.object({}).strict(), min: 1, max: 1 },
    crankshaft: {
      name: "Crankshaft",
      properties: z.object({ web_radius: z.number().min(0.2).max(1.5) }).strict(),
      anchors: ["counterweight", "main_journal"],
      min: 1,
      max: 1,
    },
    crankcase: { name: "Crankcase", properties: z.object({}).strict(), anchors: ["chamber"], max: 1 },
    spark_plug: { name: "Spark plug", properties: z.object({}).strict(), max: 1 },
    transfer_port: {
      name: "Transfer port",
      properties: z.object({ opens_deg: z.number().min(90).max(170) }).strict(),
      anchors: ["passage"],
      max: 1,
    },
    exhaust_port: {
      name: "Exhaust port",
      properties: z.object({ opens_deg: z.number().min(80).max(160) }).strict(),
      max: 1,
    },
    reed_valve: { name: "Reed valve", properties: z.object({}).strict(), anchors: ["intake"], max: 1 },
  },
  behaviors: {},
  rules(spec) {
    const issues: ValidationIssue[] = [];
    const props = (t: string) => spec.objects.find((o) => o.type === t)?.properties as { opens_deg: number } | undefined;
    const exhaust = props("exhaust_port");
    const transfer = props("transfer_port");
    if (exhaust && transfer && exhaust.opens_deg >= transfer.opens_deg) {
      issues.push({
        path: "objects.exhaust_port.properties.opens_deg",
        code: "rule",
        message: "The exhaust port must open before the transfer port, or fresh charge escapes before blowdown.",
      });
    }
    return issues;
  },
};
