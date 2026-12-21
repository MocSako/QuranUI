import type { RefObject } from "react";
import * as THREE from "three";
import { faceOn, type Leaf } from "@/book/leaves";
import { markAt, pageMarks, type AyahMark } from "@/book/pageTexture";
import type { LeafPoint } from "@/scene/curl";
import { PAGE_H, PAGE_W } from "@/scene/geometry";
import type { TurnSide } from "./turn";

export interface PageHit {
  /** Which half of the open book was hit: 1 is the left page, −1 the right. */
  half: TurnSide;
  /** Distance from the spine toward that page's outer edge, and height. */
  d: number;
  y: number;
}

export interface PageHitApi {
  /** Where the pointer meets the plane of one half, in that half's frame. */
  project: (clientX: number, clientY: number, half: TurnSide) => (LeafPoint & { dist: number }) | null;
  /** The nearer of the two page planes that the ray actually hits. */
  hitBook: (clientX: number, clientY: number) => PageHit | null;
  /** The verse ring under the pointer on the focused page, if any. */
  markOnPage: (
    clientX: number,
    clientY: number,
    leaves: Leaf[],
    position: number,
    focus: TurnSide,
  ) => AyahMark | null;
}

/** Texture point for a page-local hit. Left keeps canvas-left at the outer edge; the right face is flipped. */
export function textureUv(half: TurnSide, d: number, y: number): { u: number; v: number } {
  const v = (PAGE_H / 2 - y) / PAGE_H;
  switch (half) {
    case 1:
      return { u: 1 - d / PAGE_W, v };
    case -1:
      return { u: d / PAGE_W, v };
    default: {
      const unreachable: never = half;
      return unreachable;
    }
  }
}

/** Page-plane projection and verse-ring lookup shared by tap and hover. */
export function createPageHit(
  gl: { domElement: HTMLCanvasElement },
  camera: THREE.Camera,
  left: RefObject<THREE.Group | null>,
  right: RefObject<THREE.Group | null>,
): PageHitApi {
  const tools = {
    ray: new THREE.Raycaster(),
    ndc: new THREE.Vector2(),
    plane: new THREE.Plane(),
    normal: new THREE.Vector3(),
    origin: new THREE.Vector3(),
    point: new THREE.Vector3(),
    q: new THREE.Quaternion(),
  };

  const project = (
    clientX: number,
    clientY: number,
    half: TurnSide,
  ): (LeafPoint & { dist: number }) | null => {
    const group = half === 1 ? left.current : right.current;
    if (!group) return null;
    const rect = gl.domElement.getBoundingClientRect();
    tools.ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    tools.ray.setFromCamera(tools.ndc, camera);
    group.getWorldQuaternion(tools.q);
    group.getWorldPosition(tools.origin);
    tools.normal.set(0, 0, 1).applyQuaternion(tools.q);
    tools.plane.setFromNormalAndCoplanarPoint(tools.normal, tools.origin);
    if (!tools.ray.ray.intersectPlane(tools.plane, tools.point)) return null;
    const dist = tools.ray.ray.origin.distanceTo(tools.point);
    const local = group.worldToLocal(tools.point.clone());
    return { d: -half * local.x, y: local.y, dist };
  };

  const hitBook = (clientX: number, clientY: number): PageHit | null => {
    let best: (PageHit & { dist: number }) | null = null;
    for (const half of [1, -1] as const) {
      const p = project(clientX, clientY, half);
      if (!p || p.d < 0 || p.d > PAGE_W || Math.abs(p.y) > PAGE_H / 2) continue;
      if (!best || p.dist < best.dist) best = { half, d: p.d, y: p.y, dist: p.dist };
    }
    return best ? { half: best.half, d: best.d, y: best.y } : null;
  };

  const markOnPage = (
    clientX: number,
    clientY: number,
    leaves: Leaf[],
    position: number,
    focus: TurnSide,
  ): AyahMark | null => {
    const hit = hitBook(clientX, clientY);
    if (!hit || hit.half !== focus) return null;
    const face = faceOn(leaves, position, hit.half);
    if (face == null) return null;
    const uv = textureUv(hit.half, hit.d, hit.y);
    return markAt(pageMarks(face), uv.u, uv.v);
  };

  return { project, hitBook, markOnPage };
}
