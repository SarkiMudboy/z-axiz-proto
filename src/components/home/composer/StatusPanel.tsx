import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { Tag } from "@/components/ui/Tag";
import {
  GENERATION_STAGES,
  fetchGenerationStatus,
  type GenerationStage,
  type GenerationStatus,
} from "@/features/generations/client";
import { cn } from "@/lib/utils/cn";

export type RequestSummary = {
  /** File name for image input, or the concept text. */
  title: string;
  instruction: string;
  renderer: "auto" | "2d" | "3d";
  /** Object URL of the uploaded image, when available in this session. */
  thumbnailUrl?: string;
};

const RENDERER_LABEL = { auto: "Automatic", "2d": "2D", "3d": "3D" } as const;
const SLOW_AFTER_MS = 30_000;
const POLL_MS = 2_000;
const MAX_POLL_MS = 8_000;

/**
 * Status Panel (Figma 11:1430). Replaces the composer in place and polls
 * GET /api/v1/generations/{id} until the job completes or fails (PRD §20.6).
 * Completion is shown only once the backend confirms it.
 */
export function StatusPanel({
  generationId,
  summary,
  onBack,
  onRetry,
  onAddContext,
}: {
  generationId: string;
  summary: RequestSummary;
  onBack: () => void;
  onRetry: () => void;
  onAddContext: () => void;
}) {
  const [status, setStatus] = useState<GenerationStatus>({ status: "queued", stage: "upload_received" });
  const [slow, setSlow] = useState(false);
  const [connectionLost, setConnectionLost] = useState(false);
  const actionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const startedAt = Date.now();
    let delay = POLL_MS;
    let failures = 0;
    let timer: ReturnType<typeof setTimeout>;

    const poll = async () => {
      try {
        const next = await fetchGenerationStatus(generationId, controller.signal);
        failures = 0;
        setConnectionLost(false);
        setStatus(next);
        if (next.status === "completed" || next.status === "failed") return;
      } catch {
        if (controller.signal.aborted) return;
        failures += 1;
        if (failures >= 3) setConnectionLost(true);
      }
      setSlow(Date.now() - startedAt > SLOW_AFTER_MS);
      delay = Math.min(delay * 1.25, MAX_POLL_MS);
      timer = setTimeout(poll, delay);
    };
    poll();

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [generationId]);

  const terminal = status.status === "completed" || status.status === "failed";
  useEffect(() => {
    if (terminal) actionRef.current?.querySelector<HTMLElement>("a, button")?.focus();
  }, [terminal]);

  const stageIndex = GENERATION_STAGES.findIndex((s) => s.id === status.stage);
  const stoppedAt = GENERATION_STAGES[stageIndex];

  return (
    <div className="flex flex-col gap-6">
      <RequestHeader summary={summary} />
      <hr className="border-paper-line" />

      {status.status === "failed" ? (
        <div className="flex flex-col gap-3">
          {status.failureCategory === "unsupported_capability" ? (
            <Notice type="warning" role="alert">
              {status.failureDetail ?? "This visualization can’t show what you asked for yet."} Try
              asking for something else about this topic.
            </Notice>
          ) : status.failureCategory === "unsupported" ? (
            <Notice type="warning" role="alert">
              We couldn’t confidently create a visualization for this input yet. Try adding more
              context or choosing a supported topic.
            </Notice>
          ) : (
            <Notice type="error" role="alert">
              Something went wrong while building this visualization. You can try again. Your input
              is still here.
            </Notice>
          )}
          <p className="type-label-m text-ink-muted">
            Stopped at [{String(stageIndex + 1).padStart(2, "0")}] {stoppedAt?.label}
          </p>
        </div>
      ) : (
        <>
          <StageList current={status.stage} completed={status.status === "completed"} />
          {status.status !== "completed" && (
            <p className="type-body-m text-ink-secondary" aria-live="polite">
              {stoppedAt?.detail}
            </p>
          )}
          {slow && status.status !== "completed" && (
            <Notice type="warning" role="status">
              This is taking longer than usual. We’re still working on it.
            </Notice>
          )}
          {connectionLost && (
            <p role="status" className="type-body-s text-ink-muted">
              Reconnecting…
            </p>
          )}
        </>
      )}

      <div ref={actionRef} className="flex flex-wrap items-center gap-4">
        {status.status === "completed" && status.visualizationId && (
          <Button href={`/visualizations/${status.visualizationId}`} size="L">
            Open visualization
          </Button>
        )}
        {status.status === "failed" && status.failureCategory !== "error" && (
          <>
            <Button variant="secondary" onClick={onAddContext}>
              Add context
            </Button>
            <Button variant="ghost" href="#concepts" icon="arrow-down">
              See supported topics
            </Button>
          </>
        )}
        {status.status === "failed" && (status.failureCategory ?? "error") === "error" && (
          <>
            <Button size="L" onClick={onRetry}>
              Try again
            </Button>
            <Button variant="ghost" onClick={onBack}>
              ← Back to input
            </Button>
          </>
        )}
        {status.status !== "failed" && (
          <Button variant="ghost" onClick={onBack}>
            ← Back to input
          </Button>
        )}
      </div>

      {!terminal && (
        <p className="type-body-s text-ink-muted">
          You can refresh this page. Your request will keep its place.
        </p>
      )}
    </div>
  );
}

