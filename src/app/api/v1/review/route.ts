/**
 * GET /api/v1/review — the review queue (sessions awaiting review).
 * Gated by the studio secret (middleware).
 */
import { presentSummary } from "@/server/authoring/present";
import { listReviewQueue } from "@/server/review/actions";

export async function GET(): Promise<Response> {
  const sessions = await listReviewQueue();
  return Response.json({ sessions: sessions.map(presentSummary) });
}
