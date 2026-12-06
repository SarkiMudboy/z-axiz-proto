/**
 * Generation pipeline steps (PRD §11.7, §21.7). Framework-independent: no
 * imports of `next` or `inngest`, so the Inngest function is a thin durable
 * wrapper and the logic can later move to a standalone worker unchanged
 * (PRD §11.11).
 *
 * Each step is idempotent and keyed by the generation ID, and updates the
 * persisted stage so HTTP polling reflects progress (PRD §20.6):
 *
 *   understand  verify the upload, ONE model call (analyse + choose template
 *               + map requested features), deterministic capability plan
 *   generate    ONE model call (plus bounded corrections), deterministic
 *               module composition, validation
 *   persist     re-validate and store
 *
 * Latency: two model calls on the happy path (previously three); the upload
 * is downloaded once and downscaled for the model; capability planning and
 * module composition are code, not model calls; and each step's result is
 * memoised by the workflow, so a retry of `generate` never repeats `understand`.
 */
import { planCapabilities, type CapabilityPlan } from "@/modules/composition/plan";
import { getTemplate } from "@/modules/templates/registry";
import type { VisualizationSpec } from "@/modules/visualization/specification/schema";
import { validateSpecification } from "@/modules/visualization/validation/validate";
import { generateSpecification, type SpecSource } from "@/server/ai/services/generate-specification";
import { understandInput, type ConceptAnalysis } from "@/server/ai/services/understand-input";
import type { AiImage } from "@/server/ai/types";
import { ensureFreshSnapshot, mergedModuleLookup, mergedValidationRegistries } from "@/server/registry/loader";
import { prepareForModel } from "@/server/processing/prepare-image";
import { verifyUpload } from "@/server/processing/verify-image";
import { getGeneration, markCompleted, markFailed, savePlan, updateStage } from "@/server/repositories/generations";
import { markUploadConsumed } from "@/server/repositories/uploads";
import { saveVisualization } from "@/server/repositories/visualizations";
import { GenerationError } from "./errors";

export { GenerationError };

/** What `understand` hands to `generate`. Plain JSON: the workflow stores it. */
export type Understanding = {
  analysis: ConceptAnalysis;
  templateId: string;
  templateVersion: string;
  conceptId: string;
  renderer: "2d" | "3d";
  filename: string | null;
  plan: CapabilityPlan;
};

/** "Show how gases flow." → "show how gases flow", for use inside a sentence. */
const phrase = (s: string) => {
  const trimmed = s.trim().replace(/[.!?]+$/, "");
  return /^[A-Z][a-z]/.test(trimmed) ? trimmed[0].toLowerCase() + trimmed.slice(1) : trimmed;
};

const list = (items: readonly string[]) =>
  items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

/**
 * Verifies the upload, understands the input and plans capabilities.
 * Advances through "understanding" and "planning".
 */
export async function understand(generationId: string): Promise<Understanding> {
  const generation = await getGeneration(generationId);
  if (!generation) throw new GenerationError("error", "Generation not found.", undefined, { retryable: false });
  await updateStage(generationId, "understanding");
  // Pick up any newly published registry modules before planning (cloud registry).
  await ensureFreshSnapshot();

  let image: AiImage | undefined;
  let filename: string | null = null;
  if (generation.inputType === "image") {
    if (!generation.uploadId) throw new GenerationError("error", "Image generation is missing its upload.", undefined, { retryable: false });
    const outcome = await verifyUpload(generation.uploadId);
    if (!outcome.ok) throw new GenerationError("error", outcome.reason, undefined, { retryable: false });
    await markUploadConsumed(generation.uploadId);
    // Reuse the verified bytes: no second download from storage.
    image = await prepareForModel(outcome.bytes, outcome.result.detectedType);
    filename = outcome.filename;
  }

  const understood = await understandInput({
    inputType: generation.inputType,
    text: generation.text,
    context: generation.context,
    image,
    preferredRenderer: generation.preferredRenderer,
  });
  if (understood.kind === "unsupported") {
    throw new GenerationError("unsupported", "We couldn't confidently create a visualization for this input yet.", {
      reason: understood.reason,
      analysis: understood.analysis,
    });
  }

  await updateStage(generationId, "planning");
  const plan = planCapabilities(understood.template, understood.renderer, understood.features, mergedModuleLookup);
  await savePlan(generationId, { features: understood.features, unknown_capabilities: understood.unknownCapabilities, ...plan });

  if (plan.unsupportedEssential.length) {
    throw new GenerationError(
      "unsupported_capability",
      `This visualization can't show ${list(plan.unsupportedEssential.map((c) => phrase(c.request)))} yet.`,
      { coverage: plan.coverage },
    );
  }

  return {
    analysis: understood.analysis,
    templateId: understood.template.id,
    templateVersion: understood.template.version,
    conceptId: understood.conceptId,
    renderer: understood.renderer,
    filename,
    plan,
  };
}

/** Generates and validates the specification. Advances through "building" and "checking". */
export async function generate(generationId: string, understanding: Understanding): Promise<VisualizationSpec> {
  const generation = await getGeneration(generationId);
  if (!generation) throw new GenerationError("error", "Generation not found.", undefined, { retryable: false });
  const template = getTemplate(understanding.templateId, understanding.templateVersion);
  if (!template) throw new GenerationError("error", "The selected template is no longer available.", undefined, { retryable: false });

  await updateStage(generationId, "building");
  const instruction = generation.context ?? undefined;
  const source: SpecSource =
    generation.inputType === "image"
      ? { kind: "image", filename: understanding.filename ?? "upload", instruction }
      : { kind: "text", prompt: generation.text ?? understanding.analysis.concept, instruction };

  const spec = await generateSpecification({
    analysis: understanding.analysis,
    template,
    conceptId: understanding.conceptId,
    renderer: understanding.renderer,
    source,
    plan: understanding.plan,
  });

  await updateStage(generationId, "checking");
  return spec;
}

/** Persists the visualization and marks the generation completed. */
export async function persist(generationId: string, spec: unknown): Promise<string> {
  await updateStage(generationId, "preparing");
  const result = validateSpecification(spec, mergedValidationRegistries());
  if (!result.ok) {
    throw new GenerationError("error", "The visualization failed validation before persistence.", { issues: result.issues }, { retryable: false });
  }
  const row = await saveVisualization(result.spec);
  await markCompleted(generationId, row.id);
  return row.id;
}

/** Records a terminal failure (JOB-06, PRD §12.2). Never overwrites one already recorded. */
export async function fail(generationId: string, error: unknown): Promise<void> {
  const category = error instanceof GenerationError ? error.category : "error";
  const detail = error instanceof Error ? error.message : "Unknown error.";
  const diagnostics = error instanceof GenerationError ? error.diagnostics : undefined;
  await markFailed(generationId, category, detail, diagnostics);
}
