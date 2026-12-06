import { describe, expect, it } from "vitest";
import { IMPLEMENTATION_KEYS_3D } from "@/renderers/impl-keys";
import { MODULES_3D } from "./index";

describe("3D implementation allow-list parity", () => {
  it("lists exactly the registered 3D module implementations", () => {
    // The server-safe allow-list (impl-keys.ts) must match the real factory
    // map, or a data module could name a key the renderer can't resolve.
    expect([...IMPLEMENTATION_KEYS_3D].sort()).toEqual(Object.keys(MODULES_3D).sort());
  });
});
