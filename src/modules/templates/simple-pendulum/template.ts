import { z } from "zod";
import type { TemplateDefinition, ValidationIssue } from "../types";

/** Above this, the small-angle period is off by more than ~0.4%. */
export const SMALL_ANGLE_LIMIT_DEG = 15;

const Vec2 = z.tuple([z.number(), z.number()]);

export const simplePendulumTemplate: TemplateDefinition = {
  id: "simple-pendulum",
  version: "1.0",
  name: "Simple pendulum",
  subject: "Mechanics",
  concepts: ["simple-pendulum"],
  renderers: ["2d"],
  capabilities: {
    core: ["structure.parts", "process.stages", "motion.pendulum", "readout.period", "control.pendulum_parameters"],
  },
  fidelity: "educational",
  components: {
    pivot: { name: "Pivot", properties: z.object({ position: Vec2 }).strict(), min: 1, max: 1 },
    arm: { name: "Arm", properties: z.object({}).strict(), min: 1, max: 1 },
    bob: {
      name: "Bob",
      properties: z.object({ radius_m: z.number().min(0.02).max(0.2) }).strict(),
      min: 1,
      max: 1,
    },
    equilibrium_line: { name: "Equilibrium line", properties: z.object({}).strict(), max: 1 },
    amplitude_indicator: { name: "Amplitude", properties: z.object({}).strict(), max: 1 },
  },
  behaviors: {
    harmonic_motion: { targetTypes: ["arm", "bob", "amplitude_indicator"] },
  },
  rules(spec) {
    const issues: ValidationIssue[] = [];
    const motions = spec.behaviors.filter((b) => b.type === "harmonic_motion");
    if (motions.length !== 1) {
      issues.push({ path: "behaviors", code: "rule", message: "A pendulum needs exactly one harmonic_motion behaviour." });
      return issues;
    }
    const motion = motions[0];
    const types = new Set(motion.targets.map((t) => spec.objects.find((o) => o.id === t)?.type));
    if (!types.has("arm") || !types.has("bob")) {
      issues.push({ path: "behaviors", code: "rule", message: "harmonic_motion must move both the arm and the bob." });
    }
    const amplitudeLimit = (value: number, path: string) => {
      if (value > SMALL_ANGLE_LIMIT_DEG) {
        issues.push({
          path,
          code: "rule",
          message: `The small-angle model is only valid up to ${SMALL_ANGLE_LIMIT_DEG}°.`,
        });
      }
    };
    amplitudeLimit(motion.params.amplitude_deg, "behaviors.harmonic_motion.params.amplitude_deg");
    spec.interactions.parameters.forEach((p, i) => {
      if (p.kind === "range" && p.target.param === "amplitude_deg") {
        amplitudeLimit(p.max, `interactions.parameters.${i}.max`);
      }
    });
    return issues;
  },
};
