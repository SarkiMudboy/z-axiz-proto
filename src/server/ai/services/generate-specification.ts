/**
 * Step 2 — specification generation (PRD §7.3 VG-06..VG-18, §11.8, §21.7
 * steps 8–10). The model configures the chosen template's scene; the server
 * then composes the planned modules into it (module entries, bindings,
 * coverage, assumptions, fidelity) and validates the result. A bounded
 * correction attempt (VA-06) feeds validation errors back before failing.
 *
 * Latency notes:
 *  - The template context, example and output rules are identical for every
 *    request on a template, so they form the cacheable prompt prefix.
 *  - The model never writes module entries, bindings or coverage: less output
 *    to generate, and none of the failures (and correction calls) that
 *    hand-written bindings would cause.
 *  - Coverage comes from deterministic planning, so there is no extra model
 *    call to check that the instruction was honoured.
 */
import { randomBytes } from "node:crypto";
import { applyComposition } from "@/modules/composition/compose";
import type { CapabilityPlan } from "@/modules/composition/plan";
import type { TemplateDefinition } from "@/modules/templates/types";
import { getInterface } from "@/modules/capabilities/interfaces";
import { capabilityName } from "@/modules/capabilities/vocabulary";
import { templateCapabilities } from "@/modules/templates/types";
import { SCHEMA_VERSION, type VisualizationSpec } from "@/modules/visualization/specification/schema";
import { validateSpecification } from "@/modules/visualization/validation/validate";
import { env } from "@/server/config/env";
import { GenerationError } from "@/server/generation/errors";
import { mergedModuleLookup, mergedValidationRegistries } from "@/server/registry/loader";
import { runAiStep } from "../client";
import { normalizeSpec } from "../normalize-spec";
import { exampleForTemplate, templateContext } from "../registry-context";
import type { ConceptAnalysis } from "./understand-input";

const getModule = mergedModuleLookup.getModule;

export type SpecSource =
  | { kind: "text"; prompt: string; instruction?: string }
  | { kind: "image"; filename: string; instruction?: string };

export type GenerateSpecInput = {
  analysis: ConceptAnalysis;
  template: TemplateDefinition;
  conceptId: string;
  renderer: "2d" | "3d";
  source: SpecSource;
  plan: CapabilityPlan;
};

const SYSTEM = `You configure a trusted visualization template into a Visualization Specification (schema v${SCHEMA_VERSION}) for an educational tool. You never invent component types, behaviours, modules or renderers outside what you are given. You start from the provided valid example and adapt it to the user's specific concept, keeping the same overall structure, unique lowercase ids, valid cross-references, and scientifically honest labels and limitations. Respond with a single JSON object (the specification) and nothing else.`;

const newSpecId = () => `viz-${randomBytes(8).toString("hex")}`;

/** Identical for every request on this template: the cached prefix. */
const prefixes = new Map<string, string>();
function stablePrefix(template: TemplateDefinition): string {
  const key = `${template.id}@${template.version}`;
  let p = prefixes.get(key);
  if (!p) {
    p = `Target template (use ONLY these component types and behaviours):
${templateContext(template)}

A valid example specification for this template. Adapt it to the user's concept; do not copy it verbatim:
${exampleForTemplate(template.id)}

Output rules:
- scene.kind must equal the renderer.
- Every id is unique and lowercase; every reference (labels, behaviours, animations, relationships, parameters, stages) points at an id that exists.
- Only use component "type" values and behaviour types the template declares.
- The server adds "modules" and "request_coverage" after you answer. Do not write them, except that you may give "modules": [{ "id": <instance id>, "config": {...} }] to adjust a listed module's configuration.
- Animations and stages may refer to module instance ids, as the example does.
- Write every student-facing text (titles, explanations, labels, limitations) about the concept itself. Never mention modules, templates, the server, instance ids or how the visualization is built.
- Include at least one honest entry in "limitations".
- Fill metadata (subject, concept, summary) for this concept.
Output only the JSON specification.`;
    prefixes.set(key, p);
  }
  return p;
}

