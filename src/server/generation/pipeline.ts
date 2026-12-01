/**
 * Generation pipeline steps (PRD §11.7). Framework-independent: no imports of
 * `next` or `inngest`, so the Inngest function is a thin durable wrapper and
 * the logic can later move to a standalone worker unchanged (PRD §11.11).
 *
 * Each step is idempotent and keyed by the generation ID, and updates the
 * persisted stage so HTTP polling reflects progress (PRD §20.6):
 *   understand → analyse → plan (match) → generate → validate → persist.
 */
import { validateSpecification } from "@/modules/visualization/validation/validate";
import { analyseInput } from "@/server/ai/services/analyse-input";
import { generateSpecification, type SpecSource } from "@/server/ai/services/generate-specification";
import { matchTemplate } from "@/server/ai/services/match-template";
import { getGeneration, markCompleted, markFailed, updateStage } from "@/server/repositories/generations";
import { getUpload, markUploadConsumed } from "@/server/repositories/uploads";
import { saveVisualization } from "@/server/repositories/visualizations";
import { verifyUpload } from "@/server/processing/verify-image";
import { getObjectBytes } from "@/server/storage";
import type { AiImage } from "@/server/ai/types";
import { GenerationError } from "./errors";

export { GenerationError };

/** Verifies the upload (if any) and advances to "understanding". */
export async function understand(generationId: string): Promise<void> {
  const generation = await getGeneration(generationId);
  if (!generation) throw new GenerationError("error", "Generation not found.");
  await updateStage(generationId, "understanding");

  if (generation.inputType === "image") {
    if (!generation.uploadId) throw new GenerationError("error", "Image generation is missing its upload.");
    const outcome = await verifyUpload(generation.uploadId);
    if (!outcome.ok) throw new GenerationError("error", outcome.reason);
    await markUploadConsumed(generation.uploadId);
  }
}

/** Reads the verified image bytes for multimodal analysis. */
async function loadImage(uploadId: string): Promise<{ image: AiImage; filename: string }> {
  const upload = await getUpload(uploadId);
  if (!upload) throw new GenerationError("error", "The upload could not be found.");
  const bytes = await getObjectBytes(upload.objectKey);
  if (!bytes) throw new GenerationError("error", "The uploaded image could not be read.");
  return {
    image: { mediaType: upload.detectedType ?? upload.declaredContentType, dataBase64: bytes.toString("base64") },
    filename: upload.filename,
  };
}

/**
 * Analyses the input, matches a template, and generates a validated
 * specification. Advances through "planning", "building" and "checking".
 */
export async function planAndGenerate(generationId: string): Promise<unknown> {
  const generation = await getGeneration(generationId);
  if (!generation) throw new GenerationError("error", "Generation not found.");

  const loaded = generation.inputType === "image" && generation.uploadId ? await loadImage(generation.uploadId) : null;

  // Step 1 — understand the input.
  const analysis = await analyseInput({
    inputType: generation.inputType,
    text: generation.text,
    context: generation.context,
    image: loaded?.image,
  });

  // Step 2 — match a trusted template.
  await updateStage(generationId, "planning");
  const match = await matchTemplate(analysis, generation.preferredRenderer);
  if (match.kind === "unsupported") {
    throw new GenerationError("unsupported", "We couldn't confidently create a visualization for this input yet.");
  }

  // Step 3 — generate and validate the specification.
  await updateStage(generationId, "building");
  const source: SpecSource =
    generation.inputType === "image"
      ? { kind: "image", filename: loaded?.filename ?? "upload", instruction: generation.context ?? undefined }
      : { kind: "text", prompt: generation.text ?? analysis.concept, instruction: generation.context ?? undefined };

  const spec = await generateSpecification({
    analysis,
    template: match.template,
    conceptId: match.conceptId,
    renderer: match.renderer,
    source,
  });

  await updateStage(generationId, "checking");
  return spec;
}

/** Persists the visualization and marks the generation completed. */
export async function persist(generationId: string, spec: unknown): Promise<string> {
  await updateStage(generationId, "preparing");
  const result = validateSpecification(spec);
  if (!result.ok) throw new GenerationError("error", "The visualization failed validation before persistence.");
  const row = await saveVisualization(result.spec);
  await markCompleted(generationId, row.id);
  return row.id;
}

/** Terminal failure handler for exhausted retries (JOB-06, PRD §12.2). */
export async function fail(generationId: string, error: unknown): Promise<void> {
  const category = error instanceof GenerationError ? error.category : "error";
  const detail = error instanceof Error ? error.message : "Unknown error.";
  const diagnostics = error instanceof GenerationError ? error.diagnostics : undefined;
  await markFailed(generationId, category, detail, diagnostics);
}
