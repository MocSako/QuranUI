"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { balustradeShape } from "./archShape";
import { COURT_Y, GALLERY } from "./layout";
import { columnTexture, girihStoneTexture, marbleTexture } from "./textures";

/**
 * Balcony stage under the existing lights: marble floor that ends at the
 * rail, framing columns, carved stone balustrade with posts and two upper
 * rails, and a vertical drop into the courtyard below.
 */
export function Gallery() {
  const {
    floorMat,
    stoneMat,
    shadeMat,
    railMetalMat,
    columnMat,
    cliffMat,
    floorGeo,
    column,
    capital,
    base,
    railPanel,
    railPlinth,
    railCap,
    postGeo,
    upperRailGeo,
  } = useMemo(() => {
    const marble = marbleTexture();
    const fluting = columnTexture();
    const stoneTex = girihStoneTexture();

    const floorMat = new THREE.MeshLambertMaterial({ map: marble, color: "#ffffff" });
    const stoneMat = new THREE.MeshStandardMaterial({
      map: stoneTex,
      color: "#eee5d6",
      roughness: 0.86,
      metalness: 0.02,
    });
    const shadeMat = new THREE.MeshStandardMaterial({
      color: "#dad0be",
      roughness: 0.82,
      metalness: 0.03,
    });
    const railMetalMat = new THREE.MeshStandardMaterial({
      color: "#f5efe4",
      roughness: 0.42,
      metalness: 0.24,
    });
    const columnMat = new THREE.MeshLambertMaterial({ map: fluting, color: "#fff8f0" });
    // Darker cliff face so the drop below the rail reads clearly.
    const cliffMat = new THREE.MeshLambertMaterial({ color: "#a89882" });

    const floorGeo = new THREE.PlaneGeometry(GALLERY.floorWidth, GALLERY.floorDepth);

    const shaftH = GALLERY.pierH * 0.78;
    const column = new THREE.CylinderGeometry(GALLERY.pierR * 0.88, GALLERY.pierR * 1.02, shaftH, 22, 1, false);
    const capital = new THREE.CylinderGeometry(GALLERY.pierR * 1.35, GALLERY.pierR * 1.0, GALLERY.pierH * 0.09, 16);
    const base = new THREE.CylinderGeometry(GALLERY.pierR * 1.4, GALLERY.pierR * 1.55, GALLERY.pierH * 0.08, 16);

    const bays = 5;
    const bayW = GALLERY.railW / bays;
    const postW = 0.085;
    const plinthH = 0.06;
    const capH = 0.055;
    const panelH = GALLERY.screenH - plinthH - capH;
    // Extrude once with a small bevel so cutouts catch daylight, and reuse along the wall.
    const railPanel = new THREE.ExtrudeGeometry(balustradeShape(bayW - postW, panelH), {
      depth: 0.068,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.005,
      bevelSegments: 1,
    });
    railPanel.translate(0, 0, -0.034);
    railPanel.computeVertexNormals();

    const railPlinth = new THREE.BoxGeometry(GALLERY.railW + 0.14, plinthH, 0.14);
    const railCap = new THREE.BoxGeometry(GALLERY.railW + 0.16, capH, 0.15);
    const postGeo = new THREE.BoxGeometry(postW, GALLERY.railH, 0.095);
    const upperRailGeo = new THREE.BoxGeometry(GALLERY.railW + 0.1, 0.026, 0.036);

    return {
      floorMat,
      stoneMat,
      shadeMat,
      railMetalMat,
      columnMat,
      cliffMat,
      floorGeo,
      column,
      capital,
      base,
      railPanel,
      railPlinth,
      railCap,
      postGeo,
      upperRailGeo,
    };
  }, []);

  const shaftH = GALLERY.pierH * 0.78;
  const baseH = GALLERY.pierH * 0.08;
  const capH = GALLERY.pierH * 0.09;
  const bays = 5;
  const bayW = GALLERY.railW / bays;
  const plinthH = 0.06;
  const screenCapH = 0.055;
  const midRailY = GALLERY.screenH + (GALLERY.railH - GALLERY.screenH) * 0.48;
  const topRailY = GALLERY.railH - 0.013;
  const drop = -COURT_Y;
  // Floor centered so its far edge lands at the rail.
  const floorZ = GALLERY.railZ + GALLERY.floorDepth / 2 - 0.08;

  return (
    <group>
      <mesh
        geometry={floorGeo}
        material={floorMat}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, GALLERY.floorY - 0.02, floorZ]}
        receiveShadow
      />

      {/* Vertical cliff under the rail — the balcony looking down. */}
      <mesh position={[0, COURT_Y / 2 - 0.02, GALLERY.railZ - 0.22]} material={cliffMat} receiveShadow>
        <boxGeometry args={[GALLERY.railW + 1.2, drop, 0.22]} />
      </mesh>

      {([-1, 1] as const).map((side) => {
        const x = side * GALLERY.pierX;
        const z = GALLERY.pierZ;
        return (
          <group key={side} position={[x, 0, z]}>
            <mesh geometry={base} material={shadeMat} position={[0, baseH / 2, 0]} castShadow receiveShadow />
            <mesh
              geometry={column}
              material={columnMat}
              position={[0, baseH + shaftH / 2, 0]}
              castShadow
              receiveShadow
            />
            <mesh geometry={capital} material={stoneMat} position={[0, baseH + shaftH + capH / 2, 0]} castShadow />
            <mesh position={[0, baseH + shaftH + 0.02, 0]} material={shadeMat} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[GALLERY.pierR * 1.08, 0.04, 8, 20]} />
            </mesh>
          </group>
        );
      })}

      <mesh position={[0, GALLERY.pierH - 0.1, GALLERY.pierZ - 0.12]} material={shadeMat}>
        <boxGeometry args={[GALLERY.pierX * 2 - 0.45, 0.16, 0.4]} />
      </mesh>

      <group position={[0, GALLERY.pierH - 0.85, GALLERY.pierZ + 0.05]}>
        {/* Brass suspension rod and canopy */}
        <mesh position={[0, 0.42, 0]} material={shadeMat}>
          <cylinderGeometry args={[0.018, 0.018, 0.85, 8]} />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.38, 0.42, 0.06, 16]} />
          <meshStandardMaterial color="#4a3824" roughness={0.45} metalness={0.35} />
        </mesh>
        <mesh position={[0, -0.14, 0]}>
          <cylinderGeometry args={[0.22, 0.28, 0.18, 12]} />
          <meshStandardMaterial color="#5c452a" roughness={0.42} metalness={0.38} />
        </mesh>
        <mesh position={[0, -0.32, 0]}>
          <sphereGeometry args={[0.15, 14, 12]} />
          <meshStandardMaterial color="#fff4dc" emissive="#ffd996" emissiveIntensity={0.65} roughness={0.35} />
        </mesh>
        {Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2;
          const r = 0.36;
          return (
            <group key={i} position={[Math.cos(a) * r, -0.18, Math.sin(a) * r]}>
              <mesh position={[0, 0.1, 0]}>
                <cylinderGeometry args={[0.008, 0.008, 0.18, 6]} />
                <meshStandardMaterial color="#6e5332" roughness={0.4} metalness={0.4} />
              </mesh>
              <mesh>
                <sphereGeometry args={[0.068, 12, 10]} />
                <meshStandardMaterial color="#fff6e0" emissive="#ffd892" emissiveIntensity={0.7} roughness={0.3} />
              </mesh>
            </group>
          );
        })}
      </group>

      <group position={[0, 0, GALLERY.railZ]}>
        <mesh geometry={railPlinth} material={shadeMat} position={[0, plinthH / 2, 0]} castShadow receiveShadow />
        {([-2, -1, 0, 1, 2] as const).map((i) => (
          <mesh
            key={`panel-${i}`}
            geometry={railPanel}
            material={stoneMat}
            position={[i * bayW, plinthH, 0]}
            castShadow
            receiveShadow
          />
        ))}
        {Array.from({ length: bays + 1 }, (_, i) => (
          <mesh
            key={`post-${i}`}
            geometry={postGeo}
            material={shadeMat}
            position={[(i - bays / 2) * bayW, GALLERY.railH / 2, 0]}
            castShadow
            receiveShadow
          />
        ))}
        <mesh
          geometry={railCap}
          material={shadeMat}
          position={[0, GALLERY.screenH - screenCapH / 2, 0]}
          castShadow
          receiveShadow
        />
        <mesh geometry={upperRailGeo} material={railMetalMat} position={[0, midRailY, 0]} castShadow receiveShadow />
        <mesh geometry={upperRailGeo} material={railMetalMat} position={[0, topRailY, 0]} castShadow receiveShadow />
      </group>
    </group>
  );
}
