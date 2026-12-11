"use client";

import { useEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { BAND, COURT } from "./layout";

interface PilgrimSpot {
  x: number;
  z: number;
  h: number;
  yaw: number;
  lean: number;
  garment: number;
  skin: number;
  headwear: number;
}

/** Contoured standing robe silhouette (hem -> waist -> rounded shoulders -> neck). */
function robeProfile(): THREE.Vector2[] {
  return [
    new THREE.Vector2(0.052, 0.0),
    new THREE.Vector2(0.056, 0.04),
    new THREE.Vector2(0.048, 0.11),
    new THREE.Vector2(0.058, 0.175),
    new THREE.Vector2(0.052, 0.2),
    new THREE.Vector2(0.022, 0.215),
  ];
}

function buildPilgrims(): PilgrimSpot[] {
  let seed = 4242;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const out: PilgrimSpot[] = [];
  const rings = [
    { r: 1.55, count: 48 },
    { r: 1.92, count: 66 },
    { r: 2.34, count: 84 },
    { r: 2.8, count: 102 },
    { r: 3.3, count: 118 },
    { r: 3.85, count: 126 },
  ];

  const kaabaHalf = COURT.kaabaSize / 2 + 0.34;
  for (const ring of rings) {
    for (let i = 0; i < ring.count; i++) {
      const a = (i / ring.count) * Math.PI * 2 + (rnd() - 0.5) * 0.09;
      const rr = ring.r + (rnd() - 0.5) * 0.24;
      const x = Math.cos(a) * rr;
      const z = Math.sin(a) * rr;

      // Keep clear of the Kaaba, Hijr Ismail, Maqam Ibrahim, and the balcony cliff.
      if (Math.abs(x) < kaabaHalf && Math.abs(z) < kaabaHalf) continue;
      if (z < -COURT.kaabaSize * 0.3 && Math.hypot(x, z + COURT.kaabaSize * 0.52) < COURT.hijrR + 0.18) continue;
      if (Math.hypot(x - 0.45, z - COURT.maqamOffset) < 0.34) continue;
      if (BAND.kaaba.z + z > -1.98) continue;

      // Tangential counter-clockwise Tawaf heading with slight natural sway.
      const tangentYaw = Math.PI - a + (rnd() - 0.5) * 0.35;
      out.push({
        x,
        z,
        h: 0.22 + rnd() * 0.055,
        yaw: tangentYaw,
        lean: (rnd() - 0.5) * 0.08,
        garment: rnd(),
        skin: rnd(),
        headwear: rnd(),
      });
    }
  }
  return out;
}

const SKIN_TONES = ["#d8b392", "#c69872", "#a97a56", "#8a5e3e", "#6b472e", "#e4c5a8"];

/**
 * Static instanced tawaf crowd circling the Kaaba counter-clockwise.
 * Contoured robes, shoulder drapes, varied skin/garment tones, and contact shadows.
 */
export function Pilgrims() {
  const bodiesRef = useRef<THREE.InstancedMesh>(null);
  const drapesRef = useRef<THREE.InstancedMesh>(null);
  const headsRef = useRef<THREE.InstancedMesh>(null);
  const capsRef = useRef<THREE.InstancedMesh>(null);
  const shadowsRef = useRef<THREE.InstancedMesh>(null);
  const spots = useMemo(() => buildPilgrims(), []);
  const invalidate = useThree((s) => s.invalidate);

  const { robeGeo, drapeGeo, headGeo, capGeo, shadowGeo, clothMat, skinMat, shadowMat } = useMemo(() => {
    const robeGeo = new THREE.LatheGeometry(robeProfile(), 10);
    const drapeGeo = new THREE.CylinderGeometry(0.056, 0.06, 0.075, 10, 1, false);
    const headGeo = new THREE.SphereGeometry(0.03, 8, 8);
    const capGeo = new THREE.SphereGeometry(0.032, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const shadowGeo = new THREE.CircleGeometry(0.068, 8);
    shadowGeo.rotateX(-Math.PI / 2);

    return {
      robeGeo,
      drapeGeo,
      headGeo,
      capGeo,
      shadowGeo,
      clothMat: new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0.02 }),
      skinMat: new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0 }),
      shadowMat: new THREE.MeshBasicMaterial({
        color: "#1a140e",
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
    };
  }, []);

  useEffect(() => {
    const bodies = bodiesRef.current;
    const drapes = drapesRef.current;
    const heads = headsRef.current;
    const caps = capsRef.current;
    const shadows = shadowsRef.current;
    if (!bodies || !drapes || !heads || !caps || !shadows) return;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    spots.forEach((p, i) => {
      const s = p.h / 0.25;
      const isAbaya = p.garment >= 0.84;
      const isWarmLinen = p.garment >= 0.7 && p.garment < 0.84;

      dummy.position.set(p.x, 0.004, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(s, 1, s);
      dummy.updateMatrix();
      shadows.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, 0, p.z);
      dummy.rotation.set(p.lean, p.yaw, 0);
      dummy.scale.set(s * 0.92, s, s * 1.08);
      dummy.updateMatrix();
      bodies.setMatrixAt(i, dummy.matrix);

      if (isAbaya) color.set(p.garment > 0.92 ? "#1e1c1c" : "#2b2a30");
      else if (isWarmLinen) color.set("#e5dccb");
      else color.set(p.garment < 0.35 ? "#f8f5ef" : "#efeae0");
      bodies.setColorAt(i, color);

      dummy.position.set(p.x, 0.168 * s, p.z);
      dummy.rotation.set(p.lean + 0.06, p.yaw, 0.12);
      dummy.scale.set(s * 0.92, s, s * 1.08);
      dummy.updateMatrix();
      drapes.setMatrixAt(i, dummy.matrix);
      if (isAbaya) color.set("#252326");
      else color.set(p.garment < 0.5 ? "#fbf9f4" : "#ece6da");
      drapes.setColorAt(i, color);

      dummy.position.set(p.x, 0.238 * s, p.z);
      dummy.rotation.set(0, p.yaw, 0);
      dummy.scale.set(s, s * 1.08, s);
      dummy.updateMatrix();
      heads.setMatrixAt(i, dummy.matrix);
      color.set(SKIN_TONES[Math.floor(p.skin * SKIN_TONES.length) % SKIN_TONES.length]);
      heads.setColorAt(i, color);

      dummy.position.set(p.x, 0.244 * s, p.z);
      dummy.rotation.set(-0.15, p.yaw, 0);
      dummy.scale.set(s * (isAbaya ? 1.08 : 1.0), s * 1.06, s * (isAbaya ? 1.08 : 1.0));
      dummy.updateMatrix();
      caps.setMatrixAt(i, dummy.matrix);

      if (isAbaya) color.set(p.headwear < 0.5 ? "#1f1d1e" : "#f4f0e8");
      else if (p.headwear < 0.28) color.set("#f6f3ec");
      else if (p.headwear < 0.65) color.set("#2a221c");
      else color.set("#4a3d33");
      caps.setColorAt(i, color);
    });

    for (const mesh of [bodies, drapes, heads, caps, shadows]) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    invalidate();
  }, [spots, invalidate]);

  const band = BAND.kaaba;

  return (
    <group position={[0, band.y + 0.015, band.z]}>
      <instancedMesh ref={shadowsRef} args={[shadowGeo, shadowMat, spots.length]} frustumCulled={false} />
      <instancedMesh
        ref={bodiesRef}
        args={[robeGeo, clothMat, spots.length]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
      <instancedMesh ref={drapesRef} args={[drapeGeo, clothMat, spots.length]} frustumCulled={false} />
      <instancedMesh ref={headsRef} args={[headGeo, skinMat, spots.length]} frustumCulled={false} />
      <instancedMesh ref={capsRef} args={[capGeo, clothMat, spots.length]} frustumCulled={false} />
    </group>
  );
}
