/**
 * Step 1 — input understanding, template selection and capability mapping
 * (PRD §7.2, §7.3, §21.7 steps 1–4) in ONE model call.
 *
 * These used to be two sequential calls (analyse, then match). Both run on
 * the same fast model and the second only re-read the first's output, so
 * merging them removes a full round trip from every generation.
 *
 * The model's choices are then checked against the registries in code:
 * unknown templates, concepts or renderers resolve to "unsupported", and
 * unknown capability IDs are dropped (so a request mapped to nothing real is
 * reported as unsupported rather than retried).
 */
import { z } from "zod";
import { CapabilityId } from "@/modules/capabilities/vocabulary";
import type { RequestedFeature } from "@/modules/composition/plan";
import { latestTemplate } from "@/modules/templates/registry";
import type { TemplateDefinition } from "@/modules/templates/types";
import { planningContext } from "../registry-context";
import type { AiImage } from "../types";
import { generateValidated } from "../validate-retry";

/**
 * Free text the model writes for context only. Over-long text is trimmed, not
 * rejected: a rejection costs a whole extra model call for no gain.
 */
const Clip = (max: number) => z.string().transform((s) => s.trim().slice(0, max));
const clipList = <T extends z.ZodType>(item: T, max: number) =>
  z.array(item).default([]).transform((a) => a.slice(0, max));

export const ConceptAnalysis = z.object({
  subject: Clip(60).pipe(z.string().min(1)),
  concept: Clip(120).pipe(z.string().min(1)),
  summary: Clip(400).pipe(z.string().min(1)),
  components: clipList(z.object({ name: Clip(60), role: Clip(200).optional() }), 20),
  relationships: clipList(z.object({ from: Clip(60), to: Clip(60), relation: Clip(160) }), 20),
  suggested_renderer: z.enum(["2d", "3d"]),
  confidence: z.number().min(0).max(1),
  uncertain: z.boolean(),
  notes: Clip(300).optional(),
});
export type ConceptAnalysis = z.infer<typeof ConceptAnalysis>;

const Understanding = z.object({
  analysis: ConceptAnalysis,
  match: z.discriminatedUnion("matched", [
    z.object({
      matched: z.literal(true),
      template_id: z.string(),
      concept_id: z.string(),
      renderer: z.enum(["2d", "3d"]),
      confidence: z.number().min(0).max(1),
    }),
    z.object({ matched: z.literal(false), reason: z.string().max(300) }),
  ]),
  requested_features: clipList(
    z.preprocess(
      aliasFeatureKeys,
      z.object({
        request: Clip(80).pipe(z.string().min(1)),
        essential: z.boolean(),
        // Required: a missing list must not silently read as "maps to nothing".
        capabilities: z.array(z.string()).transform((a) => a.slice(0, 6)),
      }),
    ),
    8,
  ),
});

/**
 * Models sometimes rename keys (`feature`, `capability_ids`). Mapping the
 * obvious aliases here is deterministic and free; asking the model to fix
 * them would cost another call.
 */
function aliasFeatureKeys(v: unknown): unknown {
  if (!v || typeof v !== "object" || Array.isArray(v)) return v;
  const o = { ...(v as Record<string, unknown>) };
  o.request ??= o.feature ?? o.name ?? o.description;
  o.capabilities ??= o.capability_ids ?? o.capability ?? o.capabilityIds;
  if (typeof o.capabilities === "string") o.capabilities = [o.capabilities];
  return o;
}

const SYSTEM =
  "You are a STEM diagram analyst for an educational visualization tool. You interpret a textbook image and/or a short topic, identify the underlying scientific concept, choose a template from a fixed catalogue, and list the learning features the student asked for. Be precise and scientific. If the input is ambiguous or you are not confident, set uncertain to true and lower confidence rather than guessing. You may ONLY choose templates and capability IDs that appear in the provided context. Respond with a single JSON object and nothing else.";

/**
 * The cached prefix of this step. Rebuilt only when the registry snapshot
 * changes (new published modules), so repeated requests stay byte-identical and
 * keep the provider prompt cache warm.
 */
const prefix = () => `Registered capabilities and templates (choose only from these):
${planningContext()}

Return JSON with:
- analysis: { subject, concept, summary (one sentence a student would understand), components [{name, role}], relationships [{from, to, relation}], suggested_renderer ("2d" or "3d"), confidence (0..1), uncertain (boolean), notes (optional) }
- match: either { matched: true, template_id, concept_id (one of that template's concepts), renderer (one the template supports; honour the user's preference when possible), confidence (0..1) } or { matched: false, reason } when no template genuinely fits.
- requested_features: the things the student asked to see or do (at most 8), each exactly { "request": string, "essential": boolean, "capabilities": string[] }.
  - "request": a short plain phrase, lowercase, no trailing full stop, e.g. "how the gases flow".
  - "essential": true for exactly ONE feature: the student's overall request, with every capability it involves. Every other feature is false.
  - "capabilities": capability "id" values from capability_vocabulary above (e.g. "flow.gas"), whether or not the chosen template provides them. [] only when none fits. Never invent IDs.
  Add non-essential features only for separate, additional asks (e.g. "and let me drag the charges").`;

export type UnderstandInput = {
  inputType: "image" | "text";
  text?: string | null;
  context?: string | null;
  image?: AiImage;
  preferredRenderer: "auto" | "2d" | "3d";
};

export type Understood =
  | {
      kind: "matched";
      analysis: ConceptAnalysis;
      template: TemplateDefinition;
      conceptId: string;
      renderer: "2d" | "3d";
      features: RequestedFeature[];
      /** Capability values the model returned that are not in the vocabulary (diagnostics). */
      unknownCapabilities: string[];
    }
  | { kind: "unsupported"; analysis: ConceptAnalysis; reason: string };

export async function understandInput(input: UnderstandInput): Promise<Understood> {
  const subject = input.inputType === "image" ? "Analyse the attached textbook image." : `Analyse this STEM topic: "${input.text}".`;
  const instruction = input.context ? `\nUser instruction: ${input.context}` : "";
  const result = await generateValidated("understand", Understanding, {
    system: SYSTEM,
    cacheablePrefix: prefix(),
    prompt: `${subject}${instruction}\nUser renderer preference: ${input.preferredRenderer}`,
    image: input.image,
  });

  const { analysis, match } = result;
  if (!match.matched) return { kind: "unsupported", analysis, reason: match.reason };

  // Verify the model's choice against the trusted registry (never trust it blindly).
  const template = latestTemplate(match.template_id);
  if (!template) return { kind: "unsupported", analysis, reason: "The selected template is not available." };
  if (!template.concepts.includes(match.concept_id)) {
    return { kind: "unsupported", analysis, reason: "The concept is not covered by a supported template." };
  }
  if (!template.renderers.includes(match.renderer)) {
    return { kind: "unsupported", analysis, reason: `The ${template.name} template does not support the ${match.renderer} renderer.` };
  }

  const isKnown = (c: string): c is CapabilityId => CapabilityId.safeParse(c).success;
  const features: RequestedFeature[] = result.requested_features.map((f) => ({
    request: f.request,
    essential: f.essential,
    capabilities: [...new Set(f.capabilities)].filter(isKnown),
  }));
  const unknownCapabilities = [...new Set(result.requested_features.flatMap((f) => f.capabilities.filter((c) => !isKnown(c))))];
  return { kind: "matched", analysis, template, conceptId: match.concept_id, renderer: match.renderer, features, unknownCapabilities };
}
