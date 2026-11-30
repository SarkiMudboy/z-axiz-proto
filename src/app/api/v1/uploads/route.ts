/**
 * POST /api/v1/uploads (PRD §11.10, §20.4).
 *
 * Validates file metadata only — never the bytes — and returns an upload ID and
 * a short-lived signed PUT URL. The browser uploads directly to object storage;
 * the actual bytes are verified later, during generation. The server owns the
 * object key (IN-07).
 */
import type { NextRequest } from "next/server";
import { clientHashFrom } from "@/server/client-id";
import { jsonError, rateLimited, zodError } from "@/server/api/http";
import { UploadRequest } from "@/server/api/schemas";
import { consumeRateLimit } from "@/server/ratelimit";
import { createUpload } from "@/server/repositories/uploads";
import { createUploadUrl } from "@/server/storage";

export async function POST(request: NextRequest): Promise<Response> {
  const clientHash = clientHashFrom(request.headers);

  const limit = await consumeRateLimit("upload", clientHash);
  if (!limit.ok) return rateLimited(limit.retryAfterSeconds);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "The request body must be valid JSON.");
  }

  const parsed = UploadRequest.safeParse(body);
  if (!parsed.success) return zodError(parsed.error);

  const upload = await createUpload({
    filename: parsed.data.filename,
    declaredContentType: parsed.data.content_type,
    declaredSize: parsed.data.size,
    clientHash,
  });

  const uploadUrl = await createUploadUrl(upload.objectKey, parsed.data.content_type);
  return Response.json({ upload_id: upload.id, upload_url: uploadUrl });
}
