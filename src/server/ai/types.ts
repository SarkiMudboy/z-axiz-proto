/**
 * Provider-agnostic AI interface (PRD §11.6). The pipeline talks only to this;
 * concrete SDKs live in `providers/` and nowhere else. Every provider returns
 * parsed JSON — the application validates it with Zod before trusting it, so
 * the interface deliberately carries no provider-specific structured-output
 * mechanics.
 */
export type AiImage = {
  /** e.g. "image/png" — an accepted upload type. */
  mediaType: string;
  dataBase64: string;
};

export type GenerateArgs = {
  /** System instruction / persona. */
  system: string;
  /** The user prompt. Should instruct the model to emit a single JSON object. */
  prompt: string;
  image?: AiImage;
  maxOutputTokens?: number;
};

export type GenerateResult = {
  /** Parsed JSON from the model response. Shape is validated by the caller. */
  json: unknown;
  /** Raw response text, kept for diagnostics (PRD §12.6). */
  raw: string;
};

export type ProviderId = "anthropic" | "gemini";

export interface AiProvider {
  readonly id: ProviderId;
  generate(model: string, args: GenerateArgs): Promise<GenerateResult>;
}

/**
 * Extracts a JSON object from a model response, tolerating ```json fences and
 * surrounding prose. Throws if no JSON object is present.
 */
export function parseJsonResponse(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : text).trim();
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end < start) {
    throw new Error("No JSON object found in the model response.");
  }
  return JSON.parse(candidate.slice(start, end + 1));
}
