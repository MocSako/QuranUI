"use client";

import { useMemo, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import type * as THREE from "three";
import { TurnEngine } from "@/turn/turn";
import { useTurnInput } from "@/turn/gesture";
import { Book, LIGHT_DIR } from "./Book";
import { CameraRig } from "./CameraRig";
import { MakkahEnvironment } from "./environment/MakkahEnvironment";
import { HAZE } from "./environment/layout";
import { PAGE_H, PAGE_W } from "./geometry";
import { Room, Stand } from "./Stand";

function Scene() {
  const engine = useMemo(() => new TurnEngine(PAGE_W, PAGE_H), []);
  const ink = useMemo(() => ({ value: 1 }), []);
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  useTurnInput(engine, ink, left, right);

  // Page shader light stays as LIGHT_DIR; the court key is a separate sun.
  const pageKey = LIGHT_DIR.clone().multiplyScalar(6);

  return (
    <>
      <color attach="background" args={[HAZE]} />
      <fog attach="fog" args={[HAZE, 10, 38]} />
      <ambientLight color="#b5a790" intensity={0.55} />
      <hemisphereLight args={["#fff5e4", "#9e8564", 0.48]} />
      {/* Daylight from the open court; angled so the stone screen casts patterned shadows on the rug and separates Kaaba faces. */}
      <directionalLight
        color="#fff6e8"
        intensity={1.75}
        position={[-2.6, 5.4, -5.2]}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={1}
        shadow-camera-far={28}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.0003}
      />
      {/* Weaker lamp so the pages keep a warm pool without fighting the court. */}
      <spotLight
        color="#ffc27a"
        intensity={8}
        position={[0.15, 3.4, 0.8]}
        angle={0.55}
        penumbra={0.7}
        distance={8}
        decay={2}
        castShadow={false}
      />
      {/* Soft fill from the page-key side so the stand’s near faces stay readable. */}
      <directionalLight color="#ffe8c8" intensity={0.45} position={pageKey.toArray()} />
      <MakkahEnvironment />
      <Room />
      <Stand />
      <Book engine={engine} ink={ink} left={left} right={right} />
      <CameraRig />
    </>
  );
}

export default function BookScene({ label }: { label: string }) {
  return (
    <Canvas
      frameloop="demand"
      flat
      linear
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      style={{ position: "absolute", inset: 0, touchAction: "none" }}
      aria-label={label}
      role="img"
    >
      <Scene />
    </Canvas>
  );
}
