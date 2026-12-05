import { describe, expect, it } from "vitest";
import { electricFieldExample } from "@/modules/templates/electric-field/example";
import { simplePendulumExample } from "@/modules/templates/simple-pendulum/example";
import { twoStrokeEngineExample } from "@/modules/templates/two-stroke-engine/example";
import { twoStrokeEngineExampleV1_0 } from "@/modules/templates/two-stroke-engine/example.v1_0.fixture";
import { electricFieldLimitsExample } from "@/modules/templates/electric-field/example-limits";
import { validateSpecification } from "./validate";

const clone = <T>(v: T): T => structuredClone(v);
const messages = (input: unknown) => {
  const r = validateSpecification(input);
  return r.ok ? [] : r.issues.map((i) => `${i.code}: ${i.path}: ${i.message}`);
};

describe("hand-authored examples", () => {
  it.each([
    ["pendulum", simplePendulumExample],
    ["electric field", electricFieldExample],
    ["two-stroke engine (template 1.1 + modules)", twoStrokeEngineExample],
    ["two-stroke engine (stored 1.0 spec)", twoStrokeEngineExampleV1_0],
    ["electric field with unsupported requests", electricFieldLimitsExample],
  ])("%s passes validation", (_, example) => {
    expect(messages(example)).toEqual([]);
  });
});

describe("validation failures", () => {
  it("rejects an unsupported major version gracefully (§10.5)", () => {
    const spec = { ...clone(simplePendulumExample), schema_version: "2.0" };
    expect(messages(spec)).toEqual(["version: schema_version: Unsupported specification version 2.0."]);
  });

  it("rejects an unknown template", () => {
    const spec = clone(simplePendulumExample);
    spec.template = { id: "pulley", version: "1.0" };
    expect(messages(spec)[0]).toMatch(/Unknown template pulley@1.0/);
  });

  it("rejects duplicate IDs (VA-02)", () => {
    const spec = clone(simplePendulumExample);
    spec.objects[1].id = "pivot";
    expect(messages(spec).some((m) => m.startsWith("duplicate"))).toBe(true);
  });

  it("rejects a component the template does not declare (VA-03)", () => {
    const spec = clone(simplePendulumExample);
    spec.objects.push({ id: "spring", type: "spring", name: "Spring", description: "Not part of this template." });
    expect(messages(spec).some((m) => m.includes('no "spring" component'))).toBe(true);
  });

  it("rejects dangling references (VA-03)", () => {
    const spec = clone(simplePendulumExample);
    spec.labels![0].target = "ghost";
    expect(messages(spec)).toContain('reference: labels.0.target: Unknown object "ghost".');
  });

  it("rejects out-of-range component properties (VA-04)", () => {
    const spec = clone(twoStrokeEngineExample);
    spec.objects.find((o) => o.id === "cylinder")!.properties = { bore: 9, height: 2, fins: 9 };
    expect(messages(spec).some((m) => m.startsWith("range: objects.1.properties.bore"))).toBe(true);
  });

  it("rejects a parameter range wider than its behaviour allows", () => {
    const spec = clone(simplePendulumExample);
    const p = spec.interactions.parameters![0];
    if (p.kind === "range") p.max = 50;
    expect(messages(spec).some((m) => m.includes("outside the allowed range for length_m"))).toBe(true);
  });

  it("applies the small-angle rule for pendulums (VA-05)", () => {
    const spec = clone(simplePendulumExample);
    const p = spec.interactions.parameters![1];
    if (p.kind === "range") p.max = 25;
    expect(messages(spec).some((m) => m.includes("small-angle model"))).toBe(true);
  });

  it("requires the exhaust port to open before the transfer port (VA-05)", () => {
    const spec = clone(twoStrokeEngineExample);
    spec.objects.find((o) => o.id === "exhaust-port")!.properties = { opens_deg: 130 };
    expect(messages(spec).some((m) => m.includes("exhaust port must open before"))).toBe(true);
  });

  it("applies module rules: a connecting rod that is too short (VA-05)", () => {
    const spec = clone(twoStrokeEngineExample);
    spec.modules!.find((m) => m.id === "motion")!.config!.rod_length = 0.8;
    expect(messages(spec).some((m) => m.includes("at least 2.5×"))).toBe(true);
  });

  it("rejects overlapping charges (VA-05)", () => {
    const spec = clone(electricFieldExample);
    spec.objects[1].properties = { charge: -1, position: [-0.8, 0], radius: 0.17 };
    expect(messages(spec).some((m) => m.includes("overlap"))).toBe(true);
  });

  it("rejects a behaviour that is not in the trusted registry (RE-12)", () => {
    const spec = clone(simplePendulumExample) as unknown as { behaviors: unknown[] };
    spec.behaviors.push({ id: "custom", type: "run_script", targets: ["bob"], params: { code: "alert(1)" } });
    expect(messages(spec).some((m) => m.startsWith("schema: behaviors.1"))).toBe(true);
  });
});
