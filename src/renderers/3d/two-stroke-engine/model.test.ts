/**
 * Keeps the authored engine model and the code that drives it in agreement:
 * the GLB must contain every node the scene looks up, record the geometry it
 * was built at, and only be used for specs that describe that geometry.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { twoStrokeEngineExample } from "@/modules/templates/two-stroke-engine/example";
import type { VisualizationSpec } from "@/modules/visualization/specification/schema";
import { validateSpecification } from "@/modules/visualization/validation/validate";
import { ENGINE_MODEL, modelFits } from "./model";
import { readGeometry } from "./parts";

type GltfNode = { name?: string; translation?: number[]; rotation?: number[]; children?: number[]; extras?: Record<string, unknown> };

function readGlbJson(): { nodes: GltfNode[]; extensionsRequired?: string[]; animations?: unknown[] } {
  const buf = readFileSync(join(process.cwd(), "public", ENGINE_MODEL.url));
  expect(buf.toString("ascii", 0, 4)).toBe("glTF");
  const len = buf.readUInt32LE(12);
  return JSON.parse(buf.toString("utf8", 20, 20 + len));
}

const spec = (): VisualizationSpec => {
  const r = validateSpecification(twoStrokeEngineExample);
  if (!r.ok) throw new Error("example invalid");
  return r.spec;
};

describe("engine model", () => {
  const gltf = readGlbJson();
  const byName = new Map(gltf.nodes.map((n) => [n.name, n]));

  it("contains every part, gas volume and the geometry record", () => {
    for (const name of [
      "cylinder",
      "piston",
      "connecting-rod",
      "crankshaft",
      "crankcase",
      "spark-plug",
      "exhaust-port",
      "transfer-port",
      "reed-valve",
      "gas_exhaust_duct",
      "gas_transfer_passage",
      "gas_crankcase",
    ]) {
      expect(byName.has(name), name).toBe(true);
    }
    expect(byName.get("crankshaft")?.extras?.crank_radius).toBe(ENGINE_MODEL.r);
    expect(byName.get("connecting-rod")?.extras?.rod_length).toBe(ENGINE_MODEL.l);
    expect(byName.get("piston")?.extras?.pin_to_crown).toBe(ENGINE_MODEL.pinToCrown);
  });

  it("has moving parts at top dead centre with pivots on the pin centres, and no rotations", () => {
    const y = (n: string) => byName.get(n)?.translation?.[1] ?? 0;
    expect(y("crankshaft")).toBeCloseTo(0, 4);
    expect(y("connecting-rod")).toBeCloseTo(ENGINE_MODEL.r, 4);
    expect(y("piston")).toBeCloseTo(ENGINE_MODEL.r + ENGINE_MODEL.l, 4);
    for (const n of ["crankshaft", "connecting-rod", "piston"]) expect(byName.get(n)?.rotation, n).toBeUndefined();
  });

  it("needs no loader extensions and carries no animation", () => {
    expect(gltf.extensionsRequired ?? []).toEqual([]);
    expect(gltf.animations ?? []).toEqual([]);
  });

  it("is used for the example engine", () => {
    const s = spec();
    expect(modelFits(readGeometry(s, s.behaviors))).toBe(true);
  });

  it("is not used when the spec's geometry or port timing differs", () => {
    const s = spec();
    const withCrank = structuredClone(s);
    const motion = withCrank.modules.find((m) => m.module.id === "piston-crank-motion")!;
    motion.config = { ...motion.config, crank_radius: 0.5 };
    expect(modelFits(readGeometry(withCrank, withCrank.behaviors))).toBe(false);

    const withPort = structuredClone(s);
    const exhaust = withPort.objects.find((o) => o.type === "exhaust_port")!;
    exhaust.properties = { ...exhaust.properties, opens_deg: 95 };
    expect(modelFits(readGeometry(withPort, withPort.behaviors))).toBe(false);
  });
});
