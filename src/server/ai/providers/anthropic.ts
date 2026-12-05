/**
 * Anthropic (Claude) provider adapter. The ONLY module that imports the
 * Anthropic SDK. Used for specification generation (strongest structured
 * output) and as the fallback for the understand/match steps.
 *
 * Claude Opus 4.8: adaptive thinking, no sampling parameters (they 400).
 * Output is requested as JSON via the prompt and parsed by the caller.
 */
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { env } from "@/server/config/env";
import { parseJsonResponse, type AiProvider, type GenerateArgs, type GenerateResult } from "../types";

const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

export const anthropicProvider: AiProvider = {
  id: "anthropic",
  async generate(model: string, args: GenerateArgs): Promise<GenerateResult> {
    // Stable prefix first, cache-marked, so repeated requests read it from
    // the prompt cache (lower time to first token). Volatile parts follow.
    const content: Anthropic.ContentBlockParam[] = [];
    if (args.cacheablePrefix) {
      content.push({ type: "text", text: args.cacheablePrefix, cache_control: { type: "ephemeral" } });
    }
    if (args.image) {
      content.push({
        type: "image",
        source: {
          type: "base64",
          media_type: args.image.mediaType as "image/jpeg" | "image/png" | "image/webp",
          data: args.image.dataBase64,
        },
      });
    }
    content.push({ type: "text", text: args.prompt });

    const response = await client.messages.create({
      model,
      max_tokens: args.maxOutputTokens ?? 16000,
      system: [{ type: "text", text: args.system, cache_control: { type: "ephemeral" } }],
      thinking: { type: "adaptive" },
      ...(args.effort ? { output_config: { effort: args.effort } } : {}),
      messages: [{ role: "user", content }],
    });

    const raw = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("");
    return { raw, json: parseJsonResponse(raw) };
  },
};
