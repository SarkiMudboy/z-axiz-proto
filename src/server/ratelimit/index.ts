/**
 * PostgreSQL-backed rate limiting (PRD §20.5). No Redis. A single atomic upsert
 * increments a counter for a fixed time window, so concurrent requests cannot
 * exceed the limit. Kept behind this small interface so the store can be
 * swapped later without touching route handlers.
 */
import "server-only";
import { sql } from "drizzle-orm";
import { db } from "@/server/db/client";
import { rateLimits } from "@/server/db/schema";
import { RATE_LIMITS, type RateLimitAction } from "@/server/config/constants";

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSeconds: number };

/**
 * Consumes one unit for `action` by `clientHash`. The window is identified by
 * flooring the current time, so all requests in the same window share a row.
 */
export async function consumeRateLimit(
  action: RateLimitAction,
  clientHash: string,
): Promise<RateLimitResult> {
  const { limit, windowSeconds } = RATE_LIMITS[action];
  const now = Date.now();
  const windowStart = Math.floor(now / (windowSeconds * 1000)) * windowSeconds * 1000;
  const key = `${action}:${clientHash}:${windowStart}`;
  const expiresAt = new Date(windowStart + windowSeconds * 1000);

  // Atomic upsert: insert with count 1, or increment the existing row.
  const [row] = await db
    .insert(rateLimits)
    .values({ key, count: 1, expiresAt })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: { count: sql`${rateLimits.count} + 1` },
    })
    .returning({ count: rateLimits.count });

  if (row.count > limit) {
    return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((expiresAt.getTime() - now) / 1000)) };
  }
  return { ok: true };
}

/** Deletes expired rows (PRD §20.5). Call periodically; cheap and idempotent. */
export async function pruneRateLimits(): Promise<void> {
  await db.delete(rateLimits).where(sql`${rateLimits.expiresAt} < now()`);
}
