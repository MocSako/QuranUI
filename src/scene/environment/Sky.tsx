"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { COURT_Y } from "./layout";

/** Simple golden-hour backdrop — no shader, no continuous updates. */
export function Sky() {
  const material = useMemo(() => {
    const W = 8;
    const H = 128;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");
    if (!ctx) throw new Error("2D canvas unavailable");
    const g = ctx.createLinearGradient(0, H, 0, 0);
    g.addColorStop(0, "#e8a868");
    g.addColorStop(0.4, "#f0c9a0");
    g.addColorStop(0.75, "#c8d4e0");
    g.addColorStop(1, "#9bb8d0");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.NoColorSpace;
    map.minFilter = THREE.LinearFilter;
    map.magFilter = THREE.LinearFilter;
    return new THREE.MeshBasicMaterial({
      map,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    });
  }, []);

  return (
    <mesh position={[0, COURT_Y + 4.2, -13.2]} material={material} frustumCulled={false} renderOrder={-90}>
      <planeGeometry args={[48, 14]} />
    </mesh>
  );
}
