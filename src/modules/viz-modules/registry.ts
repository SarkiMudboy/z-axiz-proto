/**
 * Module registry (MO-01). Defined in application code and bundled with the
 * app; never loaded from the database, a specification or AI output.
 *
 * Every manifest is validated once, when this module loads, so a malformed
 * manifest fails tests and the build rather than a generation. Lookups use
 * indexes built at the same time: planning and validation never scan.
 */
import { getInterface } from "@/modules/capabilities/interfaces";
import type { CapabilityId } from "@/modules/capabilities/vocabulary";
import { combustionV1 } from "./combustion/v1/manifest";
import { gasFlowV1, gasFlowV1_1 } from "./gas-flow/v1/manifest";
import { pistonCrankMotionV1 } from "./piston-crank-motion/v1/manifest";
import { majorOf, ModuleManifestData, moduleKey, type ModuleManifest } from "./types";

/** Every published module version. Published versions are never edited (§21.6). */
const MODULES: readonly ModuleManifest[] = [
  pistonCrankMotionV1 as unknown as ModuleManifest,
  gasFlowV1 as unknown as ModuleManifest,
  gasFlowV1_1 as unknown as ModuleManifest,
  combustionV1 as unknown as ModuleManifest,
];

/** Throws if a manifest is malformed or inconsistent with its interfaces. */
export function checkManifest(m: ModuleManifest): void {
  // The data part only; the config schema and rules are code, checked by type.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { config_schema, rules, ...data } = m;
  const parsed = ModuleManifestData.safeParse(data);
  if (!parsed.success) {
    throw new Error(`Module ${m.id}@${m.version} has an invalid manifest: ${parsed.error.message}`);
  }
  for (const ref of m.requires_interfaces) {
    if (!getInterface(ref)) throw new Error(`Module ${m.id}@${m.version} requires unknown interface ${ref.id}@${ref.version}.`);
  }
  for (const [role, b] of Object.entries(m.bindings)) {
    const ref = m.requires_interfaces.find((r) => r.id === b.interface);
    const def = ref && getInterface(ref);
    if (!def?.roles[role]) throw new Error(`Module ${m.id}@${m.version} binds "${role}", which ${b.interface} does not define.`);
  }
  for (const r of m.renderers) {
    if (!m.implementation[r]) throw new Error(`Module ${m.id}@${m.version} has no ${r} implementation.`);
  }
}

MODULES.forEach(checkManifest);

const byKey = new Map(MODULES.map((m) => [moduleKey(m.id, m.version), m]));

/** Latest version per `id@major`. */
const latestByMajor = new Map<string, ModuleManifest>();
for (const m of MODULES) {
  const key = `${m.id}@${majorOf(m.version)}`;
  const prev = latestByMajor.get(key);
  if (!prev || Number(m.version.split(".")[1]) > Number(prev.version.split(".")[1])) latestByMajor.set(key, m);
}

/** Latest version of each module major, per capability, in registry order. */
const byCapability = new Map<CapabilityId, ModuleManifest[]>();
for (const m of latestByMajor.values()) {
  for (const c of m.provides) byCapability.set(c, [...(byCapability.get(c) ?? []), m]);
}

export function getModule(id: string, version: string): ModuleManifest | undefined {
  return byKey.get(moduleKey(id, version));
}

export function latestModule(id: string, major: number): ModuleManifest | undefined {
  return latestByMajor.get(`${id}@${major}`);
}

export function modulesProviding(capability: CapabilityId): readonly ModuleManifest[] {
  return byCapability.get(capability) ?? [];
}

/** Latest version of each module major. */
export function listModules(): readonly ModuleManifest[] {
  return [...latestByMajor.values()];
}

export type ModuleLookup = {
  getModule: typeof getModule;
  latestModule: typeof latestModule;
  modulesProviding: typeof modulesProviding;
};

export const moduleRegistry: ModuleLookup = { getModule, latestModule, modulesProviding };
