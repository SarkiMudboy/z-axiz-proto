/**
 * Review workflow (AI-assisted authoring design §6). A session is the draft
 * artifact; review moves its status. Data modules still pass through the inbox
 * (the chosen scope). Approve publishes and signs via the Phase-1 pipeline;
 * the runtime then loads the published, signed version.
 *
 *   draft/changes_requested → (submit) → in_review
 *   in_review → (approve → publish+sign) → published
 *   in_review → (request changes + note) → changes_requested
 *   in_review → (reject + reason) → archived
 */
import "server-only";
import { getSession, listSessions, updateSession } from "@/server/repositories/authoring";
import type { AuthoringSessionRow } from "@/server/db/schema";
import { publishModule, type PublishResult } from "@/server/registry/publish";

export type ReviewActionResult = { ok: true } | { ok: false; error: string };

export async function submitForReview(sessionId: string): Promise<ReviewActionResult> {
  const session = await getSession(sessionId);
  if (!session) return { ok: false, error: "Session not found." };
  if (!session.manifest) return { ok: false, error: "There is no validated draft to submit yet." };
  await updateSession(sessionId, { status: "in_review", reviewNote: null });
  return { ok: true };
}

export function listReviewQueue(): Promise<AuthoringSessionRow[]> {
  return listSessions("in_review");
}

/** Approve: publish + sign the session's manifest, then mark it published. */
export async function approve(sessionId: string): Promise<PublishResult> {
  const session = await getSession(sessionId);
  if (!session) return { ok: false, issues: [{ path: "", message: "Session not found." }] };
  if (!session.manifest) return { ok: false, issues: [{ path: "", message: "There is no manifest to publish." }] };
  const result = await publishModule(session.manifest);
  if (!result.ok) return result;
  await updateSession(sessionId, { status: "published", publishedVersionId: result.id, reviewNote: null });
  return result;
}

export async function requestChanges(sessionId: string, note: string): Promise<ReviewActionResult> {
  const session = await getSession(sessionId);
  if (!session) return { ok: false, error: "Session not found." };
  await updateSession(sessionId, { status: "changes_requested", reviewNote: note });
  return { ok: true };
}

export async function reject(sessionId: string, reason: string): Promise<ReviewActionResult> {
  const session = await getSession(sessionId);
  if (!session) return { ok: false, error: "Session not found." };
  await updateSession(sessionId, { status: "archived", reviewNote: reason });
  return { ok: true };
}
