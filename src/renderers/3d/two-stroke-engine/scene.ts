/**
 * Procedural two-stroke engine for the 3D renderer (template
 * two-stroke-engine). Imperative Three.js; driven by the trusted rotation and
 * slider_crank behaviours only.
 *
 * Coordinates: y up, crank axis along z through the origin, viewer at +z.
 * The cylinder, head and crankcase are cut away (front half removed) so the
 * piston, rod and crank are visible. Port windows sit exactly where the piston
 * crown uncovers them at their opening crank angles, so the animation and the
 * port timing agree.
 */
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { crankAngleAt, crownHeight, deg, pinHeight, rodAngle } from "@/modules/visualization/behaviours/slider-crank";
import type { Behavior, Label, Scene3D, VisualizationSpec } from "@/modules/visualization/specification/schema";

const C = {
  casting: 0x8f8c85,
  castingDark: 0x6f6c66,
  cut: 0xd8d4c8,
  inner: 0x5a5853,
  piston: 0x9a978f,
  pistonTop: 0xb5b2aa,
  rod: 0x6c6964,
  crank: 0x7a7771,
  crankCut: 0xa8b394,
  steel: 0xc9c6bd,
  ceramic: 0xeeebe3,
  signal: 0xd4f53c,
  intake: 0xa3ae8a,
  combustion: 0x6e8a1a,
  combustionCore: 0xa3be2a,
  exhaust: 0x5c5a55,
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

type Geometry = {
  r: number;
  l: number;
  pinToCrown: number;
  pistonH: number;
  bore: number;
  headInner: number;
  barrelBottom: number;
  exhaustTop: number;
  transferTop: number;
  crownBDC: number;
  webR: number;
  fins: number;
  ccw: boolean;
  startAngle: number;
  revolutions: number;
};

function readGeometry(spec: VisualizationSpec, behaviors: readonly Behavior[]): Geometry {
  const prop = (type: string) => spec.objects.find((o) => o.type === type)?.properties ?? {};
  const sc = behaviors.find((b) => b.type === "slider_crank");
  const rot = behaviors.find((b) => b.type === "rotation");
  if (sc?.type !== "slider_crank" || rot?.type !== "rotation") throw new Error("Engine behaviours missing");
  const { crank_radius: r, rod_length: l } = sc.params;
  const piston = prop("piston") as { height: number; pin_to_crown: number };
  const cyl = prop("cylinder") as { bore: number; fins: number };
  const exhaust = prop("exhaust_port") as { opens_deg?: number };
  const transfer = prop("transfer_port") as { opens_deg?: number };
  const crank = prop("crankshaft") as { web_radius: number };
  const crownTDC = crownHeight(0, r, l, piston.pin_to_crown);
  return {
    r,
    l,
    pinToCrown: piston.pin_to_crown,
    pistonH: piston.height,
    bore: cyl.bore,
    headInner: crownTDC + 0.1,
    barrelBottom: 0.7,
    exhaustTop: crownHeight(exhaust.opens_deg ?? 100, r, l, piston.pin_to_crown),
    transferTop: crownHeight(transfer.opens_deg ?? 120, r, l, piston.pin_to_crown),
    crownBDC: crownHeight(180, r, l, piston.pin_to_crown),
    webR: crank.web_radius,
    fins: cyl.fins,
    ccw: rot.params.direction === "ccw",
    startAngle: rot.params.start_angle_deg,
    revolutions: rot.params.revolutions_per_cycle,
  };
}

const mat = (color: number, opts: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.08, ...opts });

/** Back half of a thick tube (axis y), with cream faces where it was cut. */
function halfTube(inner: number, outer: number, y0: number, y1: number, outerMat: THREE.Material, innerMat: THREE.Material, cutMat: THREE.Material) {
  const g = new THREE.Group();
  const h = y1 - y0;
  const seg = 48;
  const outerMesh = new THREE.Mesh(new THREE.CylinderGeometry(outer, outer, h, seg, 1, true, Math.PI / 2, Math.PI), outerMat);
  // Clone before flipping the side: materials are shared across parts.
  const backMat = innerMat.clone();
  backMat.side = THREE.BackSide;
  const innerMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(inner, inner, h, seg, 1, true, Math.PI / 2, Math.PI),
    backMat,
  );
  outerMesh.position.y = innerMesh.position.y = y0 + h / 2;
  g.add(outerMesh, innerMesh);
  // Cut faces at z = 0 on both sides, and the half rings top and bottom.
  for (const sx of [-1, 1]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(outer - inner, h), cutMat);
    face.position.set((sx * (inner + outer)) / 2, y0 + h / 2, 0.001);
    g.add(face);
  }
  for (const y of [y0, y1]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(inner, outer, seg, 1, Math.PI, Math.PI), cutMat);
    ring.rotation.x = y === y1 ? -Math.PI / 2 : Math.PI / 2;
    ring.position.y = y;
    g.add(ring);
  }
  return g;
}

