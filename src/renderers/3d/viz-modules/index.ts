/**
 * 3D module implementations, keyed by the manifest's `implementation["3d"]`
 * (RE-13). Only trusted, bundled code; a specification can select an entry
 * by module ID and version but never supply one.
 *
 * piston-crank-motion@1 has no meshes of its own: it provides the crank
 * signals the template scene moves its parts with (see `crankTrainFor`).
 */
import { createCombustion3D } from "./combustion-v1";
import { createGasFlow3D } from "./gas-flow-v1";
import { createGasFlowArrows3D } from "./gas-flow-v1_1";
import type { Module3DFactory } from "./types";

export const MODULES_3D: Readonly<Record<string, Module3DFactory | "signals">> = {
  "piston-crank-motion@1": "signals",
  "gas-flow@1": createGasFlow3D,
  "gas-flow@1.1": createGasFlowArrows3D,
  "combustion@1": createCombustion3D,
};
