import type { z } from "zod";
import type { BehaviorType, VisualizationSpec } from "@/modules/visualization/specification/schema";

export type ValidationIssue = {
  /** JSON path into the specification, e.g. "objects.2.properties.bore". */
  path: string;
  message: string;
  code: "schema" | "version" | "template" | "reference" | "duplicate" | "range" | "rule";
};

/** A component a template knows how to render (TP-04). */
export type ComponentDefinition = {
  name: string;
  /** Strict Zod object for `object.properties` (TP-05). */
  properties: z.ZodType;
  /** Named points that labels may attach to. */
  anchors?: readonly string[];
  min?: number;
  max?: number;
};

/**
 * A trusted, reusable definition of how a concept is visualized (CLAUDE.md
 * §7). Templates are separate from the specifications that configure them.
 */
export type TemplateDefinition = {
  id: string;
  version: string;
  name: string;
  subject: string;
  /** Concept IDs this template can show (TP-03). */
  concepts: readonly string[];
  renderers: readonly ("2d" | "3d")[];
  components: Record<string, ComponentDefinition>;
  /** Allowed behaviours and the component types they may target. */
  behaviors: Partial<Record<BehaviorType, { targetTypes: readonly string[] }>>;
  /** Concept-specific rules (VA-05). Run after all structural checks pass. */
  rules?: (spec: VisualizationSpec) => ValidationIssue[];
};
