"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useDrag } from "@use-gesture/react";
import * as THREE from "three";
import { canTurnBack, canTurnForward } from "@/book/leaves";
import { PAGE_H, PAGE_W } from "@/scene/geometry";
import type { LeafPoint } from "@/scene/curl";
import { useReader } from "@/state/reader";
import { createPageHit, type PageHit } from "./pageHit";
import type { TurnEngine, TurnSide } from "./turn";
import { tuning } from "./tuning";

interface Grab {
  side: TurnSide;
  g: LeafPoint;
  startXy: [number, number];
  startY: number;
  /** Past the drag threshold; a release before this springs the leaf back. */
  committed: boolean;
}

/** Pointer down on a page, waiting for enough travel to choose a turn. */
interface Pending {
  hit: PageHit;
  startXy: [number, number];
}

interface Crossfade {
  side: TurnSide;
  t: number;
  landed: boolean;
}

/**
 * Maps pointer, tap, keyboard and button input onto the turn engine. The page
 * follows the pointer on every move; the engine's spring only runs after release.
 *
 * Mushaf binding: next curls the left leaf, back curls the right. From the
 * shelf a drag does nothing; once a page is zoomed, taking its outer edge and
 * pulling it in toward the spine turns that leaf, with the corner under the finger.
 */
export function useTurnInput(
  engine: TurnEngine,
  ink: { value: number },
  left: RefObject<THREE.Group | null>,
  right: RefObject<THREE.Group | null>,
): void {
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const invalidate = useThree((s) => s.invalidate);
  const grab = useRef<Grab | null>(null);
  const pending = useRef<Pending | null>(null);
  const fade = useRef<Crossfade | null>(null);
  const pageHit = useMemo(() => createPageHit(gl, camera, left, right), [gl, camera, left, right]);

  const publishMotion = (progress: number, side: TurnSide | null) => {
    // Quantize so chrome re-renders on visible steps without flooding React every subpixel.
    const quantized = side == null ? 0 : Math.round(progress * 1000) / 1000;
    const s = useReader.getState();
    if (s.turnProgress === quantized && s.turnSide === side) return;
    s.setTurnMotion(quantized, side);
  };

  const startCrossfade = (side: TurnSide) => {
    const s = useReader.getState();
    s.setTurning(side);
    fade.current = { side, t: 0, landed: false };
    publishMotion(0, side);
    invalidate();
  };

  const startTurn = (side: TurnSide, grabY: number) => {
    const s = useReader.getState();
    if (s.reducedMotion) return startCrossfade(side);
    s.setTurning(side);
    engine.turn(side, grabY);
    publishMotion(engine.fold.progress, side);
    invalidate();
  };

  const allowed = (side: TurnSide) => {
    const s = useReader.getState();
    return side === 1 ? canTurnForward(s.leaves, s.position) : canTurnBack(s.position);
  };

  /** Fold progress as the pointer moves from the outer edge in toward the spine. */
  const screenProgress = (side: TurnSide, startX: number, x: number): number => {
    const raw = side === 1 ? x - startX : startX - x;
    return Math.max(0, raw) * ((2 * PAGE_W) / tuning.dragFullTurnPx);
  };

  const beginGrab = (
    side: TurnSide,
    hit: PageHit,
    startXy: [number, number],
    xy: [number, number],
    committed: boolean,
  ) => {
    const s = useReader.getState();
    const g: LeafPoint = { d: Math.max(hit.d, 0.35 * PAGE_W), y: hit.y };
    grab.current = { side, g, startXy, startY: hit.y, committed };
    pending.current = null;
    s.clearHover();
    if (s.reducedMotion) return;
    s.setTurning(side);
    engine.grab(side, g, performance.now());
    const projected = pageHit.project(xy[0], xy[1], side);
    const leafY = projected?.y ?? hit.y;
    // The corner stays on the pointer. A fixed pixel ratio raced it to the spine.
    const qD = projected ? Math.min(g.d, projected.d) : g.d;
    engine.drag({ d: qD, y: leafY }, performance.now());
    publishMotion(engine.fold.progress, side);
    invalidate();
  };

  useEffect(() => {
    const canvas = gl.domElement;
    const fine = window.matchMedia("(pointer: fine)");

    const resetCursor = () => {
      if (canvas.style.cursor === "pointer") canvas.style.cursor = "";
    };

    const clearHover = () => {
      useReader.getState().clearHover();
      resetCursor();
    };

    const hoverReady = (): TurnSide | null => {
      const s = useReader.getState();
      if (
        s.coverState !== "open" ||
        s.focus === null ||
        s.turning !== null ||
        engine.phase !== "rest" ||
        fade.current ||
        grab.current ||
        pending.current
      ) {
        return null;
      }
      return s.focus;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !fine.matches) return;
      if (e.target !== canvas) {
        clearHover();
        return;
      }
      const focus = hoverReady();
      if (focus === null) {
        clearHover();
        return;
      }
      const s = useReader.getState();
      const mark = pageHit.markOnPage(e.clientX, e.clientY, s.leaves, s.position, focus);
      if (!mark) {
        clearHover();
        return;
      }
      s.setHover({ surah: mark.surah, ayah: mark.ayah }, { x: e.clientX, y: e.clientY });
      canvas.style.cursor = "pointer";
    };

    const onLeave = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      clearHover();
    };

    window.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      clearHover();
    };
  }, [engine, gl, pageHit]);

  useDrag(
    ({ first, last, tap, xy, initial, velocity: [vx], direction: [dx], event }) => {
      const s = useReader.getState();
      if (s.coverState !== "open") return;
      event?.preventDefault?.();

      if (tap) {
        if (grab.current) {
          grab.current = null;
          pending.current = null;
          return;
        }
        pending.current = null;
        if (s.focus !== null) {
          if (engine.phase === "rest" && !fade.current) {
            const mark = pageHit.markOnPage(xy[0], xy[1], s.leaves, s.position, s.focus);
            if (mark) {
              s.toggleVerse(mark.surah, mark.ayah);
              return;
            }
          }
          s.clearFocus();
          return;
        }
        const hit = pageHit.hitBook(xy[0], xy[1]);
        if (hit && engine.phase === "rest" && !fade.current) s.focusPage(hit.half);
        else (s.barVisible ? s.hideBar : s.showBar)();
        return;
      }

      // The seated shelf is for looking. A page turns under the finger only once it is zoomed.
      if (s.focus === null) return;

      if (first) {
        grab.current = null;
        pending.current = null;
        s.clearHover();
        if (engine.phase !== "rest" || fade.current) return;
        const hit = pageHit.hitBook(initial[0], initial[1]);
        if (!hit) return;
        pending.current = { hit, startXy: [initial[0], initial[1]] };
        return;
      }

      if (pending.current && !grab.current) {
        const { hit, startXy } = pending.current;
        const dxPx = xy[0] - startXy[0];
        const towardSpine = hit.half === 1 ? dxPx > 0 : dxPx < 0;
        const side: TurnSide = hit.half;
        if (!towardSpine) {
          if (last) pending.current = null;
          return;
        }
        if (!allowed(side)) {
          pending.current = null;
          return;
        }
        // Follow from flat as soon as the finger moves toward the spine; commit past the threshold.
        beginGrab(side, hit, startXy, xy, Math.abs(dxPx) >= tuning.dragThresholdPx);
      }

      const held = grab.current;
      if (!held) {
        if (last) pending.current = null;
        return;
      }

      if (!held.committed && Math.abs(xy[0] - held.startXy[0]) >= tuning.dragThresholdPx) {
        held.committed = true;
      }

      const travel = screenProgress(held.side, held.startXy[0], xy[0]);
      // Next completes rightward, toward the spine (+dx). Back completes leftward (−dx).
      const towardComplete = held.side === 1 ? 1 : -1;
      const flick = vx * dx * towardComplete > tuning.flickVelocity;

      if (s.reducedMotion) {
        if (last) {
          if (held.committed && (travel > 0.08 * PAGE_W || flick)) {
            const focus = useReader.getState().focus;
            if (focus !== null) useReader.setState({ pendingFocus: focus });
            startCrossfade(held.side);
          }
          grab.current = null;
          pending.current = null;
        }
        return;
      }

      const projected = pageHit.project(xy[0], xy[1], held.side);
      const leafY = projected?.y ?? held.startY;
      const qD = projected ? Math.min(held.g.d, projected.d) : held.g.d - travel;
      engine.drag({ d: qD, y: leafY }, performance.now());
      publishMotion(engine.fold.progress, held.side);
      if (last) {
        // Before the threshold a release always returns the leaf, like a cancelled turn.
        engine.release(flick, performance.now(), held.committed);
        const focus = useReader.getState().focus;
        if (engine.phase === "settling" && focus !== null) {
          useReader.setState({ pendingFocus: focus });
        }
        grab.current = null;
        pending.current = null;
      }
      invalidate();
    },
    {
      target: gl.domElement,
      filterTaps: true,
      pointer: { touch: true, capture: true },
      eventOptions: { passive: false },
    },
  );

  // Keyboard and the control bar ask through the store.
  const request = useReader((s) => s.request);
  useEffect(() => {
    if (!request) return;
    useReader.getState().clearRequest();
    if (engine.phase !== "rest" || fade.current) return;
    startTurn(request.side, PAGE_H * 0.18);
    // startTurn reads the store and the engine; neither changes identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);

  useFrame((_, dt) => {
    const step = Math.min(dt, 1 / 20);
    const outcome = engine.step(step);
    // Book owns the landed handoff so textures and uniforms update before draw.
    if (outcome === "returned") useReader.getState().setTurning(null);

    if (engine.active) {
      publishMotion(engine.fold.progress, engine.side);
      invalidate();
    } else if (outcome === "returned") {
      publishMotion(0, null);
    }

    const f = fade.current;
    if (f) {
      f.t += (step * 1000) / tuning.crossfadeMs;
      if (!f.landed && f.t >= 1) {
        f.landed = true;
        useReader.getState().land(f.side);
      }
      if (!f.landed) publishMotion(Math.min(1, f.t), f.side);
      ink.value = f.t < 1 ? 1 - f.t : Math.min(1, f.t - 1);
      if (f.t >= 2) {
        ink.value = 1;
        fade.current = null;
        publishMotion(0, null);
      }
      invalidate();
    }
  });
}
