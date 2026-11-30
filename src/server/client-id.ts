/**
 * Client identifier for rate limiting (PRD §20.5). Without user accounts, the
 * client is identified by a salted hash of its IP address. Raw IPs are never
 * stored. The salt is the app's signing context; here we derive it from the
 * database URL so it is stable per-deployment without a new secret.
 */
import "server-only";
import { createHash } from "node:crypto";
import { env } from "@/server/config/env";

/** Extracts the client IP from proxy headers, falling back to a constant. */
export function clientIpFrom(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return headers.get("x-real-ip") ?? "0.0.0.0";
}

export function clientHashFrom(headers: Headers): string {
  const ip = clientIpFrom(headers);
  return createHash("sha256").update(`${env.DATABASE_URL}:${ip}`).digest("hex").slice(0, 32);
}
