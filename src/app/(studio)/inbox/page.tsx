"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Notice } from "@/components/ui/Notice";
import { api, StatusPill, type StudioSessionSummary } from "@/components/studio/parts";

/** Review inbox: submissions awaiting a decision. */
export default function Inbox() {
  const [sessions, setSessions] = useState<StudioSessionSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<{ sessions: StudioSessionSummary[] }>("/api/v1/review")
      .then((d) => setSessions(d.sessions))
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load the review queue."));
  }, []);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-5 py-10">
      <div className="flex flex-col gap-1">
        <h1 className="type-display-m">Review</h1>
        <p className="type-body-s text-ink-muted">Submitted modules awaiting approval. Approving publishes and signs them for live generation.</p>
      </div>

      {error && <Notice type="error">{error}</Notice>}

      {sessions === null && !error ? (
        <p className="type-body-s text-ink-muted">Loading…</p>
      ) : sessions && sessions.length === 0 ? (
        <Notice type="info">Nothing is awaiting review.</Notice>
      ) : (
        <ul className="flex flex-col divide-y divide-paper-line rounded-m border border-paper-line">
          {sessions?.map((s) => (
            <li key={s.id}>
              <Link href={`/inbox/${s.id}`} className="focus-ring flex items-center justify-between gap-4 px-4 py-3.5 hover:bg-paper-sunken">
                <span className="min-w-0">
                  <span className="type-body-m block truncate text-ink-primary">{s.title}</span>
                  <span className="type-body-s text-ink-muted">Submitted {new Date(s.updatedAt).toLocaleString()}</span>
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
