/**
 * Two-stroke engine scene for the 3D renderer (template two-stroke-engine,
 * 1.0 and 1.1). Imperative Three.js.
 *
 * The engine's parts come from the authored glTF model when it fits the
 * specification's geometry (model.ts), and are otherwise generated
 * procedurally (procedural.ts). Either way the scene moves them with
 * crank-train signals (crank angle, pin height, rod angle), from the
 * piston-crank-motion module (1.1) or the legacy rotation and slider_crank
 * behaviours (1.0). It implements the engine interfaces for modules through an
 * EngineInterfaceContext, and attaches each module's trusted 3D
 * implementation; modules never touch the parts.
 *
 * Coordinates: y up, crank axis along z through the origin, viewer at +z.
 */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { deg } from "@/modules/visualization/behaviours/slider-crank";
import type { Behavior, Label, Scene3D, VisualizationSpec } from "@/modules/visualization/specification/schema";
import type { GasPhase } from "@/modules/viz-modules/gas-flow/v1/manifest";
import { getModule } from "@/modules/viz-modules/registry";
import { MODULES_3D } from "../viz-modules";
import { buildGasRegions, fitColumns } from "../viz-modules/gas-flow-v1";
import type { Module3D, Module3DFactory } from "../viz-modules/types";
import { buildModelEngine, loadEngineModel, modelFits } from "./model";
import { readGeometry, type EngineParts } from "./parts";
import { buildProceduralEngine } from "./procedural";

const C = {
  signal: 0xd4f53c,
  grid: 0x2a2a28,
};

export type EngineState = {
  visible: Map<string, boolean>;
  selectedId: string | null;
  labelsVisible: boolean;
};

export type EngineController = {
  setState(state: EngineState): void;
  setBehaviors(behaviors: readonly Behavior[]): void;
  command(kind: "reset" | "zoom_in" | "zoom_out"): void;
  dispose(): void;
};

function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) {
      o.geometry.dispose();
      const m = o.material;
      (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose());
    }
  });
}

