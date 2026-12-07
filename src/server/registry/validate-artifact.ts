/**
 * Validates a data-only module artifact before it is published (cloud-registry
 * design). The gate that keeps the registry safe and working:
 *  1. the manifest is well-formed (`ModuleManifestData`);
 *  2. its implementation reuses a bundled, allow-listed trusted key — never code;
 *  3. it passes the same `checkManifest` checks as a built-in;
 *  4. it actually composes into a compatible host template and validates
 *     (a "dry run"), catching binding/interface mistakes a structural check
 *     alone would miss.
 *
 * Pure: the dry-run composes against the built-in registry, so it carries no
 * database or environment dependency and is unit-testable in isolation.
 */
import { checkManifest } from "@/modules/viz-modules/registry";
import { manifestFromData, ModuleManifestData, type ModuleManifest } from "@/modules/viz-modules/types";
import { isAllowedImplementationKey } from "@/renderers/impl-keys";
import { composeIntoHost } from "./compose-host";

export type ArtifactIssue = { path: string; message: string };
export type ValidateArtifactResult =
  | { ok: true; manifest: ModuleManifest; data: ModuleManifestData; fidelity: string }
  | { ok: false; issues: ArtifactIssue[] };

export function validateModuleArtifact(raw: unknown): ValidateArtifactResult {
  const parsed = ModuleManifestData.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, issues: parsed.error.issues.map((i) => ({ path: i.path.map(String).join("."), message: i.message })) };
  }
  const data = parsed.data;

  // Implementations must reuse a bundled, allow-listed trusted key — never code.
  for (const [renderer, key] of Object.entries(data.implementation)) {
    if (!isAllowedImplementationKey(key)) {
      return { ok: false, issues: [{ path: `implementation.${renderer}`, message: `"${key}" is not an available implementation.` }] };
    }
  }

  let manifest: ModuleManifest;
  try {
    manifest = manifestFromData(data);
    checkManifest(manifest);
  } catch (err) {
    return { ok: false, issues: [{ path: "manifest", message: err instanceof Error ? err.message : String(err) }] };
  }

  const dry = composeIntoHost(manifest);
  if (dry.status === "invalid") return { ok: false, issues: dry.issues };

  return { ok: true, manifest, data, fidelity: data.fidelity };
}
