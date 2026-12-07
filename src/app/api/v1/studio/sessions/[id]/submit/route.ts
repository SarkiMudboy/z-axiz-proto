/**
 * POST /api/v1/studio/sessions/{id}/submit — send a validated draft to review.
 */
import { jsonError } from "@/server/api/http";
import { submitForReview } from "@/server/review/actions";

export async function POST(_request: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await ctx.params;
  const result = await submitForReview(id);
  if (!result.ok) return jsonError(400, result.error);
  return Response.json({ ok: true });
}
