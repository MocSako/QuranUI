"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { BAND, TAWAF_RADIUS } from "./layout";

/**
 * Soft static ihram ring behind the Kaaba.
 * No animation / invalidate loop — continuous redraw was glitching the
 * demand-frameloop canvas (camera springs, shadows, whole scene).
 */
function tawafTexture(): THREE.CanvasTexture {
  const W = 512;
  const H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");

  ctx.clearRect(0, 0, W, H);
  const cx = W / 2;
  const cy = H / 2;
  const rings = [
    { r: 0.34, n: 48, s: 1.45 },
    { r: 0.4, n: 62, s: 1.3 },
    { r: 0.45, n: 70, s: 1.15 },
  ];
  let seed = 4242;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (const ring of rings) {
    for (let i = 0; i < ring.n; i++) {
      const a = (i / ring.n) * Math.PI * 2 + rnd() * 0.04;
      const rr = ring.r * W * 0.5 * (0.97 + rnd() * 0.05);
      const x = cx + Math.cos(a) * rr;
      const y = cy + Math.sin(a) * rr;
      const white = rnd() < 0.9;
      ctx.fillStyle = white
        ? `rgba(250,246,238,${0.35 + rnd() * 0.3})`
        : `rgba(190,170,140,${0.2 + rnd() * 0.2})`;
      ctx.beginPath();
      ctx.arc(x, y, ring.s * (0.6 + rnd() * 0.45), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  return t;
}

export function Pilgrims() {
  const map = useMemo(() => tawafTexture(), []);
  const band = BAND.kaaba;

  return (
    <group position={[0, band.y + 0.03, band.z - 0.7]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} frustumCulled={false} renderOrder={-5}>
        <circleGeometry args={[TAWAF_RADIUS, 48]} />
        <meshBasicMaterial
          map={map}
          transparent
          depthWrite={false}
          depthTest
          opacity={0.5}
          color="#ffffff"
          toneMapped={false}
          fog={false}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>
    </group>
  );
}
