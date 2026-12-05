import { z } from "zod";
import type { TemplateDefinition, ValidationIssue } from "../types";

/**
 * Two-stroke engine template, version 1.0. Deprecated: superseded by 1.1
 * (`template.v1_1.ts`), where motion and gas flow come from modules. Kept
 * unchanged so stored specifications that pin 1.0 still validate and render
 * (PRD §21.6).
 *
 * Piston-ported, crankcase-scavenged two-stroke engine with a reed-valve
 * intake. Dimensions are in relative units (bore = 1 is typical).
 *
 * The renderer derives port heights from the port-opening crank angles and
 * the slider-crank geometry, so the ports open exactly when the piston crown
 * uncovers them.
 */
export const twoStrokeEngineTemplate: TemplateDefinition = {
  id: "two-stroke-engine",
  version: "1.0",
  name: "Two-stroke engine",
  subject: "Mechanics",
  concepts: ["two-stroke-engine"],
  renderers: ["3d"],
  capabilities: {
    core: ["structure.parts", "process.stages", "motion.piston_crank", "flow.gas"],
  },
  fidelity: "illustrative",
  deprecated: true,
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
    /** Gas shown inside the engine during a stage. */
    gas: {
      name: "Gas",
      properties: z.object({ phase: z.enum(["intake", "compression", "combustion", "exhaust", "transfer"]) }).strict(),
      max: 6,
    },
  },
  behaviors: {
    rotation: { targetTypes: ["crankshaft"] },
    slider_crank: { targetTypes: ["piston", "connecting_rod"] },
    visibility: { targetTypes: ["gas"] },
  },
  rules(spec) {
    const issues: ValidationIssue[] = [];
    const byType = (t: string) => spec.objects.find((o) => o.type === t);
    const sc = spec.behaviors.find((b) => b.type === "slider_crank");
    const rot = spec.behaviors.find((b) => b.type === "rotation");
    if (!sc || !rot) {
      issues.push({ path: "behaviors", code: "rule", message: "The engine needs a rotation and a slider_crank behaviour." });
      return issues;
    }
    if (sc.type === "slider_crank") {
      const { crank_radius: r, rod_length: l } = sc.params;
      // Real engines run l/r ≈ 3.5–4.5; below ~2.5 the rod angle is unrealistic.
      if (l / r < 2.5) {
        issues.push({ path: "behaviors.slider_crank.params.rod_length", code: "rule", message: "The connecting rod must be at least 2.5× the crank radius." });
      }
      const [pistonId, rodId] = sc.targets;
      if (spec.objects.find((o) => o.id === pistonId)?.type !== "piston") {
        issues.push({ path: "behaviors.slider_crank.targets.0", code: "rule", message: "slider_crank's first target must be the piston." });
      }
      if (spec.objects.find((o) => o.id === rodId)?.type !== "connecting_rod") {
        issues.push({ path: "behaviors.slider_crank.targets.1", code: "rule", message: "slider_crank's second target must be the connecting rod." });
      }
      if (sc.params.driver !== rot.id) {
        issues.push({ path: "behaviors.slider_crank.params.driver", code: "rule", message: "slider_crank must be driven by the crankshaft rotation." });
      }
      const cyl = byType("cylinder")?.properties as { bore: number; height: number } | undefined;
      const piston = byType("piston")?.properties as { height: number } | undefined;
      if (cyl && piston && 2 * r + piston.height > cyl.height) {
        issues.push({ path: "objects.cylinder.properties.height", code: "rule", message: "The cylinder is too short for the stroke plus the piston." });
      }
    }
    const exhaust = byType("exhaust_port")?.properties as { opens_deg: number } | undefined;
    const transfer = byType("transfer_port")?.properties as { opens_deg: number } | undefined;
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
