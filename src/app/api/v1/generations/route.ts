/**
 * POST /api/v1/generations (PRD §11.7, §11.10).
 *
 * Creates a generation record (status `queued`), dispatches the background
 * workflow, and returns immediately with the generation ID. No generation
 * logic runs here (PRD §11.4). For image inputs, the referenced upload must be
 * one this server issued to the same client and not yet consumed (PRD §20.4).
 */
import type { NextRequest } from "next/server";
import { clientHashFrom } from "@/server/client-id";
import { jsonError, rateLimited, zodError } from "@/server/api/http";
import { GenerationRequest } from "@/server/api/schemas";
import { sendGenerationRequested } from "@/inngest/client";
import { consumeRateLimit } from "@/server/ratelimit";
import { createGeneration } from "@/server/repositories/generations";
import { getUpload } from "@/server/repositories/uploads";

export async function POST(request: NextRequest): Promise<Response> {
  const clientHash = clientHashFrom(request.headers);

  const limit = await consumeRateLimit("generation", clientHash);
  if (!limit.ok) return rateLimited(limit.retryAfterSeconds);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "The request body must be valid JSON.");
  }

  const parsed = GenerationRequest.safeParse(body);
  if (!parsed.success) return zodError(parsed.error);
  const data = parsed.data;

  let uploadId: string | undefined;
  if (data.input_type === "image") {
    const upload = await getUpload(data.image_id);
    // Never trust a client-supplied ID: it must be one we issued, to this
    // client, and still usable (PRD §20.4).
    if (!upload || upload.clientHash !== clientHash) {
      return jsonError(404, "The referenced upload was not found.");
    }
    if (upload.status === "consumed" || upload.status === "rejected") {
      return jsonError(409, "The referenced upload is no longer available.");
    }
    uploadId = upload.id;
  }

  const generation = await createGeneration({
    inputType: data.input_type,
    text: data.input_type === "text" ? data.text : undefined,
    context: data.context,
    preferredRenderer: data.preferred_renderer,
    uploadId,
    clientHash,
  });

  await sendGenerationRequested(generation.id);

  return Response.json({ generation_id: generation.id, status: "queued" }, { status: 202 });
}
