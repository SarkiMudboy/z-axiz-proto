/**
 * Validates a Visualization Specification before it is stored or rendered
 * (PRD §7.5, VA-01 to VA-13). Never pass an unvalidated spec to a renderer.
 *
 * Order: version → schema → template → unique IDs → references → component
 * properties and parameter ranges → modules, bindings, dependencies,
 * coverage and fidelity → template and module rules. Later stages only run
 * if earlier ones pass, so issues stay meaningful.
 *
 * The returned spec has each module's configuration defaults applied, so
 * renderers read complete, typed configuration.
 */
import type { z } from "zod";
import { getTemplate } from "@/modules/templates/registry";
import { moduleRegistry, type ModuleLookup } from "@/modules/viz-modules/registry";
import { checkCoverage, checkFidelity, checkModules, moduleRules } from "./modules";
import type { TemplateDefinition, ValidationIssue } from "@/modules/templates/types";
import {
  Behavior,
  SUPPORTED_MAJOR_VERSIONS,
  VisualizationSpec,
  type VisualizationSpec as Spec,
} from "../specification/schema";

export type ValidationResult =
  | { ok: true; spec: Spec; template: TemplateDefinition }
  | { ok: false; issues: ValidationIssue[] };

const fromZod = (error: z.ZodError, prefix = ""): ValidationIssue[] =>
  error.issues.map((i) => ({
    path: [prefix, ...i.path.map(String)].filter(Boolean).join("."),
    message: i.message,
    code: "schema",
  }));

/** Registries the validator reads. Tests inject fixtures; the app uses the defaults. */
export type ValidationRegistries = {
  getTemplate: (id: string, version: string) => TemplateDefinition | undefined;
  modules: ModuleLookup;
};

const DEFAULT_REGISTRIES: ValidationRegistries = { getTemplate, modules: moduleRegistry };

