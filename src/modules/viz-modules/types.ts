/**
 * Visualization module manifests (PRD §21.3, MO-01..MO-09).
 *
 * A module is a reusable, independently versioned, trusted capability. Its
 * manifest is data (validated with Zod when the registry loads) plus two code
 * references the registry owns: the configuration schema and optional
 * deterministic rules. Implementations are trusted application code, looked
 * up by the `implementation` keys; a specification can only name a registered
 * module by ID and version, never supply code.
 */
import { z } from "zod";
import { CapabilityId } from "@/modules/capabilities/vocabulary";
import { InterfaceRef } from "@/modules/capabilities/interfaces";
import { compileFields, ConfigFields } from "@/modules/schema/config-fields";
import type { ValidationIssue } from "@/modules/templates/types";
import type { VisualizationSpec, VisualObject } from "@/modules/visualization/specification/schema";
import { Fidelity } from "./fidelity";

const ModuleId = z.string().regex(/^[a-z0-9][a-z0-9-]*$/);
const Version = z.string().regex(/^\d+\.\d+$/);
const RendererKind = z.enum(["2d", "3d"]);

export const ModuleManifestData = z
  .object({
    id: ModuleId,
    name: z.string().min(1).max(60),
    /** Also used in AI prompt context. */
    description: z.string().min(1).max(300),
    version: Version,
    /** Instance ID the composer gives this module in a specification. */
    default_instance_id: z.string().regex(/^[a-z0-9][a-z0-9_-]*$/),
    provides: z.array(CapabilityId).min(1),
    renderers: z.array(RendererKind).min(1),
    /** Interfaces the template must expose (matched by major version). */
    requires_interfaces: z.array(InterfaceRef).min(1),
    /** Optional explicit allow-list. Interfaces are preferred. */
    compatible_templates: z.array(z.string()).optional(),
    /** Roles this module binds, each taken from one required interface. */
    bindings: z.record(z.string(), z.object({ interface: z.string() }).strict()),
    signals: z
      .object({
        reads: z.array(z.string()).default([]),
        provides: z.array(z.string()).default([]),
      })
      .strict(),
    dependencies: z.array(z.object({ id: ModuleId, major: z.number().int().min(1) }).strict()).default([]),
    fidelity: Fidelity,
    /** Trusted implementation key per renderer. */
    implementation: z.partialRecord(RendererKind, z.string()),
    /**
     * Declarative configuration schema, for modules authored as data (e.g. from
     * the studio / database). Built-in manifests use their `config_schema` Zod
     * object instead; `manifestFromData` compiles this into one at load.
     */
    config_fields: ConfigFields.optional(),
    assumptions: z.array(z.string().max(200)).default([]),
    limitations: z.array(z.string().max(200)).default([]),
  })
  .strict();

export type ModuleManifestData = z.infer<typeof ModuleManifestData>;

/** What a module's rules see: its parsed config and the objects it is bound to. */
export type ModuleRuleContext<C> = {
  config: C;
  bound: Readonly<Record<string, VisualObject | readonly VisualObject[] | undefined>>;
  spec: VisualizationSpec;
  /** JSON path of the module instance, for issue paths. */
  path: string;
};

export type ModuleManifest<C = Record<string, unknown>> = ModuleManifestData & {
  /** Strict Zod object with defaults for every field the composer may omit. */
  config_schema: z.ZodType<C>;
  rules?: (ctx: ModuleRuleContext<C>) => ValidationIssue[];
};

export const moduleKey = (id: string, version: string) => `${id}@${version}`;
export const majorOf = (version: string) => Number(version.split(".")[0]);

/**
 * Builds a runtime manifest from a pure-data manifest (e.g. a database row).
 * The configuration schema is compiled from `config_fields`; data manifests
 * carry no imperative `rules` (only built-in, code manifests do).
 */
export function manifestFromData(data: ModuleManifestData): ModuleManifest {
  return {
    ...data,
    config_schema: (data.config_fields ? compileFields(data.config_fields) : z.object({}).strict()) as z.ZodType<Record<string, unknown>>,
  };
}
