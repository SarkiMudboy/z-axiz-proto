import type * as THREE from "three";
import type { ModuleInstance, VisualizationSpec } from "@/modules/visualization/specification/schema";
import type { CrankTrainSignals } from "@/modules/viz-modules/piston-crank-motion/v1/logic";

type Box = { center: [number, number, number]; size: [number, number, number] };

/**
 * What an engine template's 3D scene exposes to modules: the geometry behind
 * the engine interfaces (gas volumes, ports, combustion chamber). Modules
 * read this, never the scene's meshes.
 */
export type EngineInterfaceContext = {
  /** engine.gas_volumes: the space above the crown and the crankcase. */
  chamber: { radius: number; headY: number };
  crankcase: { radius: number; depth: number };
  /** engine.ports: the passages gas flows through. */
  exhaustDuct: Box;
  transferPassage: Box;
  /** engine.combustion_chamber: the spark gap, just below the head on the axis. */
  sparkGap: [number, number, number];
};

export type ModuleFrame = {
  signals: CrankTrainSignals;
  /** Current piston crown height. */
  crownY: number;
  /** False while a learning stage hides this module instance. */
  visible: boolean;
};

/** A module's trusted 3D implementation, attached to the template's scene. */
export type Module3D = {
  object: THREE.Object3D;
  update(frame: ModuleFrame): void;
};

export type Module3DFactory = (args: {
  instance: ModuleInstance;
  spec: VisualizationSpec;
  ctx: EngineInterfaceContext;
}) => Module3D;
