/**
 * Visualization data access (server only).
 *
 * Until the generation backend exists (implementation step 3), this serves
 * the hand-authored examples. Every specification is validated before it
 * leaves this module, so nothing unvalidated reaches a renderer.
 */
import { electricFieldExample } from "@/modules/templates/electric-field/example";
import { simplePendulumExample } from "@/modules/templates/simple-pendulum/example";
import { twoStrokeEngineExample } from "@/modules/templates/two-stroke-engine/example";
import type { ValidationIssue } from "@/modules/templates/types";
import type { VisualizationSpec } from "@/modules/visualization/specification/schema";
import { validateSpecification } from "@/modules/visualization/validation/validate";

const EXAMPLES: Record<string, unknown> = {
  [twoStrokeEngineExample.id]: twoStrokeEngineExample,
  [electricFieldExample.id]: electricFieldExample,
  [simplePendulumExample.id]: simplePendulumExample,
};

export type LoadedVisualization =
  | { status: "ok"; spec: VisualizationSpec; templateVersion: string }
  | { status: "unsupported_version" }
  | { status: "invalid"; issues: ValidationIssue[] };

export function listVisualizationIds(): string[] {
  return Object.keys(EXAMPLES);
}

export async function getVisualization(id: string): Promise<LoadedVisualization | null> {
  const raw = EXAMPLES[id];
  if (!raw) return null;
  const result = validateSpecification(raw);
  if (result.ok) return { status: "ok", spec: result.spec, templateVersion: result.template.version };
  if (result.issues.some((i) => i.code === "version")) return { status: "unsupported_version" };
  // Logged for investigation; never shown to the user (RE-11).
  console.error(`Visualization ${id} failed validation`, result.issues);
  return { status: "invalid", issues: result.issues };
}
