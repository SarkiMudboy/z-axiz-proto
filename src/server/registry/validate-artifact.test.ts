import { describe, expect, it } from "vitest";
import { validateModuleArtifact } from "./validate-artifact";

/** A valid data module: a valve-timing module reusing the gas-flow@1.1 impl. */
const valid = {
  id: "valve-timing",
  name: "Valve and port timing",
  description: "Shows when the ports open and close during the cycle.",
  version: "1.0",
  default_instance_id: "valves",
  provides: ["mechanism.valve_timing"],
  renderers: ["3d"],
  requires_interfaces: [{ id: "engine.ports", version: 1 }],
  bindings: {
    exhaust_port: { interface: "engine.ports" },
    transfer_port: { interface: "engine.ports" },
  },
  signals: { reads: ["crank_angle_deg"], provides: [] },
  dependencies: [{ id: "piston-crank-motion", major: 1 }],
  fidelity: "illustrative",
  implementation: { "3d": "gas-flow@1.1" },
  config_fields: [{ name: "highlight", type: "boolean", default: true }],
};

describe("validateModuleArtifact (publish gate)", () => {
  it("accepts a well-formed data module that composes into a host template", () => {
    const result = validateModuleArtifact(valid);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.manifest.config_schema.parse({})).toEqual({ highlight: true });
  });

  it("rejects an implementation that is not a bundled, allow-listed key", () => {
    const result = validateModuleArtifact({ ...valid, implementation: { "3d": "ghost-renderer@9" } });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0].path).toBe("implementation.3d");
  });

  it("rejects a binding to a role the required interface does not define", () => {
    const result = validateModuleArtifact({ ...valid, bindings: { wheel: { interface: "engine.ports" } } });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues.some((i) => i.message.includes("wheel"))).toBe(true);
  });

  it("rejects a malformed manifest", () => {
    const result = validateModuleArtifact({ ...valid, provides: [] });
    expect(result.ok).toBe(false);
  });
});
