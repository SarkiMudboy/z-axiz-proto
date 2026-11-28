import { describe, expect, it } from "vitest";
import { z } from "zod";
import { BEHAVIOR_TYPES, VisualizationSpec } from "./schema";

describe("Visualization Specification schema", () => {
  it("exposes the trusted behaviour registry", () => {
    expect(BEHAVIOR_TYPES).toEqual(["harmonic_motion", "rotation", "slider_crank", "vector_field", "visibility"]);
  });

  // The published JSON Schema is generated from Zod (PRD §20.2), never edited
  // by hand. `npm run schema:generate` rewrites it; this test fails on drift.
  it("matches the generated JSON Schema", async () => {
    const jsonSchema = z.toJSONSchema(VisualizationSpec, { io: "input", target: "draft-2020-12" });
    const published = {
      $id: "https://z-axis.app/schemas/visualization-spec.v1.json",
      title: "z-axis Visualization Specification v1",
      ...jsonSchema,
    };
    await expect(JSON.stringify(published, null, 2) + "\n").toMatchFileSnapshot(
      "../../../../schemas/visualization-spec.v1.json",
    );
  });
});
