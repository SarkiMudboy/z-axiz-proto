/**
 * GET /api/v1/studio/sessions/{id} — a session with its conversation, draft
 * manifest and live preview. Gated by the studio secret (middleware).
 */
import { jsonError } from "@/server/api/http";
import { presentSession } from "@/server/authoring/present";
import { getSession, listMessages } from "@/server/repositories/authoring";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await ctx.params;
  const session = await getSession(id);
  if (!session) return jsonError(404, "Session not found.");
  const messages = await listMessages(id);
  return Response.json({ session: presentSession(session, messages) });
}
