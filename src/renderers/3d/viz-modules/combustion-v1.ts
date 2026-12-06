/**
 * Trusted 3D implementation of combustion@1 (illustrative). An animated spark
 * at the plug gap and a short flame flash, both driven by the module's
 * deterministic `sparkIntensity` timing around top dead centre. The spark gap
 * position comes from the engine.combustion_chamber interface context.
 */
import * as THREE from "three";
import { sparkIntensity } from "@/modules/viz-modules/combustion/v1/logic";
import { CombustionConfig } from "@/modules/viz-modules/combustion/v1/manifest";
import type { Module3DFactory } from "./types";

const SPARK_SEGMENTS = 6;
const SPARK_REACH = 0.13;

export const createCombustion3D: Module3DFactory = ({ instance, ctx }) => {
  const config = CombustionConfig.parse(instance.config);
  const root = new THREE.Group();
  root.position.set(...ctx.sparkGap);

  // Bright core at the gap.
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xffe39a, emissiveIntensity: 1.5, transparent: true, depthWrite: false }),
  );

  // Soft flame glow that lingers through the burn.
  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 20, 20),
    new THREE.MeshStandardMaterial({ color: 0xff8a3c, emissive: 0xff6a1a, emissiveIntensity: 0.9, transparent: true, opacity: 0.0, depthWrite: false }),
  );

  // Jagged spark arcs, their endpoints rewritten each frame for a crackle.
  const positions = new Float32Array(SPARK_SEGMENTS * 2 * 3);
  const arcGeo = new THREE.BufferGeometry();
  arcGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const arcs = new THREE.LineSegments(
    arcGeo,
    new THREE.LineBasicMaterial({ color: 0xdff0ff, transparent: true, opacity: 0, depthWrite: false }),
  );

  // A point light so the flash lights nearby metal, not just itself.
  const light = new THREE.PointLight(0xffd27a, 0, 1.6, 2);

  root.add(core, flame, arcs, light);

  return {
    object: root,
    update({ signals, visible }) {
      const i = visible ? sparkIntensity(signals.crank_angle_deg, config) : 0;
      root.visible = i > 0.02;
      if (!root.visible) return;

      // Flame glow fades across the whole window.
      (flame.material as THREE.MeshStandardMaterial).opacity = 0.5 * i;
      flame.scale.setScalar(0.8 + 0.6 * i);
      light.intensity = 2.2 * i;

      // The spark itself is the first, brightest part of the window.
      const spark = Math.max(0, (i - 0.55) / 0.45);
      const coreMat = core.material as THREE.MeshStandardMaterial;
      coreMat.opacity = 0.4 + 0.6 * spark;
      coreMat.emissiveIntensity = 1 + 2.5 * spark;
      core.scale.setScalar(0.6 + 0.8 * spark);

      const arcMat = arcs.material as THREE.LineBasicMaterial;
      arcMat.opacity = spark;
      if (spark > 0.01) {
        for (let s = 0; s < SPARK_SEGMENTS; s++) {
          const o = s * 6;
          // From just under the electrode to a jittered point around the gap.
          positions[o] = (Math.random() - 0.5) * 0.02;
          positions[o + 1] = 0.02;
          positions[o + 2] = (Math.random() - 0.5) * 0.02;
          positions[o + 3] = (Math.random() - 0.5) * SPARK_REACH;
          positions[o + 4] = -SPARK_REACH * (0.3 + Math.random() * 0.7);
          positions[o + 5] = (Math.random() - 0.5) * SPARK_REACH;
        }
        arcGeo.attributes.position.needsUpdate = true;
      }
    },
  };
};
