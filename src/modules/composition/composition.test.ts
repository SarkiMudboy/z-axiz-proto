import { describe, expect, it } from "vitest";
import { electricFieldExample } from "@/modules/templates/electric-field/example";
import { getTemplate } from "@/modules/templates/registry";
import { simplePendulumExample } from "@/modules/templates/simple-pendulum/example";
import { twoStrokeEngineExample } from "@/modules/templates/two-stroke-engine/example";
import { twoStrokeEngineTemplateV1_1 } from "@/modules/templates/two-stroke-engine/template.v1_1";
import type { TemplateDefinition } from "@/modules/templates/types";
import { activeGasPhases } from "@/modules/viz-modules/gas-flow/v1/logic";
import { pistonCrankSignals } from "@/modules/viz-modules/piston-crank-motion/v1/logic";
import { PistonCrankConfig, pistonCrankMotionV1 } from "@/modules/viz-modules/piston-crank-motion/v1/manifest";
import { checkManifest, moduleRegistry } from "@/modules/viz-modules/registry";
import type { ModuleManifest } from "@/modules/viz-modules/types";
import { crownHeight } from "@/modules/visualization/behaviours/slider-crank";
import { validateSpecification, type ValidationRegistries } from "@/modules/visualization/validation/validate";
import { applyComposition } from "./compose";
import { planCapabilities } from "./plan";

const engine = twoStrokeEngineTemplateV1_1;
const clone = <T>(v: T): T => structuredClone(v);
const messages = (input: unknown, registries?: ValidationRegistries) => {
  const r = validateSpecification(input, registries);
  return r.ok ? [] : r.issues.map((i) => `${i.code}: ${i.path}: ${i.message}`);
};

describe("capability planning (deterministic, no AI)", () => {
  it("adds the module for a requested capability and resolves its dependency", () => {
    const plan = planCapabilities(engine, "3d", [{ request: "gas flow", essential: true, capabilities: ["flow.gas"] }], moduleRegistry);
    expect(plan.modules.map((m) => m.id).sort()).toEqual(["gas-flow", "piston-crank-motion"]);
    expect(plan.coverage[0]).toMatchObject({ status: "provided", provided_by: ["gas"] });
    expect(plan.unsupportedEssential).toEqual([]);
  });

  it("always composes the motion the template requires", () => {
    const plan = planCapabilities(engine, "3d", [], moduleRegistry);
    expect(plan.modules.map((m) => m.id)).toEqual(["piston-crank-motion"]);
  });

  it("reports what nothing provides instead of faking it", () => {
    const plan = planCapabilities(
      engine,
      "3d",
      [
        { request: "how it works", essential: true, capabilities: ["structure.parts", "process.stages"] },
        { request: "where it gets hottest", essential: false, capabilities: ["thermal.temperature"] },
        { request: "gas and temperature", essential: false, capabilities: ["flow.gas", "thermal.temperature"] },
      ],
      moduleRegistry,
    );
    expect(plan.coverage.map((c) => c.status)).toEqual(["provided", "unsupported", "partial"]);
    expect(plan.coverage[1].explanation).toBe("Temperature can't be shown in this visualization yet.");
    expect(plan.unsupportedEssential).toEqual([]);
  });

  it("flags an essential request nothing can provide", () => {
    const field = getTemplate("electric-field", "1.0")!;
    const plan = planCapabilities(field, "2d", [{ request: "equipotential lines", essential: true, capabilities: ["field.equipotential"] }], moduleRegistry);
    expect(plan.unsupportedEssential).toHaveLength(1);
  });

  it("never offers a module to a template without its interfaces", () => {
    const pendulum = getTemplate("simple-pendulum", "1.0")!;
    const plan = planCapabilities(pendulum, "2d", [{ request: "gas flow", essential: false, capabilities: ["flow.gas"] }], moduleRegistry);
    expect(plan.modules).toEqual([]);
    expect(plan.coverage[0].status).toBe("unsupported");
  });
});

