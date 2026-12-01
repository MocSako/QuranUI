"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { BAND } from "./layout";
import { hillTexture } from "./textures";

/**
 * Soft hills and city behind the arcade.
 * Hills stay opaque (depthWrite on) so transparent sorting can't flicker
 * when the demand canvas redraws on parallax.
 */
export function Skyline() {
  const { hills, buildings } = useMemo(() => {
    const layers = [
      { seed: 4401, y: 0.3, z: 0.4, w: 26, h: 3.8, color: "#c4b49a" },
      { seed: 5502, y: 0.6, z: -1.0, w: 32, h: 4.5, color: "#b8a888" },
      { seed: 6603, y: 0.9, z: -2.4, w: 38, h: 5.2, color: "#a89878" },
    ];

    const hills = layers.map((layer) => {
      const map = hillTexture(layer.seed);
      const mat = new THREE.MeshBasicMaterial({
        map,
        color: layer.color,
        depthWrite: true,
        side: THREE.DoubleSide,
        fog: true,
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(layer.w, layer.h), mat);
      mesh.position.set(0, layer.y + layer.h * 0.3, layer.z);
      mesh.renderOrder = -40;
      return mesh;
    });

    const count = 48;
    const box = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshLambertMaterial({ color: "#bba890" });
    const mesh = new THREE.InstancedMesh(box, mat, count);
    const dummy = new THREE.Object3D();
    let seed = 9101;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < count; i++) {
      const x = (rnd() - 0.5) * 24;
      const z = (rnd() - 0.5) * 2.5;
      const h = 0.35 + rnd() * 1.5;
      const w = 0.22 + rnd() * 0.45;
      dummy.position.set(x, h / 2 + 0.15 + Math.abs(x) * 0.03, z);
      dummy.scale.set(w, h, w * 0.8);
      dummy.rotation.set(0, rnd() * 0.3, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;

    return { hills, buildings: mesh };
  }, []);

  const band = BAND.skyline;

  return (
    <group position={[0, band.y, band.z]} scale={[band.scale, band.scale, band.scale]}>
      {hills.map((h, i) => (
        <primitive key={i} object={h} />
      ))}
      <primitive object={buildings} />
    </group>
  );
}
