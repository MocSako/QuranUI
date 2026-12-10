"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { BAND, COURT } from "./layout";
import { courtTexture, kaabaDoorTexture, kiswahBumpTexture, kiswahTexture } from "./textures";

/**
 * Sunken mataf below the balcony.
 * Lit black silk kiswah with subtle drapery relief, one continuous embroidered
 * band, and a single raised door on the reference-facing side.
 * fog:false on the Kaaba keeps the black cloth rich without washing into haze.
 */
export function Court() {
  const { floor, walls, roof, gold, doorFrame, doorFace, stone, hijr } = useMemo(() => {
    const kiswah = kiswahTexture();
    const kiswahBump = kiswahBumpTexture();
    const doorTex = kaabaDoorTexture();
    return {
      floor: new THREE.MeshLambertMaterial({ map: courtTexture() }),
      walls: new THREE.MeshStandardMaterial({
        map: kiswah,
        bumpMap: kiswahBump,
        bumpScale: 0.026,
        roughness: 0.78,
        metalness: 0.06,
        fog: false,
      }),
      roof: new THREE.MeshStandardMaterial({
        color: "#141210",
        roughness: 0.9,
        metalness: 0.02,
        fog: false,
      }),
      gold: new THREE.MeshStandardMaterial({
        color: "#9a7d42",
        roughness: 0.44,
        metalness: 0.55,
        fog: false,
      }),
      doorFrame: new THREE.MeshStandardMaterial({
        color: "#1e1912",
        roughness: 0.65,
        metalness: 0.25,
        fog: false,
      }),
      doorFace: new THREE.MeshStandardMaterial({
        map: doorTex,
        roughness: 0.42,
        metalness: 0.52,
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
        {/* Marble shadhrawan base plinth grounding the Kaaba on the mataf. */}
        <mesh position={[0, 0.055, 0]} material={stone} castShadow receiveShadow>
          <boxGeometry args={[size + 0.1, 0.11, size + 0.1]} />
        </mesh>

        <mesh position={[0, h / 2, 0]} material={kaabaMats} castShadow receiveShadow>
          <boxGeometry args={[size, h, size]} />
        </mesh>

        {/* Subtle raised gold trim framing the embroidered hizam band. */}
        <mesh position={[0, h * 0.748, 0]} material={gold}>
          <boxGeometry args={[size * 1.008, 0.012, size * 1.008]} />
        </mesh>
        <mesh position={[0, h * 0.667, 0]} material={gold}>
          <boxGeometry args={[size * 1.008, 0.012, size * 1.008]} />
        </mesh>

        {/* Single raised door (Bab al-Kaaba) on the reference-facing (+z) side only. */}
        <group position={[size * 0.16, h * 0.39, size / 2 + 0.012]}>
          <mesh material={doorFrame} castShadow>
            <boxGeometry args={[size * 0.21, h * 0.36, 0.024]} />
          </mesh>
          <mesh position={[0, 0, 0.014]} material={doorFace}>
            <planeGeometry args={[size * 0.185, h * 0.335]} />
          </mesh>
        </group>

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
