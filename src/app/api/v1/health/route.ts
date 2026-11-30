/**
 * GET /api/v1/health (PRD §11.10). Confirms the app is up and can reach the
 * database. Returns 200 when healthy, 503 otherwise.
 */
import { sql } from "drizzle-orm";
import { db } from "@/server/db/client";

export async function GET(): Promise<Response> {
  try {
    await db.execute(sql`select 1`);
    return Response.json({ status: "ok" });
  } catch {
    return Response.json({ status: "degraded" }, { status: 503 });
  }
}
