/**
 * POST /api/v1/studio/unlock — exchange the shared studio secret for a cookie
 * the middleware gate accepts. Reachable without the cookie (the gate excludes
 * this path); every other studio/review route requires the cookie it sets.
 */
import { cookies } from "next/headers";
import { env } from "@/server/config/env";
import { jsonError } from "@/server/api/http";

export async function POST(request: Request): Promise<Response> {
  if (!env.STUDIO_SECRET) return jsonError(404, "Not found.");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "The request body must be valid JSON.");
  }
  const secret = (body as { secret?: unknown })?.secret;
  if (typeof secret !== "string" || secret !== env.STUDIO_SECRET) {
    return jsonError(401, "That secret is not correct.");
  }

  const jar = await cookies();
  jar.set("studio_auth", env.STUDIO_SECRET, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return Response.json({ ok: true });
}
