/**
 * Simple pendulum, small-angle model (behaviour `harmonic_motion`).
 *
 * θ(t) = θ₀ · cos(2π t / T),  T = 2π √(L / g)
 *
 * Valid for small amplitudes (θ₀ ≲ 15°), no friction or air resistance, a
 * point mass on a massless rigid arm. The specification states these
 * assumptions; the template rejects amplitudes outside the valid range.
 */

/** Period in seconds. */
export function pendulumPeriod(lengthM: number, gravity = 9.81): number {
  return 2 * Math.PI * Math.sqrt(lengthM / gravity);
}

/**
 * Angular displacement in radians at a phase of the cycle (0–1).
 * Phase 0 is the released position (θ = +θ₀); 0.25 passes equilibrium.
 */
export function pendulumAngle(phase: number, amplitudeDeg: number): number {
  return ((amplitudeDeg * Math.PI) / 180) * Math.cos(2 * Math.PI * phase);
}

/** Bob position relative to the pivot (y up), in the same units as L. */
export function bobPosition(lengthM: number, angleRad: number): [number, number] {
  return [lengthM * Math.sin(angleRad), -lengthM * Math.cos(angleRad)];
}

/** Angular velocity (rad/s) at a phase — used to explain "fastest at the bottom". */
export function pendulumAngularVelocity(phase: number, amplitudeDeg: number, period: number): number {
  return (-((amplitudeDeg * Math.PI) / 180) * (2 * Math.PI) / period) * Math.sin(2 * Math.PI * phase);
}
