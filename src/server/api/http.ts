/**
 * Small HTTP helpers for the v1 route handlers (PRD §11.4). Route handlers stay
 * thin: validate, call a service, return JSON. Error bodies are uniform and
 * never leak internals (PRD §12.3).
 */
import type { z } from "zod";

export type ErrorBody = { error: { message: string; issues?: { path: string; message: string }[] } };

export function jsonError(status: number, message: string, issues?: ErrorBody["error"]["issues"]): Response {
  return Response.json({ error: { message, ...(issues ? { issues } : {}) } } satisfies ErrorBody, { status });
}

/** 400 from a Zod parse failure, with a safe, flattened issue list. */
export function zodError(error: z.ZodError): Response {
  const issues = error.issues.map((i) => ({ path: i.path.map(String).join("."), message: i.message }));
  return jsonError(400, "The request was invalid.", issues);
}

/** 429 with Retry-After (PRD §20.5). */
export function rateLimited(retryAfterSeconds: number): Response {
  return Response.json(
    { error: { message: "Too many requests. Please slow down." } } satisfies ErrorBody,
    { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } },
  );
}
