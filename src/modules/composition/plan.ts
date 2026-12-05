/**
 * Capability planning (PRD §21.7 steps 5–7). Deterministic application code:
 * no AI call, so it adds no model latency.
 *
 * Given the template the AI chose and the requested features it mapped onto
 * the capability vocabulary, this decides, per feature, whether the template
 * provides it, a compatible registered module provides it, or nothing does.
 * It then resolves module dependencies. The AI never picks module versions or
 * resolves dependencies.
 */
import { capabilityName, type CapabilityId } from "@/modules/capabilities/vocabulary";
import { templateCapabilities, type TemplateDefinition } from "@/modules/templates/types";
import type { ModuleLookup } from "@/modules/viz-modules/registry";
import type { ModuleManifest } from "@/modules/viz-modules/types";
import type { RequestCoverage } from "@/modules/visualization/specification/schema";

export type RequestedFeature = {
  /** Short plain-language description, e.g. "gas flow". */
  request: string;
  essential: boolean;
  /** Capability IDs from the vocabulary; empty when none fits. */
  capabilities: readonly CapabilityId[];
};

export type PlannedModule = { instanceId: string; id: string; version: string };

export type CapabilityPlan = {
  template: { id: string; version: string };
  renderer: "2d" | "3d";
  modules: PlannedModule[];
  coverage: RequestCoverage[];
  /** Essential requests nothing can provide. Non-empty means: do not generate. */
  unsupportedEssential: RequestCoverage[];
};

/** True when the module can attach to this template and renderer. */
export function isCompatible(m: ModuleManifest, template: TemplateDefinition, renderer: "2d" | "3d"): boolean {
  if (!m.renderers.includes(renderer) || !m.implementation[renderer]) return false;
  if (m.compatible_templates?.includes(template.id)) return true;
  const ifaces = template.interfaces ?? [];
  return m.requires_interfaces.every((r) => ifaces.some((t) => t.id === r.id && t.version === r.version));
}

/**
 * The module plus everything it depends on, or null when a dependency is
 * missing, incompatible or cyclic.
 */
function withDependencies(
  m: ModuleManifest,
  template: TemplateDefinition,
  renderer: "2d" | "3d",
  lookup: ModuleLookup,
  path: readonly string[] = [],
): ModuleManifest[] | null {
  if (path.includes(m.id) || !isCompatible(m, template, renderer)) return null;
  const out = [m];
  for (const dep of m.dependencies) {
    const d = lookup.latestModule(dep.id, dep.major);
    const sub = d && withDependencies(d, template, renderer, lookup, [...path, m.id]);
    if (!sub) return null;
    out.push(...sub);
  }
  return out;
}

/** "Fuel flow and injection and combustion": first name as is, later ones lowercased. */
const joinNames = (ids: readonly CapabilityId[]) =>
  ids.map((id, i) => (i === 0 ? capabilityName(id) : capabilityName(id).toLowerCase())).join(", ").replace(/, ([^,]*)$/, " and $1");

const sentence = (s: string) => {
  const t = s.trim().replace(/[.!?]+$/, "");
  return t.charAt(0).toUpperCase() + t.slice(1);
};

export function planCapabilities(
  template: TemplateDefinition,
  renderer: "2d" | "3d",
  features: readonly RequestedFeature[],
  lookup: ModuleLookup,
): CapabilityPlan {
  const own = new Set(templateCapabilities(template));
  const selected = new Map<string, ModuleManifest>();

  /** The first compatible, resolvable module for a capability (registry order). */
  const providerFor = (c: CapabilityId): ModuleManifest | undefined => {
    for (const m of lookup.modulesProviding(c)) {
      const chain = withDependencies(m, template, renderer, lookup);
      if (chain) {
        chain.forEach((x) => selected.set(x.id, x));
        return m;
      }
    }
    return undefined;
  };

  // Capabilities the template cannot work without.
  for (const c of template.capabilities.requires ?? []) providerFor(c);

  const coverage: RequestCoverage[] = features.map((f) => {
    const providedBy = new Set<string>();
    const missing: CapabilityId[] = [];
    for (const c of f.capabilities) {
      if (own.has(c)) providedBy.add(template.id);
      else {
        const m = [...selected.values()].find((x) => x.provides.includes(c)) ?? providerFor(c);
        if (m) providedBy.add(m.default_instance_id);
        else missing.push(c);
      }
    }
    const base = { request: f.request, essential: f.essential, capabilities: [...f.capabilities], provided_by: [...providedBy] };
    if (!f.capabilities.length || missing.length === f.capabilities.length) {
      const what = missing.length ? joinNames(missing) : sentence(f.request);
      return { ...base, status: "unsupported", provided_by: [], explanation: `${what} can't be shown in this visualization yet.` };
    }
    if (missing.length) {
      return {
        ...base,
        status: "partial",
        explanation: `${joinNames(missing)} ${missing.length > 1 ? "aren't" : "isn't"} available here yet.`,
      };
    }
    return { ...base, status: "provided" };
  });

  return {
    template: { id: template.id, version: template.version },
    renderer,
    modules: [...selected.values()].map((m) => ({ instanceId: m.default_instance_id, id: m.id, version: m.version })),
    coverage,
    unsupportedEssential: coverage.filter((c) => c.essential && c.status === "unsupported"),
  };
}
