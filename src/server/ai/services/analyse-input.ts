/**
 * Step 1 — input understanding (PRD §7.2, AI-01..AI-09). A multimodal model
 * interprets the image and/or text and returns a structured concept analysis.
 * Uncertainty is reported, never hidden (AI-08, AI-09); the match step decides
 * whether the concept is supported.
 */
import { z } from "zod";
import { generateValidated } from "../validate-retry";
import type { AiImage } from "../types";

export const ConceptAnalysis = z.object({
  subject: z.string().min(1).max(60),
  concept: z.string().min(1).max(120),
  summary: z.string().min(1).max(400),
  components: z.array(z.object({ name: z.string().max(60), role: z.string().max(80).optional() })).max(20).default([]),
  relationships: z
    .array(z.object({ from: z.string().max(60), to: z.string().max(60), relation: z.string().max(60) }))
    .max(20)
    .default([]),
  suggested_renderer: z.enum(["2d", "3d"]),
  confidence: z.number().min(0).max(1),
  uncertain: z.boolean(),
  notes: z.string().max(300).optional(),
});
export type ConceptAnalysis = z.infer<typeof ConceptAnalysis>;

const SYSTEM =
  "You are a STEM diagram analyst for an educational visualization tool. You interpret a textbook image and/or a short topic and identify the underlying scientific concept, its components and their relationships. Be precise and scientific. If the input is ambiguous or you are not confident, set uncertain to true and lower confidence rather than guessing. Respond with a single JSON object and nothing else.";

export type AnalyseInput = {
  inputType: "image" | "text";
  text?: string | null;
  context?: string | null;
  image?: AiImage;
};

export function analyseInput(input: AnalyseInput): Promise<ConceptAnalysis> {
  const instruction = input.context ? `\nUser instruction: ${input.context}` : "";
  const prompt =
    input.inputType === "image"
      ? `Analyse the attached textbook image.${instruction}\n\nReturn JSON with: subject, concept, summary (one sentence a student would understand), components (name + role), relationships (from, to, relation), suggested_renderer ("2d" or "3d"), confidence (0..1), uncertain (boolean), notes (optional).`
      : `Analyse this STEM topic: "${input.text}".${instruction}\n\nReturn JSON with: subject, concept, summary (one sentence a student would understand), components (name + role), relationships (from, to, relation), suggested_renderer ("2d" or "3d"), confidence (0..1), uncertain (boolean), notes (optional).`;

  return generateValidated("understand", ConceptAnalysis, {
    system: SYSTEM,
    prompt,
    image: input.image,
  });
}
