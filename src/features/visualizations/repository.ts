/**
 * Visualization data access (server only).
 *
 * Generated visualizations are read from PostgreSQL; the three hand-authored
 * examples remain available by ID so the static demo routes keep working.
 * Every specification is validated before it leaves this module, so nothing
 * unvalidated reaches a renderer (PRD §11.8, RE-11).
 */
import { electricFieldExample } from "@/modules/templates/electric-field/example";
import { electricFieldLimitsExample } from "@/modules/templates/electric-field/example-limits";
import { simplePendulumExample } from "@/modules/templates/simple-pendulum/example";
import { twoStrokeEngineExample } from "@/modules/templates/two-stroke-engine/example";
import type { ValidationIssue } from "@/modules/templates/types";
import type { VisualizationSpec } from "@/modules/visualization/specification/schema";
import { validateSpecification } from "@/modules/visualization/validation/validate";
import { ensureFreshSnapshot, mergedValidationRegistries, moduleImplKey } from "@/server/registry/loader";
import { getVisualizationRow } from "@/server/repositories/visualizations";

const EXAMPLES: Record<string, unknown> = {
  [twoStrokeEngineExample.id]: twoStrokeEngineExample,
  [electricFieldExample.id]: electricFieldExample,
  [simplePendulumExample.id]: simplePendulumExample,
  [electricFieldLimitsExample.id]: electricFieldLimitsExample,
};

// Examples are static: validate each once per process, not on every request.
const exampleCache = new Map<string, LoadedVisualization>();

export type LoadedVisualization =
  | { status: "ok"; spec: VisualizationSpec; templateVersion: string; moduleImplKeys?: Record<string, string> }
  | { status: "unsupported_version" }
  | { status: "invalid"; issues: ValidationIssue[] };

/** The example IDs, prerendered at build time (PRD §6.3). Generated IDs render on demand. */
export function listVisualizationIds(): string[] {
  return Object.keys(EXAMPLES);
}

export async function getVisualization(id: string): Promise<LoadedVisualization | null> {
  const cached = exampleCache.get(id);
  if (cached) return cached;
  const example = EXAMPLES[id];
  if (example) {
    // Examples use built-in templates/modules only: validate once and cache.
    const loaded = load(id, example);
    exampleCache.set(id, loaded);
    return loaded;
  }
  const raw = (await getVisualizationRow(id))?.spec;
  if (!raw) return null;
  // A stored spec may reference a published registry module: validate with the
  // merged registry so it renders (cloud registry).
  await ensureFreshSnapshot();
  return load(id, raw, mergedValidationRegistries());
}

function load(id: string, raw: unknown, registries?: Parameters<typeof validateSpecification>[1]): LoadedVisualization {
  const result = validateSpecification(raw, registries);
  if (result.ok) {
    // A stored DB spec may use a published module the client registry lacks;
    // resolve its bundled impl key here so the renderer can find the factory.
    let moduleImplKeys: Record<string, string> | undefined;
    if (registries) {
      moduleImplKeys = {};
      for (const m of result.spec.modules) {
        const key = moduleImplKey(m.module.id, m.module.version, result.spec.renderer);
        if (key) moduleImplKeys[`${m.module.id}@${m.module.version}`] = key;
      }
    }
    return { status: "ok", spec: result.spec, templateVersion: result.template.version, moduleImplKeys };
  }
  if (result.issues.some((i) => i.code === "version")) return { status: "unsupported_version" };
  // Logged for investigation; never shown to the user (RE-11).
  console.error(`Visualization ${id} failed validation`, result.issues);
  return { status: "invalid", issues: result.issues };
}
