import { describe, expect, it } from "vitest";
import { applyComposition } from "@/modules/composition/compose";
import { planCapabilities } from "@/modules/composition/plan";
import { getTemplate } from "@/modules/templates/registry";
import { twoStrokeEngineExample } from "@/modules/templates/two-stroke-engine/example";
import { twoStrokeEngineTemplateV1_1 } from "@/modules/templates/two-stroke-engine/template.v1_1";
import {
  getModule,
  latestModule,
  modulesProviding,
  moduleRegistry,
  type ModuleLookup,
} from "@/modules/viz-modules/registry";
import { ModuleManifestData, manifestFromData, type ModuleManifest } from "@/modules/viz-modules/types";
import { validateSpecification, type ValidationRegistries } from "@/modules/visualization/validation/validate";

/**
 * Proves a module authored as pure DATA (as a studio/database row would be),
 * reusing a bundled implementation key, is treated identically to a built-in:
 * it is selected by capability planning, composed, and the result validates.
 * This is the Phase-0 headline without needing the database.
 */
describe("data-authored registry module", () => {
  const engine = twoStrokeEngineTemplateV1_1;

  // A valve-timing module authored as data. `mechanism.valve_timing` has no
  // built-in provider, so there is no collision. It reuses the allow-listed
  // gas-flow@1.1 implementation key.
  const valveTiming: ModuleManifest = manifestFromData(
    ModuleManifestData.parse({
      id: "valve-timing",
      name: "Valve and port timing",
      description: "Shows when the ports open and close during the cycle.",
      version: "1.0",
      default_instance_id: "valves",
      provides: ["mechanism.valve_timing"],
      renderers: ["3d"],
      requires_interfaces: [{ id: "engine.ports", version: 1 }],
      bindings: {
        exhaust_port: { interface: "engine.ports" },
        transfer_port: { interface: "engine.ports" },
      },
      signals: { reads: ["crank_angle_deg"], provides: [] },
      dependencies: [{ id: "piston-crank-motion", major: 1 }],
      fidelity: "illustrative",
      implementation: { "3d": "gas-flow@1.1" },
      config_fields: [{ name: "highlight", type: "boolean", default: true }],
    }),
  );

  // Merged lookup: built-ins ⊕ the data module (what the loader builds at runtime).
  const merged: ModuleLookup = {
    getModule: (id, v) => (id === valveTiming.id && v === valveTiming.version ? valveTiming : getModule(id, v)),
    latestModule: (id, major) => (id === valveTiming.id && major === 1 ? valveTiming : latestModule(id, major)),
    modulesProviding: (cap) => (cap === "mechanism.valve_timing" ? [valveTiming] : modulesProviding(cap)),
  };
  const registries: ValidationRegistries = { getTemplate, modules: merged };

  it("is planned, composed and validates like a built-in module", () => {
    const plan = planCapabilities(
      engine,
      "3d",
      [{ request: "when the ports open", essential: true, capabilities: ["mechanism.valve_timing"] }],
      merged,
    );
    expect(plan.modules.map((m) => m.id).sort()).toEqual(["piston-crank-motion", "valve-timing"]);
    expect(plan.coverage[0]).toMatchObject({ status: "provided", provided_by: ["valves"] });
    expect(plan.unsupportedEssential).toEqual([]);

    // Compose it into a generated scene and validate the result.
    const spec = structuredClone(twoStrokeEngineExample) as Record<string, unknown>;
    delete spec.modules;
    delete spec.request_coverage;
    spec.animations = [{ id: "cycle", behavior_ids: ["crank-rotation"], duration: { kind: "fixed", seconds: 4 } }];

    const composed = applyComposition(spec, plan, engine, merged);
    const result = validateSpecification(composed, registries);
    expect(result.ok ? [] : result.issues.map((i) => `${i.code}: ${i.message}`)).toEqual([]);

    const valves = (composed.modules as { id: string; config: Record<string, unknown> }[]).find((m) => m.id === "valves")!;
    expect(valves.config).toEqual({ highlight: true }); // compiled config defaults applied
  });

  it("the built-in registry alone cannot provide the data capability", () => {
    const plan = planCapabilities(
      engine,
      "3d",
      [{ request: "when the ports open", essential: true, capabilities: ["mechanism.valve_timing"] }],
      moduleRegistry,
    );
    expect(plan.unsupportedEssential).toHaveLength(1);
  });
});
