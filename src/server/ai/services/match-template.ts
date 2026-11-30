/**
 * Step 2 — template matching (PRD §7.3 VG-01..VG-04, TP-08). The model ranks
 * the analysed concept against the trusted template catalogue. Its choice is
 * then verified against the registry: an unknown template, an unsupported
 * concept, or a renderer the template does not support all resolve to
 * "unsupported" rather than a fabricated visualization (Journey 5).
 */
import { z } from "zod";
import { getTemplate } from "@/modules/templates/registry";
import type { TemplateDefinition } from "@/modules/templates/types";
import { generateValidated } from "../validate-retry";
import { templateCatalog } from "../registry-context";
import type { ConceptAnalysis } from "./analyse-input";

const MatchResult = z.discriminatedUnion("matched", [
  z.object({
    matched: z.literal(true),
    template_id: z.string(),
    template_version: z.string(),
    concept_id: z.string(),
    renderer: z.enum(["2d", "3d"]),
    confidence: z.number().min(0).max(1),
  }),
  z.object({ matched: z.literal(false), reason: z.string().max(300) }),
]);

export type TemplateMatch =
  | { kind: "matched"; template: TemplateDefinition; conceptId: string; renderer: "2d" | "3d" }
  | { kind: "unsupported"; reason: string };

const SYSTEM =
  "You match an analysed STEM concept to a predefined visualization template. You may ONLY choose a template from the provided catalogue, and only if it genuinely fits the concept. If nothing fits well, return matched:false with a brief reason. Respect each template's supported concepts and renderers. Respond with a single JSON object and nothing else.";

export async function matchTemplate(
  analysis: ConceptAnalysis,
  preferredRenderer: "auto" | "2d" | "3d",
): Promise<TemplateMatch> {
  const catalogue = templateCatalog();
  const prompt = `Analysed concept:
${JSON.stringify(analysis, null, 2)}

User renderer preference: ${preferredRenderer}

Template catalogue (choose from these only):
${JSON.stringify(catalogue, null, 2)}

Pick the best template, or matched:false if none fits. When matched, return: matched:true, template_id, template_version, concept_id (one of that template's concepts), renderer (one the template supports; honour the user's preference when possible), confidence (0..1).`;

  const result = await generateValidated("match", MatchResult, { system: SYSTEM, prompt });

  if (!result.matched) return { kind: "unsupported", reason: result.reason };

  // Verify the model's choice against the trusted registry (never trust it blindly).
  const template = getTemplate(result.template_id, result.template_version);
  if (!template) return { kind: "unsupported", reason: "The selected template is not available." };
  if (!template.concepts.includes(result.concept_id)) {
    return { kind: "unsupported", reason: "The concept is not covered by a supported template." };
  }
  if (!template.renderers.includes(result.renderer)) {
    return { kind: "unsupported", reason: `The ${template.name} template does not support the ${result.renderer} renderer.` };
  }
  return { kind: "matched", template, conceptId: result.concept_id, renderer: result.renderer };
}
