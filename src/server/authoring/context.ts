/**
 * The context the authoring model reasons over: the capability vocabulary, the
 * template interfaces a module can bind to, the bundled implementation keys a
 * data module may reuse, and one worked example. Byte-stable, so it is the
 * cacheable prefix of the "author" step (keeps the provider prompt cache warm).
 */
import { CAPABILITIES } from "@/modules/capabilities/vocabulary";
import { listInterfaces } from "@/modules/capabilities/interfaces";
import { IMPLEMENTATION_KEYS_3D } from "@/renderers/impl-keys";

/** A worked data manifest (the combustion module expressed as data) as a few-shot. */
const EXAMPLE_MODULE = {
  id: "combustion",
  name: "Combustion",
  description: "Fires an animated spark at the plug just before top dead centre and flashes the igniting mixture.",
  version: "1.0",
  default_instance_id: "combustion",
  provides: ["process.combustion"],
  renderers: ["3d"],
  requires_interfaces: [{ id: "engine.combustion_chamber", version: 1 }],
  bindings: {
    chamber: { interface: "engine.combustion_chamber" },
    spark_plug: { interface: "engine.combustion_chamber" },
  },
  signals: { reads: ["crank_angle_deg"], provides: [] },
  dependencies: [{ id: "piston-crank-motion", major: 1 }],
  fidelity: "illustrative",
  implementation: { "3d": "combustion@1" },
  config_fields: [
    { name: "advance_deg", type: "number", min: 0, max: 60, default: 15 },
    { name: "duration_deg", type: "number", min: 5, max: 90, default: 40 },
  ],
  assumptions: ["The spark is shown slightly before top dead centre; the flame flash is illustrative."],
  limitations: ["The spark and flame are illustrative, not a model of ignition."],
};

export const AUTHORING_CONTEXT: string = JSON.stringify({
  capability_vocabulary: Object.entries(CAPABILITIES).map(([id, c]) => ({ id, name: c.name, description: c.description })),
  interfaces: listInterfaces().map((i) => ({
    id: i.id,
    version: i.version,
    description: i.description,
    roles: Object.fromEntries(Object.entries(i.roles).map(([role, def]) => [role, { types: def.types, optional: def.optional ?? false, many: def.many ?? false }])),
    signals: i.signals,
  })),
  available_implementations: { "3d": IMPLEMENTATION_KEYS_3D },
  example_module_manifest: EXAMPLE_MODULE,
});
