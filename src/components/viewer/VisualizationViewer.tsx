"use client";

import dynamic from "next/dynamic";
import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { AnimationClock } from "@/modules/visualization/engine/clock";
import {
  cycleSeconds,
  defaultParameterValues,
  resolveBehaviors,
  resolveObjects,
  segmentStageAt,
  stageStartPhase,
  usesSegments,
  valuesForStage,
  wrapToStage,
  type ParameterValues,
} from "@/modules/visualization/engine/runtime";
import type { LearningStage, VisualizationSpec } from "@/modules/visualization/specification/schema";
import { SvgRenderer } from "@/renderers/2d/SvgRenderer";
import type { RendererProps, ViewCommand } from "@/renderers/types";
import { cn } from "@/lib/utils/cn";
import { AppBar } from "./AppBar";
import { CanvasState } from "./CanvasState";
import { CameraControls, RendererNotice } from "./controls";
import { AdjustSection, AssumptionsSection, CoverageSection, SelectedSection, StageNav, StageSection } from "./LearningPanel";
import { PartsList, SourceBlock } from "./PartsList";
import { PlaybackBar } from "./PlaybackBar";
import { ShortcutsHelp } from "./ShortcutsHelp";

const EngineRenderer = dynamic(() => import("@/renderers/3d/EngineRenderer"), {
  ssr: false,
  loading: () => <CanvasState kind="loading" />,
});

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Visualization viewer (PRD §6.3; Figma Viewer section 43:20943).
 * Receives a specification that has already been validated on the server.
 */
