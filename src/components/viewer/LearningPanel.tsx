import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { pendulumPeriod } from "@/modules/visualization/behaviours/pendulum";
import type { ParameterValues } from "@/modules/visualization/engine/runtime";
import type { Behavior, VisualizationSpec, VisualObject } from "@/modules/visualization/specification/schema";
import { fidelityCopy } from "@/modules/viz-modules/fidelity";
import { effectiveAssumptions } from "@/modules/viz-modules/runtime";
import { cn } from "@/lib/utils/cn";
import { DepthSegmented, Slider } from "./controls";

/** Stage title, explanation, dots and previous/next (RE-10). */
export function StageSection({
  spec,
  stageIndex,
  onStage,
  showNav = true,
}: {
  spec: VisualizationSpec;
  stageIndex: number;
  onStage: (i: number) => void;
  showNav?: boolean;
}) {
  const stages = spec.learning_stages;
  const stage = stages[stageIndex];
  return (
    <section aria-labelledby="stage-title" className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="type-label-m text-on-depth-muted">
          Stage {stageIndex + 1} of {stages.length}
        </p>
        <span aria-hidden="true" className="flex items-center gap-1.5">
          {stages.map((s, i) => (
            <span
              key={s.id}
              className={cn(
                "rounded-full",
                i === stageIndex ? "size-2 bg-signal-base" : i < stageIndex ? "size-1.5 bg-on-depth-secondary" : "size-1.5 bg-depth-line-strong",
              )}
            />
          ))}
        </span>
      </div>
      <h2 id="stage-title" aria-live="polite" className="type-heading-s-mobile text-on-depth-primary md:type-heading-s">
        {stage.title}
      </h2>
      <p className="type-body-s text-on-depth-secondary">{stage.explanation}</p>
      {showNav && <StageNav count={stages.length} index={stageIndex} onStage={onStage} />}
    </section>
  );
}

export function StageNav({ count, index, onStage }: { count: number; index: number; onStage: (i: number) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Button variant="secondary" surface="depth" disabled={index === 0} onClick={() => onStage(index - 1)}>
        ← Previous
      </Button>
      <Button surface="depth" icon="arrow-right" disabled={index === count - 1} onClick={() => onStage(index + 1)}>
        Next
      </Button>
    </div>
  );
}

/** Selected part (RE-07). */
export function SelectedSection({ object, index, total }: { object: VisualObject | null; index?: number; total?: number }) {
  if (!object) {
    return (
      <section className="flex flex-col gap-2">
        <p className="type-label-m text-on-depth-muted">Selected</p>
        <p className="type-body-s text-on-depth-secondary">Select a part in the scene or the parts list to see what it does.</p>
      </section>
    );
  }
  return (
    <section aria-labelledby="selected-title" aria-live="polite" className="flex flex-col gap-4">
      <p className="type-label-m text-signal-base">
        Selected
        {index !== undefined && total !== undefined && ` · ${String(index + 1).padStart(2, "0")} of ${String(total).padStart(2, "0")}`}
      </p>
      <h2 id="selected-title" className="type-heading-s-mobile text-on-depth-primary md:type-heading-s">
        {object.name}
      </h2>
      <p className="type-body-s text-on-depth-secondary">{object.description}</p>
      {object.facts.length > 0 && (
        <dl className="flex flex-col">
          {object.facts.map((f) => (
            <div key={f.label} className="flex items-start border-t border-depth-line py-3">
              <dt className="type-label-m w-30 shrink-0 text-on-depth-muted">{f.label}</dt>
              <dd className="type-data-m min-w-0 flex-1 text-on-depth-primary">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

/** Adjustable parameters and readouts (Figma 43:26534). */
export function AdjustSection({
  spec,
  values,
  behaviors,
  onValue,
}: {
  spec: VisualizationSpec;
  values: ParameterValues;
  behaviors: readonly Behavior[];
  onValue: (id: string, value: number | string) => void;
}) {
  const { parameters, readouts } = spec.interactions;
  if (!parameters.length && !readouts.length) return null;
  return (
    <section aria-labelledby="adjust-title" className="flex flex-col gap-3">
      <h2 id="adjust-title" className="type-label-m text-on-depth-muted">
        Adjust
      </h2>
      {parameters.map((p) =>
        p.kind === "range" ? (
          <Slider
            key={p.id}
            label={p.label}
            value={Number(values[p.id] ?? p.default)}
            min={p.min}
            max={p.max}
            step={p.step}
            format={(v) => `${v.toFixed(p.precision)}${p.unit === "°" ? "°" : p.unit ? ` ${p.unit}` : ""}`}
            onChange={(v) => onValue(p.id, v)}
          />
        ) : (
          <div key={p.id} className="flex flex-col gap-3">
            <DepthSegmented
              name={p.id}
              legend={p.label}
              options={p.options}
              value={String(values[p.id] ?? p.default)}
              onChange={(v) => onValue(p.id, v)}
            />
            {p.caption && <p className="type-body-s text-on-depth-muted">{p.caption}</p>}
          </div>
        ),
      )}
      {readouts.map((r) => {
        const b = behaviors.find((x) => x.id === r.behavior_id);
        const value = b?.type === "harmonic_motion" ? pendulumPeriod(b.params.length_m, b.params.gravity_ms2) : null;
        return (
          <div key={r.id} className="flex flex-col gap-3">
            <div className="flex items-start justify-between">
              <span className="type-label-m text-on-depth-muted">{r.label}</span>
              <output className="type-data-m text-signal-base">≈ {value?.toFixed(2)} s</output>
            </div>
            {r.note && <p className="type-body-s text-on-depth-muted">{r.note}</p>}
          </div>
        );
      })}
    </section>
  );
}

/** Requests not shown, or only partly shown (PRD §6.3.9, RE-14). */
export function CoverageSection({ spec }: { spec: VisualizationSpec }) {
  const titleId = useId();
  const gaps = spec.request_coverage.filter((c) => c.status !== "provided");
  if (!gaps.length) return null;
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3">
      <h2 id={titleId} className="type-label-m text-on-depth-muted">
        Your request
      </h2>
      <ul className="flex flex-col gap-2.5">
        {gaps.map((c) => (
          <li key={c.request} className="type-body-s flex flex-col gap-0.5">
            <span className="text-on-depth-primary">
              {c.status === "partial" ? "Partly shown" : "Not shown"}: {c.request}
            </span>
            {c.explanation && <span className="text-on-depth-secondary">{c.explanation}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Collapsible assumptions, limitations and fidelity (PRD §6.3.8, RE-15). */
export function AssumptionsSection({ spec }: { spec: VisualizationSpec }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const items = [fidelityCopy(spec.metadata.fidelity.level).description, ...effectiveAssumptions(spec), ...spec.limitations];
  if (!items.length) return null;
  return (
    <section>
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((o) => !o)}
          className="focus-ring type-label-m flex w-full items-center justify-between rounded-xs py-1 text-on-depth-muted hover:text-on-depth-secondary"
        >
          Assumptions
          <Icon name="chevron-down" size={16} className={cn("transition-transform duration-200", open && "rotate-180")} />
        </button>
      </h2>
      <ul id={id} hidden={!open} className="mt-3 flex flex-col gap-2">
        {items.map((a) => (
          <li key={a} className="type-body-s flex gap-3 text-on-depth-secondary">
            <span aria-hidden="true" className="mt-2.5 h-px w-3 shrink-0 bg-on-depth-muted" />
            {a}
          </li>
        ))}
      </ul>
    </section>
  );
}
