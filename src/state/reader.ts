import { create } from "zustand";
import { BOOK_PAGES, JUZ, MUSHAF_PAGES, SURAHS } from "@/book/samplePages";
import { buildLeaves, canStep, canTurnBack, canTurnForward, initialPosition, type Leaf } from "@/book/leaves";
import type { TurnSide } from "@/turn/turn";

export type TurnRequest = { side: TurnSide; id: number } | null;

/** `auto` fades the bar. `shown` and `hidden` stay until the reader changes them. */
export type NavLock = "auto" | "shown" | "hidden";

export type CoverState = "closed" | "opening" | "open";

/** The verse whose meaning is open. Not stored in the tab session. */
export interface OpenVerse {
  surah: number;
  ayah: number;
}

/** Client coordinates of the pointer that is over a verse circle. */
export interface HoverPoint {
  x: number;
  y: number;
}

const SESSION_KEY = "rehal:tab-state";

interface TabSession {
  open: boolean;
  position: number;
}

function readTabSession(): TabSession | null {
  try {
    if (typeof window === "undefined") return null;
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TabSession>;
    if (parsed.open !== true || typeof parsed.position !== "number" || !Number.isFinite(parsed.position)) {
      return null;
    }
    const position = Math.max(1, Math.min(MUSHAF_PAGES, Math.round(parsed.position)));
    return { open: true, position };
  } catch {
    return null;
  }
}

function writeTabSession(position: number): void {
  try {
    if (typeof window === "undefined") return;
    const clamped = Math.max(1, Math.min(MUSHAF_PAGES, Math.round(position)));
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify({ open: true, position: clamped }));
  } catch {
    // Unavailable storage must not block reading.
  }
}

interface ReaderState {
  leaves: Leaf[];
  position: number;
  /** A side is set while a leaf is off its stack, so the scene can lift it. */
  turning: TurnSide | null;
  /** 0 at rest, 1 when the leaf lies on the far side; chrome follows this. */
  turnProgress: number;
  /** Side of the in-flight turn; null when the leaf is at rest. */
  turnSide: TurnSide | null;
  /** Turns asked for by the keyboard or the bar; the scene runs them. */
  request: TurnRequest;
  /** Which open page is face-on, or null for the seated spread. */
  focus: TurnSide | null;
  /** Applied in `land` so a turn from a zoomed page finishes on the new page. */
  pendingFocus: TurnSide | null;
  barVisible: boolean;
  /** Whether the top bar follows the idle fade or stays put. */
  navLock: NavLock;
  reducedMotion: boolean;
  coverState: CoverState;
  /** Meaning open on the zoomed page, or null. */
  verse: OpenVerse | null;
  /** Numbered circle under the mouse on a focused page, or null. */
  hover: OpenVerse | null;
  /** Pointer position for the hover label, or null. */
  hoverPoint: HoverPoint | null;

  setTurning: (side: TurnSide | null) => void;
  setTurnMotion: (progress: number, side: TurnSide | null) => void;
  land: (side: TurnSide) => void;
  requestTurn: (side: TurnSide) => void;
  clearRequest: () => void;
  focusPage: (side: TurnSide) => void;
  clearFocus: () => void;
  step: (dir: TurnSide) => void;
  goToPosition: (mushafPage: number) => void;
  goToSurah: (n: number) => void;
  goToJuz: (n: number) => void;
  showBar: () => void;
  hideBar: () => void;
  setNavLock: (lock: NavLock) => void;
  setReducedMotion: (on: boolean) => void;
  /** Opens that verse, or closes it when it is already open. */
  toggleVerse: (surah: number, ayah: number) => void;
  closeVerse: () => void;
  setHover: (hover: OpenVerse, point: HoverPoint) => void;
  clearHover: () => void;
  openBook: () => void;
  finishOpening: () => void;
  restoreSession: () => void;
}

