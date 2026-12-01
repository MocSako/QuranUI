"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { BAND, MINARETS } from "./layout";

/** Slim minarets from the sunken court — Lambert, no continuous redraw. */
export function Minarets() {
  const { stone, shade, accent } = useMemo(
    () => ({
      stone: new THREE.MeshLambertMaterial({ color: "#ebe3d4" }),
      shade: new THREE.MeshLambertMaterial({ color: "#cfc4b0" }),
      accent: new THREE.MeshLambertMaterial({ color: "#5a8a6a" }),
    }),
    [],
  );

  const band = BAND.minarets;

  return (
    <group position={[0, band.y, band.z]} scale={[band.scale, band.scale, band.scale]}>
      {MINARETS.map((m, i) => {
        const h = m.h;
        return (
          <group key={i} position={[m.x, 0, m.z]}>
            <mesh position={[0, h * 0.4, 0]} material={stone}>
              <cylinderGeometry args={[0.15, 0.2, h * 0.8, 10]} />
            </mesh>
            <mesh position={[0, h * 0.55, 0]} material={shade}>
              <cylinderGeometry args={[0.24, 0.24, 0.1, 10]} />
            </mesh>
            <mesh position={[0, h * 0.88, 0]} material={accent}>
              <cylinderGeometry args={[0.08, 0.12, h * 0.06, 8]} />
            </mesh>
            <mesh position={[0, h * 0.96, 0]} material={stone}>
              <coneGeometry args={[0.06, h * 0.08, 8]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
