"use client";

import { Suspense, use, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { ModulePreviewStage } from "@/components/studio/ModulePreviewStage";
import { api, ChatThread, ManifestView, StatusPill, type StudioSession } from "@/components/studio/parts";
import type { VisualizationSpec } from "@/modules/visualization/specification/schema";

export default function StudioWorkspacePage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="px-5 py-10"><p className="type-body-s text-ink-muted">Loading…</p></div>}>
      <StudioWorkspace params={params} />
    </Suspense>
  );
}

function StudioWorkspace({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [session, setSession] = useState<StudioSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [intent, setIntent] = useState("");
  const [sending, setSending] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const threadRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<{ session: StudioSession }>(`/api/v1/studio/sessions/${id}`)
      .then((d) => setSession(d.session))
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load this draft."));
  }, [id]);

  useEffect(() => {
    threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight });
  }, [session?.messages.length]);

  async function send() {
    const text = intent.trim();
    if (!text) return;
    setSending(true);
    setError(null);
    setIntent("");
    try {
      const d = await api<{ session: StudioSession | null }>(`/api/v1/studio/sessions/${id}/message`, {
        method: "POST",
        body: JSON.stringify({ intent: text }),
      });
      if (d.session) setSession(d.session);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The assistant could not respond.");
      setIntent(text);
    } finally {
      setSending(false);
    }
  }

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      await api(`/api/v1/studio/sessions/${id}/submit`, { method: "POST" });
      const d = await api<{ session: StudioSession }>(`/api/v1/studio/sessions/${id}`);
      setSession(d.session);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not submit for review.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!session) {
    return (
      <div className="px-5 py-10">
        {error ? <Notice type="error">{error}</Notice> : <p className="type-body-s text-ink-muted">Loading…</p>}
      </div>
    );
  }

  const canEdit = session.status === "draft" || session.status === "changes_requested";
  const canSubmit = canEdit && !!session.manifest;

  return (
    <div className="grid h-[calc(100dvh-3.5rem)] grid-cols-1 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      {/* Left: conversation */}
      <section className="flex min-h-0 flex-col border-r border-paper-line-strong">
        <header className="flex items-center justify-between gap-3 border-b border-paper-line px-5 py-3">
          <h1 className="type-body-m truncate font-medium">{session.title}</h1>
          <StatusPill status={session.status} />
        </header>

        <div ref={threadRef} className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <ChatThread messages={session.messages} />
        </div>

        {session.reviewNote && (
          <div className="px-5 pb-2">
            <Notice type="warning">Reviewer note: {session.reviewNote}</Notice>
          </div>
        )}

        <div className="border-t border-paper-line p-4">
          {canEdit ? (
            <form
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <textarea
                value={intent}
                onChange={(e) => setIntent(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                    e.preventDefault();
                    send();
                  }
                }}
                rows={3}
                placeholder="Describe the module, or ask for a change…"
                className="type-body-m w-full resize-none rounded-xs border border-paper-line-strong bg-paper-raised px-3.5 py-3 text-ink-primary outline-none placeholder:text-ink-muted focus-visible:border-ink-primary focus-visible:shadow-[0_0_0_3px_var(--color-signal-base)]"
              />
              <div className="flex items-center justify-between">
                <span className="type-body-s text-ink-muted">⌘↵ to send</span>
                <Button type="submit" loading={sending} disabled={!intent.trim()}>
                  Send
                </Button>
              </div>
            </form>
          ) : (
            <Notice type="info">This draft is {session.status === "in_review" ? "awaiting review" : session.status} and can’t be edited.</Notice>
          )}
        </div>
      </section>

      {/* Right: live preview + structured manifest */}
      <section className="flex min-h-0 flex-col">
        <div className="relative h-[46%] shrink-0 border-b border-paper-line-strong bg-depth-base">
          {session.preview ? (
            <ModulePreviewStage spec={session.preview.spec as VisualizationSpec} moduleImplKeys={session.preview.moduleImplKeys} />
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-center">
              <p className="type-body-s text-ink-muted">A live preview appears here once a valid draft exists.</p>
            </div>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {error && <Notice type="error" className="mb-4">{error}</Notice>}
          {session.manifest ? (
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="type-heading-s">Draft</h2>
                {canSubmit && (
                  <Button onClick={submit} loading={submitting} icon="arrow-right">
                    Submit for review
                  </Button>
                )}
              </div>
              <ManifestView manifest={session.manifest} />
            </div>
          ) : (
            <p className="type-body-s text-ink-muted">No validated draft yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
