/**
 * Simulation fidelity (PRD §21.8). A visualization shows the lowest level
 * among its template and modules. The prototype never claims physics-based
 * fidelity.
 */
import { z } from "zod";

export const Fidelity = z.enum(["illustrative", "educational", "physics_based"]);
export type Fidelity = z.infer<typeof Fidelity>;

/** `ideal_model` is the v1.0 name for `educational`, kept so stored specs stay valid. */
export type FidelityLevel = Fidelity | "ideal_model";

const RANK: Record<FidelityLevel, number> = { illustrative: 0, educational: 1, ideal_model: 1, physics_based: 2 };

export const fidelityRank = (level: FidelityLevel) => RANK[level];

export function lowestFidelity(levels: readonly FidelityLevel[]): Fidelity {
  let lowest: Fidelity = "physics_based";
  for (const l of levels) {
    const normal: Fidelity = l === "ideal_model" ? "educational" : l;
    if (RANK[normal] < RANK[lowest]) lowest = normal;
  }
  return lowest;
}

/** Student-facing copy (PRD §14). */
export const FIDELITY_COPY: Record<Fidelity, { badge: string; description: string }> = {
  illustrative: { badge: "Illustrative", description: "Illustrative. Shows what happens, not exact values." },
  educational: {
    badge: "Simplified model",
    description: "Simplified model. Motion follows the real relationships, but some effects are left out.",
  },
  physics_based: { badge: "Physics-based", description: "Computed from a physical simulation." },
};

export const fidelityCopy = (level: FidelityLevel) => FIDELITY_COPY[level === "ideal_model" ? "educational" : level];
