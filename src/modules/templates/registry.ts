import { electricFieldTemplate } from "./electric-field/template";
import { simplePendulumTemplate } from "./simple-pendulum/template";
import { twoStrokeEngineTemplate } from "./two-stroke-engine/template";
import { twoStrokeEngineTemplateV1_1 } from "./two-stroke-engine/template.v1_1";
import type { TemplateDefinition } from "./types";

/**
 * Registry of available templates (TP-01). Every published version stays
 * here while a stored specification may pin it (PRD §21.6); deprecated
 * versions validate and render but are never offered for new generations.
 */
const TEMPLATES: readonly TemplateDefinition[] = [
  twoStrokeEngineTemplate,
  twoStrokeEngineTemplateV1_1,
  electricFieldTemplate,
  simplePendulumTemplate,
];

const byKey = new Map(TEMPLATES.map((t) => [`${t.id}@${t.version}`, t]));

const minor = (v: string) => Number(v.split(".")[1]);
const latest = new Map<string, TemplateDefinition>();
for (const t of TEMPLATES) {
  if (t.deprecated) continue;
  const prev = latest.get(t.id);
  if (!prev || minor(t.version) > minor(prev.version)) latest.set(t.id, t);
}
const CURRENT = [...latest.values()];

export function getTemplate(id: string, version: string): TemplateDefinition | undefined {
  return byKey.get(`${id}@${version}`);
}

/** The latest, non-deprecated version of each template: what new generations use. */
export function listTemplates(): readonly TemplateDefinition[] {
  return CURRENT;
}

export function latestTemplate(id: string): TemplateDefinition | undefined {
  return latest.get(id);
}
