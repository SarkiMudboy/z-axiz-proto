/**
 * AI-assisted authoring service (AI-assisted authoring design, Phase 2). Drafts
 * a data-only module manifest from natural-language intent, reusing the same
 * generation machinery as the student pipeline: an AI call → schema parse →
 * the publish-gate validation (`validateModuleArtifact`) → a bounded correction
 * retry feeding the exact issues back. On success it returns the validated
 * manifest; the caller derives the live preview from it (`preview.ts`).
 */
import { z } from "zod";
import { ModuleManifestData } from "@/modules/viz-modules/types";
import { runAiStep } from "@/server/ai/client";
import { parseJsonResponse } from "@/server/ai/types";
import { type ArtifactIssue, validateModuleArtifact } from "@/server/registry/validate-artifact";
import { AUTHORING_CONTEXT } from "./context";

const AuthoringOutput = z.object({
  /** One or two plain-language sentences for the author (shown in the chat). */
  summary: z.string().min(1).max(600),
  manifest: ModuleManifestData,
});

export type AuthoringMessage = { role: "user" | "assistant"; content: string };

export type DraftModuleResult = {
  ok: boolean;
  summary: string;
  manifest?: z.infer<typeof ModuleManifestData>;
  issues: ArtifactIssue[];
};

const SYSTEM = `You author reusable visualization MODULES as DATA for an educational platform. A module attaches to a template through the template's interfaces, provides capabilities from the fixed vocabulary, reads signals, and reuses a bundled renderer implementation — you NEVER write code. You are given the capability vocabulary, the interfaces (their roles and signals), the available implementation keys, and a worked example. Produce a module manifest (data only) that realises the user's intent, choosing an implementation key from the available list. Respond with a single JSON object: {"summary": <short, no jargon>, "manifest": <the module manifest>}.`;

const MAX_ATTEMPTS = 3;

function basePrompt(history: readonly AuthoringMessage[], intent: string, prior?: unknown): string {
  const convo = history.map((m) => `${m.role}: ${m.content}`).join("\n");
  return `${convo ? `${convo}\n\n` : ""}Latest request: ${intent}

${prior ? `Current manifest draft:\n${JSON.stringify(prior)}\n\nRevise it to satisfy the latest request.` : "Create a module manifest that realises this."}

Return a single JSON object {"summary": <one or two sentences for the author, no jargon, no instance ids>, "manifest": <the module manifest, data only>}.`;
}

export async function draftModule(args: {
  history: readonly AuthoringMessage[];
  intent: string;
  priorManifest?: unknown;
}): Promise<DraftModuleResult> {
  let correction = "";
  let lastSummary = "";
  let lastIssues: ArtifactIssue[] = [];

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const result = await runAiStep("author", {
      system: SYSTEM,
      cacheablePrefix: AUTHORING_CONTEXT,
      prompt: basePrompt(args.history, args.intent, args.priorManifest) + correction,
    });

    const parsed = AuthoringOutput.safeParse(result.json ?? safeJson(result.raw));
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({ path: i.path.map(String).join("."), message: i.message }));
      correction = `\n\nYour previous response did not match {summary, manifest}. Fix these and return corrected JSON only:\n${issues.map((i) => `- ${i.path}: ${i.message}`).join("\n")}`;
      lastIssues = issues;
      continue;
    }

    const { summary, manifest } = parsed.data;
    lastSummary = summary;
    const gate = validateModuleArtifact(manifest);
    if (gate.ok) return { ok: true, summary, manifest, issues: [] };

    lastIssues = gate.issues;
    correction = `\n\nYour previous manifest is not valid. This is what you returned:\n${JSON.stringify(manifest)}\n\nFix ONLY these problems and return the corrected {summary, manifest} JSON:\n${gate.issues.map((i) => `- ${i.path}: ${i.message}`).join("\n")}`;
  }

  return { ok: false, summary: lastSummary || "I couldn't produce a valid module for that yet.", issues: lastIssues };
}

function safeJson(raw: string): unknown {
  try {
    return parseJsonResponse(raw);
  } catch {
    return undefined;
  }
}
