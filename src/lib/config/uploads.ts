/**
 * Upload limits (PRD §5.1, §20.4). Client-safe constants: the server enforces
 * the same values. UI copy is generated from these so they cannot drift.
 */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** "JPG · PNG · WEBP — UP TO 10 MB" (rendered uppercase by the label style). */
export const UPLOAD_LIMITS_LABEL = `JPG · PNG · WebP — up to ${MAX_UPLOAD_BYTES / 1024 / 1024} MB`;
