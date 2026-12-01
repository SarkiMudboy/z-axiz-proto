import { describe, expect, it } from "vitest";
import { electricFieldExample } from "@/modules/templates/electric-field/example";
import { electricFieldTemplate } from "@/modules/templates/electric-field/template";
import { validateSpecification } from "@/modules/visualization/validation/validate";
import { normalizeSpec } from "./normalize-spec";

describe("normalizeSpec", () => {
  it("repairs safe mechanical mistakes so a corrupted spec validates", () => {
    const spec = structuredClone(electricFieldExample) as Record<string, unknown>;
    // 1. scene.kind not matching the renderer
    (spec.scene as Record<string, unknown>).kind = "3d";
    // 2. numeric component properties sent as strings, plus an unknown key
    const charge = (spec.objects as Record<string, unknown>[]).find((o) => o.type === "charge")!;
    const props = charge.properties as Record<string, unknown>;
    props.charge = String(props.charge); // "1"
    props.radius = String(props.radius); // "0.17"
    props.bogus = "not a real property";

    // It is invalid before repair...
    expect(validateSpecification(spec).ok).toBe(false);

    // ...and valid after.
    const fixed = normalizeSpec(spec, electricFieldTemplate, "2d");
    expect(validateSpecification(fixed).ok).toBe(true);
  });

  it("leaves an already-valid spec valid", () => {
    const fixed = normalizeSpec(structuredClone(electricFieldExample), electricFieldTemplate, "2d");
    expect(validateSpecification(fixed).ok).toBe(true);
  });
});
