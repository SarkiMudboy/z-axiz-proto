"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { CanvasState } from "@/components/viewer/CanvasState";
import { AnimationClock } from "@/modules/visualization/engine/clock";
import {
  cycleSeconds,
  defaultParameterValues,
  resolveBehaviors,
  resolveObjects,
  valuesForStage,
} from "@/modules/visualization/engine/runtime";
import type { VisualizationSpec } from "@/modules/visualization/specification/schema";
import { SvgRenderer } from "@/renderers/2d/SvgRenderer";
import type { RendererProps } from "@/renderers/types";

const EngineRenderer = dynamic(() => import("@/renderers/3d/EngineRenderer"), {
  ssr: false,
  loading: () => <CanvasState kind="loading" />,
});

/**
 * A compact, autoplaying preview of a draft module composed into a host scene
 * (studio + review). It reuses the viewer's runtime but drops all the chrome:
 * the host runs its first stage on a loop so the author sees the module move.
 * `moduleImplKeys` lets the renderer resolve a data-authored module's bundled
 * implementation (it is not in the client's built-in registry).
 */
export function ModulePreviewStage({
  spec,
  moduleImplKeys,
}: {
  spec: VisualizationSpec;
  moduleImplKeys?: Record<string, string>;
}) {
  const [clock] = useState(() => new AnimationClock());
  const stage = spec.learning_stages[0];
  const animation = spec.animations[0];

  const values = useMemo(() => valuesForStage(defaultParameterValues(spec), stage), [spec, stage]);
  const behaviors = useMemo(() => resolveBehaviors(spec, values), [spec, values]);
  const objects = useMemo(() => resolveObjects(spec, values, stage), [spec, values, stage]);
  const duration = useMemo(() => cycleSeconds(spec, behaviors), [spec, behaviors]);

  useEffect(() => clock.configure({ duration }), [clock, duration]);
  useEffect(() => () => clock.dispose(), [clock]);
  useEffect(() => {
    clock.setConstraint((p) => p);
    clock.seek(0);
    if (animation) clock.play();
  }, [clock, animation]);

  const props: RendererProps = {
    spec,
    behaviors,
    objects,
    stage,
    clock,
    selectedId: null,
    onSelect: () => {},
    labelsVisible: true,
    viewCommand: null,
    compact: false,
    moduleImplKeys,
  };

  return (
    <div className="relative size-full overflow-hidden bg-depth-canvas">
      {spec.renderer === "3d" ? <EngineRenderer {...props} /> : <SvgRenderer {...props} />}
    </div>
  );
}
