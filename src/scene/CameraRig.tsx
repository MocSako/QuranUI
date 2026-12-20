"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useReader } from "@/state/reader";
import { springStep } from "@/turn/spring";
import { tuning } from "@/turn/tuning";
import { coverMotion } from "./coverMotion";
import { bookToWorld, halfToBook, PAGE_H, PAGE_W } from "./geometry";

interface Pose {
  position: THREE.Vector3;
  target: THREE.Vector3;
  up: THREE.Vector3;
}

const FOV = 30;

function fitDistance(width: number, height: number, aspect: number): number {
  const t = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
  return Math.max(height / 2 / t, width / 2 / (t * aspect));
}

function lookFrom(target: THREE.Vector3, elevation: number, azimuth: number, distance: number): Pose {
  const dir = new THREE.Vector3(
    Math.sin(azimuth) * Math.cos(elevation),
    Math.sin(elevation),
    Math.cos(azimuth) * Math.cos(elevation),
  );
  return { position: target.clone().addScaledVector(dir, distance), target, up: new THREE.Vector3(0, 1, 0) };
}

/** Sitting on the floor in front of the rehal. Portrait frames closer on the open spread. */
function seatedPose(aspect: number): Pose {
  const portrait = aspect < 0.9;
  const target = new THREE.Vector3(0, portrait ? 0.8 : 0.62, 0);
  const width = portrait ? 2 : 2.35;
  const height = portrait ? 1.96 : 2.05;
  return lookFrom(target, THREE.MathUtils.degToRad(24), 0, fitDistance(width, height, aspect));
}

/** Framed on the closed front cover so the title reads clearly on phones and desktops. */
function closedPose(aspect: number): Pose {
  const portrait = aspect < 0.9;
  const target = new THREE.Vector3(-0.32, portrait ? 0.86 : 0.78, 0.04);
  const width = portrait ? 1.55 : 1.95;
  const height = portrait ? 1.85 : 1.72;
  return lookFrom(target, THREE.MathUtils.degToRad(40), THREE.MathUtils.degToRad(-6), fitDistance(width, height, aspect));
}

/** Face-on to one open page. */
function focusPose(half: 1 | -1, aspect: number): Pose {
  const local = new THREE.Vector3(half === 1 ? -PAGE_W / 2 : PAGE_W / 2, 0, 0.03);
  const target = bookToWorld(halfToBook(local, half));
  const normal = bookToWorld(halfToBook(new THREE.Vector3(0, 0, 1), half)).sub(bookToWorld(new THREE.Vector3()));
  const up = bookToWorld(new THREE.Vector3(0, 1, 0)).sub(bookToWorld(new THREE.Vector3()));
  const distance = fitDistance(PAGE_W * 0.9, PAGE_H * 0.92, aspect);
  return { position: target.clone().addScaledVector(normal, distance), target, up };
}

/** Stable seated postcard haze — Kaaba and near arcade stay clear; hills soften. */
const SEATED_FOG_NEAR = 10;
const SEATED_FOG_FAR = 38;

function applyFog(fog: THREE.Fog | THREE.FogExp2 | null, near = SEATED_FOG_NEAR, far = SEATED_FOG_FAR): void {
  if (!(fog instanceof THREE.Fog)) return;
  fog.near = near;
  fog.far = far;
}

function springVec(current: THREE.Vector3, velocity: THREE.Vector3, target: THREE.Vector3, omega: number, dt: number): void {
  const [x, vx] = springStep(current.x, velocity.x, target.x, omega, dt);
  const [y, vy] = springStep(current.y, velocity.y, target.y, omega, dt);
  const [z, vz] = springStep(current.z, velocity.z, target.z, omega, dt);
  current.set(x, y, z);
  velocity.set(vx, vy, vz);
}

