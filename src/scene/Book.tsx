"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Leaf } from "@/book/leaves";
import { BOOK_PAGES, MUSHAF_PAGES } from "@/book/samplePages";
import { useReader } from "@/state/reader";
import type { TurnEngine } from "@/turn/turn";
import { tuning } from "@/turn/tuning";
import {
  leafFragmentShader,
  leafVertexShader,
  shadowFragmentShader,
  shadowVertexShader,
} from "./curl";
import {
  BLOCK_DEPTH,
  blockThickness,
  COVER_PAD,
  COVER_THICKNESS,
  OPEN_ANGLE,
  PAGE_H,
  PAGE_W,
  SPINE_Y,
} from "./geometry";
import { COVER_OPEN_SECONDS, coverMotion, easeInOutCubic } from "./coverMotion";
import { frontCoverTexture, pageEdgeTexture } from "./textures";
import { usePageTextures } from "./usePageTextures";

export const LIGHT_DIR = new THREE.Vector3(-1.6, 4.2, 2.2).normalize();

const LEAF_SEGMENTS: [number, number] = [40, 60];

function mushafAt(leaves: Leaf[], position: number): number {
  const anchor = leaves[position - 1]?.b;
  return anchor != null ? BOOK_PAGES[anchor - 1].mushafPage : position;
}

function leafGeometry(): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(PAGE_W, PAGE_H, ...LEAF_SEGMENTS);
  g.translate(-PAGE_W / 2, 0, 0);
  return g;
}

function leafMaterial(paper: THREE.Texture, ink: { value: number }, side: 1 | -1): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: leafVertexShader,
    fragmentShader: leafFragmentShader,
    side: THREE.DoubleSide,
    uniforms: {
      uP0: { value: new THREE.Vector2() },
      uN: { value: new THREE.Vector2(1, 0) },
      uR: { value: 0 },
      uSide: { value: side },
      uActive: { value: 0 },
      uZFrom: { value: 0 },
      uZTo: { value: 0 },
      uW: { value: PAGE_W },
      uOpen: { value: OPEN_ANGLE },
      uCrossAll: { value: 0 },
      uA: { value: paper },
      uB: { value: paper },
      uPaper: { value: paper },
      uLight: { value: new THREE.Vector3(0, 0, 1) },
      uAmbient: { value: 0.55 },
      uDiffuse: { value: 0.6 },
      uInk: ink,
      uGutter: { value: tuning.gutterShade },
    },
  });
}

function shadowMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: shadowVertexShader,
    fragmentShader: shadowFragmentShader,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uP0: { value: new THREE.Vector2() },
      uN: { value: new THREE.Vector2(1, 0) },
      uR: { value: 0 },
      uSide: { value: 1 },
      uActive: { value: 0 },
      uIsFrom: { value: 0 },
      uW: { value: PAGE_W },
      uH: { value: PAGE_H },
      uStrength: { value: tuning.shadowStrength },
    },
  });
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

interface BookProps {
  engine: TurnEngine;
  ink: { value: number };
  left: RefObject<THREE.Group | null>;
  right: RefObject<THREE.Group | null>;
}

