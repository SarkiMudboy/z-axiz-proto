/**
 * Authoring-session data access (server only). A session is the draft artifact
 * plus its conversation; the review lifecycle moves its status.
 */
import "server-only";
import { asc, eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import {
  authoringMessages,
  authoringSessions,
  type AuthoringMessageRow,
  type AuthoringSessionRow,
} from "@/server/db/schema";
import { newAuthoringSessionId, newMessageId } from "@/server/ids";

export type SessionStatus = AuthoringSessionRow["status"];

export async function createSession(input: { kind?: "module" | "template"; title?: string }): Promise<AuthoringSessionRow> {
  const [row] = await db
    .insert(authoringSessions)
    .values({ id: newAuthoringSessionId(), kind: input.kind ?? "module", title: input.title ?? "Untitled" })
    .returning();
  return row;
}

export async function getSession(id: string): Promise<AuthoringSessionRow | undefined> {
  const [row] = await db.select().from(authoringSessions).where(eq(authoringSessions.id, id));
  return row;
}

export async function listSessions(status?: SessionStatus): Promise<AuthoringSessionRow[]> {
  const base = db.select().from(authoringSessions);
  const rows = status ? await base.where(eq(authoringSessions.status, status)) : await base;
  return rows.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
}

export async function updateSession(
  id: string,
  patch: Partial<Pick<AuthoringSessionRow, "title" | "status" | "manifest" | "publishedVersionId" | "reviewNote">>,
): Promise<void> {
  await db.update(authoringSessions).set({ ...patch, updatedAt: new Date() }).where(eq(authoringSessions.id, id));
}

export async function appendMessage(sessionId: string, role: "user" | "assistant", content: string): Promise<AuthoringMessageRow> {
  const [row] = await db
    .insert(authoringMessages)
    .values({ id: newMessageId(), sessionId, role, content })
    .returning();
  return row;
}

export async function listMessages(sessionId: string): Promise<AuthoringMessageRow[]> {
  return db.select().from(authoringMessages).where(eq(authoringMessages.sessionId, sessionId)).orderBy(asc(authoringMessages.createdAt));
}
