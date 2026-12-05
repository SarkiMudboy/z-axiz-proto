/**
 * Server-side limits and expiries (PRD §20.4, §20.7). Kept in one place so the
 * values cannot drift across the storage adapter, processing and routes.
 *
 * Client-safe upload limits live in `@/lib/config/uploads`; the server
 * re-exports them here so every enforcement point reads the same numbers.
 */
export { MAX_UPLOAD_BYTES, ACCEPTED_IMAGE_TYPES } from "@/lib/config/uploads";

/** Signed upload URLs expire after 10 minutes (PRD §20.7). */
export const UPLOAD_URL_TTL_SECONDS = 10 * 60;

/** Signed download/view URLs expire after 15 minutes (PRD §20.7). */
export const DOWNLOAD_URL_TTL_SECONDS = 15 * 60;

/**
 * Maximum image dimension (either side), in pixels. PRD §18 decision 4 leaves
 * the exact limit open; this is a safe provisional ceiling that rejects
 * pathological uploads while accepting normal textbook scans.
 */
export const MAX_IMAGE_DIMENSION = 8000;

/**
 * Longest edge of the copy of an upload sent to the model. Larger images add
 * transfer and image-processing time without helping a diagram read better;
 * Claude downscales anything above this itself. The original is kept as is.
 */
export const MODEL_IMAGE_MAX_EDGE = 1568;

/** Rate limits per fixed window (PRD §20.5). */
export const RATE_LIMITS = {
  upload: { limit: 20, windowSeconds: 60 },
  generation: { limit: 10, windowSeconds: 60 },
} as const;

export type RateLimitAction = keyof typeof RATE_LIMITS;
