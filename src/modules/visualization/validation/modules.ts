/**
 * Module, binding, dependency, coverage and fidelity checks (PRD §7.5,
 * VA-08..VA-13). Runs after the structural checks in `validate.ts`.
 */
import type { z } from "zod";
import { getInterface } from "@/modules/capabilities/interfaces";
import type { CapabilityId } from "@/modules/capabilities/vocabulary";
import { templateCapabilities, type TemplateDefinition, type ValidationIssue } from "@/modules/templates/types";
import { fidelityRank, lowestFidelity } from "@/modules/viz-modules/fidelity";
import type { ModuleLookup } from "@/modules/viz-modules/registry";
import { majorOf, type ModuleManifest } from "@/modules/viz-modules/types";
import type { ModuleInstance, VisualizationSpec, VisualObject } from "../specification/schema";

const fromZod = (error: z.ZodError, prefix: string, code: ValidationIssue["code"]): ValidationIssue[] =>
  error.issues.map((i) => ({ path: [prefix, ...i.path.map(String)].join("."), message: i.message, code }));

export type ResolvedInstance = {
  instance: ModuleInstance;
  manifest: ModuleManifest;
  index: number;
  config: Record<string, unknown>;
  bound: Record<string, VisualObject | VisualObject[] | undefined>;
};

/**
 * Validates every module instance. Returns the resolved instances (with
 * configuration defaults applied) and appends any issues.
 */
export function checkModules(
  spec: VisualizationSpec,
  template: TemplateDefinition,
  lookup: ModuleLookup,
  issues: ValidationIssue[],
): ResolvedInstance[] {
  const objects = new Map(spec.objects.map((o) => [o.id, o]));
  const templateIfaces = new Map((template.interfaces ?? []).map((r) => [r.id, r.version]));
  const resolved: ResolvedInstance[] = [];

  spec.modules.forEach((instance, i) => {
    const path = `modules.${i}`;
    const manifest = lookup.getModule(instance.module.id, instance.module.version);
    // VA-08: the exact version must be registered.
    if (!manifest) {
      issues.push({ path: `${path}.module`, code: "module", message: `Unknown module ${instance.module.id}@${instance.module.version}.` });
      return;
    }

    // VA-09: renderer and template compatibility.
    if (!manifest.renderers.includes(spec.renderer) || !manifest.implementation[spec.renderer]) {
      issues.push({ path: `${path}.module`, code: "module", message: `${manifest.name} has no ${spec.renderer} implementation.` });
    }
    const allowListed = manifest.compatible_templates?.includes(template.id) ?? false;
    for (const ref of manifest.requires_interfaces) {
      if (templateIfaces.get(ref.id) !== ref.version && !allowListed) {
        issues.push({
          path: `${path}.module`,
          code: "module",
          message: `${manifest.name} needs the ${ref.id}@${ref.version} interface, which template ${template.id}@${template.version} does not implement.`,
        });
      }
    }

    // VA-12: configuration against the module's own schema.
    const parsed = manifest.config_schema.safeParse(instance.config);
    if (!parsed.success) issues.push(...fromZod(parsed.error, `${path}.config`, "range"));
    const config = (parsed.success ? parsed.data : instance.config) as Record<string, unknown>;

    // VA-11: every required role bound to existing objects of allowed types.
    const bound: ResolvedInstance["bound"] = {};
    for (const [role, b] of Object.entries(manifest.bindings)) {
      const ref = manifest.requires_interfaces.find((r) => r.id === b.interface)!;
      const def = getInterface(ref)!.roles[role];
      const value = instance.bindings[role];
      if (value === undefined) {
        if (!def.optional) {
          issues.push({
            path: `${path}.bindings.${role}`,
            code: "binding",
            message: `${manifest.name} needs "${role}" bound to a ${def.types.join(" or ")} object. Add one to the scene.`,
          });
        }
        continue;
      }
      if (Array.isArray(value) !== !!def.many) {
        issues.push({ path: `${path}.bindings.${role}`, code: "binding", message: def.many ? `"${role}" takes a list of objects.` : `"${role}" takes one object.` });
        continue;
      }
      const list = (Array.isArray(value) ? value : [value]).map((id) => {
        const o = objects.get(id);
        if (!o) issues.push({ path: `${path}.bindings.${role}`, code: "binding", message: `Unknown object "${id}".` });
        else if (!def.types.includes(o.type)) {
          issues.push({ path: `${path}.bindings.${role}`, code: "binding", message: `"${role}" must be a ${def.types.join(" or ")}, not a ${o.type}.` });
        }
        return o;
      });
      bound[role] = def.many ? (list.filter(Boolean) as VisualObject[]) : list[0];
    }
    for (const role of Object.keys(instance.bindings)) {
      if (!manifest.bindings[role]) issues.push({ path: `${path}.bindings.${role}`, code: "binding", message: `${manifest.name} has no "${role}" role.` });
    }

    resolved.push({ instance, manifest, index: i, config, bound });
  });

  checkComposition(template, resolved, issues);
  return resolved;
}