export function Book({ engine, ink, left, right }: BookProps) {
  const invalidate = useThree((s) => s.invalidate);
  const { paper, pages } = usePageTextures();
  const leaves = useReader((s) => s.leaves);
  const position = useReader((s) => s.position);
  const coverState = useReader((s) => s.coverState);
  const pagesRef = useRef(pages);
  pagesRef.current = pages;

  const rightLift = useRef<THREE.Group>(null);

  useEffect(() => {
    if (coverState !== "closed") document.body.style.cursor = "";
    invalidate();
    return () => {
      document.body.style.cursor = "";
    };
  }, [coverState, invalidate]);

  const geometry = useMemo(leafGeometry, []);
  const shadowGeometries = useMemo(() => {
    const l = new THREE.PlaneGeometry(PAGE_W, PAGE_H).translate(-PAGE_W / 2, 0, 0);
    const r = new THREE.PlaneGeometry(PAGE_W, PAGE_H).translate(PAGE_W / 2, 0, 0);
    return { l, r };
  }, []);
  const mats = useMemo(
    () => ({
      L0: leafMaterial(paper, ink, 1),
      L1: leafMaterial(paper, ink, 1),
      R0: leafMaterial(paper, ink, -1),
      R1: leafMaterial(paper, ink, -1),
      shadowL: shadowMaterial(),
      shadowR: shadowMaterial(),
    }),
    [paper, ink],
  );
  const edges = useMemo(() => {
    const across = pageEdgeTexture();
    across.center.set(0.5, 0.5);
    across.rotation = Math.PI / 2;
    const along = pageEdgeTexture();
    return { across, along };
  }, []);

  const slots = {
    L0: leaves[position],
    L1: leaves[position + 1],
    R0: leaves[position - 1],
    R1: leaves[position - 2],
  };
  const tex = (page: number | null | undefined) => (page != null ? (pages.get(page) ?? paper) : paper);
  for (const key of ["L0", "L1", "R0", "R1"] as const) {
    mats[key].uniforms.uA.value = tex(slots[key]?.a);
    mats[key].uniforms.uB.value = tex(slots[key]?.b);
  }

  // The page block shows where this page sits in the 604-page mushaf.
  const mushafPage = mushafAt(leaves, position);
  const restTarget = blockThickness(mushafPage, MUSHAF_PAGES);
  const blocks = useRef({ ...restTarget });
  const blockL = useRef<THREE.Mesh>(null);
  const blockR = useRef<THREE.Mesh>(null);
  const shadowL = useRef<THREE.Mesh>(null);
  const shadowR = useRef<THREE.Mesh>(null);

  // Safety for jumps that never enter the landed phase (index, reduced-motion land).
  useLayoutEffect(() => {
    engine.acknowledge();
    invalidate();
  }, [position, engine, invalidate]);

  const lightL = useMemo(() => new THREE.Vector3(), []);
  const lightR = useMemo(() => new THREE.Vector3(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);

  useFrame((_, dt) => {
    const b = blocks.current;
    const leafKeys = ["L0", "L1", "R0", "R1"] as const;
    // Read live store values so a land in this frame does not ease the block backward.
    const state = useReader.getState();
    const liveLeaves = state.leaves;
    let livePosition = state.position;

    // Front cover: a fixed-duration eased swing about the spine, shared with the camera.
    if (state.coverState === "open") {
      coverMotion.p = 1;
    } else if (state.coverState === "closed") {
      coverMotion.p = 0;
    } else {
      coverMotion.p = Math.min(1, coverMotion.p + Math.min(dt, 1 / 30) / COVER_OPEN_SECONDS);
      if (coverMotion.p >= 1) state.finishOpening();
      else invalidate();
    }
    coverMotion.t = easeInOutCubic(coverMotion.p);
    const ct = coverMotion.t;
    const closedAngle = OPEN_ANGLE - Math.PI;
    const openAngle = -OPEN_ANGLE;
    if (right.current) {
      right.current.rotation.y = closedAngle + (openAngle - closedAngle) * ct;
    }
    if (rightLift.current) {
      // Resting on top of the left stack when closed; settles flush at the spine when open.
      rightLift.current.position.z = -(1 - ct) * (BLOCK_DEPTH + 0.012);
    }

    // Hand the leaf over in this frame: flatten, swap textures, then advance position.
    if (engine.phase === "landed") {
      const side = engine.side;
      const nextPos = livePosition + side;
      const nextSlots = {
        L0: liveLeaves[nextPos],
        L1: liveLeaves[nextPos + 1],
        R0: liveLeaves[nextPos - 1],
        R1: liveLeaves[nextPos - 2],
      };
      const pageTex = (page: number | null | undefined) =>
        page != null ? (pagesRef.current.get(page) ?? paper) : paper;
      for (const key of leafKeys) {
        mats[key].uniforms.uA.value = pageTex(nextSlots[key]?.a);
        mats[key].uniforms.uB.value = pageTex(nextSlots[key]?.b);
      }
      const nextThick = blockThickness(mushafAt(liveLeaves, nextPos), MUSHAF_PAGES);
      b.left = nextThick.left;
      b.right = nextThick.right;
      engine.acknowledge();
      state.land(side);
      livePosition = nextPos;
    }

    const turning = engine.active;
    const progress = turning ? engine.fold.progress : 0;
    const fromThick = blockThickness(mushafAt(liveLeaves, livePosition), MUSHAF_PAGES);
    const toThick = turning
      ? blockThickness(mushafAt(liveLeaves, livePosition + engine.side), MUSHAF_PAGES)
      : fromThick;
    const desired = {
      left: fromThick.left + (toThick.left - fromThick.left) * progress,
      right: fromThick.right + (toThick.right - fromThick.right) * progress,
    };

    if (turning) {
      b.left = desired.left;
      b.right = desired.right;
    } else {
      const k = Math.min(1, dt * 10);
      b.left += (desired.left - b.left) * k;
      b.right += (desired.right - b.right) * k;
      if (Math.abs(desired.left - b.left) + Math.abs(desired.right - b.right) > 1e-5) invalidate();
    }

    blockL.current?.scale.set(PAGE_W, PAGE_H, b.left);
    blockL.current?.position.set(-PAGE_W / 2, 0, b.left / 2);
    blockR.current?.scale.set(PAGE_W, PAGE_H, b.right);
    blockR.current?.position.set(PAGE_W / 2, 0, b.right / 2);

    if (left.current && right.current) {
      left.current.getWorldQuaternion(q);
      lightL.copy(LIGHT_DIR).applyQuaternion(q.invert());
      right.current.getWorldQuaternion(q);
      lightR.copy(LIGHT_DIR).applyQuaternion(q.invert());
    }

    const rest: Array<[THREE.ShaderMaterial, number, THREE.Vector3]> = [
      [mats.L0, b.left + 0.002, lightL],
      [mats.L1, b.left + 0.001, lightL],
      [mats.R0, b.right + 0.002, lightR],
      [mats.R1, b.right + 0.001, lightR],
    ];
    for (const [m, z, light] of rest) {
      m.uniforms.uActive.value = 0;
      m.uniforms.uZFrom.value = z;
      m.uniforms.uZTo.value = z;
      m.uniforms.uCrossAll.value = 0;
      m.uniforms.uLight.value.copy(light);
    }

    for (const m of [mats.shadowL, mats.shadowR]) m.uniforms.uActive.value = turning ? 1 : 0;
    if (!turning) return;

    const f = engine.fold;
    const fromLeft = engine.side === 1;
    const leaf = fromLeft ? mats.L0 : mats.R0;
    const zFrom = fromLeft ? b.left : b.right;
    const zTo = fromLeft ? b.right : b.left;
    const u = leaf.uniforms;
    u.uActive.value = 1;
    u.uP0.value.set(f.p0x, f.p0y);
    u.uN.value.set(f.nx, f.ny);
    u.uR.value = f.r;
    u.uZFrom.value = zFrom + 0.002;
    u.uZTo.value = zTo + 0.003;
    u.uCrossAll.value = smoothstep(0.8, 1, f.progress);

    const fromShadow = fromLeft ? mats.shadowL : mats.shadowR;
    const toShadow = fromLeft ? mats.shadowR : mats.shadowL;
    for (const m of [fromShadow, toShadow]) {
      m.uniforms.uP0.value.set(f.p0x, f.p0y);
      m.uniforms.uN.value.set(f.nx, f.ny);
      m.uniforms.uR.value = f.r;
      m.uniforms.uSide.value = engine.side;
    }
    fromShadow.uniforms.uIsFrom.value = 1;
    toShadow.uniforms.uIsFrom.value = 0;
    const fromMesh = fromLeft ? shadowL.current : shadowR.current;
    const toMesh = fromLeft ? shadowR.current : shadowL.current;
    fromMesh?.position.set(0, 0, zFrom + 0.0015);
    toMesh?.position.set(0, 0, zTo + 0.0025);
  });

  const coverMaterial = useMemo(() => new THREE.MeshLambertMaterial({ color: "#2a1511" }), []);
  const frontCoverMaterials = useMemo(() => {
    const face = new THREE.MeshLambertMaterial({ map: frontCoverTexture() });
    return [coverMaterial, coverMaterial, coverMaterial, coverMaterial, coverMaterial, face];
  }, [coverMaterial]);
  const blockMaterials = useMemo(() => {
    const top = new THREE.MeshLambertMaterial({ color: "#efe3c6" });
    const across = new THREE.MeshLambertMaterial({ map: edges.across });
    const along = new THREE.MeshLambertMaterial({ map: edges.along });
    return [across, across, along, along, top, top];
  }, [edges]);

  const initialFrontAngle = coverState === "open" ? -OPEN_ANGLE : OPEN_ANGLE - Math.PI;
  const initialLift = coverState === "open" ? 0 : -(BLOCK_DEPTH + 0.012);

  return (
    <group position={[0, SPINE_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <group ref={left} rotation={[0, OPEN_ANGLE, 0]}>
        <mesh
          material={coverMaterial}
          position={[-(PAGE_W + COVER_PAD) / 2, 0, -COVER_THICKNESS / 2]}
        >
          <boxGeometry args={[PAGE_W + COVER_PAD, PAGE_H + 2 * COVER_PAD, COVER_THICKNESS]} />
        </mesh>
        <mesh ref={blockL} material={blockMaterials}>
          <boxGeometry args={[1, 1, 1]} />
        </mesh>
        <mesh geometry={geometry} material={mats.L1} visible={!!slots.L1} />
        <mesh geometry={geometry} material={mats.L0} visible={!!slots.L0} />
        <mesh ref={shadowL} geometry={shadowGeometries.l} material={mats.shadowL} renderOrder={2} />
      </group>
      <group ref={right} rotation={[0, initialFrontAngle, 0]}>
        <group ref={rightLift} position={[0, 0, initialLift]}>
          <mesh
            material={frontCoverMaterials}
            position={[(PAGE_W + COVER_PAD) / 2, 0, -COVER_THICKNESS / 2]}
            onClick={(e) => {
              if (useReader.getState().coverState !== "closed") return;
              e.stopPropagation();
              useReader.getState().openBook();
            }}
            onPointerOver={() => {
              if (useReader.getState().coverState === "closed") document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              document.body.style.cursor = "";
            }}
          >
            <boxGeometry args={[PAGE_W + COVER_PAD, PAGE_H + 2 * COVER_PAD, COVER_THICKNESS]} />
          </mesh>
          <mesh ref={blockR} material={blockMaterials}>
            <boxGeometry args={[1, 1, 1]} />
          </mesh>
          <mesh geometry={geometry} material={mats.R1} visible={!!slots.R1} />
          <mesh geometry={geometry} material={mats.R0} visible={!!slots.R0} />
          <mesh ref={shadowR} geometry={shadowGeometries.r} material={mats.shadowR} renderOrder={2} />
        </group>
      </group>
      <mesh position={[0, 0, -COVER_THICKNESS * 1.1]} material={coverMaterial}>
        <cylinderGeometry args={[COVER_THICKNESS * 0.8, COVER_THICKNESS * 0.8, PAGE_H + 2 * COVER_PAD, 16]} />
      </mesh>
    </group>
  );
}
