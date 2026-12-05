import { describe, expect, it } from "vitest";
import { electricFieldExample } from "@/modules/templates/electric-field/example";
import { simplePendulumExample } from "@/modules/templates/simple-pendulum/example";
import { twoStrokeEngineExample } from "@/modules/templates/two-stroke-engine/example";
import { twoStrokeEngineExampleV1_0 } from "@/modules/templates/two-stroke-engine/example.v1_0.fixture";
import { VisualizationSpec } from "../specification/schema";
import {
  cycleSeconds,
  defaultParameterValues,
  formatClock,
  resolveBehaviors,
  resolveObjects,
  segmentStageAt,
  valuesForStage,
  wrapToStage,
} from "./runtime";

const pendulum = VisualizationSpec.parse(simplePendulumExample);
const field = VisualizationSpec.parse(electricFieldExample);
const engine = VisualizationSpec.parse(twoStrokeEngineExample);
const engineV1_0 = VisualizationSpec.parse(twoStrokeEngineExampleV1_0);

describe("runtime", () => {
  it("derives the pendulum cycle from the length parameter", () => {
    const values = defaultParameterValues(pendulum);
    expect(cycleSeconds(pendulum, resolveBehaviors(pendulum, values))).toBeCloseTo(2.006, 3);
    expect(cycleSeconds(pendulum, resolveBehaviors(pendulum, { ...values, length: 0.25 }))).toBeCloseTo(1.003, 3);
  });

  it("applies the field arrangement choice to charge visibility", () => {
    const single = resolveObjects(field, valuesForStage(defaultParameterValues(field), field.learning_stages[0]), field.learning_stages[0]);
    expect(single.visible.get("q-neg")).toBe(false);
    const like = resolveObjects(field, { arrangement: "like" }, field.learning_stages[1]);
    expect(like.visible.get("q-neg")).toBe(false);
    expect(like.visible.get("q-pos-2")).toBe(true);
  });

  it("shows 1.0 engine gas objects only during their stage", () => {
    const power = engineV1_0.learning_stages.find((s) => s.id === "power")!;
    const { visible } = resolveObjects(engineV1_0, {}, power);
    expect(visible.get("gas-combustion")).toBe(true);
    expect(visible.get("gas-compression")).toBe(false);
  });

  it("finds the engine stage from the cycle phase", () => {
    expect(engine.learning_stages[segmentStageAt(engine, 0.1)].id).toBe("upstroke");
    expect(engine.learning_stages[segmentStageAt(engine, 0.6)].id).toBe("power");
    expect(engine.learning_stages[segmentStageAt(engine, 0.8)].id).toBe("exhaust");
    expect(engine.learning_stages[segmentStageAt(engine, 0.9)].id).toBe("transfer");
  });

  it("keeps loop stages inside their range", () => {
    const loop = { ...pendulum.learning_stages[2], playback: { mode: "loop" as const, start: 0.2, end: 0.6 } };
    expect(wrapToStage(loop, 0.7)).toBeCloseTo(0.3, 10);
  });

  it("formats the playback clock", () => {
    expect(formatClock(1.4)).toBe("0:01.4");
    expect(formatClock(62.05)).toBe("1:02.0");
  });
});
