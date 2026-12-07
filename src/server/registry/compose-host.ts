/**
 * Composes a draft module into a representative host scene and validates the
 * result (cloud-registry design). Shared by the publish gate (which wants the
 * validation issues) and the studio live preview (which wants the renderable
 * spec). Pure: the transient lookup is built from the built-in registry, so
 * there is no database or environment dependency.
 */
import { applyComposition } from "@/modules/composition/compose";
import { isCompatible, planCapabilities } from "@/modules/composition/plan";
import { getTemplate } from "@/modules/templates/registry";
import type { TemplateDefinition } from "@/modules/templates/types";
import { twoStrokeEngineExample } from "@/modules/templates/two-stroke-engine/example";
import { moduleRegistry, type ModuleLookup } from "@/modules/viz-modules/registry";
import { majorOf, type ModuleManifest } from "@/modules/viz-modules/types";
import type { VisualizationSpec } from "@/modules/visualization/specification/schema";
import { validateSpecification } from "@/modules/visualization/validation/validate";

/** Built-in templates with an example spec a draft module can be test-composed into. */
const HOSTS: { template: TemplateDefinition; example: unknown }[] = (() => {
  const engine = getTemplate("two-stroke-engine", "1.1");
  return engine ? [{ template: engine, example: twoStrokeEngineExample }] : [];
})();

/** Built-in registry ⊕ the draft module (the draft takes precedence for its own ids/caps). */
export function transientLookup(draft: ModuleManifest): ModuleLookup {
  return {
    getModule: (id, v) => (id === draft.id && v === draft.version ? draft : moduleRegistry.getModule(id, v)),
    latestModule: (id, major) => (id === draft.id && major === majorOf(draft.version) ? draft : moduleRegistry.latestModule(id, major)),
    modulesProviding: (cap) => {
      const base = moduleRegistry.modulesProviding(cap).filter((m) => m.id !== draft.id);
      return draft.provides.includes(cap) ? [draft, ...base] : base;
    },
  };
}

export type ComposeHostResult =
  | { status: "ok"; spec: VisualizationSpec; templateVersion: string }
  | { status: "invalid"; issues: { path: string; message: string }[] }
  | { status: "no-host" };

/** Composes the draft into the first compatible host and validates it. */
export function composeIntoHost(draft: ModuleManifest): ComposeHostResult {
  for (const host of HOSTS) {
    const renderer = draft.renderers.find((r) => host.template.renderers.includes(r));
    if (!renderer || !isCompatible(draft, host.template, renderer)) continue;
    const lookup = transientLookup(draft);
    const spec = structuredClone(host.example) as Record<string, unknown>;
    delete spec.modules;
    delete spec.request_coverage;
    // Neutralise any example-specific module animation references before composition.
    spec.animations = [{ id: "cycle", behavior_ids: ["placeholder"], duration: { kind: "fixed", seconds: 4 } }];
    const plan = planCapabilities(host.template, renderer, [{ request: "draft", essential: true, capabilities: [draft.provides[0]] }], lookup);
    const composed = applyComposition(spec, plan, host.template, lookup);
    const result = validateSpecification(composed, { getTemplate, modules: lookup });
    return result.ok
      ? { status: "ok", spec: result.spec, templateVersion: host.template.version }
      : { status: "invalid", issues: result.issues.map((i) => ({ path: i.path, message: i.message })) };
  }
  return { status: "no-host" };
}
