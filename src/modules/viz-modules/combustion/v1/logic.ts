/**
 * Deterministic, renderer-independent timing for combustion@1. A pure function
 * of the crank angle and the module configuration: the spark fires a little
 * before top dead centre and the flash fades through the start of the power
 * stroke.
 *
 * Top dead centre is crank angle 0° (= 360°). Ignition begins `advance_deg`
 * before it and the flash lasts `duration_deg` of crank rotation.
 */
import type { CombustionConfig } from "./manifest";

/** Spark/flash intensity 0–1 at a crank angle; 0 outside the ignition window. */
export function sparkIntensity(crankAngleDeg: number, config: CombustionConfig): number {
  const start = (360 - config.advance_deg) % 360; // degrees after TDC where ignition begins
  const delta = (((crankAngleDeg - start) % 360) + 360) % 360; // 0 at ignition, growing through the burn
  if (delta > config.duration_deg) return 0;
  const u = delta / config.duration_deg; // 0 → 1 across the window
  return 1 - u; // brightest at the spark, fading through the burn
}
