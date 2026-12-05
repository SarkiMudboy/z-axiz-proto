/**
 * Runs an AI step and validates its JSON against a Zod schema, with one bounded
 * correction attempt (VA-06). On the retry, the schema errors are fed back to
 * the model so it can fix its output. Throws if the second attempt still fails.
 */
import type { z } from "zod";
import { runAiStep, type AiStep } from "./client";
import type { GenerateArgs } from "./types";

export async function generateValidated<T>(
  step: AiStep,
  schema: z.ZodType<T>,
  args: GenerateArgs,
): Promise<T> {
  const first = await runAiStep(step, args);
  const parsed = schema.safeParse(first.json);
  if (parsed.success) return parsed.data;

  const issues = parsed.error.issues.map((i) => `- ${i.path.join(".") || "(root)"}: ${i.message}`).join("\n");
  // Each correction is a full extra model call: log why, so prompts can be fixed.
  console.warn(`AI step "${step}" output failed validation; retrying once:\n${issues}`);
  const retry = await runAiStep(step, {
    ...args,
    prompt: `${args.prompt}

Your previous response did not match the required structure. Fix these problems and return corrected JSON only:
${issues}

Previous response:
${first.raw}`,
  });
  const reparsed = schema.safeParse(retry.json);
  if (reparsed.success) return reparsed.data;

  throw new Error(`AI step "${step}" produced invalid output after one correction attempt.`);
}
