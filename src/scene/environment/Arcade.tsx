"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { bayFacadeShape, domeProfile } from "./archShape";
import { ARCADE, BAND } from "./layout";
import { girihStoneTexture } from "./textures";

/** Two-tier riwaq with pointed arch bays facing the balcony. */
export function Arcade() {
  const { stone, lintel, recess, dome, lantern, bayGeo, domeGeo } = useMemo(() => {
    const girih = girihStoneTexture();
    const stone = new THREE.MeshStandardMaterial({ map: girih, color: "#f2ebe0", roughness: 0.85, metalness: 0.02 });
    const lintel = new THREE.MeshStandardMaterial({ color: "#ddd2c0", roughness: 0.82, metalness: 0.02 });
    const recess = new THREE.MeshStandardMaterial({ color: "#3d342b", roughness: 0.95, metalness: 0 });
    const dome = new THREE.MeshStandardMaterial({ color: "#e6ddce", roughness: 0.78, metalness: 0.02 });
    const lantern = new THREE.MeshStandardMaterial({
      color: "#fff4d6",
      emissive: "#ffcf78",
      emissiveIntensity: 0.9,
      roughness: 0.3,
    });

    const shape = bayFacadeShape(ARCADE.bay - 0.08, ARCADE.storeyH * 0.92, ARCADE.archW, ARCADE.archH);
    const bayGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.34,
      bevelEnabled: false,
      curveSegments: 8,
    });
    bayGeo.translate(0, 0, -0.17);
    bayGeo.computeVertexNormals();

    const domeGeo = new THREE.LatheGeometry(domeProfile(ARCADE.domeR * 0.85, ARCADE.domeR * 0.7), 16);
    return { stone, lintel, recess, dome, lantern, bayGeo, domeGeo };
  }, []);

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
      {/* Deep shaded corridor back wall behind the pointed arches. */}
      <mesh position={[0, storeyH, -0.95]} material={recess} receiveShadow>
        <boxGeometry args={[width + 1, storeyH * 2 + 0.5, 0.2]} />
      </mesh>

      {[0, 1].map((storey) => (
        <group key={storey} position={[0, storey * storeyH, 0]}>
          {pillars.map((x) => (
            <mesh key={`p-${x}`} position={[x, storeyH / 2, 0]} material={stone} castShadow receiveShadow>
              <boxGeometry args={[0.32, storeyH, 0.44]} />
            </mesh>
          ))}
          {openings.map((x) => (
            <group key={`o-${x}`}>
              <mesh
                geometry={bayGeo}
                material={stone}
                position={[x + bayW / 2, 0.04, -0.08]}
                castShadow
                receiveShadow
              />
              <mesh position={[x + bayW / 2, ARCADE.archH * 0.76, -0.32]} material={lantern}>
                <sphereGeometry args={[0.065, 8, 8]} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {[storeyH, storeyH * 2].map((y) => (
        <mesh key={y} position={[0, y, 0.02]} material={lintel} castShadow receiveShadow>
          <boxGeometry args={[width, 0.28, 0.48]} />
        </mesh>
      ))}

      {pillars.map((x) => (
        <mesh key={`d-${x}`} geometry={domeGeo} material={dome} position={[x, storeyH * 2 + 0.14, -0.05]} castShadow />
      ))}
    </group>
  );
}
