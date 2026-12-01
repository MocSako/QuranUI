"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { ARCADE, BAND } from "./layout";

/**
 * Two-tier riwaq as simple boxes — light geometry, clear Z separation so
 * openings never fight the back wall when the canvas invalidates.
 */
export function Arcade() {
  const { stone, shade, lintel, dome } = useMemo(
    () => ({
      stone: new THREE.MeshLambertMaterial({ color: "#e8dfd0" }),
      shade: new THREE.MeshLambertMaterial({ color: "#2a241c" }),
      lintel: new THREE.MeshLambertMaterial({ color: "#d4caba" }),
      dome: new THREE.MeshLambertMaterial({ color: "#ddd2c0" }),
    }),
    [],
  );

  const band = BAND.arcade;
  const count = ARCADE.bays;
  const bayW = ARCADE.bay;
  const storeyH = ARCADE.storeyH;
  const x0 = -((count - 1) / 2) * bayW;
  const width = count * bayW + 0.4;
  const pillars = Array.from({ length: count }, (_, i) => x0 + i * bayW);
  const openings = pillars.slice(0, -1);

  return (
    <group position={[0, band.y, band.z]} scale={[band.scale, band.scale, band.scale]}>
      {/* Back wall pushed clearly behind pillars. */}
      <mesh position={[0, storeyH, -0.55]} material={lintel}>
        <boxGeometry args={[width + 1, storeyH * 2 + 0.5, 0.2]} />
      </mesh>

      {[0, 1].map((storey) => (
        <group key={storey} position={[0, storey * storeyH, 0]}>
          {pillars.map((x) => (
            <mesh key={`p-${x}`} position={[x, storeyH / 2, 0]} material={stone}>
              <boxGeometry args={[0.32, storeyH, 0.4]} />
            </mesh>
          ))}
          {openings.map((x) => (
            <mesh key={`o-${x}`} position={[x + bayW / 2, storeyH * 0.42, -0.18]} material={shade}>
              <boxGeometry args={[bayW - 0.42, storeyH * 0.78, 0.12]} />
            </mesh>
          ))}
        </group>
      ))}

      {[storeyH, storeyH * 2].map((y) => (
        <mesh key={y} position={[0, y, 0.02]} material={lintel}>
          <boxGeometry args={[width, 0.28, 0.48]} />
        </mesh>
      ))}

      {pillars.map((x) => (
        <mesh key={`d-${x}`} position={[x, storeyH * 2 + 0.18, -0.05]} material={dome}>
          <sphereGeometry args={[ARCADE.domeR * 0.8, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      ))}
    </group>
  );
}
