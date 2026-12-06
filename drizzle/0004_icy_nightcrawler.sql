CREATE TABLE "registry_versions" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"artifact_id" text NOT NULL,
	"version" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"manifest" jsonb NOT NULL,
	"content_hash" text NOT NULL,
	"bundle_object_key" text,
	"fidelity" text,
	"signed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "registry_versions_status_idx" ON "registry_versions" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "registry_versions_key_idx" ON "registry_versions" USING btree ("kind","artifact_id","version");