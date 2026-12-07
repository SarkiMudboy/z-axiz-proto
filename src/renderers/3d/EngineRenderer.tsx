import { useEffect, useRef, useState } from "react";
import { CanvasState } from "@/components/viewer/CanvasState";
import type { RendererProps } from "../types";
import { createEngineScene, webglAvailable, type EngineController } from "./two-stroke-engine/scene";

/** 3D scenes by template. Only trusted, built-in scenes exist (RE-12). */
const SCENES = { "two-stroke-engine": createEngineScene } as const;

/**
 * Three.js renderer (RE-02, RE-03). Loaded on the client only, via
 * next/dynamic, so Three.js never runs during server rendering.
 */
export default function EngineRenderer({
  spec,
  behaviors,
  objects,
  clock,
  selectedId,
  onSelect,
  labelsVisible,
  viewCommand,
  moduleImplKeys,
}: RendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<SVGSVGElement>(null);
  const controller = useRef<EngineController | null>(null);
  const onSelectRef = useRef(onSelect);
  const [webgl] = useState(() => (typeof window === "undefined" ? true : webglAvailable()));

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Build the scene once per specification.
  useEffect(() => {
    const create = SCENES[spec.template.id as keyof typeof SCENES];
    if (!webgl || !containerRef.current || !overlayRef.current) return;
    if (!create) throw new Error(`No 3D scene for template ${spec.template.id}`);
    controller.current = create(
      containerRef.current,
      overlayRef.current,
      spec,
      behaviors,
      clock.getPhase,
      (id) => onSelectRef.current(id),
      moduleImplKeys,
    );
    return () => {
      controller.current?.dispose();
      controller.current = null;
    };
    // Behaviours update separately; rebuilding the scene for them is unnecessary.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec, clock, webgl]);

  useEffect(() => controller.current?.setBehaviors(behaviors), [behaviors]);
  useEffect(() => {
    controller.current?.setState({ visible: objects.visible, selectedId, labelsVisible });
  }, [objects, selectedId, labelsVisible]);
  useEffect(() => {
    if (viewCommand) controller.current?.command(viewCommand.kind);
  }, [viewCommand]);

  if (!webgl) return <CanvasState kind="webgl_unavailable" />;

  return (
    <div ref={containerRef} className="absolute inset-0 touch-none overflow-hidden bg-depth-canvas">
      <svg ref={overlayRef} aria-hidden="true" className="pointer-events-none absolute inset-0" />
    </div>
  );
}
