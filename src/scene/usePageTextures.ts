import { useEffect, useMemo, useRef, useState } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  clearPageMarks,
  drawBookPage,
  drawPaper,
  PAGE_DRAW_REVISION,
  setPageMarks,
  type PaintedAyah,
} from "@/book/pageTexture";
import { BOOK_PAGES, MUSHAF_PAGES, type BookPage } from "@/book/samplePages";
import { PAGE_H, PAGE_W } from "./geometry";
import { useReader } from "@/state/reader";

const PAGE_CANVAS = "pageCanvas";
const BAKED_AYAH = "bakedAyah";

function ayahKey(verse: PaintedAyah | null): string {
  return verse ? `${verse.surah}:${verse.ayah}` : "";
}

function paintKey(open: PaintedAyah | null, hover: PaintedAyah | null): string {
  return `${ayahKey(open)}|${ayahKey(hover)}`;
}

/** The verse, when this face actually prints it. */
function ayahOnPage(page: BookPage, verse: PaintedAyah | null): PaintedAyah | null {
  if (!verse) return null;
  const onPage = page.segments.some(
    (seg) => seg.surah === verse.surah && verse.ayah >= seg.start && verse.ayah <= seg.end,
  );
  return onPage ? verse : null;
}

function pageFonts(): { family: string; latin: string } {
  const root = getComputedStyle(document.documentElement);
  const family = root.getPropertyValue("--font-mushaf").trim() || "serif";
  const latin = root.getPropertyValue("--font-latin").trim() || "serif";
  return { family, latin };
}

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, anisotropy: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  draw(ctx);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = anisotropy;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.userData[PAGE_CANVAS] = c;
  return t;
}

/** Repaint one cached face so the open ayah and hovered ring stay current. */
function redrawFace(
  tex: THREE.Texture,
  bookPage: number,
  page: BookPage,
  family: string,
  latin: string,
  verse: PaintedAyah | null,
  hover: PaintedAyah | null,
): boolean {
  const canvas = tex.userData[PAGE_CANVAS] as HTMLCanvasElement | undefined;
  const ctx = canvas?.getContext("2d");
  if (!canvas || !ctx) return false;
  const open = ayahOnPage(page, verse);
  const hovered = ayahOnPage(page, hover);
  const key = paintKey(open, hovered);
  if (tex.userData[BAKED_AYAH] === key) return false;
  setPageMarks(bookPage, drawBookPage(ctx, canvas.width, canvas.height, page, family, latin, open, hovered));
  tex.userData[BAKED_AYAH] = key;
  tex.needsUpdate = true;
  return true;
}

/** Sized to the page as it appears on this screen, at device pixel ratio. */
function textureSize(): [number, number] {
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  const h = Math.round(Math.min(2048, Math.max(1024, window.innerHeight * 0.92 * dpr)));
  return [Math.round((h * PAGE_W) / PAGE_H), h];
}

/** Faces around the open mushaf page, nearest first, so a jump paints the spread first. */
function neededFaces(mushafPage: number): number[] {
  const order: number[] = [];
  const add = (m: number) => {
    if (m < 1 || m > MUSHAF_PAGES) return;
    order.push(2 * m - 1, 2 * m);
  };
  add(mushafPage);
  add(mushafPage + 1);
  add(mushafPage - 1);
  add(mushafPage + 2);
  add(mushafPage - 2);
  return [...new Set(order)];
}

export interface PageTextures {
  paper: THREE.Texture;
  /** By 1-based book page number; empty until the mushaf face has loaded. */
  pages: Map<number, THREE.Texture>;
}

export function usePageTextures(): PageTextures {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const position = useReader((s) => s.position);
  const verse = useReader((s) => s.verse);
  const hover = useReader((s) => s.hover);
  const verseRef = useRef(verse);
  verseRef.current = verse;
  const hoverRef = useRef(hover);
  hoverRef.current = hover;
  const anisotropy = gl.capabilities.getMaxAnisotropy();
  const size = useMemo(textureSize, []);
  const cache = useRef(new Map<number, THREE.Texture>());
  const cacheKey = useRef("");

  const paper = useMemo(
    () => canvasTexture(size[0], size[1], (ctx) => drawPaper(ctx, size[0], size[1]), anisotropy),
    [size, anisotropy],
  );
  const [pages, setPages] = useState<Map<number, THREE.Texture>>(() => new Map());

  useEffect(() => {
    let cancelled = false;
    let frame = 0;
    const { family, latin } = pageFonts();
    const want = neededFaces(position);

    const paint = (n: number) => {
      const page = BOOK_PAGES[n - 1];
      if (!page) return;
      const open = ayahOnPage(page, verseRef.current);
      const hovered = ayahOnPage(page, hoverRef.current);
      const tex = canvasTexture(size[0], size[1], (ctx) => {
        setPageMarks(n, drawBookPage(ctx, size[0], size[1], page, family, latin, open, hovered));
      }, anisotropy);
      tex.userData[BAKED_AYAH] = paintKey(open, hovered);
      cache.current.set(n, tex);
    };

    const yieldFrame = () =>
      new Promise<void>((resolve) => {
        frame = requestAnimationFrame(() => resolve());
      });

    document.fonts
      .load(`64px ${family}`, "بِسْمِ ٱللَّهِ ١٢٣")
      .then(() => document.fonts.load(`32px ${latin}`, "Bismi-LLâhir-Raḥmânir-Raḥeem ‘q̇ḍẓġ k͜h"))
      .catch(() => [])
      .then(async () => {
        if (cancelled) return;
        const key = `${size[0]}x${size[1]}:${anisotropy}:r${PAGE_DRAW_REVISION}`;
        if (cacheKey.current !== key) {
          cache.current.forEach((t) => t.dispose());
          cache.current.clear();
          clearPageMarks();
          cacheKey.current = key;
        }
        for (const n of want) {
          if (cancelled) return;
          if (!cache.current.has(n)) {
            paint(n);
            setPages(new Map(cache.current));
            invalidate();
            await yieldFrame();
          }
        }
        if (cancelled) return;
        const keep = new Set(want);
        for (const [n, tex] of cache.current) {
          if (keep.has(n)) continue;
          tex.dispose();
          cache.current.delete(n);
          clearPageMarks(n);
        }
        setPages(new Map(cache.current));
        invalidate();
      });

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [position, size, anisotropy, invalidate]);

  useEffect(() => {
    const { family, latin } = pageFonts();
    let dirty = false;
    for (const [n, tex] of cache.current) {
      const page = BOOK_PAGES[n - 1];
      if (!page) continue;
      if (redrawFace(tex, n, page, family, latin, verse, hover)) dirty = true;
    }
    if (dirty) invalidate();
  }, [verse, hover, invalidate]);

  useEffect(
    () => () => {
      cache.current.forEach((t) => t.dispose());
      cache.current.clear();
      clearPageMarks();
    },
    [],
  );
  useEffect(() => () => paper.dispose(), [paper]);

  return { paper, pages };
}
