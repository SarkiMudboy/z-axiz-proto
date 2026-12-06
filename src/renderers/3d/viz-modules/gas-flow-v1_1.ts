/**
 * Trusted 3D implementation of gas-flow@1.1 (illustrative). The coloured gas
 * regions of gas-flow@1, plus animated direction-of-flow arrows tracing the
 * fresh fuel–air charge in through the intake, up the transfer passage, and the
 * burnt gas out through the exhaust. Each stream shows only while its phase is
 * active, and the arrows advance with the crank angle.
 */
import * as THREE from "three";
import { activeGasPhases, portTiming } from "@/modules/viz-modules/gas-flow/v1/logic";
import { GasFlowConfigV1_1, type GasPhase } from "@/modules/viz-modules/gas-flow/v1/manifest";
import type { VisualObject } from "@/modules/visualization/specification/schema";
import { buildGasRegions, fitColumns } from "./gas-flow-v1";
import type { EngineInterfaceContext, Module3DFactory } from "./types";

// Fresh charge (the fuel–air mixture) is green; burnt gas is a warm grey.
const FRESH = 0xa3ae8a;
const BURNT = 0x9a8f80;
const ARROWS = 3;
const FLOW_SPEED = 1.8;

type Vec3 = [number, number, number];

/** A line of arrowheads travelling start → end, shown while a phase is active. */
function arrowStream(start: Vec3, end: Vec3, color: number): { group: THREE.Group; update(t: number): void } {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const dir = b.clone().sub(a);
  const length = dir.length();
  dir.normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  const geo = new THREE.ConeGeometry(0.06, 0.16, 12);

  const group = new THREE.Group();
  const cones: THREE.Mesh[] = [];
  for (let i = 0; i < ARROWS; i++) {
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, transparent: true, opacity: 0, depthWrite: false }),
    );
    mesh.quaternion.copy(quat);
    group.add(mesh);
    cones.push(mesh);
  }

  return {
    group,
    update(t: number) {
      cones.forEach((cone, i) => {
        const frac = (i / ARROWS + t) % 1;
        cone.position.copy(a).addScaledVector(dir, length * frac);
        // Fade in and out at the ends of the path.
        (cone.material as THREE.MeshStandardMaterial).opacity = Math.sin(frac * Math.PI) * 0.9;
      });
    },
  };
}

/** Flow streams keyed by the gas phase that drives them. */
function buildStreams(ctx: EngineInterfaceContext): Map<GasPhase, ReturnType<typeof arrowStream>> {
  const streams = new Map<GasPhase, ReturnType<typeof arrowStream>>();
  const ex = ctx.exhaustDuct;
  const tr = ctx.transferPassage;

  // Fresh mixture drawn into the crankcase through the intake.
  streams.set(
    "intake",
    arrowStream([-(ctx.crankcase.radius + 0.3), -0.3, 0.02], [-ctx.crankcase.radius * 0.15, -0.12, -ctx.crankcase.depth * 0.6], FRESH),
  );
  // Fresh mixture up the transfer passage into the cylinder.
  streams.set(
    "transfer",
    arrowStream([tr.center[0], tr.center[1] - tr.size[1] / 2, tr.center[2]], [tr.center[0] * 0.4, ctx.chamber.headY - 0.4, 0.02], FRESH),
  );
  // Burnt gas out through the exhaust duct.
  streams.set(
    "exhaust",
    arrowStream([ex.center[0] - ex.size[0] / 2, ex.center[1], ex.center[2]], [ex.center[0] + ex.size[0] / 2 + 0.35, ex.center[1], ex.center[2]], BURNT),
  );
  return streams;
}

export const createGasFlowArrows3D: Module3DFactory = ({ instance, spec, ctx }) => {
  const config = GasFlowConfigV1_1.parse(instance.config);
  const byId = (id: unknown) => spec.objects.find((o) => o.id === id) as VisualObject | undefined;
  const timing = portTiming({
    exhaust_port: byId(instance.bindings.exhaust_port),
    transfer_port: byId(instance.bindings.transfer_port),
  });

  const regions = buildGasRegions(ctx, config.phases);
  const root = new THREE.Group();
  regions.forEach((g) => root.add(g));

  const phases = new Set(config.phases);
  const streams = config.arrows ? buildStreams(ctx) : new Map<GasPhase, ReturnType<typeof arrowStream>>();
  for (const [phase, s] of streams) {
    if (!phases.has(phase)) {
      streams.delete(phase);
      continue;
    }
    s.group.visible = false;
    root.add(s.group);
  }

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
      const t = ((signals.crank_angle_deg / 360) * FLOW_SPEED) % 1;
      for (const [phase, s] of streams) {
        s.group.visible = active.has(phase);
        if (s.group.visible) s.update(t);
      }
    },
  };
};
