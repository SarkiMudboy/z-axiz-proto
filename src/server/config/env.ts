/**
 * Server-only environment configuration (PRD §11.4, §20.3).
 *
 * Validated once with Zod at module load. Importing this from client code is a
 * mistake: it reads secrets from `process.env`. Keep it inside `server/`,
 * Inngest functions and route handlers only.
 */
import "server-only";
import { z } from "zod";

const EnvSchema = z.object({
  APP_BASE_URL: z.url().default("http://localhost:3000"),

  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  // AI providers (PRD §11.6). The provider for each model is inferred from its
  // id: `claude-*` → Anthropic, `gemini-*` → Gemini. Supply the key(s) for
  // whichever providers your configured models use.
  ANTHROPIC_API_KEY: z.string().optional(),
  GEMINI_API_KEY: z.string().optional(),

  // Per-stage model routing (understand → match → generate). Each stage picks
  // its own model; an optional fallback model is tried if the primary errors.
  // Leave a fallback blank to disable it for that stage.
  AI_UNDERSTAND_MODEL: z.string().default("gemini-2.5-flash"),
  AI_UNDERSTAND_FALLBACK_MODEL: z.string().default("claude-opus-4-8"),
  AI_MATCH_MODEL: z.string().default("gemini-2.5-flash"),
  AI_MATCH_FALLBACK_MODEL: z.string().default("claude-opus-4-8"),
  AI_GENERATE_MODEL: z.string().default("claude-opus-4-8"),
  AI_GENERATE_FALLBACK_MODEL: z.string().default("gemini-2.5-pro"),

  STORAGE_ENDPOINT: z.url(),
  STORAGE_REGION: z.string().default("auto"),
  STORAGE_BUCKET: z.string().min(1),
  STORAGE_ACCESS_KEY_ID: z.string().min(1),
  STORAGE_SECRET_ACCESS_KEY: z.string().min(1),
  STORAGE_FORCE_PATH_STYLE: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),

  INNGEST_EVENT_KEY: z.string().optional(),
  INNGEST_SIGNING_KEY: z.string().optional(),
  INNGEST_DEV: z
    .enum(["0", "1"])
    .default("1")
    .transform((v) => v === "1"),
});

const parsed = EnvSchema.safeParse(process.env);
if (!parsed.success) {
  // Fail fast and loud. Never print values, only which keys are wrong.
  const keys = parsed.error.issues.map((i) => i.path.join(".")).join(", ");
  throw new Error(`Invalid environment configuration: ${keys}`);
}

export const env = parsed.data;
export type Env = typeof env;
