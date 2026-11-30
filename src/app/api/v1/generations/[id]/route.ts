/**
 * GET /api/v1/generations/{id} (PRD §11.10, §20.6).
 *
 * Returns the current status and stage read from PostgreSQL — the source of
 * truth. The frontend polls this until a terminal status. Inngest state is
 * never consulted here.
 */
import { jsonError } from "@/server/api/http";
import { getGeneration } from "@/server/repositories/generations";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await ctx.params;
  const generation = await getGeneration(id);
  if (!generation) return jsonError(404, "Generation not found.");

  return Response.json({
    status: generation.status,
    stage: generation.stage,
    ...(generation.failureCategory ? { failure_category: generation.failureCategory } : {}),
    ...(generation.visualizationId ? { visualization_id: generation.visualizationId } : {}),
  });
}
