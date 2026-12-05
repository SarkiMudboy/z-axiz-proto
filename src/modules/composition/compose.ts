/**
 * Module composition (PRD §21.5, steps 5–6). Deterministic application code.
 *
 * Applied to a generated specification after the AI writes the scene. The AI
 * never writes module entries, bindings or coverage: the server derives them
 * here, which keeps the model's output shorter and removes a whole class of
 * validation failures (and the correction calls they would cost).
 *
 * The result is still validated; nothing here bypasses the validator.
 */
import { getInterface } from "@/modules/capabilities/interfaces";
import type { TemplateDefinition } from "@/modules/templates/types";
import { FIDELITY_COPY, lowestFidelity } from "@/modules/viz-modules/fidelity";
import type { ModuleLookup } from "@/modules/viz-modules/registry";
import type { ModuleManifest } from "@/modules/viz-modules/types";
import type { CapabilityPlan } from "./plan";

type Dict = Record<string, unknown>;
type ObjectLike = { id: string; type: string };

const isDict = (v: unknown): v is Dict => !!v && typeof v === "object" && !Array.isArray(v);

/**
 * Binds each role to the only object of an allowed type. Ambiguous or
 * missing roles stay unbound, so the validator reports them precisely.
 */
export function autoBind(manifest: ModuleManifest, objects: readonly ObjectLike[]): Record<string, string | string[]> {
  const bindings: Record<string, string | string[]> = {};
  for (const [role, b] of Object.entries(manifest.bindings)) {
    const ref = manifest.requires_interfaces.find((r) => r.id === b.interface);
    const def = ref && getInterface(ref)?.roles[role];
    if (!def) continue;
    const candidates = objects.filter((o) => def.types.includes(o.type)).map((o) => o.id);
    if (def.many) {
      if (candidates.length) bindings[role] = candidates;
    } else if (candidates.length === 1) {
      bindings[role] = candidates[0];
    }
  }
  return bindings;
}

const mergeText = (existing: unknown, extra: readonly string[], max: number): string[] => {
  const list = Array.isArray(existing) ? existing.filter((x): x is string => typeof x === "string") : [];
  for (const t of extra) if (!list.includes(t)) list.push(t);
  return list.slice(0, max);
};

/** Fills `modules`, `request_coverage`, module assumptions and fidelity from the plan. */
export function applyComposition(spec: Dict, plan: CapabilityPlan, template: TemplateDefinition, lookup: ModuleLookup): Dict {
  const objects = (Array.isArray(spec.objects) ? spec.objects : []).filter(
    (o): o is ObjectLike => isDict(o) && typeof o.id === "string" && typeof o.type === "string",
  );
  const objectIds = new Set(objects.map((o) => o.id));
  // The model may suggest config for the planned instances; nothing else.
  const suggested = new Map(
    (Array.isArray(spec.modules) ? spec.modules : []).filter(isDict).map((m) => [String(m.id), isDict(m.config) ? m.config : {}]),
  );

  const manifests: ModuleManifest[] = [];
  const renamed = new Map<string, string>();
  spec.modules = plan.modules.map((p) => {
    const manifest = lookup.getModule(p.id, p.version)!;
    manifests.push(manifest);
    const instanceId = objectIds.has(p.instanceId) ? `${p.instanceId}-module` : p.instanceId;
    if (instanceId !== p.instanceId) renamed.set(p.instanceId, instanceId);
    const parsed = manifest.config_schema.safeParse(suggested.get(p.instanceId) ?? {});
    return {
      id: instanceId,
      module: { id: p.id, version: p.version },
      // Invalid suggestions fall back to the module's defaults.
      config: parsed.success ? parsed.data : manifest.config_schema.parse({}),
      bindings: autoBind(manifest, objects),
    };
  });
  const instanceIds = new Set((spec.modules as Dict[]).map((m) => String(m.id)));

  // Animations may only drive behaviours or module instances that exist.
  const behaviorIds = new Set(
    (Array.isArray(spec.behaviors) ? spec.behaviors : []).filter(isDict).map((b) => String(b.id)),
  );
  if (Array.isArray(spec.animations)) {
    for (const a of spec.animations.filter(isDict)) {
      const ids = (Array.isArray(a.behavior_ids) ? a.behavior_ids : []).filter(
        (id): id is string => typeof id === "string" && (behaviorIds.has(id) || instanceIds.has(id)),
      );
      a.behavior_ids = ids.length ? ids : [...instanceIds];
    }
  }

  spec.request_coverage = plan.coverage.map((c) => ({ ...c, provided_by: c.provided_by.map((x) => renamed.get(x) ?? x) }));
  spec.assumptions = mergeText(spec.assumptions, manifests.flatMap((m) => m.assumptions), 8);
  spec.limitations = mergeText(spec.limitations, manifests.flatMap((m) => m.limitations), 8);

  const level = lowestFidelity([template.fidelity, ...manifests.map((m) => m.fidelity)]);
  const metadata = isDict(spec.metadata) ? spec.metadata : {};
  metadata.fidelity = { level, badge: FIDELITY_COPY[level].badge };
  spec.metadata = metadata;
  return spec;
}
