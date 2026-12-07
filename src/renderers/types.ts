import type { AnimationClock } from "@/modules/visualization/engine/clock";
import type { ResolvedObjects } from "@/modules/visualization/engine/runtime";
import type { Behavior, LearningStage, VisualizationSpec } from "@/modules/visualization/specification/schema";

export type ViewCommand = { kind: "reset" | "zoom_in" | "zoom_out"; n: number };

/** What every renderer receives. Renderers draw; they never decide content. */
export type RendererProps = {
  spec: VisualizationSpec;
  behaviors: readonly Behavior[];
  objects: ResolvedObjects;
  stage: LearningStage;
  clock: AnimationClock;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  labelsVisible: boolean;
  viewCommand: ViewCommand | null;
  /** Narrow (mobile) layout: smaller type and padding. */
  compact: boolean;
  /**
   * Resolved `implementation["3d"]` keys for modules not in the built-in
   * registry (published DB modules, studio drafts), keyed by `id@version`. The
   * key must still be a bundled, allow-listed implementation; this only tells
   * the renderer which bundled factory a data-authored module reuses.
   */
  moduleImplKeys?: Record<string, string>;
};
