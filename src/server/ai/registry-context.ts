/**
 * Turns the trusted template registry into context the AI can reason over
 * (PRD §7.4, §11.6). The AI selects and configures these templates; it never
 * invents components or behaviours outside what a template declares.
 */
import { electricFieldExample } from "@/modules/templates/electric-field/example";
import { listTemplates } from "@/modules/templates/registry";
import { simplePendulumExample } from "@/modules/templates/simple-pendulum/example";
import { twoStrokeEngineExample } from "@/modules/templates/two-stroke-engine/example";
import type { TemplateDefinition } from "@/modules/templates/types";

/** A hand-authored, schema-valid example spec per template, used as a few-shot. */
const EXAMPLES: Record<string, unknown> = {
  [twoStrokeEngineExample.template.id]: twoStrokeEngineExample,
  [electricFieldExample.template.id]: electricFieldExample,
  [simplePendulumExample.template.id]: simplePendulumExample,
};

export function exampleForTemplate(templateId: string): unknown {
  return EXAMPLES[templateId];
}

/** Compact catalogue the match step ranks against. */
export function templateCatalog() {
  return listTemplates().map((t) => ({
    id: t.id,
    version: t.version,
    subject: t.subject,
    name: t.name,
    concepts: t.concepts,
    renderers: t.renderers,
    components: Object.entries(t.components).map(([type, c]) => ({ type, name: c.name })),
    behaviors: Object.keys(t.behaviors),
  }));
}

/** Detailed configuration surface for the generate step. */
export function templateContext(t: TemplateDefinition) {
  return {
    id: t.id,
    version: t.version,
    subject: t.subject,
    concepts: t.concepts,
    renderers: t.renderers,
    components: Object.entries(t.components).map(([type, c]) => ({
      type,
      name: c.name,
      anchors: c.anchors ?? [],
      min: c.min,
      max: c.max,
    })),
    behaviors: Object.entries(t.behaviors).map(([type, b]) => ({ type, targetTypes: b?.targetTypes })),
  };
}
