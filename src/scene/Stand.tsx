"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { STAND } from "./geometry";
import { boardShape } from "./standShape";
import { contactShadowTexture, floorKilimTexture, WOOD, woodBoardTexture } from "./textures";

/** Two carved boards crossing in an X, half-lapped where they meet, pegged with a dowel. */
export function Stand() {
  const { geometry, faces, edge, peg } = useMemo(() => {
    const legLength = STAND.crossY / Math.sin(STAND.angle);
    const length = legLength + STAND.armLength;
    const shape = boardShape(length, STAND.thickness);
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: STAND.depth,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.01,
      bevelSegments: 2,
      curveSegments: 12,
    });
    geometry.translate(0, 0, -STAND.depth / 2);
    geometry.computeVertexNormals();

    const map = woodBoardTexture();
    return {
      geometry,
      faces: new THREE.MeshStandardMaterial({
        map,
        roughness: 0.82,
        metalness: 0.03,
        color: "#d09264",
      }),
      edge: new THREE.MeshStandardMaterial({
        color: WOOD.recess,
        roughness: 0.9,
        metalness: 0,
      }),
      peg: new THREE.MeshStandardMaterial({
        color: WOOD.highlight,
        roughness: 0.5,
        metalness: 0.05,
      }),
    };
  }, []);

  const legLength = STAND.crossY / Math.sin(STAND.angle);
  const offset = (STAND.armLength - legLength) / 2;
  const materials = [edge, faces, faces];

  return (
    <group>
      {[1, -1].map((dir, i) => {
        const a = dir === 1 ? STAND.angle : Math.PI - STAND.angle;
        const lap = (i === 0 ? 1 : -1) * 0.014;
        return (
          <mesh
            key={dir}
            geometry={geometry}
            material={materials}
            castShadow
            receiveShadow
            position={[Math.cos(a) * offset - lap * Math.sin(a), STAND.crossY + Math.sin(a) * offset + lap * Math.cos(a), 0]}
            rotation={[0, 0, a]}
          />
        );
      })}
      <mesh material={peg} position={[0, STAND.crossY, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.022, STAND.depth * 0.28, 16]} />
      </mesh>
    </group>
  );
}

/**
 * Near stage only: madder carpet under the rehal and its contact shadow.
 * The Makkah world lives in MakkahEnvironment.
 */
export function Room() {
  const { carpet, shadow } = useMemo(() => {
    return {
      carpet: new THREE.MeshLambertMaterial({ map: floorKilimTexture() }),
      shadow: new THREE.MeshBasicMaterial({
        map: contactShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.55,
        color: "#000000",
      }),
    };
  }, []);

  return (
    <group>
      {/* Depth stops short of the balcony rail so the rug doesn’t hang over the court. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -0.05]} material={carpet} receiveShadow>
        <planeGeometry args={[3.8, 4.6]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} material={shadow} scale={[2.2, 1.7, 1]}>
        <planeGeometry args={[1, 1]} />
      </mesh>
    </group>
  );
}
