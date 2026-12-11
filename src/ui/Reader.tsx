"use client";

import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { canStep, visiblePages, type Leaf } from "@/book/leaves";
import {
  BASMALA,
  BASMALA_ENGLISH,
  BOOK_PAGES,
  MUSHAF_PAGES,
  juzForPage,
  showsBasmala,
  type PageSegment,
} from "@/book/samplePages";
import { useReader } from "@/state/reader";
import { Index } from "./Index";
import styles from "./Reader.module.css";

const BookScene = dynamic(() => import("@/scene/BookScene"), { ssr: false });

const BAR_IDLE_MS = 4000;

interface SpreadCopy {
  title: string;
  meta: string;
  segments: PageSegment[];
}

function spreadCopy(leaves: Leaf[], position: number): SpreadCopy {
  const bookPages = visiblePages(leaves, position).map((n) => BOOK_PAGES[n - 1]);
  const arabic = bookPages.find((p) => p.kind === "arabic") ?? bookPages[0];
  const segments = arabic?.segments ?? [];
  const names = [...new Set(segments.map((s) => s.nameLatin))];
  const title = names.join(" · ");
  const first = segments[0];
  const juz = juzForPage(position);
  const meta = first ? `${first.meaning} · page ${position} of ${MUSHAF_PAGES} · juz ${juz}` : "";
  return { title, meta, segments };
}