describe("composition", () => {
  /** What the AI writes: the scene, without modules or coverage. */
  const generated = () => {
    const spec = clone(twoStrokeEngineExample) as Record<string, unknown>;
    delete spec.modules;
    delete spec.request_coverage;
    spec.animations = [{ id: "cycle", behavior_ids: ["crank-rotation"], duration: { kind: "fixed", seconds: 4 } }];
    return spec;
  };
  const plan = planCapabilities(engine, "3d", [{ request: "how the gas flows", essential: true, capabilities: ["flow.gas"] }], moduleRegistry);

  it("binds roles, fills defaults and coverage, and the result validates", () => {
    const spec = applyComposition(generated(), plan, engine, moduleRegistry);
    expect(messages(spec)).toEqual([]);
    const gas = (spec.modules as { id: string; bindings: Record<string, string> }[]).find((m) => m.id === "gas")!;
    expect(gas.bindings).toEqual({ chamber: "cylinder", crankcase: "crankcase", exhaust_port: "exhaust-port", transfer_port: "transfer-port" });
    // A stale behaviour reference is repaired to the composed modules.
    expect((spec.animations as { behavior_ids: string[] }[])[0].behavior_ids).toEqual(["motion", "gas"]);
    expect((spec.metadata as { fidelity: { level: string } }).fidelity.level).toBe("illustrative");
  });

  it("leaves a role unbound when its object is missing, so validation says what to add", () => {
    const spec = generated();
    spec.objects = (spec.objects as { type: string }[]).filter((o) => o.type !== "crankcase");
    spec.labels = (spec.labels as { target: string }[]).filter((l) => l.target !== "crankcase");
    spec.learning_stages = (spec.learning_stages as { focus: string[] }[]).map((s) => ({ ...s, focus: s.focus.filter((f) => f !== "crankcase") }));
    const out = messages(applyComposition(spec, plan, engine, moduleRegistry));
    expect(out.some((m) => m.startsWith("binding:") && m.includes("crankcase"))).toBe(true);
  });
});

describe("module reuse across templates (§21.9)", () => {
  // A test-only template implementing the same engine interfaces.
  const testEngine: TemplateDefinition = { ...engine, id: "test-single-cylinder", version: "1.0", concepts: ["test-engine"] };
  const registries: ValidationRegistries = {
    getTemplate: (id, v) => (id === testEngine.id && v === testEngine.version ? testEngine : getTemplate(id, v)),
    modules: moduleRegistry,
  };

  it("runs the same modules unchanged on another template", () => {
    const spec = clone(twoStrokeEngineExample);
    spec.template = { id: testEngine.id, version: testEngine.version };
    spec.concept_id = "test-engine";
    spec.request_coverage = [];
    // Different object IDs; bindings follow the interface roles, not the IDs.
    for (const o of spec.objects) o.id = `x-${o.id}`;
    for (const l of spec.labels!) l.target = `x-${l.target}`;
    for (const r of spec.relationships!) Object.assign(r, { from: `x-${r.from}`, to: `x-${r.to}` });
    for (const s of spec.learning_stages) s.focus = s.focus?.map((f) => `x-${f}`);
    const plan = planCapabilities(testEngine, "3d", [{ request: "gas flow", essential: true, capabilities: ["flow.gas"] }], moduleRegistry);
    const composed = applyComposition(spec as unknown as Record<string, unknown>, plan, testEngine, moduleRegistry);
    expect(messages(composed, registries)).toEqual([]);
  });
});

