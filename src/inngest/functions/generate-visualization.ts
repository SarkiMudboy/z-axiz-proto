/**
 * Generation workflow (PRD §11.7). A thin durable wrapper over the
 * framework-independent pipeline steps.
 *
 * Each `step.run` is memoised and retried independently with bounded retries,
 * so a transient failure in `generate` never repeats `understand`.
 *
 * Permanent failures (unsupported concept or capability, a specification
 * that still fails validation after its bounded corrections) are recorded
 * with their precise category and stop the workflow at once. Retrying them
 * would only repeat expensive model calls and make the student wait longer
 * for the same answer. Transient failures (provider outages, timeouts) are
 * retried; when retries run out, `onFailure` marks the job failed so it
 * never stays stuck in "processing" (PRD §12.2).
 */
import { NonRetriableError } from "inngest";
import { fail, GenerationError, generate, persist, understand, type Understanding } from "@/server/generation/pipeline";
import { GENERATION_REQUESTED, inngest, type GenerationRequestedData } from "../client";

async function guarded<T>(generationId: string, run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof GenerationError && !error.retryable) {
      await fail(generationId, error);
      throw new NonRetriableError(error.message, { cause: error });
    }
    throw error;
  }
}

export const generateVisualization = inngest.createFunction(
  {
    id: "generate-visualization",
    retries: 2,
    // Protect the AI providers and storage from bursts (PRD §11.7).
    concurrency: { limit: 5 },
    onFailure: async ({ event }) => {
      const { generationId } = (event.data.event.data ?? {}) as GenerationRequestedData;
      // Keeps a permanent failure already recorded by `guarded`.
      await fail(generationId, event.data.error);
    },
    triggers: [{ event: GENERATION_REQUESTED }],
  },
  async ({ event, step }) => {
    const { generationId } = event.data as GenerationRequestedData;

    const understanding = (await step.run("understand", () => guarded(generationId, () => understand(generationId)))) as Understanding;
    const spec = await step.run("generate", () => guarded(generationId, () => generate(generationId, understanding)));
    const visualizationId = await step.run("persist", () => guarded(generationId, () => persist(generationId, spec)));

    return { generationId, visualizationId };
  },
);
