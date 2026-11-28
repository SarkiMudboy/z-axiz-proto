import { useEffect, useMemo, useRef, useState, type ComponentType, type PointerEvent } from "react";
import type { Scene2D } from "@/modules/visualization/specification/schema";
import type { RendererProps } from "../types";
import { ElectricFieldDrawing } from "./electric-field";
import { PendulumDrawing } from "./pendulum";
import type { DrawingProps, Viewport } from "./viewport";

/** 2D drawings by template. Only trusted, built-in drawings exist (RE-12). */
const DRAWINGS: Record<string, ComponentType<DrawingProps>> = {
  "simple-pendulum": PendulumDrawing,
  "electric-field": ElectricFieldDrawing,
};

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4;

/**
 * SVG renderer (RE-01). Maps world units to pixels, draws the blueprint grid
 * and handles zoom and pan. The template drawing does the rest.
 */
export function SvgRenderer(props: RendererProps) {
  const { spec, viewCommand, onSelect, compact } = props;
  const scene = spec.scene as Scene2D;
  const Drawing = DRAWINGS[spec.template.id];
  if (!Drawing) throw new Error(`No 2D drawing for template ${spec.template.id}`);

  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [view, setView] = useState({ zoom: 1, x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setSize({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Camera commands from the controls and keyboard: adjust state when a new
  // command arrives (React's "adjust state on prop change" pattern).
  const [handled, setHandled] = useState(viewCommand?.n ?? 0);
  if (viewCommand && viewCommand.n !== handled) {
    setHandled(viewCommand.n);
    setView((v) =>
      viewCommand.kind === "reset"
        ? { zoom: 1, x: 0, y: 0 }
        : { ...v, zoom: clamp(v.zoom * (viewCommand.kind === "zoom_in" ? 1.25 : 0.8), MIN_ZOOM, MAX_ZOOM) },
    );
  }

  // Wheel zoom needs a non-passive listener to stop the page scrolling.
  useEffect(() => {
    const el = ref.current;
    if (!el || !spec.interactions.camera.zoom) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setView((v) => ({ ...v, zoom: clamp(v.zoom * Math.exp(-e.deltaY * 0.0015), MIN_ZOOM, MAX_ZOOM) }));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [spec.interactions.camera.zoom]);

  const viewport: Viewport = useMemo(() => {
    const [x0, y0, x1, y1] = scene.bounds;
    const fit = Math.min(size.w / (x1 - x0), size.h / (y1 - y0)) || 1;
    const scale = fit * view.zoom;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    return {
      width: size.w,
      height: size.h,
      scale,
      toPx: ([x, y]) => [size.w / 2 + (x - cx) * scale + view.x, size.h / 2 - (y - cy) * scale + view.y],
    };
  }, [scene.bounds, size, view]);

  const onPointerDown = (e: PointerEvent) => {
    if (!spec.interactions.camera.pan) return;
    drag.current = { x: e.clientX, y: e.clientY, moved: false };
  };
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 4) return;
    if (!d.moved) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    d.moved = true;
    d.x = e.clientX;
    d.y = e.clientY;
    setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
  };
  const onPointerUp = () => {
    // A click on empty canvas clears the selection; parts stop propagation.
    if (drag.current && !drag.current.moved) onSelect(null);
    drag.current = null;
  };

  return (
    <div
      ref={ref}
      className="absolute inset-0 touch-none overflow-hidden bg-depth-canvas select-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (drag.current = null)}
    >
      {size.w > 0 && (
        <svg width={size.w} height={size.h} className="block" role="presentation">
          {scene.background === "grid" && <Grid viewport={viewport} step={scene.grid_step ?? 1} bounds={scene.bounds} />}
          <Drawing {...props} viewport={viewport} compact={compact} />
        </svg>
      )}
    </div>
  );
}

function Grid({ viewport, step, bounds }: { viewport: Viewport; step: number; bounds: Scene2D["bounds"] }) {
  // Grid lines anchored at the world origin, covering the visible area.
  const px = step * viewport.scale;
  if (px < 6) return null;
  const [ox, oy] = viewport.toPx([0, 0]);
  const xs: number[] = [];
  const ys: number[] = [];
  for (let x = ox % px; x <= viewport.width; x += px) xs.push(x);
  for (let y = oy % px; y <= viewport.height; y += px) ys.push(y);
  void bounds;
  return (
    <g aria-hidden="true" stroke="#1f1f1e" strokeWidth={1} shapeRendering="crispEdges">
      {xs.map((x) => (
        <line key={`x${x}`} x1={x} x2={x} y1={0} y2={viewport.height} />
      ))}
      {ys.map((y) => (
        <line key={`y${y}`} x1={0} x2={viewport.width} y1={y} y2={y} />
      ))}
    </g>
  );
}

const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