function EnglishArticles({ segments }: { segments: PageSegment[] }) {
  return (
    <>
      {segments.map((seg) => (
        <article key={`${seg.surah}-${seg.start}`}>
          <h2>
            {seg.nameLatin} {seg.start}–{seg.end}
          </h2>
          {showsBasmala(seg) && <p className={styles.basmala}>{BASMALA_ENGLISH}</p>}
          <ol start={seg.start}>
            {seg.english.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ol>
        </article>
      ))}
    </>
  );
}

function TitleChrome() {
  const leaves = useReader((s) => s.leaves);
  const position = useReader((s) => s.position);
  const side = useReader((s) => s.turnSide);
  const from = spreadCopy(leaves, position);
  const to = side != null ? spreadCopy(leaves, position + side) : from;
  const turning = side != null;
  const rootRef = useRef<HTMLDivElement>(null);
  const fromRef = useRef<HTMLDivElement>(null);
  const toRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const apply = (s: ReturnType<typeof useReader.getState>) => {
      const p = s.turnSide == null ? 0 : s.turnProgress;
      if (rootRef.current) {
        if (s.turnSide == null) rootRef.current.removeAttribute("data-turn-progress");
        else rootRef.current.setAttribute("data-turn-progress", p.toFixed(3));
      }
      if (fromRef.current) fromRef.current.style.opacity = String(s.turnSide == null ? 1 : 1 - p);
      if (toRef.current) toRef.current.style.opacity = String(p);
    };
    apply(useReader.getState());
    return useReader.subscribe(apply);
  }, []);

  return (
    <div ref={rootRef} className={styles.title}>
      <div className={styles.titleStack}>
        <div ref={fromRef} className={styles.titleLayer} style={{ opacity: 1 }}>
          <h1>{from.title}</h1>
          <p className={styles.meta}>{from.meta}</p>
        </div>
        {turning && (
          <div ref={toRef} className={styles.titleLayer} style={{ opacity: 0 }} aria-hidden="true">
            <h1>{to.title}</h1>
            <p className={styles.meta}>{to.meta}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function EnglishPanel() {
  const leaves = useReader((s) => s.leaves);
  const position = useReader((s) => s.position);
  const side = useReader((s) => s.turnSide);
  const from = spreadCopy(leaves, position);
  const to = side != null ? spreadCopy(leaves, position + side) : from;
  const turning = side != null && (from.segments.length > 0 || to.segments.length > 0);
  const crossRef = useRef<HTMLDivElement>(null);
  const fromRef = useRef<HTMLDivElement>(null);
  const toRef = useRef<HTMLDivElement>(null);
  const heightsRef = useRef<{ from: number; to: number } | null>(null);

  useLayoutEffect(() => {
    if (!turning) {
      heightsRef.current = null;
      if (crossRef.current) crossRef.current.style.height = "";
      return;
    }
    heightsRef.current = {
      from: fromRef.current?.offsetHeight ?? 0,
      to: toRef.current?.offsetHeight ?? 0,
    };
    const p = useReader.getState().turnProgress;
    const h = heightsRef.current;
    if (crossRef.current) crossRef.current.style.height = `${h.from + (h.to - h.from) * p}px`;
  }, [turning, from.segments, to.segments]);

  useEffect(() => {
    const apply = (s: ReturnType<typeof useReader.getState>) => {
      const p = s.turnSide == null ? 0 : s.turnProgress;
      if (fromRef.current) fromRef.current.style.opacity = String(s.turnSide == null ? 1 : 1 - p);
      if (toRef.current) toRef.current.style.opacity = String(p);
      const h = heightsRef.current;
      if (crossRef.current && h) crossRef.current.style.height = `${h.from + (h.to - h.from) * p}px`;
      if (crossRef.current && s.turnSide == null) crossRef.current.style.height = "";
    };
    apply(useReader.getState());
    return useReader.subscribe(apply);
  }, []);

  if (from.segments.length === 0 && to.segments.length === 0) return null;

  return (
    <section className={styles.panel} aria-label="English of the open page">
      <div ref={crossRef} className={styles.panelCross}>
        <div ref={fromRef} className={turning ? styles.panelLayer : undefined} style={turning ? { opacity: 1 } : undefined}>
          <div className={styles.inner}>
            <EnglishArticles segments={from.segments} />
          </div>
        </div>
        {turning && (
          <div ref={toRef} className={styles.panelLayer} style={{ opacity: 0 }} aria-hidden="true">
            <div className={styles.inner}>
              <EnglishArticles segments={to.segments} />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function Mark() {
  return (
    <svg className={styles.mark} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 21 L20 7 M20 21 L4 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M2.5 7.5 L12 10 L21.5 7.5"
        stroke="currentColor"
        strokeWidth="1.6"
        fill="none"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Reader() {
  const leaves = useReader((s) => s.leaves);
  const position = useReader((s) => s.position);
  const focus = useReader((s) => s.focus);
  const barVisible = useReader((s) => s.barVisible);
  const navLock = useReader((s) => s.navLock);
  const coverState = useReader((s) => s.coverState);
  const openBook = useReader((s) => s.openBook);
  const requestTurn = useReader((s) => s.requestTurn);
  const mainRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLElement>(null);
  const prevCoverRef = useRef(coverState);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [showEnglish, setShowEnglish] = useState(true);
  const [indexOpen, setIndexOpen] = useState(false);

  const isOpen = coverState === "open";
  const { title, segments } = spreadCopy(leaves, position);
  const canNext = canStep(leaves, position, 1);
  const canPrev = canStep(leaves, position, -1);

  useLayoutEffect(() => {
    useReader.getState().restoreSession();
    setSessionChecked(true);
  }, []);

  useEffect(() => {
    if (prevCoverRef.current !== "open" && coverState === "open") {
      mainRef.current?.focus({ preventScroll: true });
    }
    prevCoverRef.current = coverState;
  }, [coverState]);

  useEffect(() => {
    // No walk control is shown, so the camera stays seated.
    if (useReader.getState().exploring) useReader.getState().setExploring(false);
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => useReader.getState().setReducedMotion(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if (e.key === "Escape") {
        if (indexOpen) setIndexOpen(false);
        else if (useReader.getState().exploring) useReader.getState().setExploring(false);
        else useReader.getState().clearFocus();
        e.preventDefault();
        return;
      }
      if (!typing && (e.key === "/" || e.key === "g" || e.key === "G")) {
        setIndexOpen(true);
        e.preventDefault();
        return;
      }
      if (indexOpen || typing) return;
      if (useReader.getState().exploring) {
        if (e.key.startsWith("Arrow") || e.key === " ") e.preventDefault();
        return;
      }
      // A right-bound book: the next page lies to the left.
      if (e.key === "ArrowLeft" || e.key === "PageDown") requestTurn(1);
      else if (e.key === "ArrowRight" || e.key === "PageUp") requestTurn(-1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, requestTurn, indexOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onMove = (e: PointerEvent) => {
      if (useReader.getState().navLock === "hidden") return;
      if (e.pointerType === "mouse" && e.clientY < 96) useReader.getState().showBar();
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || navLock !== "auto" || !barVisible || indexOpen) return;
    const id = window.setTimeout(() => {
      if (barRef.current?.matches(":hover, :focus-within")) return;
      useReader.getState().hideBar();
    }, BAR_IDLE_MS);
    return () => window.clearTimeout(id);
  }, [isOpen, navLock, barVisible, position, focus, indexOpen]);

  return (
    <main ref={mainRef} tabIndex={-1} className={styles.reader} data-english={(isOpen && showEnglish) || undefined}>
      <div className={styles.stage}>
        {sessionChecked && (
          <BookScene
            label={
              isOpen
                ? `An open mushaf on a wooden rehal, showing ${title || "the Quran"}`
                : "A closed copy of The Holy Quran on a wooden rehal"
            }
          />
        )}
        {sessionChecked && coverState === "closed" && (
          <div className={styles.coverAction}>
            <button type="button" className={styles.openButton} onClick={openBook}>
              Open Quran
            </button>
          </div>
        )}
      </div>

      {isOpen && !(barVisible || indexOpen) && (
        <button
          type="button"
          className={styles.reveal}
          aria-label="Show controls"
          aria-controls="reader-bar"
          aria-expanded={false}
          onClick={() => useReader.getState().setNavLock("shown")}
        >
          <svg className={styles.revealIcon} viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M5 8h14M5 12h14M5 16h14"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          <span className={styles.revealLabel}>Controls</span>
        </button>
      )}
      {isOpen && (
        <header
          ref={barRef}
          id="reader-bar"
          className={styles.bar}
          data-visible={barVisible || indexOpen}
          data-locked={navLock === "hidden" && !indexOpen ? true : undefined}
          onFocus={() => useReader.getState().showBar()}
        >
          <div className={styles.inner}>
            <span className={styles.brand}>
              <Mark />
              Rehal
            </span>
            <TitleChrome />
            <nav className={styles.turns} aria-label="Turn the page">
              <button
                type="button"
                className={styles.secondary}
                aria-pressed={indexOpen}
                onClick={() => setIndexOpen((on) => !on)}
              >
                Index
              </button>
              <button
                type="button"
                className={styles.secondary}
                aria-pressed={showEnglish}
                onClick={() => setShowEnglish((on) => !on)}
              >
                English
              </button>
              <button
                type="button"
                className={styles.secondary}
                aria-controls="reader-bar"
                aria-expanded
                onClick={(e) => {
                  e.currentTarget.blur();
                  useReader.getState().setNavLock("hidden");
                }}
              >
                Hide
              </button>
              <button type="button" className={styles.secondary} onClick={() => requestTurn(-1)} disabled={!canPrev}>
                Previous page
              </button>
              <button type="button" className={styles.primary} onClick={() => requestTurn(1)} disabled={!canNext}>
                Next page
              </button>
            </nav>
          </div>
        </header>
      )}

      {isOpen && showEnglish && <EnglishPanel />}

      {isOpen && (
        <footer className={styles.foot} data-visible={barVisible}>
          <div className={styles.inner}>
            <p className={styles.hint}>
              Tap a page to read it. While it is open, drag it from the outer edge in toward the spine to turn it.
            </p>
            <p className={styles.credit}>
              Arabic text: <a href="https://tanzil.net">Tanzil Project</a>, CC BY 3.0. Transliteration:{" "}
              <a href="https://www.allahsword.com">AllahsWord.com</a>, with permission. English: M. A. S. Abdel Haleem,
              The Qur’an (Oxford University Press), with permission.
            </p>
          </div>
        </footer>
      )}

      {isOpen && segments.length > 0 && (
        <section className={styles.text} aria-live="polite">
          {segments.map((seg) => (
            <article key={`${seg.surah}-${seg.start}`} lang="ar" dir="rtl">
              <h2>{seg.nameArabic}</h2>
              {showsBasmala(seg) && <p>{BASMALA}</p>}
              <ol start={seg.start}>
                {seg.ayahs.map((a, i) => (
                  <li key={i}>{a}</li>
                ))}
              </ol>
            </article>
          ))}
        </section>
      )}

      {isOpen && <Index open={indexOpen} onClose={() => setIndexOpen(false)} />}
    </main>
  );
}
