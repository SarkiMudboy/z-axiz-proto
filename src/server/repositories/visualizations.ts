/**
 * Visualization data access (PRD §11.9). Stores the validated specification as
 * JSONB alongside queryable metadata. Only validated specs are written here;
 * validation happens in the pipeline before persistence (PRD §11.8).
 */
import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { visualizations, type VisualizationRow } from "@/server/db/schema";
import { newVisualizationId } from "@/server/ids";
import type { VisualizationSpec } from "@/modules/visualization/specification/schema";

export async function saveVisualization(spec: VisualizationSpec): Promise<VisualizationRow> {
  const [row] = await db
    .insert(visualizations)
    .values({
      id: newVisualizationId(),
      title: spec.title,
      conceptId: spec.concept_id,
      templateId: spec.template.id,
      templateVersion: spec.template.version,
      renderer: spec.renderer,
      spec,
    })
    .returning();
  return row;
}

export async function getVisualizationRow(id: string): Promise<VisualizationRow | undefined> {
  const [row] = await db.select().from(visualizations).where(eq(visualizations.id, id));
  return row;
}
