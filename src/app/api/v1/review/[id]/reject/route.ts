/**
 * POST /api/v1/review/{id}/reject — archive a submission with a reason.
 */
import { z } from "zod";
import { jsonError, zodError } from "@/server/api/http";
import { reject } from "@/server/review/actions";

const Body = z.object({ reason: z.string().trim().min(1).max(2000) });

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await ctx.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "The request body must be valid JSON.");
  }
  const parsed = Body.safeParse(body);
  if (!parsed.success) return zodError(parsed.error);

  const result = await reject(id, parsed.data.reason);
  if (!result.ok) return jsonError(404, result.error);
  return Response.json({ ok: true });
}