export const useReader = create<ReaderState>((set, get) => ({
  leaves: buildLeaves(BOOK_PAGES.length),
  position: initialPosition(),
  turning: null,
  turnProgress: 0,
  turnSide: null,
  request: null,
  focus: null,
  pendingFocus: null,
  barVisible: true,
  navLock: "auto",
  reducedMotion: false,
  coverState: "closed",
  verse: null,
  hover: null,
  hoverPoint: null,

  setTurning: (turning) =>
    set(
      turning === null
        ? { turning, turnProgress: 0, turnSide: null }
        : { turning, turnSide: turning, verse: null, hover: null, hoverPoint: null },
    ),
  setTurnMotion: (turnProgress, turnSide) => set({ turnProgress, turnSide }),
  land: (side) =>
    set((s) => {
      const nextPosition = s.position + side;
      if (s.coverState === "open") writeTabSession(nextPosition);
      return {
        position: nextPosition,
        turning: null,
        turnProgress: 0,
        turnSide: null,
        focus: s.pendingFocus ?? s.focus,
        pendingFocus: null,
        verse: null,
        hover: null,
        hoverPoint: null,
      };
    }),
  requestTurn: (side) => {
    const s = get();
    if (s.coverState !== "open" || s.turning !== null || s.request !== null) return;
    if (s.focus !== null) {
      s.step(side);
      return;
    }
    const allowed = side === 1 ? canTurnForward(s.leaves, s.position) : canTurnBack(s.position);
    if (allowed) set({ request: { side, id: Date.now() } });
  },
  clearRequest: () => set({ request: null }),
  focusPage: (side) => {
    if (get().coverState !== "open") return;
    set((s) => ({ focus: side, barVisible: s.navLock === "shown", hover: null, hoverPoint: null }));
  },
  clearFocus: () =>
    set((s) => ({
      focus: null,
      pendingFocus: null,
      verse: null,
      hover: null,
      hoverPoint: null,
      barVisible: s.navLock !== "hidden",
    })),
  step: (dir) => {
    const s = get();
    if (s.coverState !== "open" || s.focus === null || s.turning !== null || s.request !== null) return;
    if (!canStep(s.leaves, s.position, dir)) return;
    const side: TurnSide = dir;
    set({ pendingFocus: s.focus, request: { side, id: Date.now() }, barVisible: s.navLock === "shown" });
  },
  goToPosition: (mushafPage) => {
    const page = Math.max(1, Math.min(MUSHAF_PAGES, Math.round(mushafPage)));
    if (get().coverState === "open") writeTabSession(page);
    set({
      position: page,
      turning: null,
      turnProgress: 0,
      turnSide: null,
      request: null,
      focus: null,
      pendingFocus: null,
      verse: null,
      hover: null,
      hoverPoint: null,
    });
  },
  goToSurah: (n) => {
    const surah = SURAHS[n - 1];
    if (surah) get().goToPosition(surah.startPage);
  },
  goToJuz: (n) => {
    const juz = JUZ[n - 1];
    if (juz) get().goToPosition(juz.page);
  },
  showBar: () => {
    if (get().navLock === "hidden") return;
    set({ barVisible: true });
  },
  hideBar: () => {
    if (get().navLock === "shown") return;
    set({ barVisible: false });
  },
  setNavLock: (navLock) => set({ navLock, barVisible: navLock !== "hidden" }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  toggleVerse: (surah, ayah) =>
    set((s) => ({
      verse: s.verse?.surah === surah && s.verse.ayah === ayah ? null : { surah, ayah },
    })),
  closeVerse: () => set({ verse: null }),
  setHover: (hover, hoverPoint) =>
    set((s) => {
      const sameAyah = s.hover?.surah === hover.surah && s.hover.ayah === hover.ayah;
      const samePoint = s.hoverPoint?.x === hoverPoint.x && s.hoverPoint?.y === hoverPoint.y;
      if (sameAyah && samePoint) return s;
      // Keep the ayah object stable so page textures redraw only when the circle changes.
      return { hover: sameAyah ? s.hover : hover, hoverPoint };
    }),
  clearHover: () =>
    set((s) => (s.hover === null && s.hoverPoint === null ? s : { hover: null, hoverPoint: null })),
  openBook: () => {
    const s = get();
    if (s.coverState !== "closed") return;
    if (s.reducedMotion) {
      writeTabSession(s.position);
      set({ coverState: "open", barVisible: s.navLock !== "hidden" });
    } else {
      set({ coverState: "opening" });
    }
  },
  finishOpening: () => {
    const s = get();
    if (s.coverState !== "opening") return;
    writeTabSession(s.position);
    set({ coverState: "open", barVisible: s.navLock !== "hidden" });
  },
  restoreSession: () => {
    const saved = readTabSession();
    if (!saved) return;
    set({
      coverState: "open",
      position: saved.position,
      turning: null,
      turnProgress: 0,
      turnSide: null,
      request: null,
      focus: null,
      pendingFocus: null,
      hover: null,
      hoverPoint: null,
    });
  },
}));
