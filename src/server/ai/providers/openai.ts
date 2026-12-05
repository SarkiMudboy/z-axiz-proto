/**
 * OpenAI provider adapter. The ONLY module that imports the OpenAI SDK.
 * Selected for any step whose configured model is an OpenAI model id
 * (`gpt-*`, `o1`/`o3`/`o4`…, `chatgpt-*`).
 *
 * Uses the Responses API with JSON mode; the caller still validates the
 * parsed result with Zod, as for every provider.
 *
 * Latency: OpenAI caches repeated prompt prefixes automatically. The stable
 * prefix is sent first, and `prompt_cache_key` (a hash of it) routes requests
 * that share it to the same cache.
 */
import "server-only";
import { createHash } from "node:crypto";
import OpenAI from "openai";
import { env } from "@/server/config/env";
import { parseJsonResponse, type AiProvider, type GenerateArgs, type GenerateResult } from "../types";

let client: OpenAI | undefined;
/** Created on first use: the SDK throws without a key, and not every setup uses OpenAI. */
function getClient(): OpenAI {
  if (!env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY is not set, but an OpenAI model is configured.");
  client ??= new OpenAI({ apiKey: env.OPENAI_API_KEY });
  return client;
}

const cacheKey = (system: string, prefix: string) =>
  createHash("sha256").update(system).update("\0").update(prefix).digest("hex").slice(0, 32);

export const openaiProvider: AiProvider = {
  id: "openai",
  async generate(model: string, args: GenerateArgs): Promise<GenerateResult> {
    const content: OpenAI.Responses.ResponseInputContent[] = [];
    if (args.cacheablePrefix) content.push({ type: "input_text", text: args.cacheablePrefix });
    if (args.image) {
      content.push({
        type: "input_image",
        image_url: `data:${args.image.mediaType};base64,${args.image.dataBase64}`,
        detail: "auto",
      });
    }
    content.push({ type: "input_text", text: args.prompt });

    const response = await getClient().responses.create({
      model,
      instructions: args.system,
      input: [{ role: "user", content }],
      text: { format: { type: "json_object" } },
      max_output_tokens: args.maxOutputTokens ?? 16000,
      ...(args.cacheablePrefix ? { prompt_cache_key: cacheKey(args.system, args.cacheablePrefix) } : {}),
      // Reasoning models only; sent only when an effort is configured.
      ...(args.effort ? { reasoning: { effort: args.effort } } : {}),
    });

    if (response.status === "incomplete") {
      throw new Error(`OpenAI response incomplete: ${response.incomplete_details?.reason ?? "unknown reason"}`);
    }
    const raw = response.output_text;
    return { raw, json: parseJsonResponse(raw) };
  },
};
