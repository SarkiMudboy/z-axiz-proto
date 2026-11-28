import { describe, expect, it } from "vitest";
import { traceFieldLines, type PointCharge } from "./electric-field";
import { pendulumAngle, pendulumPeriod } from "./pendulum";
import { crankAngleAt, pinHeight, rodAngle } from "./slider-crank";

describe("pendulum", () => {
  it("has a period of ≈ 2.01 s for L = 1.00 m, g = 9.81 (matches the concept card)", () => {
    expect(pendulumPeriod(1, 9.81)).toBeCloseTo(2.006, 3);
  });

  it("scales with √L: four times the length doubles the period", () => {
    expect(pendulumPeriod(4) / pendulumPeriod(1)).toBeCloseTo(2, 10);
  });

  it("starts at +θ₀, crosses equilibrium at a quarter period and reaches −θ₀ at half", () => {
    expect(pendulumAngle(0, 10)).toBeCloseTo((10 * Math.PI) / 180, 10);
    expect(pendulumAngle(0.25, 10)).toBeCloseTo(0, 10);
    expect(pendulumAngle(0.5, 10)).toBeCloseTo((-10 * Math.PI) / 180, 10);
  });
});

describe("slider-crank", () => {
  const r = 0.42;
  const l = 1.55;

  it("puts the wrist pin at l + r at TDC and l − r at BDC (stroke = 2r)", () => {
    expect(pinHeight(0, r, l)).toBeCloseTo(l + r, 10);
    expect(pinHeight(180, r, l)).toBeCloseTo(l - r, 10);
  });

  it("keeps the rod straight at TDC and BDC and angled in between", () => {
    expect(rodAngle(0, r, l)).toBeCloseTo(0, 10);
    expect(rodAngle(180, r, l)).toBeCloseTo(0, 10);
    expect(Math.abs(rodAngle(90, r, l))).toBeCloseTo(Math.asin(r / l), 10);
  });

  it("moves the piston monotonically down from TDC to BDC", () => {
    let prev = Infinity;
    for (let a = 0; a <= 180; a += 5) {
      const h = pinHeight(a, r, l);
      expect(h).toBeLessThanOrEqual(prev + 1e-12);
      prev = h;
    }
  });

  it("maps the engine cycle phase to crank angle from BDC", () => {
    const opts = { revolutionsPerCycle: 1, startAngleDeg: 180 };
    expect(crankAngleAt(0, opts)).toBeCloseTo(180);
    expect(crankAngleAt(0.5, opts)).toBeCloseTo(0);
    expect(crankAngleAt(0.7778, opts)).toBeCloseTo(100, 1); // exhaust port opens
  });
});

describe("electric field lines", () => {
  const bounds: [number, number, number, number] = [-4, -3.7, 4, 3.7];
  const dipole: PointCharge[] = [
    { id: "p", q: 1, position: [-0.86, 0], radius: 0.17 },
    { id: "n", q: -1, position: [0.86, 0], radius: 0.17 },
  ];

  it("starts lines on the positive charge in proportion to |q|", () => {
    const lines = traceFieldLines(dipole, { bounds, linesPerUnitCharge: 14 });
    expect(lines).toHaveLength(14);
    expect(lines.every((l) => l.from === "p")).toBe(true);
  });

  it("ends lines close to the axis on the negative charge", () => {
    const lines = traceFieldLines(dipole, { bounds, linesPerUnitCharge: 14 });
    // Lines leaving within ±60° of the axis toward −q must terminate on it.
    const inner = lines.filter((l) => Math.abs(Math.atan2(l.points[1][1] - 0, l.points[1][0] + 0.86)) < Math.PI / 3);
    expect(inner.length).toBeGreaterThan(0);
    expect(inner.every((l) => l.to === "n")).toBe(true);
  });

  it("is mirror-symmetric for a symmetric dipole", () => {
    const lines = traceFieldLines(dipole, { bounds, linesPerUnitCharge: 14 });
    const ends = lines.filter((l) => l.to === "n").length;
    expect(ends % 2).toBe(0);
  });

  it("traces backwards from a lone negative charge so arrows still point along E", () => {
    const lines = traceFieldLines([{ id: "n", q: -1, position: [0, 0], radius: 0.17 }], { bounds, linesPerUnitCharge: 8 });
    expect(lines).toHaveLength(8);
    for (const l of lines) {
      const first = Math.hypot(...l.points[0]);
      const last = Math.hypot(...l.points[l.points.length - 1]);
      expect(first).toBeGreaterThan(last); // runs inward, toward the charge
    }
  });
});
