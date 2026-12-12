"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { minaretProfile } from "./archShape";
import { BAND, MINARETS } from "./layout";

/** Minarets from the sunken court — lathed shafts with a soft green accent band. */
export function Minarets() {
  const { stone, accent, geos } = useMemo(() => {
    const stone = new THREE.MeshLambertMaterial({ color: "#ebe3d4" });
    const accent = new THREE.MeshLambertMaterial({
      color: "#5a8a6a",
      emissive: "#2a4030",
      emissiveIntensity: 0.2,
    });
    const geos = MINARETS.map((m) => {
      const g = new THREE.LatheGeometry(minaretProfile(m.h), 20);
      g.computeVertexNormals();
      return g;
    });
    return { stone, accent, geos };
  }, []);

  const band = BAND.minarets;

  return (
    <group position={[0, band.y, band.z]} scale={[band.scale, band.scale, band.scale]}>
      {MINARETS.map((m, i) => (
        <group key={i} position={[m.x, 0, m.z]}>
          <mesh geometry={geos[i]} material={stone} castShadow receiveShadow />
          <mesh position={[0, m.h * 0.81, 0]} material={accent} castShadow>
            <cylinderGeometry args={[0.21, 0.21, m.h * 0.035, 12]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
