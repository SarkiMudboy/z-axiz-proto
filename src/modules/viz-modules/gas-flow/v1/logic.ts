/**
 * Deterministic gas timing for gas-flow@1, from the crank angle and the
 * ports' opening angles. Ports open and close symmetrically about bottom dead
 * centre, because the piston uncovers and covers them at the same height.
 *
 *   combustion   0° → exhaust opens          (power stroke)
 *   exhaust      exhaust opens → closes      (blowdown and scavenging)
 *   transfer     transfer opens → closes     (fresh charge enters)
 *   compression  exhaust closes → 360°       (piston rising, ports shut)
 *   intake       180° → 360°                 (piston rising, crankcase fills)
 */
import type { GasPhase } from "./manifest";

export type PortTiming = { exhaustOpensDeg: number; transferOpensDeg: number };

export function activeGasPhases(crankAngleDeg: number, timing: PortTiming): Set<GasPhase> {
  const a = ((crankAngleDeg % 360) + 360) % 360;
  const e = timing.exhaustOpensDeg;
  const t = timing.transferOpensDeg;
  const active = new Set<GasPhase>();
  if (a < e) active.add("combustion");
  if (a >= e && a < 360 - e) active.add("exhaust");
  if (a >= t && a < 360 - t) active.add("transfer");
  if (a >= 360 - e) active.add("compression");
  if (a >= 180) active.add("intake");
  return active;
}

/** Reads the port timing from the objects bound to the ports. */
export function portTiming(bound: {
  exhaust_port?: { properties: Record<string, unknown> };
  transfer_port?: { properties: Record<string, unknown> };
}): PortTiming {
  const num = (v: unknown, d: number) => (typeof v === "number" ? v : d);
  return {
    exhaustOpensDeg: num(bound.exhaust_port?.properties.opens_deg, 100),
    transferOpensDeg: num(bound.transfer_port?.properties.opens_deg, 120),
  };
}
