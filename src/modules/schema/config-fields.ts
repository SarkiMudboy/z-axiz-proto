/**
 * Declarative configuration-field format (PRD §21.3; cloud-registry design).
 *
 * A module's configuration schema is a Zod object (code) when authored in the
 * codebase. To author and store a module as pure DATA — e.g. from the AI
 * studio, persisted in the database — its config is expressed as a small,
 * constrained field list here and COMPILED to the same kind of strict Zod
 * object at load. The vocabulary is deliberately narrow (scalars, enums and
 * enum arrays) so nothing executable is ever needed to validate a module.
 *
 * This is the inverse of `z.toJSONSchema`, which already serialises Zod schemas
 * for AI prompt context in `server/ai/registry-context.ts`.
 */
import { z } from "zod";

const FieldName = z.string().regex(/^[a-z0-9][a-z0-9_-]*$/, "lowercase letters, digits, '-' or '_'").max(40);

/** A configuration value: a scalar or a small list of scalars (matches the spec's ConfigValue). */
const ConfigDefault = z.union([z.number(), z.string().max(120), z.boolean(), z.array(z.union([z.number(), z.string().max(60)])).max(12)]);

export const ConfigField = z
  .object({
    name: FieldName,
    type: z.enum(["number", "integer", "boolean", "string", "enum", "enum_array"]),
    description: z.string().max(200).optional(),
    /** number/integer: value bounds. string: max length. enum_array: list-length bounds. */
    min: z.number().optional(),
    max: z.number().optional(),
    /** Allowed values for `enum` / `enum_array`. */
    enum: z.array(z.string().max(60)).min(1).max(24).optional(),
    default: ConfigDefault.optional(),
    /** Fields without a default are required unless this is false. */
    required: z.boolean().optional(),
  })
  .strict()
  .refine((f) => (f.type === "enum" || f.type === "enum_array" ? !!f.enum?.length : true), {
    message: "enum and enum_array fields need a non-empty `enum`.",
  });
export type ConfigField = z.infer<typeof ConfigField>;

export const ConfigFields = z.array(ConfigField).max(20);
export type ConfigFields = z.infer<typeof ConfigFields>;

function compileField(f: ConfigField): z.ZodType {
  let base: z.ZodType;
  switch (f.type) {
    case "number":
    case "integer": {
      let n = f.type === "integer" ? z.number().int() : z.number();
      if (f.min !== undefined) n = n.min(f.min);
      if (f.max !== undefined) n = n.max(f.max);
      base = n;
      break;
    }
    case "boolean":
      base = z.boolean();
      break;
    case "string": {
      let s = z.string();
      if (f.max !== undefined) s = s.max(f.max);
      base = s;
      break;
    }
    case "enum":
      base = z.enum(f.enum as [string, ...string[]]);
      break;
    case "enum_array": {
      let a = z.array(z.enum(f.enum as [string, ...string[]]));
      if (f.min !== undefined) a = a.min(f.min);
      if (f.max !== undefined) a = a.max(f.max);
      base = a;
      break;
    }
    default:
      base = z.unknown();
  }
  if (f.default !== undefined) return base.default(f.default as never);
  if (f.required === false) return base.optional();
  return base;
}

/** Compiles a validated field list to a strict Zod object, defaults and all. */
export function compileFields(fields: readonly ConfigField[]): z.ZodType<Record<string, unknown>> {
  const shape: Record<string, z.ZodType> = {};
  for (const f of fields) shape[f.name] = compileField(f);
  return z.object(shape).strict() as unknown as z.ZodType<Record<string, unknown>>;
}