export function VisualizationViewer({
  spec,
  templateVersion,
  moduleImplKeys,
}: {
  spec: VisualizationSpec;
  templateVersion: string;
  /** Pre-resolved bundled impl keys for data-authored modules (studio preview, published DB modules). */
  moduleImplKeys?: Record<string, string>;
}) {
  const stages = spec.learning_stages;
  const animation = spec.animations[0];
  const segments = usesSegments(spec);

  const [clock] = useState(() => new AnimationClock());
  const [stageIndex, setStageIndex] = useState(0);
  const [values, setValues] = useState<ParameterValues>(() => valuesForStage(defaultParameterValues(spec), stages[0]));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [labelsVisible, setLabelsVisible] = useState(spec.interactions.labels.default_visible);
  const [rate, setRate] = useState(1);
  const [viewCommand, setViewCommand] = useState<ViewCommand | null>(null);
  const [noticeDismissed, setNoticeDismissed] = useState(false);
  const [sheetTab, setSheetTab] = useState<"stage" | "part" | "parts">("stage");
  const [drawer, setDrawer] = useState<"parts" | "source" | null>(null);
  const [rendererKey, setRendererKey] = useState(0);
  const helpRef = useRef<HTMLDialogElement>(null);

  const stage = stages[stageIndex];
  const behaviors = useMemo(() => resolveBehaviors(spec, values), [spec, values]);
  const objects = useMemo(() => resolveObjects(spec, values, stage), [spec, values, stage]);
  const duration = useMemo(() => cycleSeconds(spec, behaviors), [spec, behaviors]);
  // Only parts currently shown (e.g. the dipole hides the second + charge).
  const parts = useMemo(
    () => spec.objects.filter((o) => o.selectable && objects.visible.get(o.id) !== false),
    [spec.objects, objects],
  );
  const selected = parts.find((p) => p.id === selectedId) ?? null;

  const playing = useSyncExternalStore(clock.subscribe, clock.getPlaying, () => false);

  // Keep the clock in step with React state.
  useEffect(() => {
    clock.configure({ duration });
  }, [clock, duration]);
  useEffect(() => {
    clock.configure({ rate });
  }, [clock, rate]);
  useEffect(() => () => clock.dispose(), [clock]);

  const constraintFor = useCallback((s: LearningStage) => {
    if (s.playback.mode === "hold") {
      const at = s.playback.at;
      return () => at;
    }
    return s.playback.mode === "loop" ? (p: number) => wrapToStage(s, p) : (p: number) => p;
  }, []);

  const play = useCallback(() => clock.play(), [clock]);
  const pause = useCallback(() => clock.pause(), [clock]);

  const goToStage = useCallback(
    (i: number) => {
      const next = stages[Math.min(Math.max(i, 0), stages.length - 1)];
      setStageIndex(stages.indexOf(next));
      setValues((v) => valuesForStage(v, next));
      clock.setConstraint(constraintFor(next));
      clock.seek(stageStartPhase(next));
      if (next.playback.mode === "hold") pause();
      else if (next.playback.mode === "loop" && animation && !prefersReducedMotion()) play();
    },
    [stages, clock, constraintFor, pause, play, animation],
  );

  // Start at stage 1; autoplay unless the user prefers reduced motion.
  useEffect(() => {
    clock.setConstraint(constraintFor(stages[0]));
    clock.seek(stageStartPhase(stages[0]));
    if (animation?.autoplay && stages[0].playback.mode !== "hold" && !prefersReducedMotion()) play();
  }, [clock, constraintFor, stages, animation, play]);

  // Segment stages follow the running cycle.
  useEffect(() => {
    if (!segments) return;
    return clock.subscribe(() => {
      const i = segmentStageAt(spec, clock.phase);
      setStageIndex((cur) => (cur === i ? cur : i));
    });
  }, [clock, segments, spec]);

  const select = useCallback((id: string | null) => {
    setSelectedId(id);
    if (id) setSheetTab("part");
  }, []);
  const command = (kind: ViewCommand["kind"]) => setViewCommand((c) => ({ kind, n: (c?.n ?? 0) + 1 }));
  const canPlay = !!animation && stage.playback.mode !== "hold";
  const togglePlay = () => (playing ? pause() : canPlay && play());
  const reset = () => {
    pause();
    goToStage(0);
  };

  // Keyboard shortcuts (see ShortcutsHelp).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey || t?.closest("input, select, textarea, dialog[open]")) return;
      const k = e.key;
      if (k === " " && !t?.closest("button, a")) {
        e.preventDefault();
        if (playing) pause();
        else if (canPlay) play();
      } else if (k === "ArrowRight") goToStage(stageIndex + 1);
      else if (k === "ArrowLeft") goToStage(stageIndex - 1);
      else if (k === "l" || k === "L") setLabelsVisible((v) => !v);
      else if (k === "r" || k === "R") command("reset");
      else if (k === "+" || k === "=") command("zoom_in");
      else if (k === "-") command("zoom_out");
      else if (k === "Escape") setSelectedId(null);
      else if (k === "?") helpRef.current?.showModal();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing, canPlay, play, pause, goToStage, stageIndex]);

  const compactLayout = useCompact();
  const rendererProps: RendererProps = {
    spec,
    behaviors,
    objects,
    stage,
    clock,
    selectedId,
    onSelect: select,
    labelsVisible,
    viewCommand,
    compact: compactLayout,
    moduleImplKeys,
  };
  const choice = spec.metadata.renderer_choice;
  const showRendererNotice =
    !noticeDismissed && !!choice?.reason && choice.requested !== "auto" && choice.requested !== spec.renderer;
  const limitation = spec.limitations[0];
  // Requests not shown (RE-14). The learning panel keeps the full list after dismissal.
  const gaps = spec.request_coverage.filter((c) => c.status !== "provided");
  const [coverageDismissed, setCoverageDismissed] = useState(false);
  const showCoverageNotice = !coverageDismissed && gaps.length > 0;

  return (
    <div
      data-surface="depth"
      className={cn(
        "grid h-dvh bg-depth-base text-on-depth-primary",
        "grid-cols-1 [grid-template-areas:'bar'_'canvas'_'play'_'sheet']",
        spec.renderer === "3d" ? "grid-rows-[auto_360px_auto_minmax(0,1fr)]" : "grid-rows-[auto_280px_auto_minmax(0,1fr)]",
        "md:grid-cols-[48px_minmax(0,1fr)_320px] md:grid-rows-[auto_minmax(0,1fr)_auto] md:[grid-template-areas:'bar_bar_bar'_'rail_canvas_panel'_'play_play_play']",
        "xl:grid-cols-[240px_minmax(0,1fr)_360px]",
      )}
    >
      <div className="[grid-area:bar]">
        <AppBar
          title={spec.title}
          subject={spec.metadata.subject}
          renderer={spec.renderer}
          labelsToggle={spec.interactions.labels.toggle}
          labelsVisible={labelsVisible}
          onLabelsChange={setLabelsVisible}
          onHelp={() => helpRef.current?.showModal()}
        />
      </div>

      {/* Left: parts + source (xl), icon rail with drawers (md–xl). */}
      <aside className="hidden flex-col overflow-y-auto border-r border-depth-line bg-depth-raised [grid-area:rail] xl:flex">
        <PartsList parts={parts} selectedId={selectedId} onSelect={select} />
        <div className="flex-1" />
        <div className="border-t border-depth-line">
          <SourceBlock spec={spec} templateVersion={templateVersion} />
        </div>
      </aside>
      <nav aria-label="Panels" className="relative hidden flex-col items-center gap-2 border-r border-depth-line bg-depth-raised py-4 [grid-area:rail] md:flex xl:hidden">
        <RailButton icon="menu" label="Parts" active={drawer === "parts"} onClick={() => setDrawer((d) => (d === "parts" ? null : "parts"))} />
        <RailButton icon="image" label="Source" active={drawer === "source"} onClick={() => setDrawer((d) => (d === "source" ? null : "source"))} />
        {drawer && (
          <div className="absolute top-0 left-full z-30 h-full w-60 overflow-y-auto border-r border-depth-line bg-depth-raised shadow-2xl">
            {drawer === "parts" ? (
              <PartsList parts={parts} selectedId={selectedId} onSelect={(id) => select(id)} />
            ) : (
              <SourceBlock spec={spec} templateVersion={templateVersion} />
            )}
          </div>
        )}
      </nav>

      {/* Canvas */}
      <main id="main" className="relative min-h-0 overflow-hidden bg-depth-canvas [grid-area:canvas]">
        <h2 className="sr-only">
          {spec.title}, {spec.renderer.toUpperCase()} visualization. {spec.metadata.summary}
        </h2>
        <RendererBoundary key={rendererKey} onRetry={() => setRendererKey((k) => k + 1)}>
          {spec.renderer === "3d" ? <EngineRenderer {...rendererProps} /> : <SvgRenderer {...rendererProps} />}
        </RendererBoundary>

        {(showRendererNotice || showCoverageNotice) && (
          <div className="absolute top-3 left-1/2 flex w-[min(520px,calc(100%-24px))] -translate-x-1/2 flex-col gap-2 md:top-5">
            {showRendererNotice && <RendererNotice onDismiss={() => setNoticeDismissed(true)}>{choice!.reason}</RendererNotice>}
            {showCoverageNotice && (
              <RendererNotice onDismiss={() => setCoverageDismissed(true)}>
                {gaps.length === 1
                  ? `${gaps[0].status === "partial" ? "Partly shown" : "Not shown"}: ${gaps[0].request}. ${gaps[0].explanation ?? ""}`
                  : `Not fully shown: ${gaps.map((g) => g.request).join(", ")}. See “Your request” for details.`}
              </RendererNotice>
            )}
          </div>
        )}
        <div className="absolute bottom-3 left-3 md:bottom-5 md:left-5">
          <CameraControls
            mode={compactLayout ? "icons" : spec.renderer}
            onReset={() => command("reset")}
            onZoom={(d) => command(d > 0 ? "zoom_in" : "zoom_out")}
          />
        </div>
        {limitation && (
          <>
            <div className="absolute right-5 bottom-5 hidden max-w-[340px] md:block">
              <Notice type="warning" surface="depth" className="rounded-xs bg-depth-overlay p-3">
                {limitation}
              </Notice>
            </div>
            <span
              title={limitation}
              className="type-label-button absolute top-3 right-3 flex items-center gap-2 rounded-xs border border-depth-line-strong bg-depth-overlay/90 px-3 py-2 text-feedback-warning-on-depth md:hidden"
            >
              <Icon name="alert-triangle" size={14} />
              {spec.metadata.fidelity.badge}
              <span className="sr-only">: {limitation}</span>
            </span>
          </>
        )}
      </main>

      {/* Right: learning panel (md+). */}
      <aside
        aria-label="Learning panel"
        className="hidden flex-col gap-4 overflow-y-auto border-l border-depth-line bg-depth-raised p-6 [grid-area:panel] md:flex"
      >
        <StageSection spec={spec} stageIndex={stageIndex} onStage={goToStage} />
        <hr className="border-depth-line" />
        <SelectedSection object={selected} />
        {(spec.interactions.parameters.length > 0 || spec.interactions.readouts.length > 0) && (
          <>
            <hr className="border-depth-line" />
            <AdjustSection spec={spec} values={values} behaviors={behaviors} onValue={(id, v) => setValues((x) => ({ ...x, [id]: v }))} />
          </>
        )}
        {gaps.length > 0 && (
          <>
            <hr className="border-depth-line" />
            <CoverageSection spec={spec} />
          </>
        )}
        <hr className="border-depth-line" />
        <AssumptionsSection spec={spec} />
      </aside>

      {/* Playback */}
      {animation && (
        <div className="[grid-area:play]">
          <PlaybackBar
            clock={clock}
            playing={playing}
            canPlay={canPlay}
            rate={rate}
            rates={animation.playback_rates}
            stages={stages}
            stageIndex={stageIndex}
            duration={duration}
            compact={compactLayout}
            onTogglePlay={togglePlay}
            onReset={reset}
            onRate={setRate}
            onStage={goToStage}
          />
        </div>
      )}

      {/* Mobile bottom sheet with Stage / Part / Parts tabs. */}
      <MobileSheet
        tab={sheetTab}
        onTab={setSheetTab}
        stage={
          <div className="flex flex-col gap-5">
            <StageSection spec={spec} stageIndex={stageIndex} onStage={goToStage} showNav={false} />
            <AdjustSection spec={spec} values={values} behaviors={behaviors} onValue={(id, v) => setValues((x) => ({ ...x, [id]: v }))} />
            <StageNav count={stages.length} index={stageIndex} onStage={goToStage} />
            <CoverageSection spec={spec} />
            <AssumptionsSection spec={spec} />
          </div>
        }
        part={
          <SelectedSection
            object={selected}
            index={selected ? parts.indexOf(selected) : undefined}
            total={parts.length}
          />
        }
        parts={<PartsList parts={parts} selectedId={selectedId} onSelect={select} showHeader={false} />}
      />

      <ShortcutsHelp ref={helpRef} />
    </div>
  );
}

