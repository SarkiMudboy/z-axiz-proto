import type { z } from "zod";
import type { InterfaceRef } from "@/modules/capabilities/interfaces";
import type { CapabilityId } from "@/modules/capabilities/vocabulary";
import type { BehaviorType, VisualizationSpec } from "@/modules/visualization/specification/schema";
import type { Fidelity } from "@/modules/viz-modules/fidelity";

export type ValidationIssue = {
  /** JSON path into the specification, e.g. "objects.2.properties.bore". */
  path: string;
  message: string;
  code:
    | "schema"
    | "version"
    | "template"
    | "reference"
    | "duplicate"
    | "range"
    | "rule"
    | "module"
    | "binding"
    | "dependency"
    | "coverage";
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
  /** Capability declarations (TP-09, PRD §21.2). */
  capabilities: {
    /** Always provided by the template itself. */
    core: readonly CapabilityId[];
    /** Provided by the template itself, but configurable. */
    optional?: readonly CapabilityId[];
    /**
     * Capabilities the template needs from a module to work at all; the
     * planner always adds a module providing them.
     */
    requires?: readonly CapabilityId[];
  };
  /** Interfaces this template implements for modules (TP-10). */
  interfaces?: readonly InterfaceRef[];
  /** Fidelity of what the template draws itself (PRD §21.8). */
  fidelity: Fidelity;
  /**
   * Kept only so stored specifications that pin it still validate and render
   * (§21.6). Never offered for new generations.
   */
  deprecated?: boolean;
  /** Concept-specific rules (VA-05). Run after all structural checks pass. */
  rules?: (spec: VisualizationSpec) => ValidationIssue[];
};

/** Every capability the template provides itself. */
export const templateCapabilities = (t: TemplateDefinition): readonly CapabilityId[] => [
  ...t.capabilities.core,
  ...(t.capabilities.optional ?? []),
];
