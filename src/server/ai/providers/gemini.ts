/**
 * Google (Gemini) provider adapter. The ONLY module that imports the Google
 * GenAI SDK. Used for the understand + template-match steps (fast, cheap,
 * strong multimodal) and as the fallback for specification generation.
 *
 * `responseMimeType: "application/json"` nudges Gemini to emit pure JSON; the
 * caller still validates the parsed result with Zod.
 */
import "server-only";
import { GoogleGenAI, createPartFromBase64, createUserContent } from "@google/genai";
import { env } from "@/server/config/env";
import { parseJsonResponse, type AiProvider, type GenerateArgs, type GenerateResult } from "../types";

const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

export const geminiProvider: AiProvider = {
  id: "gemini",
  async generate(model: string, args: GenerateArgs): Promise<GenerateResult> {
    // Stable prefix first: Gemini 2.5 caches repeated prompt prefixes implicitly.
    const parts = [
      ...(args.cacheablePrefix ? [args.cacheablePrefix] : []),
      ...(args.image ? [createPartFromBase64(args.image.dataBase64, args.image.mediaType)] : []),
      args.prompt,
    ];

    const response = await ai.models.generateContent({
      model,
      contents: createUserContent(parts),
      config: {
        systemInstruction: args.system,
        responseMimeType: "application/json",
        maxOutputTokens: args.maxOutputTokens ?? 8192,
      },
    });

    const raw = response.text ?? "";
    return { raw, json: parseJsonResponse(raw) };
  },
};
