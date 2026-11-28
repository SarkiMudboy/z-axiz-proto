import { useSyncExternalStore } from "react";
import { Icon } from "@/components/ui/Icon";
import type { AnimationClock } from "@/modules/visualization/engine/clock";
import { formatClock } from "@/modules/visualization/engine/runtime";
import type { LearningStage } from "@/modules/visualization/specification/schema";
import { cn } from "@/lib/utils/cn";
import { SquareButton } from "./controls";

/**
 * Playback Bar (Figma 41:1655): play/pause, reset, speed, clickable stage
 * track and time. Hidden by the viewer when no animation is defined.
 */
export function PlaybackBar({
  clock,
  playing,
  canPlay,
  rate,
  rates,
  stages,
  stageIndex,
  duration,
  compact,
  onTogglePlay,
  onReset,
  onRate,
  onStage,
}: {
  clock: AnimationClock;
  playing: boolean;
  canPlay: boolean;
  rate: number;
  rates: readonly number[];
  stages: readonly LearningStage[];
  stageIndex: number;
  duration: number;
  compact: boolean;
  onTogglePlay: () => void;
  onReset: () => void;
  onRate: (r: number) => void;
  onStage: (i: number) => void;
}) {
  return (
    <div className="flex h-14 shrink-0 items-center gap-2 border-t border-depth-line bg-depth-raised px-3 md:h-16 md:gap-4 md:px-5">
      <SquareButton
        icon={playing ? "pause" : "play"}
        label={playing ? "Pause" : "Play"}
        filled
        disabled={!canPlay}
        onClick={onTogglePlay}
      />
      <SquareButton icon="reset" label="Reset to the first stage" onClick={onReset} />
      <label className="focus-ring-within focus-ring-bordered relative flex h-9 shrink-0 items-center rounded-xs border border-depth-line-strong text-on-depth-primary">
        <span className="sr-only">Playback speed</span>
        <select
          value={rate}
          onChange={(e) => onRate(Number(e.target.value))}
          className="type-data-m h-full cursor-pointer appearance-none bg-transparent pr-7 pl-2.5 outline-none"
        >
          {rates.map((r) => (
            <option key={r} value={r} className="bg-depth-raised">
              {r}×
            </option>
          ))}
        </select>
        <Icon name="chevron-down" size={14} className="pointer-events-none absolute right-2" />
      </label>

      {compact ? (
        <CompactTrack stages={stages} stageIndex={stageIndex} onStage={onStage} />
      ) : (
        <>
          <span aria-hidden="true" className="h-7 w-px bg-depth-line" />
          <ol aria-label="Stages" className="flex min-w-0 flex-1 gap-1">
            {stages.map((s, i) => (
              <li key={s.id} className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => onStage(i)}
                  aria-current={i === stageIndex ? "step" : undefined}
                  className="focus-ring flex w-full flex-col gap-1.5 rounded-xs text-left"
                >
                  <span
                    className={cn(
                      "type-label-m truncate",
                      i === stageIndex ? "text-on-depth-primary" : "text-on-depth-muted hover:text-on-depth-secondary",
                    )}
                  >
                    {i + 1} {s.short_title}
                  </span>
                  <span
                    className={cn(
                      "h-[3px] w-full",
                      i === stageIndex ? "bg-signal-base" : i < stageIndex ? "bg-on-depth-secondary" : "bg-depth-line-strong",
                    )}
                  />
                </button>
              </li>
            ))}
          </ol>
          <TimeReadout clock={clock} duration={duration} />
        </>
      )}
    </div>
  );
}

function TimeReadout({ clock, duration }: { clock: AnimationClock; duration: number }) {
  const phase = useSyncExternalStore(clock.subscribe, clock.getPhase, () => 0);
  return (
    <p className="type-data-m hidden shrink-0 text-on-depth-muted tabular-nums xl:block">
      {formatClock(phase * duration)} / {formatClock(duration)}
    </p>
  );
}

function CompactTrack({
  stages,
  stageIndex,
  onStage,
}: {
  stages: readonly LearningStage[];
  stageIndex: number;
  onStage: (i: number) => void;
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5 pl-1">
      <span className="type-label-m truncate text-on-depth-primary">
        {stageIndex + 1} {stages[stageIndex]?.short_title}
      </span>
      <ol aria-label="Stages" className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${stages.length}, 1fr)` }}>
        {stages.map((s, i) => (
          <li key={s.id} className="flex">
            <button
              type="button"
              onClick={() => onStage(i)}
              aria-label={`Stage ${i + 1}: ${s.short_title}`}
              aria-current={i === stageIndex ? "step" : undefined}
              // 3px bar inside a taller hit area.
              className="focus-ring flex h-5 w-full -translate-y-2 items-end rounded-xs"
            >
              <span
                className={cn(
                  "h-[3px] w-full",
                  i === stageIndex ? "bg-signal-base" : i < stageIndex ? "bg-on-depth-secondary" : "bg-depth-line-strong",
                )}
              />
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
