/**
 * Database schema (Drizzle / PostgreSQL, PRD §11.9, §20.1).
 *
 * PostgreSQL is the source of truth for job state (PRD §11.7). Specifications
 * are stored as JSONB. Uploads track the server-issued object key and the
 * result of byte-level verification (PRD §20.4).
 */
import { index, integer, jsonb, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import type { VisualizationSpec } from "@/modules/visualization/specification/schema";

export const uploads = pgTable("uploads", {
  id: text("id").primaryKey(),
  /** Server-generated key: `uploads/{id}/original`. Clients never choose it. */
  objectKey: text("object_key").notNull(),
  /** Client-supplied display name, kept only for the spec's source metadata. */
  filename: text("filename").notNull().default("upload"),
  status: text("status", { enum: ["pending", "verified", "rejected", "consumed"] })
    .notNull()
    .default("pending"),
  declaredContentType: text("declared_content_type").notNull(),
  declaredSize: integer("declared_size").notNull(),
  // Filled in during verification from the stored bytes (PRD §20.4).
  byteSize: integer("byte_size"),
  detectedType: text("detected_type"),
  width: integer("width"),
  height: integer("height"),
  clientHash: text("client_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
});

export const generations = pgTable(
  "generations",
  {
    id: text("id").primaryKey(),
    status: text("status", { enum: ["queued", "processing", "completed", "failed"] })
      .notNull()
      .default("queued"),
    stage: text("stage", {
      enum: ["upload_received", "understanding", "planning", "building", "checking", "preparing"],
    })
      .notNull()
      .default("upload_received"),
    inputType: text("input_type", { enum: ["image", "text"] }).notNull(),
    text: text("text"),
    context: text("context"),
    preferredRenderer: text("preferred_renderer", { enum: ["auto", "2d", "3d"] }).notNull(),
    uploadId: text("upload_id"),
    visualizationId: text("visualization_id"),
    // Diagnostics for failures (JOB-06, PRD §12.6).
    failureCategory: text("failure_category", { enum: ["unsupported", "unsupported_capability", "error"] }),
    failureDetail: text("failure_detail"),
    /** Raw AI output + validation errors for a failed generation (PRD §11.8). */
    failureDiagnostics: jsonb("failure_diagnostics").$type<Record<string, unknown>>(),
    /**
     * The capability plan: requested features, their mapping to capabilities,
     * the selected modules and the coverage (PRD §11.9, §12.6). For debugging
     * and for seeing which missing capabilities students ask for most.
     */
    plan: jsonb("plan").$type<Record<string, unknown>>(),
    clientHash: text("client_hash").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("generations_status_idx").on(t.status)],
);

export const visualizations = pgTable("visualizations", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  conceptId: text("concept_id").notNull(),
  templateId: text("template_id").notNull(),
  templateVersion: text("template_version").notNull(),
  renderer: text("renderer", { enum: ["2d", "3d"] }).notNull(),
  spec: jsonb("spec").$type<VisualizationSpec>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Cloud registry: module/template versions authored outside the codebase and
 * published to the platform (cloud-registry design). DATA ONLY — the `manifest`
 * never contains executable code, and its implementation must reference a
 * trusted bundled key (enforced at ingest and load). The runtime merges
 * published, signed rows with the built-in registries (server/registry/loader).
 */
export const registryVersions = pgTable(
  "registry_versions",
  {
    id: text("id").primaryKey(),
    kind: text("kind", { enum: ["module", "template"] }).notNull(),
    /** The module/template id, e.g. "gas-flow". */
    artifactId: text("artifact_id").notNull(),
    version: text("version").notNull(),
    status: text("status", { enum: ["draft", "in_review", "published", "archived"] }).notNull().default("draft"),
    /** Pure-data manifest (ModuleManifestData, or template data). Never code. */
    manifest: jsonb("manifest").$type<Record<string, unknown>>().notNull(),
    contentHash: text("content_hash").notNull(),
    /** Immutable R2 bundle key, set on publish (PRD §20.7). */
    bundleObjectKey: text("bundle_object_key"),
    fidelity: text("fidelity"),
    /** Set when approved + signed; the runtime loads only signed, published rows. */
    signedAt: timestamp("signed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("registry_versions_status_idx").on(t.status),
    uniqueIndex("registry_versions_key_idx").on(t.kind, t.artifactId, t.version),
  ],
);

/**
 * An authoring-studio session (AI-assisted authoring design). A session is also
 * the draft artifact: it holds the latest validated manifest and moves through
 * the review lifecycle (draft → in_review → published | changes_requested).
 */
export const authoringSessions = pgTable(
  "authoring_sessions",
  {
    id: text("id").primaryKey(),
    kind: text("kind", { enum: ["module", "template"] }).notNull().default("module"),
    title: text("title").notNull().default("Untitled"),
    status: text("status", { enum: ["draft", "in_review", "changes_requested", "published", "archived"] })
      .notNull()
      .default("draft"),
    /** The latest validated manifest draft (data). Null until the first draft. */
    manifest: jsonb("manifest").$type<Record<string, unknown>>(),
    /** The `registry_versions` id once published. */
    publishedVersionId: text("published_version_id"),
    /** Reviewer note on request-changes / reject. */
    reviewNote: text("review_note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("authoring_sessions_status_idx").on(t.status)],
);

/** One message in an authoring session's conversation. */
export const authoringMessages = pgTable(
  "authoring_messages",
  {
    id: text("id").primaryKey(),
    sessionId: text("session_id").notNull(),
    role: text("role", { enum: ["user", "assistant"] }).notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("authoring_messages_session_idx").on(t.sessionId)],
);

/** PostgreSQL-backed rate limiting (PRD §20.5). One row per key+window. */
export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(0),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export type UploadRow = typeof uploads.$inferSelect;
export type GenerationRow = typeof generations.$inferSelect;
export type VisualizationRow = typeof visualizations.$inferSelect;
export type RegistryVersionRow = typeof registryVersions.$inferSelect;
export type AuthoringSessionRow = typeof authoringSessions.$inferSelect;
export type AuthoringMessageRow = typeof authoringMessages.$inferSelect;
