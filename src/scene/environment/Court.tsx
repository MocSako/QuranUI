"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { BAND, COURT } from "./layout";
import { courtTexture, kiswahTexture } from "./textures";

/**
 * Sunken mataf below the balcony.
 * Classic upright Kaaba: kiswah walls, black roof, gold hizam + door.
 * fog:false — scene fog was washing the black into haze.
 */
export function Court() {
  const { floor, walls, roof, gold, stone, hijr } = useMemo(() => {
    const kiswah = kiswahTexture();
    return {
      floor: new THREE.MeshLambertMaterial({ map: courtTexture() }),
      walls: new THREE.MeshBasicMaterial({
        map: kiswah,
        toneMapped: false,
        fog: false,
      }),
      roof: new THREE.MeshBasicMaterial({
        color: "#12100e",
        toneMapped: false,
        fog: false,
      }),
      gold: new THREE.MeshBasicMaterial({
        color: "#d4b060",
        toneMapped: false,
        fog: false,
      }),
      stone: new THREE.MeshLambertMaterial({ color: "#e0d6c6" }),
      hijr: new THREE.MeshLambertMaterial({ color: "#ddd4c4" }),
    };
  }, []);

  const band = BAND.kaaba;
  const courtBand = BAND.court;
  const size = COURT.kaabaSize;
  const h = COURT.kaabaH;
  // BoxGeometry: +x, -x, +y, -y, +z, -z — black roof so the overlook stays clean.
  const kaabaMats = [walls, walls, roof, roof, walls, walls];

  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, courtBand.y + 0.01, courtBand.z]}
        material={floor}
        receiveShadow
      >
        <planeGeometry args={[COURT.width, COURT.depth]} />
      </mesh>

      <group position={[0, band.y, band.z]}>
        <mesh position={[0, h / 2, 0]} material={kaabaMats}>
          <boxGeometry args={[size, h, size]} />
        </mesh>

        {/* Thin embossed hizam — kiswah map already paints the band. */}
        <mesh position={[0, h * 0.7, 0]} material={gold}>
          <boxGeometry args={[size * 1.02, h * 0.05, size * 1.02]} />
        </mesh>

        <group position={[0.4, 0, COURT.maqamOffset]}>
          <mesh position={[0, 0.15, 0]} material={gold}>
            <boxGeometry args={[0.16, 0.28, 0.16]} />
          </mesh>
          <mesh position={[0, 0.32, 0]} material={stone}>
            <boxGeometry args={[0.22, 0.04, 0.22]} />
          </mesh>
        </group>

        <mesh position={[0, 0.2, -size * 0.55]} rotation={[0, Math.PI, 0]} material={hijr}>
          <cylinderGeometry args={[COURT.hijrR, COURT.hijrR, 0.4, 24, 1, true, 0, Math.PI]} />
        </mesh>
        <mesh position={[0, 0.42, -size * 0.55]} rotation={[Math.PI / 2, 0, 0]} material={stone}>
          <torusGeometry args={[COURT.hijrR, 0.035, 6, 24, Math.PI]} />
        </mesh>
      </group>
    </group>
  );
}
