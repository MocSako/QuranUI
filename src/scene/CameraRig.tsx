"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useReader } from "@/state/reader";
import { springStep } from "@/turn/spring";
import { tuning } from "@/turn/tuning";
import { BAND, COURT, COURT_Y, GALLERY } from "./environment/layout";
import { coverMotion } from "./coverMotion";
import { bookToWorld, halfToBook, PAGE_H, PAGE_W } from "./geometry";
import { anyMoveKey, bindMoveKeys, clearMoveInput, moveDown, subscribeMove } from "./moveInput";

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

/** As if you have just sat down: further back and a little lower. */
function approachPose(aspect: number): Pose {
  const seated = seatedPose(aspect);
  const distance = seated.position.distanceTo(seated.target) * 1.32;
  return lookFrom(seated.target.clone().add(new THREE.Vector3(0, -0.1, 0.18)), THREE.MathUtils.degToRad(28), THREE.MathUtils.degToRad(14), distance);
}

/** Sitting on the floor in front of the rehal, stand and book both in view. */
function seatedPose(aspect: number): Pose {
  const portrait = aspect < 0.9;
  const target = new THREE.Vector3(0, portrait ? 0.78 : 0.62, 0);
  const width = portrait ? 2.05 : 2.35;
  const height = portrait ? 2.15 : 2.05;
  return lookFrom(target, THREE.MathUtils.degToRad(24), THREE.MathUtils.degToRad(10), fitDistance(width, height, aspect));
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

const WALK_SPEED = 2.4;
const SPRINT_SPEED = 4.8;
const LOOK_SENS = 0.0022;
const PITCH_LIMIT = 1.05;

interface FreeWalk {
  live: boolean;
  yaw: number;
  pitch: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
}

interface WalkScratch {
  euler: THREE.Euler;
  look: THREE.Vector3;
  forward: THREE.Vector3;
  right: THREE.Vector3;
  wish: THREE.Vector3;
  up: THREE.Vector3;
  book: THREE.Vector3;
}

/** Stable seated postcard haze — Kaaba and near arcade stay clear; hills soften. */
const SEATED_FOG_NEAR = 10;
const SEATED_FOG_FAR = 38;

function applyFog(fog: THREE.Fog | THREE.FogExp2 | null, near = SEATED_FOG_NEAR, far = SEATED_FOG_FAR): void {
  if (!(fog instanceof THREE.Fog)) return;
  fog.near = near;
  fog.far = far;
}

/** Keep the eye inside the balcony and court, and out of the columns, rail, stand, and Kaaba. */
function containWalk(pos: THREE.Vector3, prevZ: number): void {
  pos.x = THREE.MathUtils.clamp(pos.x, -10.4, 10.4);
  pos.z = THREE.MathUtils.clamp(pos.z, -13.5, 4.2);
  pos.y = THREE.MathUtils.clamp(pos.y, COURT_Y + 0.3, 7.2);

  const railHalf = 0.18;
  const inRail =
    Math.abs(pos.x) < GALLERY.railW / 2 + 0.16 &&
    pos.y < GALLERY.railH + 0.16 &&
    Math.abs(pos.z - GALLERY.railZ) < railHalf;
  if (inRail) pos.z = prevZ >= GALLERY.railZ ? GALLERY.railZ + railHalf : GALLERY.railZ - railHalf;

  for (const side of [1, -1]) {
    const px = side * GALLERY.pierX;
    const dx = pos.x - px;
    const dz = pos.z - GALLERY.pierZ;
    const dist = Math.hypot(dx, dz);
    const min = GALLERY.pierR + 0.22;
    if (dist < min && pos.y < GALLERY.pierH) {
      if (dist < 1e-4) pos.z = GALLERY.pierZ + min;
      else {
        pos.x = px + (dx / dist) * min;
        pos.z = GALLERY.pierZ + (dz / dist) * min;
      }
    }
  }

  const stand = Math.hypot(pos.x, pos.z);
  if (stand < 0.62 && pos.y < 1.75) {
    if (stand < 1e-4) pos.z = 0.62;
    else {
      pos.x = (pos.x / stand) * 0.62;
      pos.z = (pos.z / stand) * 0.62;
    }
  }

  const half = COURT.kaabaSize / 2 + 0.3;
  const kx = BAND.kaaba.z;
  const feet = BAND.kaaba.y;
  const head = feet + COURT.kaabaH + 0.15;
  if (pos.y < head && Math.abs(pos.x) < half && Math.abs(pos.z - kx) < half) {
    const dx = pos.x;
    const dz = pos.z - kx;
    if (Math.abs(dx) > Math.abs(dz)) pos.x = dx >= 0 ? half : -half;
    else pos.z = kx + (dz >= 0 ? half : -half);
  }

  const floor = pos.z >= GALLERY.railZ - 0.02 ? 0.38 : COURT_Y + 0.42;
  if (pos.y < floor) pos.y = floor;
}

function springVec(current: THREE.Vector3, velocity: THREE.Vector3, target: THREE.Vector3, omega: number, dt: number): void {
  const [x, vx] = springStep(current.x, velocity.x, target.x, omega, dt);
  const [y, vy] = springStep(current.y, velocity.y, target.y, omega, dt);
  const [z, vz] = springStep(current.z, velocity.z, target.z, omega, dt);
  current.set(x, y, z);
  velocity.set(vx, vy, vz);
}

/** One glide from the approach to the seated view, then springs between seated and a page. */
export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const gl = useThree((s) => s.gl);
  const focus = useReader((s) => s.focus);
  const turning = useReader((s) => s.turning);
  const texturesReady = useReader((s) => s.texturesReady);
  const reducedMotion = useReader((s) => s.reducedMotion);
  const exploring = useReader((s) => s.exploring);
  const coverState = useReader((s) => s.coverState);

  const glide = useRef({ t: 1, v: 0, started: true });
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
  const looking = useRef(false);
  const free = useRef<FreeWalk>({
    live: false,
    yaw: 0,
    pitch: 0,
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
  });
  const scratch = useRef<WalkScratch>({
    euler: new THREE.Euler(0, 0, 0, "YXZ"),
    look: new THREE.Vector3(),
    forward: new THREE.Vector3(),
    right: new THREE.Vector3(),
    wish: new THREE.Vector3(),
    up: new THREE.Vector3(0, 1, 0),
    book: new THREE.Vector3(0, 0.62, 0),
  });
  const aspect = size.width / size.height;
  const poses = useMemo(
    () => ({
      approach: approachPose(aspect),
      closed: closedPose(aspect),
      seated: seatedPose(aspect),
      left: focusPose(1, aspect),
      right: focusPose(-1, aspect),
    }),
    [aspect],
  );

  useEffect(() => {
    invalidate();
  }, [focus, turning, exploring, coverState, invalidate]);

  useEffect(() => {
    const el = gl.domElement;
    el.style.cursor = exploring ? "grab" : "";
    if (!exploring) {
      looking.current = false;
      clearMoveInput();
    }
    return () => {
      el.style.cursor = "";
    };
  }, [exploring, gl]);

  useEffect(() => subscribeMove(() => invalidate()), [invalidate]);

  useEffect(() => bindMoveKeys(), []);

  useEffect(() => {
    const el = gl.domElement;
    const onDown = (e: PointerEvent) => {
      if (!useReader.getState().exploring) return;
      looking.current = true;
      el.style.cursor = "grabbing";
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // A pointer that has already ended cannot be captured.
      }
    };
    const onMove = (e: PointerEvent) => {
      if (!looking.current || !useReader.getState().exploring) return;
      const f = free.current;
      f.yaw -= e.movementX * LOOK_SENS;
      f.pitch = THREE.MathUtils.clamp(f.pitch - e.movementY * LOOK_SENS, -PITCH_LIMIT, PITCH_LIMIT);
      invalidate();
    };
    const onUp = (e: PointerEvent) => {
      if (!looking.current) return;
      looking.current = false;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      el.style.cursor = useReader.getState().exploring ? "grab" : "";
    };
    const onMenu = (e: Event) => e.preventDefault();
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("contextmenu", onMenu);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("contextmenu", onMenu);
    };
  }, [gl, invalidate]);

  useEffect(() => {
    camera.fov = FOV;
    camera.near = 0.05;
    camera.far = 60;
    camera.updateProjectionMatrix();
  }, [camera]);

  useEffect(() => {
    if (!texturesReady || glide.current.started) return;
    if (reducedMotion) {
      glide.current = { t: 1, v: 0, started: true };
      invalidate();
      return;
    }
    const id = window.setTimeout(() => {
      glide.current.started = true;
      invalidate();
    }, 400);
    return () => window.clearTimeout(id);
  }, [texturesReady, reducedMotion, invalidate]);

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)");
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !fine.matches) return;
      if (useReader.getState().reducedMotion || useReader.getState().exploring) return;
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
    if (useReader.getState().exploring) {
      const f = free.current;
      const w = scratch.current;
      if (!f.live) {
        w.euler.setFromQuaternion(camera.quaternion, "YXZ");
        f.yaw = w.euler.y;
        f.pitch = THREE.MathUtils.clamp(w.euler.x, -PITCH_LIMIT, PITCH_LIMIT);
        f.pos.copy(camera.position);
        f.vel.set(0, 0, 0);
        f.live = true;
        glide.current = { t: 1, v: 0, started: true };
      }

      const step = Math.min(dt, 1 / 30);
      let inputX = 0;
      let inputZ = 0;
      let inputY = 0;
      if (moveDown("KeyW") || moveDown("ArrowUp")) inputZ += 1;
      if (moveDown("KeyS") || moveDown("ArrowDown")) inputZ -= 1;
      if (moveDown("KeyD") || moveDown("ArrowRight")) inputX += 1;
      if (moveDown("KeyA") || moveDown("ArrowLeft")) inputX -= 1;
      if (moveDown("KeyE") || moveDown("Space")) inputY += 1;
      if (moveDown("KeyQ") || moveDown("KeyC")) inputY -= 1;

      w.euler.set(f.pitch, f.yaw, 0, "YXZ");
      w.look.set(0, 0, -1).applyEuler(w.euler);
      w.forward.set(w.look.x, 0, w.look.z);
      if (w.forward.lengthSq() < 1e-6) w.forward.set(0, 0, -1);
      else w.forward.normalize();
      w.right.crossVectors(w.up, w.forward).normalize();
      w.wish.set(0, 0, 0).addScaledVector(w.forward, inputZ).addScaledVector(w.right, inputX);
      w.wish.y += inputY;
      const moving = w.wish.lengthSq() > 0;
      if (moving) w.wish.normalize();
      const sprint = moveDown("ShiftLeft") || moveDown("ShiftRight");
      w.wish.multiplyScalar(moving ? (sprint ? SPRINT_SPEED : WALK_SPEED) : 0);
      f.vel.lerp(w.wish, reducedMotion ? 1 : 1 - Math.exp(-10 * step));

      const prevZ = f.pos.z;
      if (f.vel.lengthSq() > 1e-6) f.pos.addScaledVector(f.vel, step);
      containWalk(f.pos, prevZ);

      camera.up.copy(w.up);
      camera.quaternion.setFromEuler(w.euler);
      camera.position.copy(f.pos);

      const c = cam.current;
      c.p.copy(f.pos);
      c.t.copy(f.pos).add(w.look);
      c.u.copy(w.up);
      c.pv.set(0, 0, 0);
      c.tv.set(0, 0, 0);
      c.uv.set(0, 0, 0);
      c.seeded = true;

      applyFog(fog);
      if (anyMoveKey() || looking.current || f.vel.lengthSq() > 0.0004) invalidate();
      return;
    }

    if (free.current.live) {
      free.current.live = false;
      free.current.vel.set(0, 0, 0);
    }

    const g = glide.current;
    if (g.started && g.t < 0.9995) {
      [g.t, g.v] = springStep(g.t, g.v, 1, tuning.glideOmega, Math.min(dt, 1 / 30));
      invalidate();
    } else if (g.started) {
      g.t = 1;
    }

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
    const opening = g.t < 1;
    const from = opening ? poses.approach : desired;
    const to = opening ? seated : desired;

    const par = parallax.current;
    const allowParallax = !reducedMotion && focus === null && turning === null && !opening;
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
    const offset = new THREE.Vector3().subVectors(to.position, to.target);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    const right = new THREE.Vector3().crossVectors(offset, to.up).normalize();
    offset.applyAxisAngle(right, pitch);
    const aimed: Pose = {
      position: to.target.clone().add(offset),
      target: to.target,
      up: to.up,
    };

    const c = cam.current;
    if (!c.seeded) {
      c.p.copy(from.position);
      c.t.copy(from.target);
      c.u.copy(from.up);
      c.seeded = true;
    }

    const step = Math.min(dt, 1 / 30);
    if (opening) {
      c.p.lerpVectors(poses.approach.position, aimed.position, g.t);
      c.t.lerpVectors(poses.approach.target, aimed.target, g.t);
      c.u.lerpVectors(poses.approach.up, aimed.up, g.t).normalize();
    } else if (reducedMotion) {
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