function RequestHeader({ summary }: { summary: RequestSummary }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="type-label-m text-ink-muted">Visualization request</p>
      <div className="flex items-center gap-4">
        {summary.thumbnailUrl && (
          <div className="flex h-14 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xs border border-paper-line bg-paper-base">
            {/* eslint-disable-next-line @next/next/no-img-element -- local object URL */}
            <img src={summary.thumbnailUrl} alt="" className="max-h-full max-w-full object-contain" />
          </div>
        )}
        <div className="type-body-s flex min-w-0 flex-1 flex-col gap-1">
          <p className="truncate font-medium text-ink-primary" title={summary.title}>
            {summary.thumbnailUrl ? summary.title : `“${summary.title}”`}
          </p>
          {summary.instruction && (
            <p className="text-ink-muted">Instruction: “{summary.instruction}”</p>
          )}
        </div>
        <Tag>{RENDERER_LABEL[summary.renderer]}</Tag>
      </div>
    </div>
  );
}

/** Stage Row list (Figma 11:204): pending / active / done. */
function StageList({ current, completed }: { current: GenerationStage; completed: boolean }) {
  const currentIndex = GENERATION_STAGES.findIndex((s) => s.id === current);
  return (
    <ol aria-label="Generation progress">
      {GENERATION_STAGES.map((stage, i) => {
        const state = completed || i < currentIndex ? "done" : i === currentIndex ? "active" : "pending";
        return (
          <li
            key={stage.id}
            aria-current={state === "active" ? "step" : undefined}
            className="flex items-center gap-4 border-b border-paper-line py-2.5"
          >
            <span className={cn("type-label-m", state === "pending" ? "text-ink-muted" : "text-ink-primary")}>
              [{String(i + 1).padStart(2, "0")}]
            </span>
            {state === "done" && <Icon name="check" className="text-ink-primary" />}
            {state === "active" && <Icon name="loader" className="animate-spin text-ink-primary" />}
            {state === "pending" && (
              // eslint-disable-next-line @next/next/no-img-element -- 16px static indicator
              <img src="/icons/stage-pending.svg" alt="" width={16} height={16} />
            )}
            <span
              className={cn(
                "type-body-m min-w-0 flex-1",
                state === "active" && "font-medium text-ink-primary",
                state === "done" && "text-ink-secondary",
                state === "pending" && "text-ink-muted",
              )}
            >
              {stage.label}
              <span className="sr-only">
                {state === "done" ? " — completed" : state === "active" ? " — in progress" : " — not started"}
              </span>
            </span>
            {state === "active" && (
              // eslint-disable-next-line @next/next/no-img-element -- 8px static indicator
              <img src="/icons/live-dot.svg" alt="" width={8} height={8} />
            )}
          </li>
        );
      })}
    </ol>
  );
}
