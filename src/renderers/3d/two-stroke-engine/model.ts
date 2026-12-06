/**
 * The authored glTF engine model (public/models/two-stroke-engine.v1.glb).
 *
 * The model is a static asset with fixed proportions, so it is used only when
 * the specification's geometry matches what it was built for. Otherwise the
 * scene falls back to procedural parts, so port timing is never shown wrong.
 *
 * Model conventions (authored in Blender, exported +Y up):
 *  - one top-level node per part, named after the default object ID
 *    ("connecting-rod", "exhaust-port", ...);
 *  - moving parts modelled at top dead centre with pivots on pin centres:
 *    crankshaft at the main axis, connecting-rod at the big end, piston at the
 *    wrist pin;
 *  - label anchors: empties named anchor_<part> or anchor_<part>_<anchor>,
 *    parented to their part so they follow it;
 *  - gas volumes: unit-cube empties gas_exhaust_duct, gas_transfer_passage and
 *    gas_crankcase, whose scale is the half-size of the hollow they fill.
 *
 * No code ships with the model: it is geometry and materials only, and all
 * motion comes from the crank-train signals.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { crownHeight } from "@/modules/visualization/behaviours/slider-crank";
import type { VisualizationSpec } from "@/modules/visualization/specification/schema";
import type { EngineInterfaceContext } from "../viz-modules/types";
import { idOfType, tag, type EngineParts, type Geometry } from "./parts";

/** The model file and the geometry it was built for. */
export const ENGINE_MODEL = {
  url: "/models/two-stroke-engine.v1.glb",
  r: 0.42,
  l: 1.55,
  pinToCrown: 0.42,
  pistonH: 0.7,
  bore: 1,
  exhaustDeg: 100,
  transferDeg: 120,
} as const;

/** Model node per component type. */
const NODE: Record<string, string> = {
  cylinder: "cylinder",
  piston: "piston",
  connecting_rod: "connecting-rod",
  crankshaft: "crankshaft",
  crankcase: "crankcase",
  spark_plug: "spark-plug",
  exhaust_port: "exhaust-port",
  transfer_port: "transfer-port",
  reed_valve: "reed-valve",
};

const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;

/**
 * True when the spec describes the engine the model depicts. Port edges are
 * compared as heights; 0.007 is about 1° of crank angle at the ports.
 */
export function modelFits(G: Geometry): boolean {
  const m = ENGINE_MODEL;
  const edge = (d: number) => crownHeight(d, m.r, m.l, m.pinToCrown);
  return (
    near(G.r, m.r, 1e-3) &&
    near(G.l, m.l, 1e-3) &&
    near(G.pinToCrown, m.pinToCrown, 1e-3) &&
    near(G.pistonH, m.pistonH, 1e-3) &&
    near(G.bore, m.bore, 1e-3) &&
    near(G.exhaustTop, edge(m.exhaustDeg), 0.007) &&
    near(G.transferTop, edge(m.transferDeg), 0.007)
  );
}

/** The file is fetched once per page; each scene parses its own copy. */
let bytes: Promise<ArrayBuffer> | null = null;
function modelBytes(): Promise<ArrayBuffer> {
  bytes ??= fetch(ENGINE_MODEL.url)
    .then((res) => {
      if (!res.ok) throw new Error(`Engine model request failed (${res.status})`);
      return res.arrayBuffer();
    })
    .catch((err) => {
      bytes = null;
      throw err;
    });
  return bytes;
}

export async function loadEngineModel(): Promise<THREE.Group> {
  const gltf = await new GLTFLoader().parseAsync(await modelBytes(), "");
  return gltf.scene;
}

/** Fetches the model ahead of time (e.g. when an engine spec is opened). */
export function preloadEngineModel(): void {
  modelBytes().catch(() => {});
}

/**
 * Builds the engine from a loaded model. Validates everything it relies on
 * before touching the scene, and throws if the model doesn't match, so the
 * caller can fall back to procedural parts.
 */
export function buildModelEngine(spec: VisualizationSpec, G: Geometry, root: THREE.Object3D, model: THREE.Group): EngineParts {
  const idOf = idOfType(spec);
  const node = (name: string) => model.getObjectByName(name);
  const need = (name: string) => {
    const o = node(name);
    if (!o) throw new Error(`Engine model is missing "${name}"`);
    return o;
  };

  // The model's own record of the geometry it was built at.
  const crank = need("crankshaft");
  const rod = need("connecting-rod");
  const piston = need("piston");
  const extras = { ...crank.userData, ...rod.userData, ...piston.userData } as Record<string, unknown>;
  const m = ENGINE_MODEL;
  if (extras.crank_radius !== m.r || extras.rod_length !== m.l || extras.pin_to_crown !== m.pinToCrown) {
    throw new Error("Engine model geometry doesn't match ENGINE_MODEL");
  }

  model.updateMatrixWorld(true);
  const box = (name: string) => {
    const o = need(name);
    const half = new THREE.Vector3().setFromMatrixScale(o.matrixWorld);
    const center = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
    return { center: center.toArray() as [number, number, number], half };
  };
  const exhaustDuct = box("gas_exhaust_duct");
  const transferPassage = box("gas_transfer_passage");
  const crankcaseGas = box("gas_crankcase");

  const iface: EngineInterfaceContext = {
    chamber: { radius: (G.bore / 2) * 0.96, headY: G.headInner },
    // The crankcase volume is the largest square inside the round cavity, in
    // the back half that the cut leaves.
    crankcase: { radius: crankcaseGas.half.x * Math.SQRT2, depth: 2 * crankcaseGas.half.z },
    exhaustDuct: { center: exhaustDuct.center, size: exhaustDuct.half.multiplyScalar(2).toArray() as [number, number, number] },
    transferPassage: {
      center: transferPassage.center,
      size: transferPassage.half.multiplyScalar(2).toArray() as [number, number, number],
    },
    // The electrode gap sits on the axis, just below the head.
    sparkGap: [0, G.headInner - 0.05, 0],
  };

  const groups = new Map<string, THREE.Object3D>();
  const anchors = new Map<string, THREE.Object3D>();
  for (const [type, name] of Object.entries(NODE)) {
    const part = node(name);
    if (!part) continue;
    groups.set(idOf(type), tag(part, idOf(type)));
    part.traverse((o) => {
      if (o.name.startsWith(`anchor_${name}`)) anchors.set(o.name, o);
    });
  }

  root.add(model);

  // Leader lines point at the named anchor, else the part's default anchor,
  // else any anchor on the part, else the part's origin.
  const anchorFor = (type: string, anchor: string | undefined) => {
    const name = NODE[type];
    if (!name) return undefined;
    return (
      (anchor && anchors.get(`anchor_${name}_${anchor}`)) ??
      anchors.get(`anchor_${name}`) ??
      [...anchors.entries()].find(([k]) => k.startsWith(`anchor_${name}_`))?.[1] ??
      node(name)
    );
  };

  return {
    groups,
    crank,
    rod,
    piston,
    pistonOffset: 0,
    rodZ: 0,
    iface,
    anchorPoint(label, type, v) {
      const a = anchorFor(type, label.anchor);
      if (!a) return v.set(0, 0, 0);
      return root.worldToLocal(a.getWorldPosition(v));
    },
  };
}
