/**
 * Inngest client (PRD §11.7, §20.3). Events are the only coupling between the
 * Next.js app and the background workflow; the app sends `generation/requested`
 * and never waits for or reads the workflow's internal state.
 */
import { Inngest } from "inngest";
import { env } from "@/server/config/env";

export const GENERATION_REQUESTED = "generation/requested";

export type GenerationRequestedData = { generationId: string };

export const inngest = new Inngest({
  id: "z-axis",
  isDev: env.INNGEST_DEV,
  eventKey: env.INNGEST_EVENT_KEY,
});

/** Dispatches the background generation workflow (PRD §11.7, step 4). */
export function sendGenerationRequested(generationId: string) {
  return inngest.send({ name: GENERATION_REQUESTED, data: { generationId } });
}