/** Rides the cover opening to the seated view, then springs between seated and a page. */
export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const focus = useReader((s) => s.focus);
  const turning = useReader((s) => s.turning);
  const reducedMotion = useReader((s) => s.reducedMotion);
  const coverState = useReader((s) => s.coverState);

  const cam = useRef({
    p: new THREE.Vector3(),
    t: new THREE.Vector3(),
    u: new THREE.Vector3(0, 1, 0),
    pv: new THREE.Vector3(),
    tv: new THREE.Vector3(),
    uv: new THREE.Vector3(),
    seeded: false,
  });
  const parallax = useRef({ x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 });
  const aspect = size.width / size.height;
  const poses = useMemo(
    () => ({
      closed: closedPose(aspect),
      seated: seatedPose(aspect),
      left: focusPose(1, aspect),
      right: focusPose(-1, aspect),
    }),
    [aspect],
  );

  useEffect(() => {
    invalidate();
  }, [focus, turning, coverState, invalidate]);

  useEffect(() => {
    camera.fov = FOV;
    camera.near = 0.05;
    camera.far = 60;
    camera.updateProjectionMatrix();
  }, [camera]);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)");
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !fine.matches) return;
      const state = useReader.getState();
      if (state.coverState !== "open" || state.reducedMotion) return;
      const rect = gl.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      parallax.current.tx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      parallax.current.ty = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      invalidate();
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [gl, invalidate]);

  useFrame(({ scene: { fog } }, dt) => {
    const seated = poses.seated;
    const liveCover = useReader.getState().coverState;

    // Before the cover is open, the camera rides the same eased progress as the cover,
    // so the swing and the move to the seated view are one motion rather than two springs.
    if (liveCover === "closed" || liveCover === "opening") {
      const a = liveCover === "opening" ? coverMotion.t : 0;
      const par = parallax.current;
      par.x = par.y = par.vx = par.vy = 0;
      const c = cam.current;
      c.p.lerpVectors(poses.closed.position, seated.position, a);
      c.t.lerpVectors(poses.closed.target, seated.target, a);
      c.u.lerpVectors(poses.closed.up, seated.up, a).normalize();
      c.pv.set(0, 0, 0);
      c.tv.set(0, 0, 0);
      c.uv.set(0, 0, 0);
      c.seeded = true;
      camera.position.copy(c.p);
      camera.up.copy(c.u);
      camera.lookAt(c.t);
      applyFog(fog);
      return;
    }

    const desired = focus === 1 ? poses.left : focus === -1 ? poses.right : seated;

    const par = parallax.current;
    const allowParallax = !reducedMotion && focus === null && turning === null;
    const pxTarget = allowParallax ? par.tx : 0;
    const pyTarget = allowParallax ? par.ty : 0;
    if (reducedMotion) {
      par.x = pxTarget;
      par.y = pyTarget;
      par.vx = 0;
      par.vy = 0;
    } else {
      [par.x, par.vx] = springStep(par.x, par.vx, pxTarget, 8, Math.min(dt, 1 / 30));
      [par.y, par.vy] = springStep(par.y, par.vy, pyTarget, 8, Math.min(dt, 1 / 30));
    }
    if (Math.abs(par.x - pxTarget) + Math.abs(par.y - pyTarget) > 0.002) invalidate();

    const yaw = THREE.MathUtils.degToRad(tuning.parallaxDeg) * par.x;
    const pitch = THREE.MathUtils.degToRad(tuning.parallaxDeg * 0.65) * par.y;
    const offset = new THREE.Vector3().subVectors(desired.position, desired.target);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    const right = new THREE.Vector3().crossVectors(offset, desired.up).normalize();
    offset.applyAxisAngle(right, pitch);
    const aimed: Pose = {
      position: desired.target.clone().add(offset),
      target: desired.target,
      up: desired.up,
    };

    const c = cam.current;
    if (!c.seeded) {
      c.p.copy(desired.position);
      c.t.copy(desired.target);
      c.u.copy(desired.up);
      c.seeded = true;
    }

    const step = Math.min(dt, 1 / 30);
    if (reducedMotion) {
      c.p.copy(aimed.position);
      c.t.copy(aimed.target);
      c.u.copy(aimed.up);
      c.pv.set(0, 0, 0);
      c.tv.set(0, 0, 0);
      c.uv.set(0, 0, 0);
    } else {
      springVec(c.p, c.pv, aimed.position, tuning.viewOmega, step);
      springVec(c.t, c.tv, aimed.target, tuning.viewOmega, step);
      springVec(c.u, c.uv, aimed.up, tuning.viewOmega, step);
      c.u.normalize();
      if (c.p.distanceTo(aimed.position) + c.t.distanceTo(aimed.target) > 0.0008) invalidate();
    }

    camera.position.copy(c.p);
    camera.up.copy(c.u);
    camera.lookAt(c.t);

    // Soften only the hills; arcade and Kaaba stay readable between the piers.
    applyFog(fog);
  });

  return null;
}
