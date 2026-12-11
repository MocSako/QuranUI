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
  const { floor, walls, roof, gold, silver, darkStone, doorFrame, doorFace, stone, hijr, lanternGlow } = useMemo(() => {
    const kiswah = kiswahTexture();
    const kiswahBump = kiswahBumpTexture();
    const doorTex = kaabaDoorTexture();
    return {
      floor: new THREE.MeshLambertMaterial({ map: courtTexture() }),
      walls: new THREE.MeshStandardMaterial({
        map: kiswah,
        bumpMap: kiswahBump,
        bumpScale: 0.026,
        emissiveMap: kiswah,
        emissive: "#ffe4a8",
        emissiveIntensity: 0.34,
        roughness: 0.78,
        metalness: 0.04,
        fog: false,
      }),
      roof: new THREE.MeshStandardMaterial({
        color: "#141210",
        roughness: 0.9,
        metalness: 0.02,
        fog: false,
      }),
      gold: new THREE.MeshStandardMaterial({
        color: "#dfc06a",
        emissive: "#785d24",
        emissiveIntensity: 0.42,
        roughness: 0.38,
        metalness: 0.14,
        fog: false,
      }),
      silver: new THREE.MeshStandardMaterial({
        color: "#e6e4de",
        emissive: "#605e58",
        emissiveIntensity: 0.25,
        roughness: 0.28,
        metalness: 0.25,
        fog: false,
      }),
      darkStone: new THREE.MeshStandardMaterial({
        color: "#1a1714",
        roughness: 0.35,
        metalness: 0.1,
        fog: false,
      }),
      doorFrame: new THREE.MeshStandardMaterial({
        color: "#1e1912",
        roughness: 0.65,
        metalness: 0.12,
        fog: false,
      }),
      doorFace: new THREE.MeshStandardMaterial({
        map: doorTex,
        emissive: "#644c1c",
        emissiveIntensity: 0.38,
        roughness: 0.38,
        metalness: 0.14,
        fog: false,
      }),
      stone: new THREE.MeshStandardMaterial({ color: "#e6dfd2", roughness: 0.75, metalness: 0.02 }),
      hijr: new THREE.MeshStandardMaterial({ color: "#ebe4d6", roughness: 0.72, metalness: 0.02 }),
      lanternGlow: new THREE.MeshStandardMaterial({
        color: "#fff3d0",
        emissive: "#ffd580",
        emissiveIntensity: 0.85,
        roughness: 0.3,
      }),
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

        {/* Hajar al-Aswad (Black Stone) silver bezel on the front-right corner. */}
        <group position={[size / 2 + 0.01, h * 0.24, size / 2 + 0.01]} rotation={[0, Math.PI / 4, 0]}>
          <mesh material={silver} castShadow>
            <torusGeometry args={[0.065, 0.022, 8, 18]} />
          </mesh>
          <mesh position={[0, 0, -0.006]} material={darkStone}>
            <circleGeometry args={[0.052, 14]} />
          </mesh>
        </group>

        {/* Mizab al-Rahmah (golden rainspout) projecting over Hijr Ismail. */}
        <mesh position={[0, h - 0.04, -size / 2 - 0.13]} material={gold} castShadow>
          <boxGeometry args={[0.09, 0.055, 0.28]} />
        </mesh>

        {/* Maqam Ibrahim: marble pedestal, golden enclosure, and ribbed dome. */}
        <group position={[0.45, 0, COURT.maqamOffset]}>
          <mesh position={[0, 0.05, 0]} material={stone} castShadow receiveShadow>
            <cylinderGeometry args={[0.17, 0.19, 0.1, 8]} />
          </mesh>
          <mesh position={[0, 0.21, 0]} material={gold} castShadow>
            <cylinderGeometry args={[0.11, 0.12, 0.24, 8]} />
          </mesh>
          <mesh position={[0, 0.35, 0]} material={gold} castShadow>
            <sphereGeometry args={[0.115, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          <mesh position={[0, 0.48, 0]} material={gold}>
            <cylinderGeometry args={[0.008, 0.014, 0.07, 6]} />
          </mesh>
        </group>

        {/* Hijr Ismail (Hatim): curved marble wall with coping and end lanterns. */}
        <group position={[0, 0, -size * 0.52]}>
          <mesh position={[0, 0.21, 0]} rotation={[0, Math.PI, 0]} material={hijr} castShadow receiveShadow>
            <cylinderGeometry args={[COURT.hijrR, COURT.hijrR, 0.42, 28, 1, true, 0, Math.PI]} />
          </mesh>
          <mesh position={[0, 0.21, 0]} rotation={[0, Math.PI, 0]} material={hijr} receiveShadow>
            <cylinderGeometry args={[COURT.hijrR - 0.12, COURT.hijrR - 0.12, 0.42, 28, 1, true, 0, Math.PI]} />
          </mesh>
          <mesh position={[0, 0.43, 0]} rotation={[Math.PI / 2, 0, 0]} material={stone} castShadow>
            <torusGeometry args={[COURT.hijrR - 0.06, 0.065, 8, 28, Math.PI]} />
          </mesh>
          {([-1, 1] as const).map((side) => (
            <group key={side} position={[side * (COURT.hijrR - 0.06), 0.56, 0]}>
              <mesh material={gold}>
                <cylinderGeometry args={[0.025, 0.032, 0.16, 8]} />
              </mesh>
              <mesh position={[0, 0.1, 0]} material={lanternGlow}>
                <sphereGeometry args={[0.042, 10, 10]} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}
