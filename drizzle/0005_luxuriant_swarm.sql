CREATE TABLE "authoring_messages" (
	"id" text PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"role" text NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "authoring_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text DEFAULT 'module' NOT NULL,
	"title" text DEFAULT 'Untitled' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"manifest" jsonb,
	"published_version_id" text,
	"review_note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "authoring_messages_session_idx" ON "authoring_messages" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "authoring_sessions_status_idx" ON "authoring_sessions" USING btree ("status");