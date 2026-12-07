"use client";

import { Suspense, use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import { ModulePreviewStage } from "@/components/studio/ModulePreviewStage";
import { api, ChatThread, ManifestView, StatusPill, type StudioSession } from "@/components/studio/parts";
import type { VisualizationSpec } from "@/modules/visualization/specification/schema";

type Mode = "none" | "changes" | "reject";

export default function ReviewDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="px-5 py-10"><p className="type-body-s text-ink-muted">Loading…</p></div>}>
      <ReviewDetail params={params} />
    </Suspense>
  );
}

function ReviewDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [session, setSession] = useState<StudioSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<Mode>("none");
  const [note, setNote] = useState("");

  useEffect(() => {
    api<{ session: StudioSession }>(`/api/v1/review/${id}`)
      .then((d) => setSession(d.session))
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load this submission."));
  }, [id]);

  async function act(run: () => Promise<unknown>, done: string) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await run();
      const d = await api<{ session: StudioSession }>(`/api/v1/review/${id}`);
      setSession(d.session);
      setMode("none");
      setNote("");
      setNotice(done);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The action failed.");
    } finally {
      setBusy(false);
    }
  }

  const approve = () => act(() => api(`/api/v1/review/${id}/approve`, { method: "POST" }), "Published and signed. It is now live for student generations.");
  const requestChanges = () =>
    act(() => api(`/api/v1/review/${id}/request-changes`, { method: "POST", body: JSON.stringify({ note }) }), "Sent back to the author.");
  const reject = () => act(() => api(`/api/v1/review/${id}/reject`, { method: "POST", body: JSON.stringify({ reason: note }) }), "Rejected and archived.");

  if (!session) {
    return (
      <div className="px-5 py-10">
        {error ? <Notice type="error">{error}</Notice> : <p className="type-body-s text-ink-muted">Loading…</p>}
      </div>
    );
  }

  const decided = session.status !== "in_review";

  return (
    <div className="grid h-[calc(100dvh-3.5rem)] grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
      {/* Left: preview + manifest */}
      <section className="flex min-h-0 flex-col">
        <div className="relative h-[46%] shrink-0 border-b border-paper-line-strong bg-depth-base">
          {session.preview ? (
            <ModulePreviewStage spec={session.preview.spec as VisualizationSpec} moduleImplKeys={session.preview.moduleImplKeys} />
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-center">
              <p className="type-body-s text-ink-muted">No preview available for this submission.</p>
            </div>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {session.manifest ? <ManifestView manifest={session.manifest} /> : <p className="type-body-s text-ink-muted">No manifest.</p>}
        </div>
      </section>

      {/* Right: decision */}
      <section className="flex min-h-0 flex-col border-t border-paper-line-strong lg:border-t-0 lg:border-l">
        <header className="flex items-center justify-between gap-3 border-b border-paper-line px-5 py-3">
          <h1 className="type-body-m truncate font-medium">{session.title}</h1>
          <StatusPill status={session.status} />
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <ChatThread messages={session.messages} />
        </div>

        <div className="flex flex-col gap-3 border-t border-paper-line p-4">
          {notice && <Notice type="info">{notice}</Notice>}
          {error && <Notice type="error">{error}</Notice>}

          {decided ? (
            <Button onClick={() => router.push("/inbox")} variant="secondary" fullWidth>
              Back to inbox
            </Button>
          ) : mode === "none" ? (
            <div className="flex flex-col gap-2">
              <Button onClick={approve} loading={busy} icon="check" fullWidth>
                Approve &amp; publish
              </Button>
              <div className="flex gap-2">
                <Button onClick={() => setMode("changes")} variant="secondary" fullWidth>
                  Request changes
                </Button>
                <Button onClick={() => setMode("reject")} variant="secondary" fullWidth>
                  Reject
                </Button>
              </div>
            </div>
          ) : (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (note.trim()) (mode === "changes" ? requestChanges : reject)();
              }}
            >
              <TextField
                label={mode === "changes" ? "What should the author change?" : "Why is this rejected?"}
                value={note}
                onChange={setNote}
                multiline
              />
              <div className="flex gap-2">
                <Button type="submit" loading={busy} disabled={!note.trim()} fullWidth>
                  {mode === "changes" ? "Send request" : "Reject"}
                </Button>
                <Button type="button" variant="ghost" onClick={() => setMode("none")}>
                  Cancel
                </Button>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
