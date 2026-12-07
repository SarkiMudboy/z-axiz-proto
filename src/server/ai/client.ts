/**
 * AI step routing (PRD §11.6). Each pipeline stage — understand (which also
 * selects the template and maps requested features onto capabilities) and
 * generate — runs a model chosen by environment configuration. The provider is
 * inferred from the model id (`claude-*` → Anthropic, `gemini-*` → Gemini,
 * `gpt-*` / `o1`, `o3`, `o4`… / `chatgpt-*` → OpenAI), so
 * a single env var picks both provider and model. An optional per-stage
 * fallback model is tried if the primary errors, so one provider being down or
 * rate-limited degrades quality rather than failing the generation (PRD §12.2).
 *
 * Default configuration (overridable via env) is a hybrid:
 *   understand → Gemini 2.5 Flash   (fast, cheap, strong multimodal)
 *   generate   → Claude Opus 4.8     (strongest structured output)
 */
import { env } from "@/server/config/env";
import { anthropicProvider } from "./providers/anthropic";
import { geminiProvider } from "./providers/gemini";
import { openaiProvider } from "./providers/openai";
import type { AiProvider, GenerateArgs, GenerateResult, ProviderId } from "./types";

export type AiStep = "understand" | "generate" | "author";

type Target = { provider: AiProvider; model: string };
type Route = { primary: Target; fallback?: Target };

/** Resolves the provider for a model id. Validated at module load. */
function providerForModel(model: string): AiProvider {
  if (model.startsWith("claude")) return anthropicProvider;
  if (model.startsWith("gemini")) return geminiProvider;
  if (/^(gpt-|chatgpt-|od)/.test(model)) return openaiProvider;
  throw new Error(`No AI provider for model "${model}". Use a claude-*, gemini-* or OpenAI (gpt-*, o*) model id.`);
}

function route(primaryModel: string, fallbackModel: string): Route {
  const fallback = fallbackModel.trim();
  return {
    primary: { provider: providerForModel(primaryModel), model: primaryModel },
    fallback: fallback ? { provider: providerForModel(fallback), model: fallback } : undefined,
  };
}

const ROUTES: Record<AiStep, Route> = {
  understand: route(env.AI_UNDERSTAND_MODEL, env.AI_UNDERSTAND_FALLBACK_MODEL),
  generate: route(env.AI_GENERATE_MODEL, env.AI_GENERATE_FALLBACK_MODEL),
  author: route(env.AI_AUTHOR_MODEL, env.AI_AUTHOR_FALLBACK_MODEL),
};

export type AiStepResult = GenerateResult & { provider: ProviderId; model: string };

export async function runAiStep(step: AiStep, args: GenerateArgs): Promise<AiStepResult> {
  const { primary, fallback } = ROUTES[step];
  try {
    const started = Date.now();
    const result = await primary.provider.generate(primary.model, args);
    console.info(`AI step "${step}" on ${primary.model} took ${Date.now() - started} ms`);
    return { ...result, provider: primary.provider.id, model: primary.model };
  } catch (error) {
    if (!fallback) throw error;
    // Transient provider error — log and try the configured fallback.
    console.error(`AI step "${step}" failed on ${primary.provider.id} (${primary.model}); falling back to ${fallback.provider.id} (${fallback.model})`, error);
    const result = await fallback.provider.generate(fallback.model, args);
    return { ...result, provider: fallback.provider.id, model: fallback.model };
  }
}
