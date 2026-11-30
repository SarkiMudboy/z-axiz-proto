CREATE TABLE "generations" (
	"id" text PRIMARY KEY NOT NULL,
	"status" text DEFAULT 'queued' NOT NULL,
	"stage" text DEFAULT 'upload_received' NOT NULL,
	"input_type" text NOT NULL,
	"text" text,
	"context" text,
	"preferred_renderer" text NOT NULL,
	"upload_id" text,
	"visualization_id" text,
	"failure_category" text,
	"failure_detail" text,
	"client_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "uploads" (
	"id" text PRIMARY KEY NOT NULL,
	"object_key" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"declared_content_type" text NOT NULL,
	"declared_size" integer NOT NULL,
	"byte_size" integer,
	"detected_type" text,
	"width" integer,
	"height" integer,
	"client_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"verified_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "visualizations" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"concept_id" text NOT NULL,
	"template_id" text NOT NULL,
	"template_version" text NOT NULL,
	"renderer" text NOT NULL,
	"spec" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "generations_status_idx" ON "generations" USING btree ("status");