/** The per-request part: concept, instruction, and what the server will compose. */
function requestPrompt(input: GenerateSpecInput): string {
  const modules = input.plan.modules.map((m) => {
    const manifest = getModule(m.id, m.version)!;
    return {
      instance_id: m.instanceId,
      module: `${m.id}@${m.version}`,
      what_it_does: manifest.description,
      // The scene must contain an object of each of these types to bind to.
      needs_objects_of_type: [
        ...new Set(
          Object.entries(manifest.bindings).flatMap(([role, b]) => {
            const ref = manifest.requires_interfaces.find((r) => r.id === b.interface);
            const def = ref && getInterface(ref)?.roles[role];
            return def && !def.optional ? [...def.types] : [];
          }),
        ),
      ],
    };
  });
  // Only what is genuinely missing. For a partial request, name the missing
  // capabilities, not the whole request: part of it IS shown.
  const available = new Set([
    ...templateCapabilities(input.template),
    ...input.plan.modules.flatMap((m) => getModule(m.id, m.version)!.provides),
  ]);
  const notShown = input.plan.coverage.flatMap((c) =>
    c.status === "unsupported"
      ? [c.request]
      : c.status === "partial"
        ? c.capabilities.filter((x) => !available.has(x)).map(capabilityName)
        : [],
  );
  const instruction = input.source.instruction;
  return `Concept analysis:
${JSON.stringify(input.analysis)}
${instruction ? `\nUser instruction: "${instruction}"\n` : ""}
Renderer: "${input.renderer}".
Modules the server will compose into your specification (make sure the scene has the objects they bind to, and explain their effects in the learning stages):
${JSON.stringify(modules)}
${notShown.length ? `\nThese CANNOT be shown and are reported to the student separately. Do not depict or claim them, and do not deny what the modules above do show: ${JSON.stringify(notShown)}\n` : ""}`;
}

/** Overwrites fields the server owns; the model's values for these are ignored. */
function applyServerFields(raw: unknown, input: GenerateSpecInput): Record<string, unknown> {
  const spec = (raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {}) as Record<string, unknown>;
  spec.schema_version = SCHEMA_VERSION;
  spec.id = newSpecId();
  spec.concept_id = input.conceptId;
  spec.template = { id: input.template.id, version: input.template.version };
  spec.renderer = input.renderer;
  const metadata = (spec.metadata && typeof spec.metadata === "object" ? spec.metadata : {}) as Record<string, unknown>;
  metadata.source = input.source;
  metadata.created_at = new Date().toISOString();
  spec.metadata = metadata;
  return applyComposition(spec, input.plan, input.template, mergedModuleLookup);
}

/** Max model calls: the first attempt plus bounded corrections (VA-06). */
const MAX_ATTEMPTS = 3;

/**
 * Correction prompt that gives the model its own previous (normalized)
 * specification plus the precise problems, and asks for a minimal edit.
 * Editing its own output fixes far more reliably than regenerating.
 */
function validationCorrection(previous: string, issues: readonly string[]): string {
  return `\n\nYour previous specification was invalid. This is exactly what you returned (with the server's modules added):
${previous}

Fix ONLY these problems and return the COMPLETE corrected JSON. Keep every other field exactly as above:
${issues.join("\n")}`;
}

export async function generateSpecification(input: GenerateSpecInput): Promise<VisualizationSpec> {
  const prefix = stablePrefix(input.template);
  const prompt = requestPrompt(input);
  let correction = "";
  // Diagnostics kept for a final, unrecoverable failure (robustness layer 3).
  let lastIssues: { path: string; message: string }[] = [];
  let lastRaw = "";
  let lastProvider = "";
  let lastModel = "";

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const result = await runAiStep("generate", {
      system: SYSTEM,
      cacheablePrefix: prefix,
      prompt: prompt + correction,
      effort: env.AI_GENERATE_EFFORT,
    });
    lastProvider = result.provider;
    lastModel = result.model;

    // Server-owned fields and module composition, then deterministic repair
    // of safe, mechanical mistakes before validation (layer 1).
    const spec = normalizeSpec(applyServerFields(result.json, input), input.template, input.renderer);
    lastRaw = JSON.stringify(spec);

    const validation = validateSpecification(spec, mergedValidationRegistries());
    if (validation.ok) return validation.spec;

    lastIssues = validation.issues.map((i) => ({ path: i.path, message: i.message }));
    console.error(`Specification generation attempt ${attempt + 1} failed validation`, validation.issues);
    correction = validationCorrection(lastRaw, lastIssues.map((i) => `- ${i.path}: ${i.message}`));
  }

  // Layer 3 — preserve the raw output and the exact errors for investigation.
  // Permanent: retrying the whole step would repeat the same expensive calls.
  throw new GenerationError(
    "error",
    "The generated visualization failed validation.",
    {
      step: "generate",
      attempts: MAX_ATTEMPTS,
      provider: lastProvider,
      model: lastModel,
      issues: lastIssues,
      raw_output: lastRaw.slice(0, 8000),
    },
    { retryable: false },
  );
}
