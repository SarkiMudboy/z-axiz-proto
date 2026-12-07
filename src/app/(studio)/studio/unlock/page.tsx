"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { TextField } from "@/components/ui/TextField";
import { api } from "@/components/studio/parts";

/** Unlock screen: exchanges the shared studio secret for the gate cookie. */
export default function UnlockPage() {
  return (
    <Suspense>
      <UnlockForm />
    </Suspense>
  );
}

function UnlockForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/studio";
  const [secret, setSecret] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await api("/api/v1/studio/unlock", { method: "POST", body: JSON.stringify({ secret }) });
      router.replace(next.startsWith("/") ? next : "/studio");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not unlock.");
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-5 px-5 py-20">
      <div className="flex flex-col gap-1.5">
        <h1 className="type-heading-s">Studio access</h1>
        <p className="type-body-s text-ink-muted">Enter the studio secret to continue.</p>
      </div>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (secret && !busy) submit();
        }}
      >
        <TextField label="Studio secret" value={secret} onChange={setSecret} placeholder="••••••••" />
        {error && <Notice type="error">{error}</Notice>}
        <Button type="submit" loading={busy} disabled={!secret} fullWidth>
          Unlock
        </Button>
      </form>
    </div>
  );
}
