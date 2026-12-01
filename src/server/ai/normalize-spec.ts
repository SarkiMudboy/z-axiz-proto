/**
 * Deterministic spec repair (robustness layer 1). Before a generated spec is
 * validated, this fixes the safe, mechanical mistakes models commonly make —
 * without changing intent. It never invents content; the validator still has
 * the final say, so nothing invalid can slip through.
 *
 * Fixes applied:
 *  - scene.kind forced to match the renderer;
 *  - unknown keys the template component doesn't declare are dropped;
 *  - obvious type slips coerced (numeric strings → numbers, "true"/"false" →
 *    booleans) at both component and top level.
 */
import type { z } from "zod";
import type { TemplateDefinition } from "@/modules/templates/types";
import { VisualizationSpec } from "@/modules/visualization/specification/schema";

type Dict = Record<string, unknown>;

function resolve(root: unknown, path: readonly PropertyKey[]): unknown {
  let cur: unknown = root;
  for (const key of path) {
    if (cur == null || typeof cur !== "object") return undefined;
    cur = (cur as Dict)[key as string];
  }
  return cur;
}

/**
 * Repeatedly parses `value` against `schema`, applying only safe corrections
 * reported by the errors, until it is valid or no further progress is made.
 * Returns the parsed data when it validates, otherwise the best-effort object.
 */
function coerceByErrors<T>(value: unknown, schema: z.ZodType<T>, maxIterations = 6): unknown {
  const current = value;
  for (let i = 0; i < maxIterations; i++) {
    const result = schema.safeParse(current);
    if (result.success) return result.data;

    let changed = false;
    for (const issue of result.error.issues) {
      if (issue.code === "unrecognized_keys") {
        const container = resolve(current, issue.path);
        if (container && typeof container === "object") {
          for (const key of issue.keys) {
            if (key in (container as Dict)) {
              delete (container as Dict)[key];
              changed = true;
            }
          }
        }
      } else if (issue.code === "invalid_type") {
        const parent = resolve(current, issue.path.slice(0, -1));
        const key = issue.path[issue.path.length - 1];
        if (!parent || typeof parent !== "object" || key == null) continue;
        const val = (parent as Dict)[key as string];
        if (issue.expected === "number" && typeof val === "string" && val.trim() !== "" && !Number.isNaN(Number(val))) {
          (parent as Dict)[key as string] = Number(val);
          changed = true;
        } else if (issue.expected === "boolean" && (val === "true" || val === "false")) {
          (parent as Dict)[key as string] = val === "true";
          changed = true;
        }
      }
    }
    if (!changed) break;
  }
  return current;
}

export function normalizeSpec(raw: unknown, template: TemplateDefinition, renderer: "2d" | "3d"): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const spec = structuredClone(raw) as Dict;

  // The scene kind must equal the renderer; the server owns the renderer.
  if (spec.scene && typeof spec.scene === "object") {
    (spec.scene as Dict).kind = renderer;
  }

  // Component-level: strip unknown props and coerce types the template declares.
  if (Array.isArray(spec.objects)) {
    for (const obj of spec.objects as Dict[]) {
      const component = obj && typeof obj === "object" ? template.components[obj.type as string] : undefined;
      if (component && obj.properties && typeof obj.properties === "object") {
        obj.properties = coerceByErrors(obj.properties, component.properties);
      }
    }
  }

  // Top-level: fix scene/number/boolean slips the root schema would reject.
  return coerceByErrors(spec, VisualizationSpec);
}
