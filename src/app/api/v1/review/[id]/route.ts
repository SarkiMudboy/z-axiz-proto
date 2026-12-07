/**
 * GET /api/v1/review/{id} — a submission under review: its conversation, draft
 * manifest and live preview (same shape as the studio session detail).
 */
import { jsonError } from "@/server/api/http";
import { presentSession } from "@/server/authoring/present";
import { getSession, listMessages } from "@/server/repositories/authoring";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await ctx.params;
  const session = await getSession(id);
  if (!session) return jsonError(404, "Submission not found.");
  const messages = await listMessages(id);
  return Response.json({ session: presentSession(session, messages) });
}
