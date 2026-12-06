/**
 * Merged runtime registry (cloud-registry design, Phase 0).
 *
 * The runtime registry = the bundled built-in modules ⊕ the published,
 * data-only modules in the database. Built-ins are trusted code; database
 * modules are DATA whose implementation must reuse a bundled, allow-listed
 * trusted key (enforced here, so code never loads from the database).
 *
 * Reads are synchronous against an in-memory snapshot, so the validator and the
 * composer stay synchronous. The snapshot is refreshed lazily (TTL) and
 * explicitly after a publish. On cold start it is the built-ins alone.
 */
import "server-only";
import { getTemplate } from "@/modules/templates/registry";
import {
  checkManifest,
  getModule as getBuiltinModule,
  listModules as listBuiltinModules,
  modulesProviding as builtinModulesProviding,
  type ModuleLookup,
} from "@/modules/viz-modules/registry";
import { majorOf, manifestFromData, ModuleManifestData, moduleKey, type ModuleManifest } from "@/modules/viz-modules/types";
import type { ValidationRegistries } from "@/modules/visualization/validation/validate";
import type { CapabilityId } from "@/modules/capabilities/vocabulary";
import { isAllowedImplementationKey } from "@/renderers/impl-keys";
import { listPublishedVersions } from "@/server/repositories/registry";

type Snapshot = {
  /** Monotonic version, bumped on every rebuild. Used to invalidate caches. */
  readonly version: number;
  readonly byKey: ReadonlyMap<string, ModuleManifest>;
  readonly latestByMajor: ReadonlyMap<string, ModuleManifest>;
  readonly byCapability: ReadonlyMap<CapabilityId, ModuleManifest[]>;
  readonly list: readonly ModuleManifest[];
};

const REFRESH_TTL_MS = 30_000;

function buildSnapshot(dbModules: readonly ModuleManifest[], version: number): Snapshot {
  // Built-ins first; a database module may NOT override a bundled id@version.
  const byKey = new Map<string, ModuleManifest>();
  for (const m of listBuiltinModules()) byKey.set(moduleKey(m.id, m.version), m);
  for (const m of dbModules) {
    const key = moduleKey(m.id, m.version);
    if (!byKey.has(key)) byKey.set(key, m);
  }

  const latestByMajor = new Map<string, ModuleManifest>();
  for (const m of byKey.values()) {
    const k = `${m.id}@${majorOf(m.version)}`;
    const prev = latestByMajor.get(k);
    if (!prev || Number(m.version.split(".")[1]) > Number(prev.version.split(".")[1])) latestByMajor.set(k, m);
  }

  const byCapability = new Map<CapabilityId, ModuleManifest[]>();
  for (const m of latestByMajor.values()) {
    for (const c of m.provides) byCapability.set(c, [...(byCapability.get(c) ?? []), m]);
  }

  return { version, byKey, latestByMajor, byCapability, list: [...latestByMajor.values()] };
}

// Cold start: built-ins only (no DB read yet).
let snapshot: Snapshot = buildSnapshot([], 0);
let lastRefresh = 0;
let inFlight: Promise<void> | null = null;

/** Validates a database row into a trusted-by-construction runtime manifest, or null. */
function manifestFromRow(row: { manifest: Record<string, unknown>; artifactId: string; version: string }): ModuleManifest | null {
  const parsed = ModuleManifestData.safeParse(row.manifest);
  if (!parsed.success) {
    console.error(`Registry module ${row.artifactId}@${row.version} has an invalid manifest; skipping`, parsed.error.issues);
    return null;
  }
  const data = parsed.data;
  // The implementation must reuse a bundled, allow-listed trusted key — never code.
  for (const [renderer, key] of Object.entries(data.implementation)) {
    if (!isAllowedImplementationKey(key)) {
      console.error(`Registry module ${data.id}@${data.version} names a non-allow-listed ${renderer} implementation "${key}"; skipping`);
      return null;
    }
  }
  const manifest = manifestFromData(data);
  try {
    checkManifest(manifest);
  } catch (err) {
    console.error(`Registry module ${data.id}@${data.version} failed manifest checks; skipping`, err);
    return null;
  }
  return manifest;
}

/** Rebuilds the snapshot from the database. Call after a publish. */
export async function refreshRegistrySnapshot(): Promise<void> {
  const rows = await listPublishedVersions();
  const modules = rows
    .filter((r) => r.kind === "module")
    .map((r) => manifestFromRow(r))
    .filter((m): m is ModuleManifest => m !== null);
  snapshot = buildSnapshot(modules, snapshot.version + 1);
  lastRefresh = Date.now();
}

/** Lazily refreshes if the snapshot is stale; dedupes concurrent refreshes. */
export async function ensureFreshSnapshot(): Promise<void> {
  if (Date.now() - lastRefresh < REFRESH_TTL_MS) return;
  inFlight ??= refreshRegistrySnapshot().finally(() => {
    inFlight = null;
  });
  await inFlight;
}

/** Current snapshot version, for cache keys (e.g. the AI planning context). */
export const registrySnapshotVersion = (): number => snapshot.version;

/** Merged module lookup (built-ins ⊕ published DB modules). Synchronous. */
export const mergedModuleLookup: ModuleLookup = {
  getModule: (id, version) => snapshot.byKey.get(moduleKey(id, version)) ?? getBuiltinModule(id, version),
  latestModule: (id, major) => snapshot.latestByMajor.get(`${id}@${major}`),
  modulesProviding: (capability) => snapshot.byCapability.get(capability) ?? builtinModulesProviding(capability),
};

/** Latest version of each module major, merged. */
export const mergedListModules = (): readonly ModuleManifest[] => snapshot.list;

/** Registries for the validator, reading the merged module lookup. */
export const mergedValidationRegistries = (): ValidationRegistries => ({ getTemplate, modules: mergedModuleLookup });

/**
 * The trusted implementation key for a module instance, for the renderer. The
 * viewer page resolves these server-side and passes a map to the client, so the
 * browser never needs the database registry.
 */
export function moduleImplKey(id: string, version: string, renderer: "2d" | "3d"): string | undefined {
  return mergedModuleLookup.getModule(id, version)?.implementation[renderer];
}
