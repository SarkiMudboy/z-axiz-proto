/**
 * Generation workflow (PRD §11.7). A thin durable wrapper over the
 * framework-independent pipeline steps. Each `step.run` is retried
 * independently with bounded retries; when they are exhausted, `onFailure`
 * marks the job failed so it never stays stuck in "processing" (PRD §12.2).
 */
import { fail, persist, planAndGenerate, understand } from "@/server/generation/pipeline";
import { GENERATION_REQUESTED, inngest, type GenerationRequestedData } from "../client";

export const generateVisualization = inngest.createFunction(
  {
    id: "generate-visualization",
    retries: 2,
    // Protect the (future) AI provider and storage from bursts (PRD §11.7).
    concurrency: { limit: 5 },
    onFailure: async ({ event }) => {
      const { generationId } = (event.data.event.data ?? {}) as GenerationRequestedData;
      await fail(generationId, event.data.error);
    },
    triggers: [{ event: GENERATION_REQUESTED }],
  },
  async ({ event, step }) => {
    const { generationId } = event.data as GenerationRequestedData;

    await step.run("understand", () => understand(generationId));
    const spec = await step.run("plan-and-generate", () => planAndGenerate(generationId));
    const visualizationId = await step.run("persist", () => persist(generationId, spec));

    return { generationId, visualizationId };
  },
);
