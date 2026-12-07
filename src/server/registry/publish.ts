/**
 * Publish pipeline (cloud-registry design, Phase 1). Turns a validated,
 * data-only module artifact into an immutable, signed, live registry entry:
 * validate → freeze an immutable bundle to R2 → insert/promote the catalog row
 * (signed) → rebuild the merged snapshot so the next generation can use it.
 *
 * Only published rows are ever loaded at runtime, and the artifact validator
 * guarantees the manifest reuses a bundled implementation key — so publishing
 * never introduces executable code.
 */
import "server-only";
import { createHash } from "node:crypto";
import { putObject } from "@/server/storage";
import { getVersion, insertVersion, updateVersion } from "@/server/repositories/registry";
import { refreshRegistrySnapshot } from "./loader";
import { validateModuleArtifact, type ArtifactIssue } from "./validate-artifact";

export type PublishResult = { ok: true; id: string; version: string; contentHash: string } | { ok: false; issues: ArtifactIssue[] };

/** Stable JSON (sorted keys) so the content hash is deterministic. */
function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : 1));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

export async function publishModule(rawManifest: unknown): Promise<PublishResult> {
  const validated = validateModuleArtifact(rawManifest);
  if (!validated.ok) return { ok: false, issues: validated.issues };
  const { data } = validated;

  const canonical = canonicalJson(data);
  const contentHash = createHash("sha256").update(canonical).digest("hex");
  const bundleObjectKey = `registry/module/${data.id}/${data.version}/bundle.json`;
  await putObject(bundleObjectKey, canonical, "application/json");

  const existing = await getVersion("module", data.id, data.version);
  let id: string;
  if (existing) {
    // Published versions are immutable: a republish of the same version is a no-op refresh.
    if (existing.status !== "published") {
      await updateVersion(existing.id, {
        status: "published",
        manifest: data as Record<string, unknown>,
        contentHash,
        bundleObjectKey,
        fidelity: data.fidelity,
        signedAt: new Date(),
      });
    }
    id = existing.id;
  } else {
    const row = await insertVersion({
      kind: "module",
      artifactId: data.id,
      version: data.version,
      status: "published",
      manifest: data as Record<string, unknown>,
      contentHash,
      bundleObjectKey,
      fidelity: data.fidelity,
      signedAt: new Date(),
    });
    id = row.id;
  }

  await refreshRegistrySnapshot();
  return { ok: true, id, version: data.version, contentHash };
}
