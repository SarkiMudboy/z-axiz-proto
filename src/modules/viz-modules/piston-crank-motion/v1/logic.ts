/**
 * Deterministic, renderer-independent logic for piston-crank-motion@1.
 * Pure functions of the configuration and the cycle phase.
 */
import { crankAngleAt, pinHeight, rodAngle } from "@/modules/visualization/behaviours/slider-crank";
import type { PistonCrankConfig } from "./manifest";

export type CrankTrainSignals = {
  /** Degrees after top dead centre, 0–360. */
  crank_angle_deg: number;
  crank_radius: number;
  rod_length: number;
  /** Wrist-pin height above the crank axis. */
  pin_height: number;
  /** Rod angle from vertical, radians. */
  rod_angle_rad: number;
};

export function pistonCrankSignals(config: PistonCrankConfig, phase: number): CrankTrainSignals {
  const theta = crankAngleAt(phase, { revolutionsPerCycle: config.revolutions_per_cycle, startAngleDeg: config.start_angle_deg });
  return {
    crank_angle_deg: theta,
    crank_radius: config.crank_radius,
    rod_length: config.rod_length,
    pin_height: pinHeight(theta, config.crank_radius, config.rod_length),
    rod_angle_rad: rodAngle(theta, config.crank_radius, config.rod_length),
  };
}
