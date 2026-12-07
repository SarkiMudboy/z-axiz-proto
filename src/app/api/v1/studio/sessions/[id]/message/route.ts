/**
 * POST /api/v1/studio/sessions/{id}/message — the authoring turn.
 *
 * Appends the author's message, runs the authoring AI step (draft → validate →
 * bounded correction), records the assistant's reply, and on success stores the
 * validated manifest on the session. Returns the refreshed session (with its
 * live preview) plus whether this turn produced a valid draft.
 */
import { z } from "zod";
import { jsonError, zodError } from "@/server/api/http";
import { presentSession } from "@/server/authoring/present";
import { draftModule } from "@/server/authoring/service";
import { appendMessage, getSession, listMessages, updateSession } from "@/server/repositories/authoring";

const Body = z.object({ intent: z.string().trim().min(1).max(2000) });

export async function POST(request: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  const { id } = await ctx.params;
  const session = await getSession(id);
  if (!session) return jsonError(404, "Session not found.");
  if (session.status === "published") return jsonError(409, "This module is published and can no longer be edited.");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "The request body must be valid JSON.");
  }
  const parsed = Body.safeParse(body);
  if (!parsed.success) return zodError(parsed.error);
  const { intent } = parsed.data;

  // History is the conversation so far; the new intent is passed separately.
  const history = (await listMessages(id)).map((m) => ({ role: m.role, content: m.content }));
  await appendMessage(id, "user", intent);

  const result = await draftModule({ history, intent, priorManifest: session.manifest ?? undefined });

  const reply = result.ok
    ? result.summary
    : `${result.summary}${result.issues.length ? `\n\nRemaining problems:\n${result.issues.map((i) => `- ${i.path ? `${i.path}: ` : ""}${i.message}`).join("\n")}` : ""}`;
  await appendMessage(id, "assistant", reply);

  if (result.ok && result.manifest) {
    await updateSession(id, {
      manifest: result.manifest as Record<string, unknown>,
      // A fresh valid draft returns a session that had changes requested to drafting.
      ...(session.status === "changes_requested" ? { status: "draft" as const } : {}),
      ...(session.title === "Untitled" && result.manifest.name ? { title: result.manifest.name } : {}),
    });
  }

  const updated = await getSession(id);
  const messages = await listMessages(id);
  return Response.json({
    ok: result.ok,
    issues: result.issues,
    session: updated ? presentSession(updated, messages) : null,
  });
}