describe("module validation (VA-08..VA-13)", () => {
  it("rejects an unregistered module version (VA-08)", () => {
    const spec = clone(twoStrokeEngineExample);
    spec.modules![1].module.version = "9.0";
    expect(messages(spec).some((m) => m.startsWith("module:") && m.includes("gas-flow@9.0"))).toBe(true);
  });

  it("rejects a module the template has no interface for (VA-09)", () => {
    const spec = clone(simplePendulumExample);
    spec.modules = [{ id: "gas", module: { id: "gas-flow", version: "1.0" }, config: {}, bindings: {} }];
    const out = messages(spec);
    expect(out.some((m) => m.includes("has no 2d implementation"))).toBe(true);
    expect(out.some((m) => m.includes("needs the engine.gas_volumes@1 interface"))).toBe(true);
  });

  it("rejects a missing dependency and a missing required capability (VA-10)", () => {
    const spec = clone(twoStrokeEngineExample);
    spec.modules = spec.modules!.filter((m) => m.id !== "motion");
    spec.animations![0].behavior_ids = ["gas"];
    spec.request_coverage = [];
    const out = messages(spec);
    expect(out.some((m) => m.includes("needs piston-crank-motion@1.x"))).toBe(true);
    expect(out.some((m) => m.includes('needs a module providing "motion.piston_crank"'))).toBe(true);
  });

  it("rejects a binding to the wrong kind of object (VA-11)", () => {
    const spec = clone(twoStrokeEngineExample);
    spec.modules![0].bindings!.piston = "cylinder";
    expect(messages(spec).some((m) => m.includes('"piston" must be a piston, not a cylinder'))).toBe(true);
  });

  it("rejects configuration outside the module's schema (VA-12)", () => {
    const spec = clone(twoStrokeEngineExample);
    spec.modules![1].config = { phases: ["plasma"] };
    expect(messages(spec).some((m) => m.startsWith("range: modules.1.config.phases"))).toBe(true);
  });

  it("rejects a coverage claim nothing backs (VA-13)", () => {
    const spec = clone(electricFieldExample);
    spec.request_coverage = [
      { request: "equipotential lines", essential: false, status: "provided", capabilities: ["field.equipotential"], provided_by: ["electric-field"] },
    ];
    expect(messages(spec).some((m) => m.startsWith("coverage:"))).toBe(true);
  });

  it("requires an explanation for unsupported requests (VA-13)", () => {
    const spec = clone(electricFieldExample);
    spec.request_coverage = [{ request: "drag charges", essential: false, status: "unsupported", capabilities: [], provided_by: [] }];
    expect(messages(spec).some((m) => m.includes("student-facing explanation"))).toBe(true);
  });

  it("never claims more fidelity than the parts deliver (§21.8)", () => {
    const spec = clone(twoStrokeEngineExample);
    spec.metadata.fidelity.level = "educational"; // gas flow is illustrative
    expect(messages(spec).some((m) => m.includes('visualization is "illustrative"'))).toBe(true);
    spec.metadata.fidelity.level = "physics_based";
    expect(messages(spec).some((m) => m.includes("No physics-based"))).toBe(true);
  });

  it("applies configuration defaults in the validated spec", () => {
    const spec = clone(twoStrokeEngineExample);
    spec.modules![0].config = {};
    const r = validateSpecification(spec);
    expect(r.ok && r.spec.modules[0].config).toMatchObject({ crank_radius: 0.42, rod_length: 1.55, direction: "cw" });
  });
});

describe("module logic", () => {
  it("matches the slider-crank geometry the ports are placed with", () => {
    const config = PistonCrankConfig.parse({});
    for (const phase of [0, 0.1, 0.37, 0.5, 0.81]) {
      const s = pistonCrankSignals(config, phase);
      expect(s.pin_height + 0.42).toBeCloseTo(crownHeight(s.crank_angle_deg, 0.42, 1.55, 0.42), 10);
    }
  });

  it("times gas to the crank angle and port openings", () => {
    const timing = { exhaustOpensDeg: 100, transferOpensDeg: 120 };
    const at = (deg: number) => [...activeGasPhases(deg, timing)].sort();
    expect(at(30)).toEqual(["combustion"]);
    expect(at(110)).toEqual(["exhaust"]);
    expect(at(180)).toEqual(["exhaust", "intake", "transfer"]);
    expect(at(250)).toEqual(["exhaust", "intake"]);
    expect(at(300)).toEqual(["compression", "intake"]);
  });

  it("rejects a malformed manifest at load", () => {
    const bad = { ...pistonCrankMotionV1, bindings: { wheel: { interface: "engine.crank_train" } } } as unknown as ModuleManifest;
    expect(() => checkManifest(bad)).toThrow(/binds "wheel"/);
  });
});
