"use client";

import { cn } from "@/lib/utils/cn";

/** The session shape the studio/review JSON APIs return (see present.ts). */
export type StudioSessionSummary = {
  id: string;
  kind: "module" | "template";
  title: string;
  status: SessionStatus;
  reviewNote: string | null;
  updatedAt: string;
};

export type StudioMessage = { role: "user" | "assistant"; content: string; createdAt: string };

export type StudioPreview = {
  spec: unknown;
  templateVersion: string;
  moduleImplKeys: Record<string, string>;
};

export type StudioSession = StudioSessionSummary & {
  createdAt: string;
  publishedVersionId: string | null;
  manifest: ModuleManifestLike | null;
  preview: StudioPreview | null;
  messages: StudioMessage[];
};

export type SessionStatus = "draft" | "in_review" | "changes_requested" | "published" | "archived";

/** The manifest fields the studio renders (a loose view of the stored jsonb). */
export type ModuleManifestLike = {
  id: string;
  name: string;
  description: string;
  version: string;
  provides?: string[];
  renderers?: string[];
  requires_interfaces?: { id: string; version: number }[];
  bindings?: Record<string, { interface?: string }>;
  signals?: { reads?: string[]; provides?: string[] };
  dependencies?: { id: string; major: number }[];
  fidelity?: string;
  implementation?: Record<string, string>;
  config_fields?: { name: string; type: string; default?: unknown }[];
  assumptions?: string[];
  limitations?: string[];
};

const STATUS_LABEL: Record<SessionStatus, string> = {
  draft: "Draft",
  in_review: "In review",
  changes_requested: "Changes requested",
  published: "Published",
  archived: "Archived",
};

const STATUS_CLASS: Record<SessionStatus, string> = {
  draft: "border border-ink-muted text-ink-muted",
  in_review: "bg-signal-base text-signal-ink",
  changes_requested: "border border-feedback-warning text-feedback-warning",
  published: "bg-ink-primary text-on-depth-primary",
  archived: "border border-ink-muted text-ink-muted opacity-70",
};

export function StatusPill({ status }: { status: SessionStatus }) {
  return (
    <span className={cn("type-label-m inline-flex shrink-0 items-center whitespace-nowrap rounded-xs px-2 py-1", STATUS_CLASS[status])}>
      {STATUS_LABEL[status]}
    </span>
  );
}

export function ChatThread({ messages }: { messages: StudioMessage[] }) {
  if (messages.length === 0) {
    return <p className="type-body-s text-ink-muted">Describe the module you want. The assistant drafts it, validates it, and shows a live preview.</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      {messages.map((m, i) => (
        <div key={i} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
          <div
            className={cn(
              "type-body-s max-w-[85%] whitespace-pre-wrap rounded-m px-3.5 py-2.5",
              m.role === "user" ? "bg-ink-primary text-on-depth-primary" : "border border-paper-line-strong bg-paper-raised text-ink-primary",
            )}
          >
            {m.content}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Read-only structured view of a draft manifest. */
export function ManifestView({ manifest }: { manifest: ModuleManifestLike }) {
  return (
    <dl className="flex flex-col gap-3">
      <Field label="Module">
        {manifest.name} <span className="text-ink-muted">({manifest.id}@{manifest.version})</span>
      </Field>
      <Field label="Description">{manifest.description}</Field>
      {manifest.provides?.length ? <Field label="Capabilities">{manifest.provides.join(", ")}</Field> : null}
      {manifest.requires_interfaces?.length ? (
        <Field label="Requires interfaces">{manifest.requires_interfaces.map((i) => `${i.id}@${i.version}`).join(", ")}</Field>
      ) : null}
      {manifest.bindings && Object.keys(manifest.bindings).length ? (
        <Field label="Bindings">{Object.entries(manifest.bindings).map(([role, b]) => `${role} → ${b.interface ?? "?"}`).join(", ")}</Field>
      ) : null}
      {manifest.signals?.reads?.length ? <Field label="Reads signals">{manifest.signals.reads.join(", ")}</Field> : null}
      {manifest.dependencies?.length ? <Field label="Depends on">{manifest.dependencies.map((d) => `${d.id}@${d.major}`).join(", ")}</Field> : null}
      {manifest.implementation && Object.keys(manifest.implementation).length ? (
        <Field label="Implementation">{Object.entries(manifest.implementation).map(([r, k]) => `${r}: ${k}`).join(", ")}</Field>
      ) : null}
      {manifest.config_fields?.length ? (
        <Field label="Config">{manifest.config_fields.map((f) => `${f.name} (${f.type})`).join(", ")}</Field>
      ) : null}
      {manifest.fidelity ? <Field label="Fidelity">{manifest.fidelity}</Field> : null}
      {manifest.assumptions?.length ? <Field label="Assumptions">{manifest.assumptions.join(" ")}</Field> : null}
      {manifest.limitations?.length ? <Field label="Limitations">{manifest.limitations.join(" ")}</Field> : null}
    </dl>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="type-label-m text-ink-muted">{label}</dt>
      <dd className="type-body-s text-ink-primary">{children}</dd>
    </div>
  );
}

/** Minimal JSON fetch: returns parsed body, throws the API's message on failure. */
export async function api<T = unknown>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init?.body ? { "content-type": "application/json", ...init?.headers } : init?.headers,
  });
  const body = (await res.json().catch(() => ({}))) as { error?: { message?: string } } & T;
  if (!res.ok) throw new Error(body?.error?.message ?? `Request failed (${res.status}).`);
  return body as T;
}
