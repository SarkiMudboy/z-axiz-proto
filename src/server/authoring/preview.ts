/**
 * Live preview for the studio and review surfaces: composes a validated draft
 * module into a representative host scene and returns a renderable spec, reusing
 * the same compose-into-host logic the publish gate uses.
 *
 * `previewForStoredManifest` takes the jsonb manifest a session stores (plain
 * data), compiles it, and also resolves the bundled 3D implementation key the
 * client renderer needs (the draft module is not in the client's built-in
 * registry) — the same `moduleImplKeys` the student viewer threads.
 */
import { manifestFromData, ModuleManifestData, type ModuleManifest } from "@/modules/viz-modules/types";
import type { VisualizationSpec } from "@/modules/visualization/specification/schema";
import { composeIntoHost } from "@/server/registry/compose-host";

export type PreviewPayload = { spec: VisualizationSpec; templateVersion: string; moduleImplKeys: Record<string, string> };

export function previewForManifest(manifest: ModuleManifest): { spec: VisualizationSpec; templateVersion: string } | null {
  const result = composeIntoHost(manifest);
  return result.status === "ok" ? { spec: result.spec, templateVersion: result.templateVersion } : null;
}

/** Preview from a stored (data) manifest, with the resolved bundled impl keys. */
export function previewForStoredManifest(data: unknown): PreviewPayload | null {
  const parsed = ModuleManifestData.safeParse(data);
  if (!parsed.success) return null;
  const preview = previewForManifest(manifestFromData(parsed.data));
  if (!preview) return null;
  const implKey = parsed.data.implementation["3d"];
  const moduleImplKeys = implKey ? { [`${parsed.data.id}@${parsed.data.version}`]: implKey } : {};
  return { ...preview, moduleImplKeys };
}
