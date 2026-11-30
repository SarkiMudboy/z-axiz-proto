/**
 * Instruction → capability guardrail (option 2). When a user instruction asks
 * for something a template genuinely supports, the generated spec must realise
 * it with the template's objects/behaviours — not just mention it in the
 * explanation. This maps instruction keywords to a deterministic check on the
 * produced spec so the generator can be told, specifically, to add the missing
 * capability on a bounded retry.
 *
 * Keyed by template id. Templates without an entry have no extra checks.
 */
import type { VisualizationSpec } from "@/modules/visualization/specification/schema";

type CapabilityCheck = {
  /** Lowercase substrings in the instruction that request this capability. */
  keywords: readonly string[];
  /** True when the produced spec actually realises the capability. */
  satisfied: (spec: VisualizationSpec) => boolean;
  /** Correction appended to the generate prompt when the capability is missing. */
  hint: string;
};

const CHECKS: Record<string, readonly CapabilityCheck[]> = {
  "two-stroke-engine": [
    {
      keywords: ["flow", "fuel", "gas", "gases", "intake", "exhaust", "combust", "charge", "scaveng", "mixture", "transfer"],
      satisfied: (spec) => {
        const gasIds = new Set(spec.objects.filter((o) => o.type === "gas").map((o) => o.id));
        if (gasIds.size === 0) return false;
        // The gas must be revealed during a stage, or it is never seen.
        return spec.behaviors.some((b) => b.type === "visibility" && b.targets.some((t) => gasIds.has(t)));
      },
      hint: 'The user asked to show how the fuel and gases flow. You MUST add "gas" objects for the relevant phases (intake, compression, combustion, exhaust, transfer), set each initially_visible:false, and reveal each during the matching learning stage with a "visibility" behaviour — exactly as the example does. Do not describe the flow only in text.',
    },
  ],
};

export type CapabilityGap = { hint: string };

/**
 * Returns the first capability the instruction asks for but the spec does not
 * realise, or null when nothing is missing (or the instruction asks for none).
 */
export function capabilityGap(
  templateId: string,
  instruction: string | undefined,
  spec: VisualizationSpec,
): CapabilityGap | null {
  const checks = CHECKS[templateId];
  if (!checks || !instruction) return null;
  const text = instruction.toLowerCase();
  for (const check of checks) {
    if (check.keywords.some((k) => text.includes(k)) && !check.satisfied(spec)) {
      return { hint: check.hint };
    }
  }
  return null;
}
