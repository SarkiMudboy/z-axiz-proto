/**
 * Trusted 3D implementation of gas-flow@1 (illustrative). Builds coloured gas
 * regions from the engine interface context and shows each one while the
 * module's deterministic timing says that phase is active.
 *
 * `buildGasRegions` is shared with the template 1.0 path, where stored specs
 * describe gas as objects revealed by learning stages instead.
 */
import * as THREE from "three";
import { activeGasPhases, portTiming } from "@/modules/viz-modules/gas-flow/v1/logic";
import { GasFlowConfig, type GasPhase } from "@/modules/viz-modules/gas-flow/v1/manifest";
import type { VisualObject } from "@/modules/visualization/specification/schema";
import type { EngineInterfaceContext, Module3DFactory } from "./types";

// Exhaust is a warm grey: the cylinder's inner wall is dark grey, so a dark
// exhaust colour would disappear against it.
const COLOR = { intake: 0xa3ae8a, combustion: 0x6e8a1a, combustionCore: 0xa3be2a, exhaust: 0x9a8f80 };

const gasMat = (color: number, emissive = 0) =>
  new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: emissive ? 0.6 : 0,
    transparent: true,
    opacity: 0.78,
    roughness: 1,
    depthWrite: false,
    // Columns are the back half of a cylinder: seen from the front, only
    // their inner faces point at the camera.
    side: THREE.DoubleSide,
  });

/** Back half-column above the crown, unit height; rescaled every frame. */
function column(ctx: EngineInterfaceContext, color: number, emissive = 0) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(ctx.chamber.radius, ctx.chamber.radius, 1, 40, 1, false, Math.PI / 2, Math.PI),
    gasMat(color, emissive),
  );
  m.userData.column = true;
  return m;
}

function box(b: EngineInterfaceContext["exhaustDuct"], color: number) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(...b.size), gasMat(color));
  m.position.set(...b.center);
  return m;
}

/** One group per gas phase, all hidden. */
export function buildGasRegions(ctx: EngineInterfaceContext, phases: readonly GasPhase[]): Map<GasPhase, THREE.Group> {
  const out = new Map<GasPhase, THREE.Group>();
  for (const phase of phases) {
    const g = new THREE.Group();
    if (phase === "intake") {
      const disc = new THREE.Mesh(new THREE.CircleGeometry(ctx.crankcase.radius - 0.02, 48), gasMat(COLOR.intake));
      disc.position.z = -ctx.crankcase.depth + 0.01;
      g.add(disc);
    } else if (phase === "combustion") {
      g.add(column(ctx, COLOR.combustion, COLOR.combustionCore));
    } else if (phase === "exhaust") {
      g.add(column(ctx, COLOR.exhaust), box(ctx.exhaustDuct, COLOR.exhaust));
    } else if (phase === "transfer") {
      g.add(column(ctx, COLOR.intake), box(ctx.transferPassage, COLOR.intake));
    } else {
      g.add(column(ctx, COLOR.intake));
    }
    g.visible = false;
    out.set(phase, g);
  }
  return out;
}

/** Fits the columns between the crown and the head. */
export function fitColumns(group: THREE.Object3D, crownY: number, headY: number) {
  const h = Math.max(headY - crownY, 0.01);
  for (const o of group.children) {
    if (!o.userData.column) continue;
    o.scale.y = h;
    o.position.y = crownY + h / 2;
  }
}

export const createGasFlow3D: Module3DFactory = ({ instance, spec, ctx }) => {
  const config = GasFlowConfig.parse(instance.config);
  const byId = (id: unknown) => spec.objects.find((o) => o.id === id) as VisualObject | undefined;
  const timing = portTiming({
    exhaust_port: byId(instance.bindings.exhaust_port),
    transfer_port: byId(instance.bindings.transfer_port),
  });
  const regions = buildGasRegions(ctx, config.phases);
  const root = new THREE.Group();
  regions.forEach((g) => root.add(g));

  return {
    object: root,
    update({ signals, crownY, visible }) {
      root.visible = visible;
      if (!visible) return;
      const active = activeGasPhases(signals.crank_angle_deg, timing);
      for (const [phase, g] of regions) {
        g.visible = active.has(phase);
        if (g.visible) fitColumns(g, crownY, ctx.chamber.headY);
      }
    },
  };
};
