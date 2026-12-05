/**
 * Turns the trusted registries into context the AI reasons over (PRD §7.4,
 * §11.6, §21.7). Generated from the registries, never written by hand.
 *
 * Everything here is computed once per process and serialised with a stable
 * key order, so the strings are byte-identical across requests. They go in
 * the cacheable prompt prefix: repeated requests read them from the provider's
 * prompt cache instead of re-processing them.
 */
import { z } from "zod";
import { isCompatible } from "@/modules/composition/plan";
import { CAPABILITIES } from "@/modules/capabilities/vocabulary";
import { electricFieldExample } from "@/modules/templates/electric-field/example";
import { listTemplates } from "@/modules/templates/registry";
import { simplePendulumExample } from "@/modules/templates/simple-pendulum/example";
import { twoStrokeEngineExample } from "@/modules/templates/two-stroke-engine/example";
import { templateCapabilities, type TemplateDefinition } from "@/modules/templates/types";
import { listModules } from "@/modules/viz-modules/registry";

/** A hand-authored, schema-valid example spec per template, used as a few-shot. */
const EXAMPLES: Record<string, unknown> = {
  [twoStrokeEngineExample.template.id]: twoStrokeEngineExample,
  [electricFieldExample.template.id]: electricFieldExample,
  [simplePendulumExample.template.id]: simplePendulumExample,
};

/** Capabilities a template can gain from compatible modules, per renderer. */
function attachable(t: TemplateDefinition) {
  const out: Record<string, string[]> = {};
  for (const r of t.renderers) {
    out[r] = [...new Set(listModules().filter((m) => isCompatible(m, t, r)).flatMap((m) => m.provides))];
  }
  return out;
}

/**
 * The planning context: capability vocabulary and template catalogue with
 * what each template provides itself and what modules can add. Identical for
 * every request, so it is the cached prefix of the understand step.
 */
export const PLANNING_CONTEXT: string = JSON.stringify({
  capability_vocabulary: Object.entries(CAPABILITIES).map(([id, c]) => ({ id, name: c.name, description: c.description })),
  templates: listTemplates().map((t) => ({
    id: t.id,
    name: t.name,
    subject: t.subject,
    concepts: t.concepts,
    renderers: t.renderers,
    built_in_capabilities: templateCapabilities(t),
    capabilities_from_modules: attachable(t),
  })),
});

/** Configuration surface for the generate step (one per template, cached). */
const templateContexts = new Map<string, string>();
export function templateContext(t: TemplateDefinition): string {
  const key = `${t.id}@${t.version}`;
  let ctx = templateContexts.get(key);
  if (!ctx) {
    ctx = JSON.stringify({
      id: t.id,
      version: t.version,
      subject: t.subject,
      concepts: t.concepts,
      renderers: t.renderers,
      components: Object.entries(t.components).map(([type, c]) => ({
        type,
        name: c.name,
        // Generated from the template's Zod schema, so required properties
        // and ranges are explicit (missing ones would cost a correction call).
        properties: propertySchema(c.properties),
        anchors: c.anchors ?? [],
        min: c.min,
        max: c.max,
      })),
      behaviors: Object.entries(t.behaviors).map(([type, b]) => ({ type, targetTypes: b?.targetTypes })),
    });
    templateContexts.set(key, ctx);
  }
  return ctx;
}

/** Compact JSON Schema for a component's properties. */
function propertySchema(schema: z.ZodType): unknown {
  const { $schema: _drop, ...rest } = z.toJSONSchema(schema, { io: "input" }) as Record<string, unknown>;
  void _drop;
  return rest;
}

const exampleStrings = new Map<string, string>();
export function exampleForTemplate(templateId: string): string {
  let s = exampleStrings.get(templateId);
  if (!s) {
    s = JSON.stringify(EXAMPLES[templateId] ?? null);
    exampleStrings.set(templateId, s);
  }
  return s;
}