function RailButton({ icon, label, active, onClick }: { icon: "menu" | "image"; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={active}
      onClick={onClick}
      className={cn(
        "focus-ring flex size-9 items-center justify-center rounded-xs text-on-depth-primary",
        active ? "bg-depth-overlay" : "hover:bg-depth-overlay",
      )}
    >
      <Icon name={icon} size={18} />
    </button>
  );
}

function MobileSheet({
  tab,
  onTab,
  stage,
  part,
  parts,
}: {
  tab: "stage" | "part" | "parts";
  onTab: (t: "stage" | "part" | "parts") => void;
  stage: ReactNode;
  part: ReactNode;
  parts: ReactNode;
}) {
  const tabs = [
    ["stage", "Stage"],
    ["part", "Part"],
    ["parts", "Parts"],
  ] as const;
  return (
    <section aria-label="Details" className="flex min-h-0 flex-col rounded-t-m bg-depth-overlay [grid-area:sheet] md:hidden">
      <span aria-hidden="true" className="mx-5 mt-2.5 h-1 w-9 rounded-full bg-depth-line-strong" />
      <div role="tablist" aria-label="Details" className="mx-5 mt-3.5 flex h-10 border-b border-depth-line">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            role="tab"
            type="button"
            id={`sheet-tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`sheet-panel-${id}`}
            onClick={() => onTab(id)}
            className={cn(
              "focus-ring type-label-button relative flex-1",
              tab === id ? "text-on-depth-primary" : "text-on-depth-muted",
            )}
          >
            {label}
            {tab === id && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-signal-base" />}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`sheet-panel-${tab}`}
        aria-labelledby={`sheet-tab-${tab}`}
        className={cn("min-h-0 flex-1 overflow-y-auto", tab === "parts" ? "py-2" : "px-5 py-4")}
      >
        {tab === "stage" ? stage : tab === "part" ? part : parts}
      </div>
    </section>
  );
}

/** Shows the render-error canvas state if a renderer throws (RE-11). */
class RendererBoundary extends Component<{ children: ReactNode; onRetry: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error("Renderer failed", error);
  }
  render() {
    return this.state.failed ? <CanvasState kind="render_error" onRetry={this.props.onRetry} /> : this.props.children;
  }
}

/** True below the md breakpoint (false during server rendering). */
const COMPACT_QUERY = "(max-width: 767px)";
const subscribeCompact = (onChange: () => void) => {
  const mq = window.matchMedia(COMPACT_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};
function useCompact() {
  return useSyncExternalStore(subscribeCompact, () => window.matchMedia(COMPACT_QUERY).matches, () => false);
}