/** VA-10: dependencies, duplicates, signals and required capabilities. */
function checkComposition(
  template: TemplateDefinition,
  resolved: readonly ResolvedInstance[],
  issues: ValidationIssue[],
) {
  const byModule = new Map<string, ResolvedInstance>();
  for (const r of resolved) {
    if (byModule.has(r.manifest.id)) {
      issues.push({ path: `modules.${r.index}`, code: "dependency", message: `${r.manifest.name} is included more than once.` });
    }
    byModule.set(r.manifest.id, r);
  }

  const providers = new Map<CapabilityId, string>();
  for (const r of resolved) {
    for (const c of r.manifest.provides) {
      const other = providers.get(c);
      if (other && other !== r.instance.id) {
        issues.push({ path: `modules.${r.index}`, code: "dependency", message: `Two modules provide "${c}" ("${other}" and "${r.instance.id}").` });
      }
      providers.set(c, r.instance.id);
    }
  }

  for (const r of resolved) {
    for (const dep of r.manifest.dependencies) {
      const found = byModule.get(dep.id);
      if (!found || majorOf(found.manifest.version) !== dep.major) {
        issues.push({ path: `modules.${r.index}`, code: "dependency", message: `${r.manifest.name} needs ${dep.id}@${dep.major}.x, which is not included.` });
      }
    }
  }
  if (hasCycle(resolved)) issues.push({ path: "modules", code: "dependency", message: "Module dependencies form a cycle." });

  const signals = new Set<string>(["cycle_phase"]);
  for (const r of resolved) r.manifest.signals.provides.forEach((s) => signals.add(s));
  for (const r of resolved) {
    for (const s of r.manifest.signals.reads) {
      if (!signals.has(s)) issues.push({ path: `modules.${r.index}`, code: "dependency", message: `${r.manifest.name} reads "${s}", which nothing provides.` });
    }
  }

  for (const c of template.capabilities.requires ?? []) {
    if (!providers.has(c)) {
      issues.push({ path: "modules", code: "dependency", message: `Template ${template.id}@${template.version} needs a module providing "${c}".` });
    }
  }
}

function hasCycle(resolved: readonly ResolvedInstance[]): boolean {
  const deps = new Map(resolved.map((r) => [r.manifest.id, r.manifest.dependencies.map((d) => d.id)]));
  const state = new Map<string, 1 | 2>();
  const visit = (id: string): boolean => {
    if (state.get(id) === 1) return true;
    if (state.get(id) === 2) return false;
    state.set(id, 1);
    if ((deps.get(id) ?? []).some(visit)) return true;
    state.set(id, 2);
    return false;
  };
  return [...deps.keys()].some(visit);
}

/** Module-specific rules; only run when everything else passed. */
export function moduleRules(spec: VisualizationSpec, resolved: readonly ResolvedInstance[]): ValidationIssue[] {
  return resolved.flatMap((r) => r.manifest.rules?.({ config: r.config, bound: r.bound, spec, path: `modules.${r.index}` }) ?? []);
}

/** VA-13: every claim of coverage is backed by what the spec really composes. */
export function checkCoverage(
  spec: VisualizationSpec,
  template: TemplateDefinition,
  resolved: readonly ResolvedInstance[],
  issues: ValidationIssue[],
) {
  const instances = new Map(resolved.map((r) => [r.instance.id, r.manifest]));
  const fromTemplate = new Set(templateCapabilities(template));
  spec.request_coverage.forEach((c, i) => {
    const path = `request_coverage.${i}`;
    if (c.status !== "provided" && !c.explanation) {
      issues.push({ path: `${path}.explanation`, code: "coverage", message: `A ${c.status} request needs a student-facing explanation.` });
    }
    if (c.status === "unsupported") return;
    if (!c.capabilities.length || !c.provided_by.length) {
      issues.push({ path, code: "coverage", message: `A ${c.status} request must name its capabilities and what provides them.` });
      return;
    }
    const offered = new Set<CapabilityId>();
    for (const by of c.provided_by) {
      if (by === template.id) templateCapabilities(template).forEach((x) => offered.add(x));
      else if (instances.has(by)) instances.get(by)!.provides.forEach((x) => offered.add(x));
      else issues.push({ path: `${path}.provided_by`, code: "coverage", message: `"${by}" is neither the template nor a module instance.` });
    }
    const missing = c.capabilities.filter((x) => !offered.has(x));
    // A provided request must be fully backed; a partial one at least in part.
    if (c.status === "provided" ? missing.length > 0 : missing.length === c.capabilities.length) {
      issues.push({
        path: `${path}.capabilities`,
        code: "coverage",
        message: `Claims ${missing.map((m) => `"${m}"`).join(", ")}, which ${fromTemplate.size ? "neither the template nor its modules provide" : "nothing provides"}.`,
      });
    }
  });
}

/** PRD §21.8: never claim more than the template and modules deliver. */
export function checkFidelity(
  spec: VisualizationSpec,
  template: TemplateDefinition,
  resolved: readonly ResolvedInstance[],
  issues: ValidationIssue[],
) {
  const level = spec.metadata.fidelity.level;
  if (level === "physics_based") {
    issues.push({ path: "metadata.fidelity.level", code: "rule", message: "No physics-based visualization is available in the prototype." });
    return;
  }
  const actual = lowestFidelity([template.fidelity, ...resolved.map((r) => r.manifest.fidelity)]);
  if (fidelityRank(level) > fidelityRank(actual)) {
    issues.push({ path: "metadata.fidelity.level", code: "rule", message: `Claims "${level}" fidelity, but the visualization is "${actual}".` });
  }
}
