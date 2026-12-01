/**
 * Step 3 — specification generation (PRD §7.3 VG-06..VG-10, §11.8). Claude
 * configures the chosen template into a full Visualization Specification,
 * guided by a hand-authored example. Server-controlled fields (ids, template,
 * renderer, source) are overwritten so the model cannot misreport them, then
 * the result is validated. A bounded correction attempt (VA-06) feeds the
 * validation errors back before the step fails.
 */
import { randomBytes } from "node:crypto";
import type { TemplateDefinition } from "@/modules/templates/types";
import type { VisualizationSpec } from "@/modules/visualization/specification/schema";
import { validateSpecification } from "@/modules/visualization/validation/validate";
import { GenerationError } from "@/server/generation/errors";
import { runAiStep } from "../client";
import { normalizeSpec } from "../normalize-spec";
import { exampleForTemplate, templateContext } from "../registry-context";
import { capabilityGap } from "../template-capabilities";
import type { ConceptAnalysis } from "./analyse-input";

export type SpecSource =
  | { kind: "text"; prompt: string; instruction?: string }
  | { kind: "image"; filename: string; instruction?: string };

export type GenerateSpecInput = {
  analysis: ConceptAnalysis;
  template: TemplateDefinition;
  conceptId: string;
  renderer: "2d" | "3d";
  source: SpecSource;
};

const SYSTEM =
  "You configure a trusted visualization template into a Visualization Specification (schema v1.0) for an educational tool. You never invent component types, behaviours, or renderers outside what the template declares. You start from the provided valid example and adapt it to the user's specific concept, keeping the same overall structure, unique lowercase ids, valid cross-references, and scientifically honest labels and limitations. Respond with a single JSON object (the specification) and nothing else.";

const newSpecId = () => `viz-${randomBytes(8).toString("hex")}`;

function basePrompt(input: GenerateSpecInput): string {
  const instruction = input.source.instruction;
  const instructionBlock = instruction
    ? `\nUser instruction (you MUST honour this in the visualization itself, not only in the explanations):
"${instruction}"
If the instruction asks to show a process or quantity this template supports through its components and behaviours, you MUST realise it with those objects and behaviours — and reveal them in the relevant learning stages — rather than only describing it in text.\n`
    : "";

  return `Concept analysis:
${JSON.stringify(input.analysis, null, 2)}
${instructionBlock}
Target template (use ONLY these component types and behaviours):
${JSON.stringify(templateContext(input.template), null, 2)}

A valid example specification for this template (adapt it — do not copy verbatim; reflect the user's concept). Keep the capabilities the example demonstrates (for example objects and behaviours that reveal a process) unless they are irrelevant to this concept:
${JSON.stringify(exampleForTemplate(input.template.id), null, 2)}

Produce a Visualization Specification JSON for renderer "${input.renderer}". Requirements:
- scene.kind must equal the renderer.
- Every id is unique and lowercase; every reference (labels, behaviours, animations, relationships, parameters) points at an id that exists.
- Only use component "type" values and behaviour types the template declares.
- Include at least one honest entry in "limitations".
- Fill metadata (subject, concept, summary, fidelity) for this concept.
Output only the JSON specification.`;
}

/** Overwrites fields the server owns; the model's values for these are ignored. */
function applyServerFields(raw: unknown, input: GenerateSpecInput): Record<string, unknown> {
  const spec = (raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}) as Record<string, unknown>;
  spec.schema_version = "1.0";
  spec.id = newSpecId();
  spec.concept_id = input.conceptId;
  spec.template = { id: input.template.id, version: input.template.version };
  spec.renderer = input.renderer;
  const metadata = (spec.metadata && typeof spec.metadata === "object" ? spec.metadata : {}) as Record<string, unknown>;
  metadata.source = input.source;
  metadata.created_at = new Date().toISOString();
  spec.metadata = metadata;
  return spec;
}

/** Max model calls: the first attempt plus bounded corrections (VA-06). */
const MAX_ATTEMPTS = 3;

/**
 * Correction prompt that gives the model its own previous (normalized)
 * specification plus the precise problems, and asks for a minimal edit
 * (robustness layer 2). Editing its own output fixes far more reliably than
 * regenerating from scratch.
 */
function validationCorrection(previous: string, issues: readonly string[]): string {
  return `\n\nYour previous specification was invalid. This is exactly what you returned:
${previous}

Fix ONLY these problems and return the COMPLETE corrected JSON. Keep every other field exactly as above:
${issues.join("\n")}`;
}

export async function generateSpecification(input: GenerateSpecInput): Promise<VisualizationSpec> {
  let correction = "";
  // A spec that validated but didn't fully honour the instruction — returned as
  // a fallback if corrections can't get there, so a valid visualization still
  // ships rather than failing outright.
  let lastValid: VisualizationSpec | undefined;
  // Diagnostics kept for a final, unrecoverable failure (robustness layer 3).
  let lastIssues: { path: string; message: string }[] = [];
  let lastRaw = "";
  let lastProvider = "";
  let lastModel = "";

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const result = await runAiStep("generate", { system: SYSTEM, prompt: basePrompt(input) + correction });
    lastProvider = result.provider;
    lastModel = result.model;

    // Layer 1 — deterministic repair of safe, mechanical mistakes before validation.
    const spec = normalizeSpec(applyServerFields(result.json, input), input.template, input.renderer);
    lastRaw = JSON.stringify(spec);

    const validation = validateSpecification(spec);
    if (!validation.ok) {
      lastIssues = validation.issues.map((i) => ({ path: i.path, message: i.message }));
      console.error(`Specification generation attempt ${attempt + 1} failed validation`, validation.issues);
      correction = validationCorrection(lastRaw, lastIssues.map((i) => `- ${i.path}: ${i.message}`));
      continue;
    }

    // Structurally valid — now check it actually realises what the user asked for.
    const gap = capabilityGap(input.template.id, input.source.instruction, validation.spec);
    if (!gap) return validation.spec;

    lastValid = validation.spec;
    console.warn(`Specification generation attempt ${attempt + 1} omitted a requested capability; retrying`);
    correction = `\n\nYour previous specification is valid but does not fulfil the user's instruction. ${gap.hint} Return the complete corrected JSON only.`;
  }

  if (lastValid) return lastValid; // valid, just short of the requested extra

  // Layer 3 — preserve the raw output and the exact errors for investigation.
  throw new GenerationError("error", "The generated visualization failed validation.", {
    step: "generate",
    attempts: MAX_ATTEMPTS,
    provider: lastProvider,
    model: lastModel,
    issues: lastIssues,
    raw_output: lastRaw.slice(0, 8000),
  });
}
