/**
 * POST /api/v1/review/{id}/approve — publish + sign the submission, making it
 * live for student generations. Delegates to the review action (which runs the
 * Phase-1 publish pipeline and rebuilds the merged registry snapshot).
 */
import { jsonError } from "@/server/api/http";
import { approve } from "@/server/review/actions";

export async function POST(_request: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await ctx.params;
  const result = await approve(id);
  if (!result.ok) return jsonError(400, "The submission could not be published.", result.issues);
  return Response.json({ ok: true, versionId: result.id, version: result.version, contentHash: result.contentHash });
}
