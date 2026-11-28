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
};
