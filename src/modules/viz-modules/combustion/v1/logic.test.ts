import { describe, expect, it } from "vitest";
import { CombustionConfig } from "./manifest";
import { sparkIntensity } from "./logic";

describe("combustion spark timing", () => {
  const config = CombustionConfig.parse({}); // advance 15°, duration 40°

  it("fires just before top dead centre and fades through the power stroke", () => {
    expect(sparkIntensity(345, config)).toBeCloseTo(1, 5); // ignition begins 15° before TDC
    expect(sparkIntensity(0, config)).toBeCloseTo(0.625, 5); // partway through at TDC
    expect(sparkIntensity(25, config)).toBeCloseTo(0, 5); // window closed
  });

  it("is silent through the rest of the cycle", () => {
    for (const deg of [60, 120, 180, 240, 300]) {
      expect(sparkIntensity(deg, config)).toBe(0);
    }
  });

  it("decreases monotonically across its window", () => {
    let prev = Infinity;
    for (let d = 345; d <= 360 + 24; d += 3) {
      const v = sparkIntensity(d % 360, config);
      expect(v).toBeLessThanOrEqual(prev + 1e-9);
      prev = v;
    }
  });
});
