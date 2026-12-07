/**
 * Shapes authoring sessions for the studio/review JSON APIs. A session carries
 * its draft manifest (jsonb); the detail view also carries the live preview and
 * the resolved bundled impl keys so the client viewer can render it.
 */
import "server-only";
import type { AuthoringMessageRow, AuthoringSessionRow } from "@/server/db/schema";
import { previewForStoredManifest } from "./preview";

export type SessionSummary = {
  id: string;
  kind: AuthoringSessionRow["kind"];
  title: string;
  status: AuthoringSessionRow["status"];
  reviewNote: string | null;
  updatedAt: string;
};

export function presentSummary(session: AuthoringSessionRow): SessionSummary {
  return {
    id: session.id,
    kind: session.kind,
    title: session.title,
    status: session.status,
    reviewNote: session.reviewNote,
    updatedAt: session.updatedAt.toISOString(),
  };
}

export function presentSession(session: AuthoringSessionRow, messages: AuthoringMessageRow[]) {
  return {
    ...presentSummary(session),
    createdAt: session.createdAt.toISOString(),
    publishedVersionId: session.publishedVersionId,
    manifest: session.manifest ?? null,
    preview: session.manifest ? previewForStoredManifest(session.manifest) : null,
    messages: messages.map((m) => ({ role: m.role, content: m.content, createdAt: m.createdAt.toISOString() })),
  };
}
