/**
 * Prefixed, time-ordered identifiers (e.g. `gen_01h9z...`). Lexicographically
 * sortable by creation time, URL-safe, and namespaced by kind so IDs are
 * self-describing in logs. Not a spec `Id`: these are opaque record keys.
 */
import { randomBytes } from "node:crypto";

// Crockford base32 without the ambiguous letters, lowercase for URLs.
const ALPHABET = "0123456789abcdefghjkmnpqrstvwxyz";

function encode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

function newId(prefix: string): string {
  // 6 bytes of timestamp (ms) for ordering, 10 bytes of randomness.
  const timeBytes = new Uint8Array(6);
  let t = Date.now();
  for (let i = 5; i >= 0; i--) {
    timeBytes[i] = t & 0xff;
    t = Math.floor(t / 256);
  }
  const rand = randomBytes(10);
  const buf = new Uint8Array(16);
  buf.set(timeBytes, 0);
  buf.set(rand, 6);
  return `${prefix}_${encode(buf)}`;
}

export const newGenerationId = () => newId("gen");
export const newUploadId = () => newId("upl");
export const newVisualizationId = () => newId("viz");
export const newRegistryVersionId = () => newId("rv");
export const newArtifactId = () => newId("art");
export const newAuthoringSessionId = () => newId("ses");
export const newReviewId = () => newId("rev");
