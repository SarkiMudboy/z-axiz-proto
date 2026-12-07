"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { api, StatusPill, type StudioSessionSummary } from "@/components/studio/parts";

/** Studio home: the author's drafts, and a button to start a new module. */
export default function StudioHome() {
  const router = useRouter();
  const [sessions, setSessions] = useState<StudioSessionSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    api<{ sessions: StudioSessionSummary[] }>("/api/v1/studio/sessions")
      .then((d) => setSessions(d.sessions))
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load drafts."));
  }, []);

  async function createModule() {
    setCreating(true);
    setError(null);
    try {
      const { session } = await api<{ session: StudioSessionSummary }>("/api/v1/studio/sessions", {
        method: "POST",
        body: JSON.stringify({ kind: "module" }),
      });
      router.push(`/studio/${session.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start a draft.");
      setCreating(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-5 py-10">
      <div className="flex items-center justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="type-display-m">Authoring studio</h1>
          <p className="type-body-s text-ink-muted">Describe a visualization module in plain language. The assistant drafts and validates it.</p>
        </div>
        <Button onClick={createModule} loading={creating} icon="arrow-right">
          New module
        </Button>
      </div>

      {error && <Notice type="error">{error}</Notice>}

      {sessions === null && !error ? (
        <p className="type-body-s text-ink-muted">Loading…</p>
      ) : sessions && sessions.length === 0 ? (
        <Notice type="info">No drafts yet. Start a new module to begin.</Notice>
      ) : (
        <ul className="flex flex-col divide-y divide-paper-line rounded-m border border-paper-line">
          {sessions?.map((s) => (
            <li key={s.id}>
              <Link href={`/studio/${s.id}`} className="focus-ring flex items-center justify-between gap-4 px-4 py-3.5 hover:bg-paper-sunken">
                <span className="min-w-0">
                  <span className="type-body-m block truncate text-ink-primary">{s.title}</span>
                  <span className="type-body-s text-ink-muted">Updated {new Date(s.updatedAt).toLocaleString()}</span>
                </span>
                <StatusPill status={s.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
