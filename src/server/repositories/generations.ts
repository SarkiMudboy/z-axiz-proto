/**
 * Generation job data access (PRD §11.7, §11.9). PostgreSQL is the source of
 * truth for job state; the frontend never reads Inngest directly. Stage and
 * status updates are keyed by generation ID so retries stay idempotent.
 */
import "server-only";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/server/db/client";
import { generations, type GenerationRow } from "@/server/db/schema";
import { newGenerationId } from "@/server/ids";

export type GenerationStage = GenerationRow["stage"];
export type GenerationStatus = GenerationRow["status"];

export type CreateGenerationInput = {
  inputType: "image" | "text";
  text?: string;
  context?: string;
  preferredRenderer: "auto" | "2d" | "3d";
  uploadId?: string;
  clientHash: string;
};

export async function createGeneration(input: CreateGenerationInput): Promise<GenerationRow> {
  const [row] = await db
    .insert(generations)
    .values({
      id: newGenerationId(),
      inputType: input.inputType,
      text: input.text,
      context: input.context,
      preferredRenderer: input.preferredRenderer,
      uploadId: input.uploadId,
      clientHash: input.clientHash,
    })
    .returning();
  return row;
}

export async function getGeneration(id: string): Promise<GenerationRow | undefined> {
  const [row] = await db.select().from(generations).where(eq(generations.id, id));
  return row;
}

export async function updateStage(id: string, stage: GenerationStage): Promise<void> {
  await db
    .update(generations)
    .set({ status: "processing", stage, updatedAt: new Date() })
    .where(eq(generations.id, id));
}


export async function markCompleted(id: string, visualizationId: string): Promise<void> {
  await db
    .update(generations)
    .set({ status: "completed", stage: "preparing", visualizationId, updatedAt: new Date() })
    .where(eq(generations.id, id));
}

export async function savePlan(id: string, plan: Record<string, unknown>): Promise<void> {
  await db.update(generations).set({ plan, updatedAt: new Date() }).where(eq(generations.id, id));
}

/**
 * Records a terminal failure. A failure already recorded is kept: a permanent
 * failure is written with its precise category before the workflow stops, and
 * the workflow's generic failure handler must not overwrite it.
 */
export async function markFailed(
  id: string,
  category: GenerationRow["failureCategory"] & string,
  detail: string,
  diagnostics?: Record<string, unknown>,
): Promise<void> {
  await db
    .update(generations)
    .set({
      status: "failed",
      failureCategory: category,
      failureDetail: detail,
      failureDiagnostics: diagnostics ?? null,
      updatedAt: new Date(),
    })
    .where(and(eq(generations.id, id), ne(generations.status, "failed")));
}
