import { electricFieldTemplate } from "./electric-field/template";
import { simplePendulumTemplate } from "./simple-pendulum/template";
import { twoStrokeEngineTemplate } from "./two-stroke-engine/template";
import type { TemplateDefinition } from "./types";

/** Registry of available templates (TP-01). Keyed by `${id}@${version}`. */
const TEMPLATES: readonly TemplateDefinition[] = [
  twoStrokeEngineTemplate,
  electricFieldTemplate,
  simplePendulumTemplate,
];

const byKey = new Map(TEMPLATES.map((t) => [`${t.id}@${t.version}`, t]));

export function getTemplate(id: string, version: string): TemplateDefinition | undefined {
  return byKey.get(`${id}@${version}`);
}

export function listTemplates(): readonly TemplateDefinition[] {
  return TEMPLATES;
}
