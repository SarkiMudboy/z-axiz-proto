import { z } from "zod";
import type { VisualizationSpec } from "@/modules/visualization/specification/schema";
import type { TemplateDefinition, ValidationIssue } from "../types";

/**
 * Every combination of visible objects the viewer can show: the default
 * state, each choice option on its own, and each learning stage.
 */
function visibleSets(spec: VisualizationSpec): Set<string>[] {
  const choices = spec.interactions.parameters.filter((p) => p.kind === "choice");
  const resolve = (values: Record<string, string>, overrides: Record<string, boolean> = {}) => {
    const visible = new Map(spec.objects.map((o) => [o.id, o.initially_visible]));
    for (const p of choices) {
      const option = p.options.find((o) => o.value === (values[p.id] ?? p.default));
      for (const [id, o] of Object.entries(option?.objects ?? {})) {
        if (o.visible !== undefined) visible.set(id, o.visible);
      }
    }
    for (const [id, v] of Object.entries(overrides)) visible.set(id, v);
    return new Set([...visible].filter(([, v]) => v).map(([id]) => id));
  };
  const sets = [resolve({})];
  for (const p of choices) for (const o of p.options) sets.push(resolve({ [p.id]: o.value }));
  for (const s of spec.learning_stages) {
    const values = Object.fromEntries(Object.entries(s.parameters).filter(([, v]) => typeof v === "string")) as Record<string, string>;
    sets.push(resolve(values, s.visibility));
  }
  return sets;
}

const Vec2 = z.tuple([z.number(), z.number()]);

export const electricFieldTemplate: TemplateDefinition = {
  id: "electric-field",
  version: "1.0",
  name: "Electric field around charges",
  subject: "Electromagnetism",
  concepts: ["electric-field"],
  renderers: ["2d"],
  capabilities: {
    core: ["structure.parts", "process.stages", "field.lines", "field.arrangements"],
    optional: ["field.direction", "field.line_density"],
  },
  fidelity: "educational",
  components: {
    charge: {
      name: "Point charge",
      properties: z
        .object({
          /** Relative charge. Integers keep line counts proportional. */
          charge: z.number().int().min(-3).max(3).refine((q) => q !== 0, "A charge cannot be 0."),
          position: Vec2,
          radius: z.number().min(0.05).max(0.5),
        })
        .strict(),
      min: 1,
      max: 6,
    },
    field_lines: { name: "Field lines", properties: z.object({}).strict(), min: 1, max: 1 },
    direction_arrows: { name: "Direction arrows", properties: z.object({}).strict(), max: 1 },
  },
  behaviors: {
    vector_field: { targetTypes: ["field_lines", "direction_arrows"] },
    visibility: { targetTypes: ["charge", "field_lines", "direction_arrows"] },
  },
  rules(spec) {
    const issues: ValidationIssue[] = [];
    const fields = spec.behaviors.filter((b) => b.type === "vector_field");
    if (fields.length !== 1) {
      issues.push({ path: "behaviors", code: "rule", message: "The field needs exactly one vector_field behaviour." });
      return issues;
    }
    const charges = new Map(spec.objects.filter((o) => o.type === "charge").map((o) => [o.id, o]));
    fields[0].params.sources.forEach((id, i) => {
      if (!charges.has(id)) {
        issues.push({
          path: `behaviors.vector_field.params.sources.${i}`,
          code: "rule",
          message: `Field source "${id}" is not a charge.`,
        });
      }
    });
    // Charges that can be visible together must not overlap, or the field at
    // their surface is undefined. Alternatives (e.g. the second charge in
    // "Dipole" vs "Like charges") may share a position.
    const list = [...charges.values()];
    for (const visible of visibleSets(spec)) {
      const shown = list.filter((c) => visible.has(c.id));
      for (let i = 0; i < shown.length; i++) {
        for (let j = i + 1; j < shown.length; j++) {
          const a = shown[i].properties as { position: [number, number]; radius: number };
          const b = shown[j].properties as { position: [number, number]; radius: number };
          const d = Math.hypot(a.position[0] - b.position[0], a.position[1] - b.position[1]);
          const message = `Charges "${shown[i].id}" and "${shown[j].id}" overlap.`;
          if (d < a.radius + b.radius && !issues.some((x) => x.message === message)) {
            issues.push({ path: `objects.${shown[j].id}`, code: "rule", message });
          }
        }
      }
    }
    return issues;
  },
};
