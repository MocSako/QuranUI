"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { COURT_Y, GALLERY } from "./layout";
import { columnTexture, marbleTexture } from "./textures";

/**
 * Balcony stage under the existing lights: marble floor that ends at the
 * rail, framing columns, geometric balustrade, and a vertical drop into
 * the courtyard below.
 */
export function Gallery() {
  const { floorMat, stoneMat, shadeMat, columnMat, cliffMat, floorGeo, column, capital, base, rail, railTop } =
    useMemo(() => {
      const marble = marbleTexture();
      const fluting = columnTexture();

      const floorMat = new THREE.MeshLambertMaterial({ map: marble, color: "#ffffff" });
      const stoneMat = new THREE.MeshLambertMaterial({ color: "#f2ebe0" });
      const shadeMat = new THREE.MeshLambertMaterial({ color: "#ddd2c2" });
      const columnMat = new THREE.MeshLambertMaterial({ map: fluting, color: "#fff8f0" });
      // Darker cliff face so the drop below the rail reads clearly.
      const cliffMat = new THREE.MeshLambertMaterial({ color: "#a89882" });

      const floorGeo = new THREE.PlaneGeometry(GALLERY.floorWidth, GALLERY.floorDepth);

      const shaftH = GALLERY.pierH * 0.78;
      const column = new THREE.CylinderGeometry(GALLERY.pierR * 0.88, GALLERY.pierR * 1.02, shaftH, 22, 1, false);
      const capital = new THREE.CylinderGeometry(GALLERY.pierR * 1.35, GALLERY.pierR * 1.0, GALLERY.pierH * 0.09, 16);
      const base = new THREE.CylinderGeometry(GALLERY.pierR * 1.4, GALLERY.pierR * 1.55, GALLERY.pierH * 0.08, 16);

      const panelW = GALLERY.railW / 5;
      const panelH = GALLERY.railH * 0.72;
      // Simple box balusters — ExtrudeGeometry here was hitchy on first paint.
      const rail = new THREE.BoxGeometry(panelW * 0.55, panelH, 0.1);
      const railTop = new THREE.BoxGeometry(GALLERY.railW + 0.14, 0.08, 0.14);

      return { floorMat, stoneMat, shadeMat, columnMat, cliffMat, floorGeo, column, capital, base, rail, railTop };
    }, []);

  const shaftH = GALLERY.pierH * 0.78;
  const baseH = GALLERY.pierH * 0.08;
  const capH = GALLERY.pierH * 0.09;
  const panelW = GALLERY.railW / 5;
  const panelH = GALLERY.railH * 0.72;
  const drop = -COURT_Y; // how far down the cliff goes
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

      <group position={[0, GALLERY.pierH - 0.9, GALLERY.pierZ + 0.1]}>
        <mesh material={shadeMat} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 1.2, 6]} />
        </mesh>
        {[-0.45, -0.15, 0.15, 0.45].map((x) => (
          <mesh key={x} position={[x, -0.25, 0]}>
            <sphereGeometry args={[0.055, 10, 10]} />
            <meshLambertMaterial color="#f5ecd8" emissive="#f0d8a0" emissiveIntensity={0.35} />
          </mesh>
        ))}
      </group>

      <group position={[0, 0, GALLERY.railZ]}>
        {([-2, -1, 0, 1, 2] as const).map((i) => (
          <mesh
            key={i}
            geometry={rail}
            material={stoneMat}
            position={[i * panelW, 0.05, 0]}
            castShadow
            receiveShadow
          />
        ))}
        <mesh geometry={railTop} material={shadeMat} position={[0, panelH + 0.1, 0]} />
        <mesh position={[0, panelH + 0.17, 0]} material={shadeMat} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.016, 0.016, GALLERY.railW + 0.08, 8]} />
        </mesh>
      </group>
    </group>
  );
}
