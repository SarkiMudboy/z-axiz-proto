/**
 * GET  /api/v1/studio/sessions         — list authoring sessions (optional ?status=)
 * POST /api/v1/studio/sessions         — start a new authoring session
 *
 * Gated by the studio secret (middleware). Thin: delegates to the authoring
 * repository and presenter.
 */
import type { NextRequest } from "next/server";
import { z } from "zod";
import { jsonError, zodError } from "@/server/api/http";
import { presentSummary } from "@/server/authoring/present";
import { createSession, listSessions, type SessionStatus } from "@/server/repositories/authoring";

const STATUSES = ["draft", "in_review", "changes_requested", "published", "archived"] as const;

const CreateSession = z.object({
  kind: z.enum(["module", "template"]).optional(),
  title: z.string().trim().min(1).max(120).optional(),
});

export async function GET(request: NextRequest): Promise<Response> {
  const statusParam = request.nextUrl.searchParams.get("status");
  const status = statusParam && (STATUSES as readonly string[]).includes(statusParam) ? (statusParam as SessionStatus) : undefined;
  const sessions = await listSessions(status);
  return Response.json({ sessions: sessions.map(presentSummary) });
}

export async function POST(request: NextRequest): Promise<Response> {
  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    // An empty body is fine: defaults to a module draft.
  }
  const parsed = CreateSession.safeParse(body ?? {});
  if (!parsed.success) return zodError(parsed.error);

  // Templates are not authorable as data yet (plan: modules first).
  if (parsed.data.kind === "template") return jsonError(400, "Template authoring is not available yet.");

  const session = await createSession(parsed.data);
  return Response.json({ session: presentSummary(session) }, { status: 201 });
}
