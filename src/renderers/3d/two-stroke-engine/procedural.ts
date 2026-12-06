/**
 * Procedural engine parts, generated from the specification's geometry. The
 * fallback whenever the authored model (model.ts) doesn't fit the spec, so
 * any valid crank, bore or port timing still renders exactly.
 *
 * Port windows sit exactly where the piston crown uncovers them at their
 * opening crank angles, so the animation and the port timing agree.
 */
import * as THREE from "three";
import type { VisualizationSpec } from "@/modules/visualization/specification/schema";
import type { EngineInterfaceContext } from "../viz-modules/types";
import { idOfType, tag, type EngineParts, type Geometry } from "./parts";

const C = {
  casting: 0x8f8c85,
  cut: 0xd8d4c8,
  inner: 0x5a5853,
  piston: 0x9a978f,
  pistonTop: 0xb5b2aa,
  rod: 0x6c6964,
  crank: 0x7a7771,
  crankCut: 0xa8b394,
  steel: 0xc9c6bd,
  ceramic: 0xeeebe3,
};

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

export function buildProceduralEngine(spec: VisualizationSpec, G: Geometry, root: THREE.Object3D): EngineParts {
  const idOf = idOfType(spec);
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

  const transferH = G.transferTop - G.crownBDC + 0.02;
  const transfer = new THREE.Group();
  const passage = new THREE.Mesh(new THREE.BoxGeometry(0.16, G.transferTop - 0.1, 0.3), M.dark);
  passage.position.set(-(R + wall + 0.1), (G.transferTop + 0.1) / 2, -0.05);
  const passageWall = new THREE.Mesh(new THREE.BoxGeometry(0.06, G.transferTop - 0.1, 0.36), M.casting);
  passageWall.position.set(-(R + wall + 0.21), (G.transferTop + 0.1) / 2, -0.05);
  const tWindow = new THREE.Mesh(new THREE.BoxGeometry(wall + 0.04, transferH, 0.28), M.dark);
  tWindow.position.set(-(R + wall / 2), G.transferTop - transferH / 2, -0.05);
  transfer.add(passage, passageWall, tWindow);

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

  // --------------------------------------------------- connecting rod + piston
  const rod = new THREE.Group();
  const shank = new THREE.Mesh(new THREE.BoxGeometry(0.11, G.l, 0.08), M.rod);
  shank.position.y = G.l / 2;
  const bigEnd = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.04, 10, 28), M.rod);
  const smallEnd = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.03, 10, 24), M.rod);
  smallEnd.position.y = G.l;
  rod.add(shank, bigEnd, smallEnd);

  // Origin at the crown.
  const piston = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.97, R * 0.97, G.pistonH, 48), M.piston);
  body.position.y = -G.pistonH / 2;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.9, R * 0.97, 0.04, 48), M.pistonTop);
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

  const groups = new Map<string, THREE.Object3D>([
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
  for (const [id, g] of groups) root.add(tag(g, id));

  // Gas volumes sit just in front of each passage's cut face, so they show
  // through the cut-away rather than hide inside the passage.
  const iface: EngineInterfaceContext = {
    chamber: { radius: R * 0.96, headY: G.headInner },
    crankcase: { radius: caseR, depth: caseDepth },
    exhaustDuct: { center: [R + wall + portDepth / 2, G.exhaustTop - exhaustH / 2, 0.04], size: [portDepth * 0.96, exhaustH * 0.8, 0.2] },
    transferPassage: { center: [-(R + wall + 0.1), (G.transferTop + 0.1) / 2, 0.0], size: [0.12, G.transferTop - 0.1, 0.21] },
    // The electrode gap sits on the axis, just below the head.
    sparkGap: [0, G.headInner - 0.05, 0],
  };

  // Points on moving parts go through the part's matrix (local to the root).
  const on = (o: THREE.Object3D, v: THREE.Vector3) => v.applyMatrix4(o.matrix);

  return {
    groups,
    crank,
    rod,
    piston,
    pistonOffset: G.pinToCrown,
    rodZ: 0.02,
    iface,
    anchorPoint(label, type, v) {
      switch (type) {
        case "spark_plug":
          return v.set(0, G.headInner + 0.5, 0);
        case "cylinder":
          return label.anchor === "chamber" ? v.set(0.25, G.headInner - 0.06, -0.2) : v.set(-(R + wall + 0.22), G.headInner - 0.35, 0);
        case "piston":
          return on(piston, v.set(-R * 0.97, -0.12, 0.05));
        case "exhaust_port":
          return v.set(R + wall + portDepth * 0.7, G.exhaustTop - exhaustH / 2, 0.13);
        case "transfer_port":
          return v.set(-(R + wall + 0.1), G.transferTop * 0.55, 0.1);
        case "connecting_rod":
          return on(rod, v.set(0, G.l * 0.45, 0.04));
        case "reed_valve":
          return v.set(-(caseR + 0.4), -0.3, 0.1);
        case "crankshaft":
          return label.anchor === "main_journal" ? v.set(0, 0, 0.88) : on(crank, v.set(0, -G.webR * 0.8, 0.24));
        case "crankcase":
          return v.set(-caseR, 0.1, 0);
        default:
          return v.set(0, 0, 0);
      }
    },
    animate(theta) {
      // Reed valve opens while the piston rises (crankcase pressure falls).
      const rising = theta > 180 ? Math.sin(((theta - 180) * Math.PI) / 180) : 0;
      flapPivot.rotation.z = -0.6 * Math.max(rising, 0);
    },
  };
}
