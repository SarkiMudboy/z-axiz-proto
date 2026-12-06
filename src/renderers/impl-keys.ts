/**
 * The allow-list of trusted module implementation keys (cloud-registry design).
 *
 * A module authored as DATA (from the studio / database) may only name an
 * implementation key that already exists as bundled, trusted renderer code.
 * This file lists those keys WITHOUT importing the renderers (so it is safe to
 * import on the server and in validation), and is kept in parity with the real
 * factory maps by a test (see `renderers/3d/viz-modules/index.test.ts`).
 *
 * "signals" implementations (e.g. piston-crank-motion) provide crank signals,
 * not meshes; they are included because a data module could, in principle,
 * reuse them too.
 */
export const IMPLEMENTATION_KEYS_3D: readonly string[] = [
  "piston-crank-motion@1",
  "gas-flow@1",
  "gas-flow@1.1",
  "combustion@1",
];

/** No 2D module implementations exist yet; 2D drawings are template-level. */
export const IMPLEMENTATION_KEYS_2D: readonly string[] = [];

const ALL = new Set<string>([...IMPLEMENTATION_KEYS_3D, ...IMPLEMENTATION_KEYS_2D]);

/** True when `key` is a trusted, bundled implementation a data module may reuse. */
export function isAllowedImplementationKey(key: string): boolean {
  return ALL.has(key);
}
