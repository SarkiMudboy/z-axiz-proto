import { describe, expect, it } from "vitest";
import { checkManifest } from "@/modules/viz-modules/registry";
import { ModuleManifestData, manifestFromData } from "@/modules/viz-modules/types";
import { compileFields } from "./config-fields";

describe("config-field compiler", () => {
  it("compiles scalars, enums and enum arrays with defaults and bounds", () => {
    const schema = compileFields([
      { name: "advance_deg", type: "number", min: 0, max: 60, default: 15 },
      { name: "flash", type: "boolean", default: true },
      { name: "phases", type: "enum_array", enum: ["intake", "compression", "combustion", "exhaust", "transfer"], min: 1, max: 5, default: ["intake"] },
    ]);

    expect(schema.parse({})).toEqual({ advance_deg: 15, flash: true, phases: ["intake"] });
    expect(schema.safeParse({ advance_deg: 999 }).success).toBe(false); // over max
    expect(schema.safeParse({ phases: ["plasma"] }).success).toBe(false); // not an enum value
    expect(schema.safeParse({ unknown_key: 1 }).success).toBe(false); // strict
  });

  it("builds a valid runtime manifest from a pure-data module (reusing a trusted renderer)", () => {
    const data = ModuleManifestData.parse({
      id: "my-spark",
      name: "My spark",
      description: "A spark at the plug, authored as data.",
      version: "1.0",
      default_instance_id: "spark",
      provides: ["process.combustion"],
      renderers: ["3d"],
      requires_interfaces: [{ id: "engine.combustion_chamber", version: 1 }],
      bindings: {
        chamber: { interface: "engine.combustion_chamber" },
        spark_plug: { interface: "engine.combustion_chamber" },
      },
      signals: { reads: ["crank_angle_deg"], provides: [] },
      dependencies: [{ id: "piston-crank-motion", major: 1 }],
      fidelity: "illustrative",
      implementation: { "3d": "combustion@1" },
      config_fields: [
        { name: "advance_deg", type: "number", min: 0, max: 60, default: 15 },
        { name: "duration_deg", type: "number", min: 5, max: 90, default: 40 },
      ],
    });

    const manifest = manifestFromData(data);
    expect(() => checkManifest(manifest)).not.toThrow();
    expect(manifest.config_schema.parse({})).toEqual({ advance_deg: 15, duration_deg: 40 });
  });
});
