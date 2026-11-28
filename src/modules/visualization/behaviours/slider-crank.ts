/**
 * Slider-crank kinematics (behaviours `rotation` + `slider_crank`).
 *
 * Crank angle θ is measured from top dead centre (TDC). With crank radius r
 * and connecting-rod length l (centre to centre), the wrist-pin height above
 * the crank axis is
 *
 *   x(θ) = r cos θ + √(l² − r² sin² θ)
 *
 * and the rod's angle from the cylinder axis is φ = asin(r sin θ / l).
 * This is exact rigid-body geometry, so the piston and crank stay in step.
 */

const TAU = Math.PI * 2;

export const deg = (d: number) => (d * Math.PI) / 180;
export const rad2deg = (r: number) => (r * 180) / Math.PI;

/**
 * Crank angle in degrees (0–360, from TDC, measured in the direction of
 * rotation) at a phase of the cycle. Rotation direction only affects how the
 * renderer orients the model, not this angle.
 */
export function crankAngleAt(phase: number, opts: { revolutionsPerCycle: number; startAngleDeg: number }): number {
  return wrapDeg(opts.startAngleDeg + phase * opts.revolutionsPerCycle * 360);
}

/** Wrist-pin height above the crank axis. */
export function pinHeight(crankAngleDeg: number, r: number, l: number): number {
  const t = deg(crankAngleDeg);
  const s = r * Math.sin(t);
  return r * Math.cos(t) + Math.sqrt(l * l - s * s);
}

/** Connecting-rod angle from the cylinder axis, in radians. */
export function rodAngle(crankAngleDeg: number, r: number, l: number): number {
  return Math.asin((r * Math.sin(deg(crankAngleDeg))) / l);
}

/** Crank-pin position relative to the crank axis: [lateral, vertical]. */
export function crankPin(crankAngleDeg: number, r: number): [number, number] {
  const t = deg(crankAngleDeg);
  return [r * Math.sin(t), r * Math.cos(t)];
}

/**
 * Height (above the crank axis) of the piston crown at a crank angle.
 * Used to place ports so they open at the specified crank angles:
 * a port's top edge sits exactly where the crown uncovers it.
 */
export function crownHeight(crankAngleDeg: number, r: number, l: number, pinToCrown: number): number {
  return pinHeight(crankAngleDeg, r, l) + pinToCrown;
}

/** Normalises any angle into 0–360. */
export function wrapDeg(d: number): number {
  return ((d % 360) + 360) % 360;
}

export { TAU };
