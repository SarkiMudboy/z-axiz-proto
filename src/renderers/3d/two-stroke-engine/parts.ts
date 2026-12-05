/**
 * The contract between the engine scene and whatever builds the engine's
 * geometry: the procedural parts (procedural.ts) or the authored glTF model
 * (model.ts). The scene drives the moving parts with crank-train signals,
 * attaches modules through `iface`, and places labels at `anchorPoint`, so it
 * never depends on how the parts were made.
 *
 * Coordinates (both builds): y up, crank axis along z through the origin,
 * viewer at +z, exhaust on +x, transfer passage on -x, front half cut away.
 */
import type * as THREE from "three";
import { crownHeight } from "@/modules/visualization/behaviours/slider-crank";
import type { Behavior, Label, VisualizationSpec } from "@/modules/visualization/specification/schema";
import { crankTrainFor, type CrankTrain } from "@/modules/viz-modules/runtime";
import type { EngineInterfaceContext } from "../viz-modules/types";

export type Geometry = {
  r: number;
  l: number;
  pinToCrown: number;
  pistonH: number;
  bore: number;
  headInner: number;
  barrelBottom: number;
  exhaustTop: number;
  transferTop: number;
  crownBDC: number;
  webR: number;
  fins: number;
  ccw: boolean;
  train: CrankTrain;
};

export function readGeometry(spec: VisualizationSpec, behaviors: readonly Behavior[]): Geometry {
  const prop = (type: string) => spec.objects.find((o) => o.type === type)?.properties ?? {};
  const train = crankTrainFor(spec, behaviors);
  if (!train) throw new Error("Nothing drives the engine's crank train");
  const { crank_radius: r, rod_length: l } = train;
  const piston = prop("piston") as { height: number; pin_to_crown: number };
  const cyl = prop("cylinder") as { bore: number; fins: number };
  const exhaust = prop("exhaust_port") as { opens_deg?: number };
  const transfer = prop("transfer_port") as { opens_deg?: number };
  const crank = prop("crankshaft") as { web_radius: number };
  const crownTDC = crownHeight(0, r, l, piston.pin_to_crown);
  return {
    r,
    l,
    pinToCrown: piston.pin_to_crown,
    pistonH: piston.height,
    bore: cyl.bore,
    headInner: crownTDC + 0.1,
    barrelBottom: 0.7,
    exhaustTop: crownHeight(exhaust.opens_deg ?? 100, r, l, piston.pin_to_crown),
    transferTop: crownHeight(transfer.opens_deg ?? 120, r, l, piston.pin_to_crown),
    crownBDC: crownHeight(180, r, l, piston.pin_to_crown),
    webR: crank.web_radius,
    fins: cyl.fins,
    ccw: train.ccw,
    train,
  };
}

/** A built engine, in the scene root's local space. */
export type EngineParts = {
  /** Top-level object per spec object ID: picking, outlines and visibility. */
  groups: Map<string, THREE.Object3D>;
  /** Rotates about z by the crank angle; crank pin at +y at 0°. */
  crank: THREE.Object3D;
  /** Origin at the big end; points along +y at rest. */
  rod: THREE.Object3D;
  /** Placed at y = wrist-pin height + pistonOffset. */
  piston: THREE.Object3D;
  pistonOffset: number;
  /** z of the rod's plane. */
  rodZ: number;
  /** Geometry behind the engine interfaces, for modules. */
  iface: EngineInterfaceContext;
  /** Where a label's leader line points, in root-local space. */
  anchorPoint(label: Label, type: string, out: THREE.Vector3): THREE.Vector3;
  /** Secondary motion that is not part of the crank train (e.g. reed petals). */
  animate?(crankAngleDeg: number): void;
};

/** Object ID by component type, falling back to the type. */
export const idOfType = (spec: VisualizationSpec) => (type: string) => spec.objects.find((o) => o.type === type)?.id ?? type;

export function tag(object: THREE.Object3D, id: string) {
  object.traverse((o) => {
    o.userData.objectId = id;
  });
  return object;
}