export function createEngineScene(
  container: HTMLElement,
  overlay: SVGSVGElement,
  spec: VisualizationSpec,
  initialBehaviors: readonly Behavior[],
  getPhase: () => number,
  onSelect: (id: string | null) => void,
  moduleImplKeys?: Record<string, string>,
): EngineController {
  const scene3d = spec.scene as Scene3D;
  let G = readGeometry(spec, initialBehaviors);

  // Resolve module implementations up front, so a spec without one fails
  // here rather than after the model loads (RE-13). Built-ins resolve through
  // the bundled registry; data-authored modules (not in it) carry a pre-resolved
  // bundled key — still only a trusted, allow-listed factory, never DB code.
  const moduleFactories: { instance: VisualizationSpec["modules"][number]; factory: Module3DFactory }[] = [];
  for (const m of spec.modules) {
    const key =
      getModule(m.module.id, m.module.version)?.implementation["3d"] ??
      moduleImplKeys?.[`${m.module.id}@${m.module.version}`];
    const factory = key ? MODULES_3D[key] : undefined;
    if (!factory) throw new Error(`No 3D implementation for ${m.module.id}@${m.module.version}`);
    if (factory !== "signals") moduleFactories.push({ instance: m, factory });
  }

  // ---------------------------------------------------------------- renderer
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x0b0b0b);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.style.display = "block";
  renderer.domElement.setAttribute("aria-hidden", "true");
  container.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(scene3d.camera.fov_deg, 1, 0.1, 100);
  const home = {
    position: new THREE.Vector3(...scene3d.camera.position),
    target: new THREE.Vector3(...scene3d.camera.target),
  };
  camera.position.copy(home.position);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(home.target);
  controls.enableDamping = true;
  controls.enableRotate = spec.interactions.camera.orbit;
  controls.enableZoom = spec.interactions.camera.zoom;
  controls.enablePan = spec.interactions.camera.pan;
  controls.minDistance = 3.5;
  controls.maxDistance = 18;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.update();

  scene.add(new THREE.HemisphereLight(0xf5f5f3, 0x1a1a18, 1.4));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(3, 6, 5);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xd4f53c, 0.25);
  rim.position.set(-4, 2, -3);
  scene.add(rim);

  // ------------------------------------------------------------------ floor
  const floorY = -1.05;
  const grid = new THREE.GridHelper(14, 28, C.grid, C.grid);
  grid.position.y = floorY;
  scene.add(grid);

  const root = new THREE.Group();
  scene.add(root);

  // --------------------------------------------------------------- engine
  let parts: EngineParts | null = null;
  let disposed = false;
  let envTexture: THREE.Texture | null = null;
  const legacyGas = new Map<string, THREE.Group>();
  const modules: { id: string; impl: Module3D }[] = [];

  /** Attaches gas, modules and picking to the built parts. */
  const attach = (built: EngineParts) => {
    parts = built;
    // Template 1.0: gas is described by objects that learning stages reveal.
    for (const o of spec.objects.filter((x) => x.type === "gas")) {
      const phase = (o.properties as { phase: GasPhase }).phase;
      const g = buildGasRegions(built.iface, [phase]).get(phase)!;
      root.add(g);
      legacyGas.set(o.id, g);
    }
    // Template 1.1+: each module's trusted 3D implementation.
    for (const { instance, factory } of moduleFactories) {
      const impl = factory({ instance, spec, ctx: built.iface });
      root.add(impl.object);
      modules.push({ id: instance.id, impl });
    }
    rebuildOutline();
  };

  /**
   * The model's metals need something to reflect: without an environment,
   * metallic surfaces render near-black under direct lights alone.
   */
  const useEnvironment = () => {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    envTexture = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    pmrem.dispose();
    scene.environment = envTexture;
    scene.environmentIntensity = 0.55;
  };

  // -------------------------------------------------------------- outline
  const outline = new THREE.Group();
  scene.add(outline);
  const outlineMat = new THREE.LineBasicMaterial({ color: C.signal });
  let selected: string | null = null;
  const rebuildOutline = () => {
    outline.children.forEach((c) => (c as THREE.LineSegments).geometry.dispose());
    outline.clear();
    const group = selected ? parts?.groups.get(selected) : undefined;
    if (!group) return;
    group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 35), outlineMat);
      edges.userData.follow = o;
      outline.add(edges);
    });
  };

  // ---------------------------------------------------------------- labels
  const svgNS = "http://www.w3.org/2000/svg";
  type LabelNode = { label: Label; line: SVGPolylineElement; dot: SVGCircleElement; text: SVGTextElement };
  const labelNodes: LabelNode[] = spec.labels.map((label) => {
    const line = document.createElementNS(svgNS, "polyline");
    line.setAttribute("fill", "none");
    line.setAttribute("stroke-width", "1");
    const dot = document.createElementNS(svgNS, "circle");
    dot.setAttribute("r", "2.5");
    const text = document.createElementNS(svgNS, "text");
    text.textContent = label.text.toUpperCase();
    text.setAttribute("dy", "0.35em");
    text.style.fontFamily = "var(--font-geist-mono), ui-monospace, monospace";
    text.style.letterSpacing = "0.72px";
    overlay.append(line, dot, text);
    return { label, line, dot, text };
  });

  const objectsById = new Map(spec.objects.map((o) => [o.id, o]));

  // ------------------------------------------------------------ interaction
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let down: { x: number; y: number } | null = null;
  const pick = (e: PointerEvent): string | null => {
    if (!parts) return null;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster
      .intersectObjects([...parts.groups.values()], true)
      .find((h) => h.object.visible && h.object.userData.objectId);
    return (hit?.object.userData.objectId as string | undefined) ?? null;
  };
  const onDown = (e: PointerEvent) => (down = { x: e.clientX, y: e.clientY });
  const onUp = (e: PointerEvent) => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5) onSelect(pick(e));
    down = null;
  };
  const onMove = (e: PointerEvent) => {
    if (e.buttons) return;
    renderer.domElement.style.cursor = pick(e) ? "pointer" : "grab";
  };
  renderer.domElement.addEventListener("pointerdown", onDown);
  renderer.domElement.addEventListener("pointerup", onUp);
  renderer.domElement.addEventListener("pointermove", onMove);

  // --------------------------------------------------------------- sizing
  let width = 0;
  let height = 0;
  const resize = () => {
    width = container.clientWidth;
    height = container.clientHeight;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = `${width}px`;
    renderer.domElement.style.height = `${height}px`;
    overlay.setAttribute("width", String(width));
    overlay.setAttribute("height", String(height));
    camera.aspect = width / Math.max(height, 1);
    // Keep the whole engine in view on narrow (portrait) canvases.
    camera.zoom = camera.aspect < 1 ? Math.max(camera.aspect * 1.15, 0.55) : 1;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  // ------------------------------------------------------------ animation
  let state: EngineState = { visible: new Map(), selectedId: null, labelsVisible: true };
  const v3 = new THREE.Vector3();
  let frame = 0;

  const render = () => {
    frame = requestAnimationFrame(render);
    controls.update();

    if (parts) {
      const signals = G.train.signalsAt(getPhase());
      const theta = signals.crank_angle_deg;
      root.scale.x = G.ccw ? -1 : 1;

      // Crank turns clockwise seen from the front: pin at (r sin θ, r cos θ).
      parts.crank.rotation.z = -deg(theta);
      parts.piston.position.y = signals.pin_height + parts.pistonOffset;
      parts.rod.position.set(G.r * Math.sin(deg(theta)), G.r * Math.cos(deg(theta)), parts.rodZ);
      parts.rod.rotation.z = signals.rod_angle_rad;
      parts.animate?.(theta);

      // Gas columns fill the space between the crown and the head.
      const crownY = signals.pin_height + G.pinToCrown;
      for (const [id, g] of legacyGas) {
        g.visible = state.visible.get(id) === true;
        if (g.visible) fitColumns(g, crownY, G.headInner);
      }
      for (const { id, impl } of modules) impl.update({ signals, crownY, visible: state.visible.get(id) !== false });
    }

    for (const child of outline.children) {
      const src = child.userData.follow as THREE.Object3D;
      src.updateWorldMatrix(true, false);
      child.matrixAutoUpdate = false;
      child.matrix.copy(src.matrixWorld);
    }

    renderer.render(scene, camera);
    updateLabels();
  };

  const updateLabels = () => {
    const placed: { node: LabelNode; x: number; y: number; ax: number; ay: number; left: boolean }[] = [];
    root.updateMatrixWorld();
    for (const node of labelNodes) {
      const target = objectsById.get(node.label.target);
      // Labels wait for the parts: there is nothing to point at before.
      const show = !!parts && state.labelsVisible && !!target && state.visible.get(target.id) !== false;
      for (const el of [node.line, node.dot, node.text]) el.style.display = show ? "" : "none";
      if (!show || !parts || !target) continue;
      v3.copy(parts.anchorPoint(node.label, target.type, v3)).applyMatrix4(root.matrixWorld).project(camera);
      const ax = (v3.x * 0.5 + 0.5) * width;
      const ay = (-v3.y * 0.5 + 0.5) * height;
      const left = node.label.side === "left" || (node.label.side === "auto" && ax < width / 2);
      placed.push({ node, x: 0, y: ay, ax, ay, left });
    }
    // Two columns of labels; spread vertically so they never overlap.
    const fontSize = width < 600 ? 10 : 12;
    const colLeft = Math.max(width * 0.2, 150);
    const colRight = Math.min(width * 0.83, width - 150);
    for (const side of [true, false]) {
      const col = placed.filter((p) => p.left === side).sort((a, b) => a.ay - b.ay);
      let lastY = -Infinity;
      for (const p of col) {
        p.y = Math.max(p.ay, lastY + fontSize * 1.9);
        lastY = p.y;
      }
    }
    for (const p of placed) {
      const isSelected = state.selectedId === p.node.label.target;
      const color = isSelected ? "var(--color-signal-base)" : "var(--color-on-depth-primary)";
      const x = p.left ? colLeft : colRight;
      const gap = 8;
      p.node.text.setAttribute("x", String(x));
      p.node.text.setAttribute("y", String(p.y));
      p.node.text.setAttribute("text-anchor", p.left ? "end" : "start");
      p.node.text.style.fontSize = `${fontSize}px`;
      p.node.text.setAttribute("fill", color);
      const sx = p.left ? x + gap : x - gap;
      p.node.line.setAttribute("points", `${sx},${p.y} ${p.ax},${p.ay}`);
      p.node.line.setAttribute("stroke", isSelected ? "var(--color-signal-base)" : "var(--color-on-depth-secondary)");
      p.node.dot.setAttribute("cx", String(p.ax));
      p.node.dot.setAttribute("cy", String(p.ay));
      p.node.dot.setAttribute("fill", color);
    }
  };

  // Build last: the procedural path attaches synchronously and needs the
  // outline, labels and picking above.
  if (modelFits(G)) {
    loadEngineModel()
      .then((model) => {
        if (disposed) return disposeTree(model);
        const built = buildModelEngine(spec, G, root, model);
        useEnvironment();
        attach(built);
      })
      .catch((err: unknown) => {
        if (disposed) return;
        console.warn("Engine model unavailable; using procedural parts.", err);
        attach(buildProceduralEngine(spec, G, root));
      });
  } else {
    attach(buildProceduralEngine(spec, G, root));
  }

  render();

  return {
    setState(next) {
      const selectionChanged = next.selectedId !== state.selectedId;
      state = next;
      if (selectionChanged) {
        selected = next.selectedId;
        rebuildOutline();
      }
    },
    setBehaviors(next) {
      G = readGeometry(spec, next);
    },
    command(kind) {
      if (kind === "reset") {
        camera.position.copy(home.position);
        controls.target.copy(home.target);
      } else {
        const dir = camera.position.clone().sub(controls.target);
        const f = kind === "zoom_in" ? 0.8 : 1.25;
        const len = THREE.MathUtils.clamp(dir.length() * f, controls.minDistance, controls.maxDistance);
        camera.position.copy(controls.target).add(dir.setLength(len));
      }
      controls.update();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      ro.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      renderer.domElement.removeEventListener("pointermove", onMove);
      disposeTree(scene);
      envTexture?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      overlay.replaceChildren();
    },
  };
}

let webgl: boolean | undefined;

/**
 * True when a WebGL context can be created (canvas state §13). Probed once
 * per page, and the probe's context is released at once: browsers cap live
 * contexts, and the renderer may mount many times.
 */
export function webglAvailable(): boolean {
  if (webgl !== undefined) return webgl;
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    webgl = !!gl;
  } catch {
    webgl = false;
  }
  return webgl;
}