export function validateSpecification(input: unknown, registries: ValidationRegistries = DEFAULT_REGISTRIES): ValidationResult {
  // 1. Version (PRD §10.5): reject unsupported versions gracefully.
  const version = (input as { schema_version?: unknown } | null)?.schema_version;
  if (typeof version === "string") {
    const major = Number(version.split(".")[0]);
    if (!(SUPPORTED_MAJOR_VERSIONS as readonly number[]).includes(major)) {
      return {
        ok: false,
        issues: [{ path: "schema_version", code: "version", message: `Unsupported specification version ${version}.` }],
      };
    }
  }

  // 2. Schema (VA-01).
  const parsed = VisualizationSpec.safeParse(input);
  if (!parsed.success) return { ok: false, issues: fromZod(parsed.error) };
  const spec = parsed.data;

  // 3. Template (TP-02, TP-03).
  const template = registries.getTemplate(spec.template.id, spec.template.version);
  if (!template) {
    return {
      ok: false,
      issues: [{ path: "template", code: "template", message: `Unknown template ${spec.template.id}@${spec.template.version}.` }],
    };
  }
  const issues: ValidationIssue[] = [];
  if (!template.renderers.includes(spec.renderer)) {
    issues.push({ path: "renderer", code: "template", message: `Template ${template.id} does not support the ${spec.renderer} renderer.` });
  }
  if (!template.concepts.includes(spec.concept_id)) {
    issues.push({ path: "concept_id", code: "template", message: `Template ${template.id} does not cover concept "${spec.concept_id}".` });
  }
  if (spec.scene.kind !== spec.renderer) {
    issues.push({ path: "scene.kind", code: "template", message: "The scene kind must match the renderer." });
  }

  // 4. Unique IDs (VA-02). IDs share one namespace so references are unambiguous.
  const seen = new Map<string, string>();
  const register = (id: string, path: string) => {
    const prev = seen.get(id);
    if (prev) issues.push({ path, code: "duplicate", message: `ID "${id}" is already used at ${prev}.` });
    else seen.set(id, path);
  };
  spec.objects.forEach((o, i) => register(o.id, `objects.${i}`));
  spec.modules.forEach((m, i) => register(m.id, `modules.${i}`));
  spec.relationships.forEach((r, i) => register(r.id, `relationships.${i}`));
  spec.behaviors.forEach((b, i) => register(b.id, `behaviors.${i}`));
  spec.animations.forEach((a, i) => register(a.id, `animations.${i}`));
  spec.labels.forEach((l, i) => register(l.id, `labels.${i}`));
  spec.learning_stages.forEach((s, i) => register(s.id, `learning_stages.${i}`));
  spec.assets.forEach((a, i) => register(a.id, `assets.${i}`));
  spec.interactions.parameters.forEach((p, i) => register(p.id, `interactions.parameters.${i}`));
  if (issues.length) return { ok: false, issues };

  // 5. References and components (VA-03, VA-04).
  const objects = new Map(spec.objects.map((o) => [o.id, o]));
  const behaviors = new Map(spec.behaviors.map((b) => [b.id, b]));
  const stages = new Set(spec.learning_stages.map((s) => s.id));
  const params = new Map(spec.interactions.parameters.map((p) => [p.id, p]));
  const assets = new Set(spec.assets.map((a) => a.id));
  const modules = new Set(spec.modules.map((m) => m.id));
  const ref = (ok: boolean, path: string, message: string) => {
    if (!ok) issues.push({ path, code: "reference", message });
  };

  const counts = new Map<string, number>();
  spec.objects.forEach((o, i) => {
    const component = template.components[o.type];
    if (!component) {
      issues.push({ path: `objects.${i}.type`, code: "template", message: `Template ${template.id} has no "${o.type}" component.` });
      return;
    }
    counts.set(o.type, (counts.get(o.type) ?? 0) + 1);
    const props = component.properties.safeParse(o.properties);
    if (!props.success) issues.push(...fromZod(props.error, `objects.${i}.properties`).map((x) => ({ ...x, code: "range" as const })));
    if (o.asset_id) ref(assets.has(o.asset_id), `objects.${i}.asset_id`, `Unknown asset "${o.asset_id}".`);
  });
  for (const [type, def] of Object.entries(template.components)) {
    const n = counts.get(type) ?? 0;
    if (def.min !== undefined && n < def.min) {
      issues.push({ path: "objects", code: "template", message: `At least ${def.min} "${type}" required (found ${n}).` });
    }
    if (def.max !== undefined && n > def.max) {
      issues.push({ path: "objects", code: "template", message: `At most ${def.max} "${type}" allowed (found ${n}).` });
    }
  }

  spec.relationships.forEach((r, i) => {
    ref(objects.has(r.from), `relationships.${i}.from`, `Unknown object "${r.from}".`);
    ref(objects.has(r.to), `relationships.${i}.to`, `Unknown object "${r.to}".`);
  });

  spec.labels.forEach((l, i) => {
    const target = objects.get(l.target);
    ref(!!target, `labels.${i}.target`, `Unknown object "${l.target}".`);
    if (target && l.anchor) {
      const anchors = template.components[target.type]?.anchors ?? [];
      ref(anchors.includes(l.anchor), `labels.${i}.anchor`, `"${target.type}" has no anchor "${l.anchor}".`);
    }
  });

  spec.behaviors.forEach((b, i) => {
    const allowed = template.behaviors[b.type];
    if (!allowed) {
      issues.push({ path: `behaviors.${i}.type`, code: "template", message: `Template ${template.id} does not allow "${b.type}".` });
      return;
    }
    b.targets.forEach((t, j) => {
      const target = objects.get(t);
      ref(!!target, `behaviors.${i}.targets.${j}`, `Unknown object "${t}".`);
      if (target && !allowed.targetTypes.includes(target.type)) {
        issues.push({ path: `behaviors.${i}.targets.${j}`, code: "template", message: `"${b.type}" cannot target a ${target.type}.` });
      }
    });
    if (b.type === "slider_crank") {
      ref(behaviors.get(b.params.driver)?.type === "rotation", `behaviors.${i}.params.driver`, "The driver must be a rotation behaviour.");
    }
    if (b.type === "vector_field") {
      b.params.sources.forEach((s, j) => ref(objects.has(s), `behaviors.${i}.params.sources.${j}`, `Unknown object "${s}".`));
    }
    if (b.type === "visibility") {
      b.params.stages.forEach((s, j) => ref(stages.has(s), `behaviors.${i}.params.stages.${j}`, `Unknown stage "${s}".`));
    }
  });

  spec.animations.forEach((a, i) => {
    a.behavior_ids.forEach((id, j) =>
      ref(behaviors.has(id) || modules.has(id), `animations.${i}.behavior_ids.${j}`, `Unknown behaviour or module "${id}".`),
    );
    if (a.duration.kind === "behavior_period") {
      ref(
        behaviors.get(a.duration.behavior_id)?.type === "harmonic_motion",
        `animations.${i}.duration.behavior_id`,
        "A period-based duration needs a harmonic_motion behaviour.",
      );
    }
  });

  // Parameters: targets must exist and ranges must stay inside the behaviour's own limits.
  spec.interactions.parameters.forEach((p, i) => {
    const path = `interactions.parameters.${i}`;
    if (p.kind === "range") {
      const b = behaviors.get(p.target.behavior_id);
      ref(!!b, `${path}.target.behavior_id`, `Unknown behaviour "${p.target.behavior_id}".`);
      if (!b) return;
      if (!(p.target.param in b.params)) {
        issues.push({ path: `${path}.target.param`, code: "reference", message: `"${b.type}" has no parameter "${p.target.param}".` });
        return;
      }
      if (!(p.min < p.max) || p.default < p.min || p.default > p.max) {
        issues.push({ path, code: "range", message: "Expected min < max and min ≤ default ≤ max." });
      }
      for (const value of [p.min, p.max]) {
        const probe = Behavior.safeParse({ ...b, params: { ...b.params, [p.target.param]: value } });
        if (!probe.success) {
          issues.push({ path, code: "range", message: `${value} is outside the allowed range for ${p.target.param}.` });
        }
      }
    } else {
      ref(p.options.some((o) => o.value === p.default), `${path}.default`, `Default "${p.default}" is not an option.`);
      p.options.forEach((o, j) => {
        for (const [id, override] of Object.entries(o.objects)) {
          const target = objects.get(id);
          ref(!!target, `${path}.options.${j}.objects.${id}`, `Unknown object "${id}".`);
          if (target && override.properties) {
            const merged = { ...target.properties, ...override.properties };
            const res = template.components[target.type]?.properties.safeParse(merged);
            if (res && !res.success) {
              issues.push(...fromZod(res.error, `${path}.options.${j}.objects.${id}.properties`).map((x) => ({ ...x, code: "range" as const })));
            }
          }
        }
      });
    }
  });

  spec.interactions.readouts.forEach((r, i) => {
    ref(behaviors.get(r.behavior_id)?.type === "harmonic_motion", `interactions.readouts.${i}.behavior_id`, "A period readout needs a harmonic_motion behaviour.");
  });

  spec.learning_stages.forEach((s, i) => {
    const path = `learning_stages.${i}`;
    if (s.playback.mode !== "hold" && !(s.playback.start < s.playback.end)) {
      issues.push({ path: `${path}.playback`, code: "range", message: "A stage's start must be before its end." });
    }
    s.focus.forEach((id, j) => ref(objects.has(id), `${path}.focus.${j}`, `Unknown object "${id}".`));
    Object.keys(s.visibility).forEach((id) =>
      ref(objects.has(id) || modules.has(id), `${path}.visibility.${id}`, `Unknown object or module "${id}".`),
    );
    Object.entries(s.parameters).forEach(([id, value]) => {
      const p = params.get(id);
      ref(!!p, `${path}.parameters.${id}`, `Unknown parameter "${id}".`);
      if (p?.kind === "range" && (typeof value !== "number" || value < p.min || value > p.max)) {
        issues.push({ path: `${path}.parameters.${id}`, code: "range", message: `Value must be between ${p.min} and ${p.max}.` });
      }
      if (p?.kind === "choice" && !p.options.some((o) => o.value === value)) {
        issues.push({ path: `${path}.parameters.${id}`, code: "range", message: `"${value}" is not an option of ${id}.` });
      }
    });
  });

  // Segment stages must tile the cycle without overlapping.
  const segments = spec.learning_stages
    .map((s) => s.playback)
    .filter((p): p is { mode: "segment"; start: number; end: number } => p.mode === "segment")
    .sort((a, b) => a.start - b.start);
  for (let i = 1; i < segments.length; i++) {
    if (segments[i].start < segments[i - 1].end - 1e-9) {
      issues.push({ path: "learning_stages", code: "range", message: "Segment stages overlap." });
      break;
    }
  }

  if (spec.metadata.source.kind === "image" && spec.metadata.source.thumbnail_asset_id) {
    ref(assets.has(spec.metadata.source.thumbnail_asset_id), "metadata.source.thumbnail_asset_id", "Unknown thumbnail asset.");
  }

  if (issues.length) return { ok: false, issues };

  // 6. Modules, bindings, dependencies (VA-08..VA-12), coverage (VA-13), fidelity (§21.8).
  const resolved = checkModules(spec, template, registries.modules, issues);
  checkCoverage(spec, template, resolved, issues);
  checkFidelity(spec, template, resolved, issues);
  if (issues.length) return { ok: false, issues };

  // 7. Concept and module rules (VA-05).
  const ruleIssues = [...(template.rules?.(spec) ?? []), ...moduleRules(spec, resolved)];
  if (ruleIssues.length) return { ok: false, issues: ruleIssues };

  const withDefaults: Spec = {
    ...spec,
    modules: spec.modules.map((m, i) => ({ ...m, config: resolved.find((r) => r.index === i)!.config as Spec["modules"][number]["config"] })),
  };
  return { ok: true, spec: withDefaults, template };
}