function tag(object: THREE.Object3D, id: string) {
  object.traverse((o) => {
    o.userData.objectId = id;
  });
  object.userData.objectId = id;
  return object;
}

export function createEngineScene(
  container: HTMLElement,
  overlay: SVGSVGElement,
  spec: VisualizationSpec,
  initialBehaviors: readonly Behavior[],
  getPhase: () => number,
  onSelect: (id: string | null) => void,
): EngineController {
  const scene3d = spec.scene as Scene3D;
  let behaviors = initialBehaviors;
  let G = readGeometry(spec, behaviors);
  const idOf = (type: string) => spec.objects.find((o) => o.type === type)?.id ?? type;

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

  // ------------------------------------------------------------- materials
  const M = {
    casting: mat(C.casting),
    inner: mat(C.inner),
    cut: mat(C.cut, { roughness: 0.9 }),
    piston: mat(C.piston, { metalness: 0.25, roughness: 0.55 }),
    pistonTop: mat(C.pistonTop, { metalness: 0.2, roughness: 0.5 }),
    dark: mat(0x2a2927),
    rod: mat(C.rod, { metalness: 0.3, roughness: 0.5 }),
    crank: mat(C.crank, { metalness: 0.25, roughness: 0.6 }),
    crankCut: mat(C.crankCut, { roughness: 0.9 }),
    steel: mat(C.steel, { metalness: 0.5, roughness: 0.4 }),
    ceramic: mat(C.ceramic, { roughness: 0.6 }),
  };

  const R = G.bore / 2;
  const wall = 0.1;

  // ------------------------------------------------------- cylinder + head
  const cylinder = new THREE.Group();
  cylinder.add(halfTube(R, R + wall, G.barrelBottom, G.headInner, M.casting, M.inner, M.cut));
  // Cooling fins on the upper barrel.
  const finTop = G.headInner;
  for (let i = 0; i < G.fins; i++) {
    const y = finTop - 0.08 - i * 0.085;
    if (y < G.exhaustTop + 0.06) break;
    cylinder.add(halfTube(R + wall, R + wall + 0.13, y - 0.018, y + 0.018, M.casting, M.casting, M.cut));
  }
  // Head: back half of a disc with a cut face.
  const head = new THREE.Mesh(new THREE.CylinderGeometry(R + wall + 0.08, R + wall + 0.08, 0.16, 48, 1, false, Math.PI / 2, Math.PI), M.casting);
  head.position.y = G.headInner + 0.08;
  const headCut = new THREE.Mesh(new THREE.PlaneGeometry(2 * (R + wall + 0.08), 0.16), M.cut);
  headCut.position.set(0, G.headInner + 0.08, 0.001);
  cylinder.add(head, headCut);
  root.add(tag(cylinder, idOf("cylinder")));

  // ------------------------------------------------------------ spark plug
  const plug = new THREE.Group();
  const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.09, 6), M.steel);
  hex.position.y = G.headInner + 0.21;
  const insulator = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.26, 20), M.ceramic);
  insulator.position.y = G.headInner + 0.385;
  const terminal = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 12), M.steel);
  terminal.position.y = G.headInner + 0.555;
  const electrode = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.12, 8), M.steel);
  electrode.position.y = G.headInner + 0.02;
  plug.add(hex, insulator, terminal, electrode);
  root.add(tag(plug, idOf("spark_plug")));

  // ----------------------------------------------------------------- ports
  const portDepth = 0.6;
  const exhaustH = G.exhaustTop - G.crownBDC + 0.02;
  const exhaust = new THREE.Group();
  const duct = new THREE.Mesh(new THREE.BoxGeometry(portDepth, exhaustH + 0.12, 0.34), M.casting);
  duct.position.set(R + wall + portDepth / 2, G.exhaustTop - exhaustH / 2, -0.04);
  const ductCut = new THREE.Mesh(new THREE.PlaneGeometry(portDepth, exhaustH), M.dark);
  ductCut.position.set(R + wall + portDepth / 2, G.exhaustTop - exhaustH / 2, 0.135);
  const flange = new THREE.Mesh(new THREE.BoxGeometry(0.05, exhaustH + 0.34, 0.5), M.casting);
  flange.position.set(R + wall + portDepth, G.exhaustTop - exhaustH / 2, -0.04);
  const exhaustWindow = new THREE.Mesh(new THREE.BoxGeometry(wall + 0.04, exhaustH, 0.3), M.dark);
  exhaustWindow.position.set(R + wall / 2, G.exhaustTop - exhaustH / 2, -0.04);
  exhaust.add(duct, ductCut, flange, exhaustWindow);
  root.add(tag(exhaust, idOf("exhaust_port")));

  const transferH = G.transferTop - G.crownBDC + 0.02;
  const transfer = new THREE.Group();
  const passage = new THREE.Mesh(new THREE.BoxGeometry(0.16, G.transferTop - 0.1, 0.3), M.dark);
  passage.position.set(-(R + wall + 0.1), (G.transferTop + 0.1) / 2, -0.05);
  const passageWall = new THREE.Mesh(new THREE.BoxGeometry(0.06, G.transferTop - 0.1, 0.36), M.casting);
  passageWall.position.set(-(R + wall + 0.21), (G.transferTop + 0.1) / 2, -0.05);
  const tWindow = new THREE.Mesh(new THREE.BoxGeometry(wall + 0.04, transferH, 0.28), M.dark);
  tWindow.position.set(-(R + wall / 2), G.transferTop - transferH / 2, -0.05);
  transfer.add(passage, passageWall, tWindow);
  root.add(tag(transfer, idOf("transfer_port")));

  // ------------------------------------------------------------- crankcase
  const caseR = 0.92;
  const caseDepth = 0.46;
  const crankcase = new THREE.Group();
  const shellOuter = new THREE.Mesh(new THREE.CylinderGeometry(caseR + 0.08, caseR + 0.08, caseDepth, 48, 1, true), M.casting);
  const shellInner = new THREE.Mesh(new THREE.CylinderGeometry(caseR, caseR, caseDepth, 48, 1, true), M.inner.clone());
  (shellInner.material as THREE.Material).side = THREE.BackSide;
  for (const m of [shellOuter, shellInner]) {
    m.rotation.x = Math.PI / 2;
    m.position.z = -caseDepth / 2;
  }
  const backPlate = new THREE.Mesh(new THREE.CircleGeometry(caseR + 0.08, 48), M.inner);
  backPlate.position.z = -caseDepth;
  const caseCut = new THREE.Mesh(new THREE.RingGeometry(caseR, caseR + 0.08, 48), M.cut);
  caseCut.position.z = 0.001;
  crankcase.add(shellOuter, shellInner, backPlate, caseCut);
  root.add(tag(crankcase, idOf("crankcase")));

  // ------------------------------------------------------ intake + reed valve
  const reed = new THREE.Group();
  const intake = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.26, 0.3), M.casting);
  intake.position.set(-(caseR + 0.35), -0.35, -0.05);
  intake.rotation.z = 0.35;
  const intakeCut = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.18), M.dark);
  intakeCut.position.set(-(caseR + 0.35), -0.35, 0.106);
  intakeCut.rotation.z = 0.35;
  const intakeFlange = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.42), M.casting);
  intakeFlange.position.set(-(caseR + 0.64), -0.46, -0.05);
  intakeFlange.rotation.z = 0.35;
  const flapPivot = new THREE.Group();
  flapPivot.position.set(-(caseR - 0.02), -0.27, 0);
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.26), M.steel);
  flap.position.y = -0.11;
  flapPivot.add(flap);
  reed.add(intake, intakeCut, intakeFlange, flapPivot);
  root.add(tag(reed, idOf("reed_valve")));

  // ----------------------------------------------------------- crankshaft
  const crank = new THREE.Group();
  const webGeo = new THREE.CylinderGeometry(G.webR, G.webR, 0.1, 48);
  for (const z of [-0.17, 0.17]) {
    const web = new THREE.Mesh(webGeo, M.crank);
    web.rotation.x = Math.PI / 2;
    web.position.z = z;
    const counterweight = new THREE.Mesh(
      new THREE.CylinderGeometry(G.webR * 1.08, G.webR * 1.08, 0.12, 32, 1, false, Math.PI / 2, Math.PI),
      M.crankCut,
    );
    counterweight.rotation.x = Math.PI / 2;
    counterweight.rotation.y = Math.PI / 2;
    counterweight.position.z = z;
    crank.add(web, counterweight);
  }
  const crankPin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.34, 20), M.steel);
  crankPin.rotation.x = Math.PI / 2;
  crankPin.position.y = G.r;
  const journal = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.4, 24), M.steel);
  journal.rotation.x = Math.PI / 2;
  journal.position.z = 0.2;
  crank.add(crankPin, journal);
  root.add(tag(crank, idOf("crankshaft")));

  // --------------------------------------------------- connecting rod + piston
  const rod = new THREE.Group();
  const shank = new THREE.Mesh(new THREE.BoxGeometry(0.11, G.l, 0.08), M.rod);
  shank.position.y = G.l / 2;
  const bigEnd = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.04, 10, 28), M.rod);
  const smallEnd = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.03, 10, 24), M.rod);
  smallEnd.position.y = G.l;
  rod.add(shank, bigEnd, smallEnd);
  root.add(tag(rod, idOf("connecting_rod")));

  const piston = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.97, R * 0.97, G.pistonH, 48), M.piston);
  body.position.y = -G.pistonH / 2;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.9, R * 0.97, 0.04, 48), M.pistonTop);
  crown.position.y = 0.0;
  piston.add(body, crown);
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 0.972, 0.008, 6, 48), M.dark);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.07 - i * 0.055;
    piston.add(ring);
  }
  const pinHole = new THREE.Mesh(new THREE.CircleGeometry(0.075, 24), M.dark);
  pinHole.position.set(0, -G.pinToCrown, R * 0.975);
  const pinBoss = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.015, 8, 24), M.pistonTop);
  pinBoss.position.copy(pinHole.position);
  piston.add(pinHole, pinBoss);
  root.add(tag(piston, idOf("piston")));

  // ------------------------------------------------------------------- gas
  const gasMat = (color: number, emissive = 0) =>
    new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: emissive ? 0.6 : 0, transparent: true, opacity: 0.78, roughness: 1, depthWrite: false });
  const gas = new Map<string, THREE.Object3D>();
  const above = (color: number, emissive = 0) => {
    // Unit-height half column above the piston; scaled every frame.
    const m = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.96, R * 0.96, 1, 40, 1, false, Math.PI / 2, Math.PI), gasMat(color, emissive));
    return m;
  };
  for (const o of spec.objects.filter((x) => x.type === "gas")) {
    const phase = (o.properties as { phase: string }).phase;
    let g: THREE.Object3D;
    if (phase === "intake") {
      const m = new THREE.Mesh(new THREE.CircleGeometry(caseR - 0.02, 48), gasMat(C.intake));
      m.position.z = -caseDepth + 0.01;
      g = m;
    } else if (phase === "combustion") {
      g = above(C.combustion, C.combustionCore);
    } else if (phase === "exhaust") {
      const grp = new THREE.Group();
      grp.add(above(C.exhaust));
      const plume = new THREE.Mesh(new THREE.BoxGeometry(portDepth, exhaustH * 0.8, 0.2), gasMat(C.exhaust));
      plume.position.set(R + wall + portDepth / 2, G.exhaustTop - exhaustH / 2, -0.04);
      plume.userData.fixed = true;
      grp.add(plume);
      g = grp;
    } else if (phase === "transfer") {
      const grp = new THREE.Group();
      grp.add(above(C.intake));
      const flow = new THREE.Mesh(new THREE.BoxGeometry(0.12, G.transferTop - 0.1, 0.22), gasMat(C.intake));
      flow.position.set(-(R + wall + 0.1), (G.transferTop + 0.1) / 2, -0.05);
      flow.userData.fixed = true;
      grp.add(flow);
      g = grp;
    } else {
      g = above(C.intake);
    }
    g.visible = false;
    root.add(g);
    gas.set(o.id, g);
  }

  // -------------------------------------------------------------- outline
  const outline = new THREE.Group();
  scene.add(outline);
  const outlineMat = new THREE.LineBasicMaterial({ color: C.signal });
  const partGroups = new Map<string, THREE.Object3D>([
    [idOf("cylinder"), cylinder],
    [idOf("spark_plug"), plug],
    [idOf("exhaust_port"), exhaust],
    [idOf("transfer_port"), transfer],
    [idOf("crankcase"), crankcase],
    [idOf("reed_valve"), reed],
    [idOf("crankshaft"), crank],
    [idOf("connecting_rod"), rod],
    [idOf("piston"), piston],
  ]);
  let selected: string | null = null;
  const rebuildOutline = () => {
    outline.clear();
    const group = selected ? partGroups.get(selected) : undefined;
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

  const anchorPoint = (label: Label): THREE.Vector3 => {
    const target = spec.objects.find((o) => o.id === label.target);
    const v = new THREE.Vector3();
    switch (target?.type) {
      case "spark_plug":
        return v.set(0, G.headInner + 0.5, 0);
      case "cylinder":
        return label.anchor === "chamber" ? v.set(0.25, G.headInner - 0.06, -0.2) : v.set(-(R + wall + 0.22), G.headInner - 0.35, 0);
      case "piston":
        return piston.localToWorld(v.set(-R * 0.97, -0.12, 0.05));
      case "exhaust_port":
        return v.set(R + wall + portDepth * 0.7, G.exhaustTop - exhaustH / 2, 0.13);
      case "transfer_port":
        return v.set(-(R + wall + 0.1), G.transferTop * 0.55, 0.1);
      case "connecting_rod":
        return rod.localToWorld(v.set(0, G.l * 0.45, 0.04));
      case "reed_valve":
        return v.set(-(caseR + 0.4), -0.3, 0.1);
      case "crankshaft":
        return label.anchor === "main_journal"
          ? v.set(0, 0, 0.88)
          : crank.localToWorld(v.set(0, -G.webR * 0.8, 0.24));
      case "crankcase":
        return v.set(-caseR, 0.1, 0);
      default:
        return v.set(0, 0, 0);
    }
  };

  // ------------------------------------------------------------ interaction
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const pickables: THREE.Object3D[] = [...partGroups.values()];
  let down: { x: number; y: number } | null = null;
  const pick = (e: PointerEvent): string | null => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(pickables, true).find((h) => h.object.userData.objectId);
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

    const phase = getPhase();
    const theta = crankAngleAt(phase, { revolutionsPerCycle: G.revolutions, startAngleDeg: G.startAngle });
    root.scale.x = G.ccw ? -1 : 1;

    // Crank turns clockwise seen from the front: pin at (r sin θ, r cos θ).
    crank.rotation.z = -deg(theta);
    const pinY = pinHeight(theta, G.r, G.l);
    piston.position.y = pinY + G.pinToCrown;
    const phi = rodAngle(theta, G.r, G.l);
    rod.position.set(G.r * Math.sin(deg(theta)), G.r * Math.cos(deg(theta)), 0.02);
    rod.rotation.z = phi;

    // Reed valve opens while the piston rises (crankcase pressure falls).
    const rising = theta > 180 ? Math.sin(deg(theta - 180)) : 0;
    flapPivot.rotation.z = -0.6 * Math.max(rising, 0);

    // Gas columns fill the space between the crown and the head.
    const crownY = piston.position.y;
    for (const [id, g] of gas) {
      g.visible = state.visible.get(id) === true;
      if (!g.visible) continue;
      g.traverse((o) => {
        if (!(o instanceof THREE.Mesh) || o.userData.fixed || o.geometry.type !== "CylinderGeometry") return;
        const h = Math.max(G.headInner - crownY, 0.01);
        o.scale.y = h;
        o.position.y = crownY + h / 2;
      });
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
    for (const node of labelNodes) {
      const target = spec.objects.find((o) => o.id === node.label.target);
      const show = state.labelsVisible && !!target && state.visible.get(target.id) !== false;
      for (const el of [node.line, node.dot, node.text]) el.style.display = show ? "" : "none";
      if (!show) continue;
      root.updateMatrixWorld();
      v3.copy(anchorPoint(node.label)).applyMatrix4(root.matrixWorld).project(camera);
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
      const selected = state.selectedId === p.node.label.target;
      const color = selected ? "var(--color-signal-base)" : "var(--color-on-depth-primary)";
      const x = p.left ? colLeft : colRight;
      const gap = 8;
      p.node.text.setAttribute("x", String(x));
      p.node.text.setAttribute("y", String(p.y));
      p.node.text.setAttribute("text-anchor", p.left ? "end" : "start");
      p.node.text.style.fontSize = `${fontSize}px`;
      p.node.text.setAttribute("fill", color);
      const sx = p.left ? x + gap : x - gap;
      p.node.line.setAttribute("points", `${sx},${p.y} ${p.ax},${p.ay}`);
      p.node.line.setAttribute("stroke", selected ? "var(--color-signal-base)" : "var(--color-on-depth-secondary)");
      p.node.dot.setAttribute("cx", String(p.ax));
      p.node.dot.setAttribute("cy", String(p.ay));
      p.node.dot.setAttribute("fill", color);
    }
  };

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
      behaviors = next;
      G = readGeometry(spec, behaviors);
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
      cancelAnimationFrame(frame);
      ro.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      renderer.domElement.removeEventListener("pointermove", onMove);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) {
          o.geometry.dispose();
          const m = o.material;
          (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose());
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
      overlay.replaceChildren();
    },
  };
}

/** True when a WebGL context can be created (canvas state §13). */
export function webglAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
}
