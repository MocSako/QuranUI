"use client";

import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { canStep, visiblePages, type Leaf } from "@/book/leaves";
import {
  BASMALA,
  BASMALA_ENGLISH,
  BOOK_PAGES,
  MUSHAF_PAGES,
  juzForPage,
  showsBasmala,
  verseMeaning,
  type PageSegment,
} from "@/book/samplePages";
import { useReader } from "@/state/reader";
import { Index } from "./Index";
import styles from "./Reader.module.css";

const BookScene = dynamic(() => import("@/scene/BookScene"), { ssr: false });

const BAR_IDLE_MS = 4000;
const READ_HINT_MS = 5000;
const READ_HINT_KEY = "rehal:read-hint";
const WELCOME_KEY = "rehal:welcome-seen";

const HOW_TO_READ = [
  "Open the Quran from the closed book.",
  "Tap a page to read it.",
  "On an open page, tap a verse marker for the meaning.",
  "Drag from the outer edge in toward the spine to turn.",
  "Use Index to go to a surah, juz, or page.",
] as const;

function readWelcomeSeen(): boolean {
  try {
    return window.localStorage.getItem(WELCOME_KEY) === "seen";
  } catch {
    return false;
  }
}

function writeWelcomeSeen(): void {
  try {
    window.localStorage.setItem(WELCOME_KEY, "seen");
  } catch {
    // Unavailable storage must not block reading.
  }
}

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

function VerseCard() {
  const verse = useReader((s) => s.verse);
  const focus = useReader((s) => s.focus);
  const closeVerse = useReader((s) => s.closeVerse);
  if (!verse || focus == null) return null;
  const meaning = verseMeaning(verse.surah, verse.ayah);
  if (!meaning) return null;
  const label = `${meaning.nameLatin} ${verse.ayah}`;
  return (
    <section className={styles.verse} role="status" aria-label={`Meaning of ${label}`}>
      <div className={styles.verseHead}>
        <h2>{label}</h2>
        <button type="button" className={styles.secondary} onClick={closeVerse}>
          Close
        </button>
      </div>
      <p>{meaning.english}</p>
    </section>
  );
}

function Attribution() {
  return (
    <>
      <p className={styles.hint}>
        Tap a page to read it. On an open page, tap a verse marker for the meaning. Drag from the outer edge in toward the spine to turn.
      </p>
      <p className={styles.credit}>
        Arabic text: <a href="https://tanzil.net">Tanzil Project</a>, CC BY 3.0. Transliteration:{" "}
        <a href="https://www.allahsword.com">AllahsWord.com</a>, with permission. English: M. A. S. Abdel Haleem,
        The Qur’an (Oxford University Press), with permission.
      </p>
    </>
  );
}

function SourcesSheet({
  onClose,
  closeRef,
}: {
  onClose: () => void;
  closeRef: RefObject<HTMLButtonElement | null>;
}) {
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const sheet = sheetRef.current;
    if (!sheet) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const items = [...sheet.querySelectorAll<HTMLElement>("button, a[href]")].filter(
        (el) => !el.hasAttribute("disabled"),
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeRef]);

  return (
    <>
      <div className={styles.sourcesBackdrop} onClick={onClose} />
      <div
        ref={sheetRef}
        id="reader-sources"
        className={styles.sources}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sources-title"
      >
        <div className={styles.sourcesHead}>
          <h2 id="sources-title">Sources</h2>
          <button ref={closeRef} type="button" className={styles.secondary} onClick={onClose}>
            Close
          </button>
        </div>
        <Attribution />
      </div>
    </>
  );
}

function WelcomeDialog({
  onClose,
  continueRef,
}: {
  onClose: () => void;
  continueRef: RefObject<HTMLButtonElement | null>;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    continueRef.current?.focus();
    const dialog = dialogRef.current;
    if (!dialog) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const items = [...dialog.querySelectorAll<HTMLElement>("button, a[href]")].filter(
        (el) => !el.hasAttribute("disabled"),
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [continueRef]);

  return (
    <>
      <div className={styles.welcomeBackdrop} onClick={onClose} />
      <div
        ref={dialogRef}
        id="reader-welcome"
        className={styles.welcome}
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-greeting"
      >
        <p id="welcome-greeting" className={styles.welcomeGreeting} lang="ar" dir="rtl">
          السلام عليكم
        </p>
        <p className={styles.welcomeGreetingLatin}>Assalamu alaikum</p>
        <p className={styles.welcomeIntro}>
          I'm Moctar. I made this so you can read the Quran with the feeling of sitting with the book itself: the
          closed cover, the pages that turn, the quiet of being with a mushaf. The aim is that presence, and the
          intention that comes with it.
        </p>
        <p className={styles.welcomeHowLabel}>How to read</p>
        <ul className={styles.welcomeHow}>
          {HOW_TO_READ.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p className={styles.welcomeDua}>
          May Allah bless your journey in learning the Quran. JazakAllahu Khairan.
        </p>
        <div className={styles.welcomeActions}>
          <button type="button" className={styles.welcomeClose} onClick={onClose}>
            Close
          </button>
          <button ref={continueRef} type="button" className={styles.welcomeContinue} onClick={onClose}>
            Continue
          </button>
        </div>
      </div>
    </>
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
  const sourcesButtonRef = useRef<HTMLButtonElement>(null);
  const sourcesCloseRef = useRef<HTMLButtonElement>(null);
  const aboutButtonRef = useRef<HTMLButtonElement>(null);
  const welcomeContinueRef = useRef<HTMLButtonElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const returnSourcesFocus = useRef(false);
  const returnWelcomeFocus = useRef<"open" | "about" | null>(null);
  const prevCoverRef = useRef(coverState);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [indexOpen, setIndexOpen] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [welcomeSeen, setWelcomeSeen] = useState(true);
  const [phone, setPhone] = useState(false);
  const [readHint, setReadHint] = useState(false);

  const isOpen = coverState === "open";
  const firstVisit = sessionChecked && !welcomeSeen && coverState === "closed";
  const welcomeOpen = firstVisit || aboutOpen;
  const { title, segments } = spreadCopy(leaves, position);
  const canNext = canStep(leaves, position, 1);
  const canPrev = canStep(leaves, position, -1);

  useLayoutEffect(() => {
    useReader.getState().restoreSession();
    setWelcomeSeen(readWelcomeSeen());
    setSessionChecked(true);
  }, []);

  useLayoutEffect(() => {
    const query = window.matchMedia("(max-width: 699px)");
    const apply = () => setPhone(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (!phone) setSourcesOpen(false);
  }, [phone]);

  useEffect(() => {
    const markSeen = () => {
      try {
        window.sessionStorage.setItem(READ_HINT_KEY, "seen");
      } catch {
        // Unavailable storage must not block reading.
      }
    };
    if (!phone || !isOpen) {
      setReadHint(false);
      return;
    }
    if (focus != null) {
      setReadHint(false);
      markSeen();
      return;
    }
    try {
      if (window.sessionStorage.getItem(READ_HINT_KEY) === "seen") return;
    } catch {
      // Unavailable storage should not hide the hint.
    }
    setReadHint(true);
    const id = window.setTimeout(() => {
      setReadHint(false);
      markSeen();
    }, READ_HINT_MS);
    return () => window.clearTimeout(id);
  }, [phone, isOpen, focus]);

  useEffect(() => {
    if (sourcesOpen) return;
    if (!returnSourcesFocus.current) return;
    returnSourcesFocus.current = false;
    sourcesButtonRef.current?.focus();
  }, [sourcesOpen]);

  useEffect(() => {
    if (welcomeOpen) return;
    const restore = returnWelcomeFocus.current;
    if (!restore) return;
    returnWelcomeFocus.current = null;
    if (restore === "open") openButtonRef.current?.focus();
    else aboutButtonRef.current?.focus();
  }, [welcomeOpen]);

  function closeSources(restoreFocus: boolean) {
    returnSourcesFocus.current = restoreFocus;
    setSourcesOpen(false);
  }

  function closeWelcome(restore: "open" | "about") {
    writeWelcomeSeen();
    setWelcomeSeen(true);
    returnWelcomeFocus.current = restore;
    setAboutOpen(false);
  }

  function openAbout() {
    setSourcesOpen(false);
    setIndexOpen(false);
    useReader.getState().closeVerse();
    setAboutOpen(true);
  }

  useEffect(() => {
    if (prevCoverRef.current !== "open" && coverState === "open") {
      mainRef.current?.focus({ preventScroll: true });
    }
    prevCoverRef.current = coverState;
  }, [coverState]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => useReader.getState().setReducedMotion(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      if (e.key === "Escape") {
        if (welcomeOpen) {
          closeWelcome(firstVisit ? "open" : "about");
          e.preventDefault();
          return;
        }
        if (!isOpen) return;
        if (sourcesOpen) {
          returnSourcesFocus.current = true;
          setSourcesOpen(false);
        } else if (indexOpen) setIndexOpen(false);
        else if (useReader.getState().verse) useReader.getState().closeVerse();
        else useReader.getState().clearFocus();
        e.preventDefault();
        return;
      }
      if (!isOpen) return;
      if (!typing && (e.key === "/" || e.key === "g" || e.key === "G")) {
        setSourcesOpen(false);
        setAboutOpen(false);
        setIndexOpen(true);
        useReader.getState().closeVerse();
        e.preventDefault();
        return;
      }
      if (indexOpen || sourcesOpen || aboutOpen || typing) return;
      // A right-bound book: the next page lies to the left.
      if (e.key === "ArrowLeft" || e.key === "PageDown") requestTurn(1);
      else if (e.key === "ArrowRight" || e.key === "PageUp") requestTurn(-1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, requestTurn, indexOpen, sourcesOpen, aboutOpen, welcomeOpen, firstVisit]);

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
    if (!isOpen || navLock !== "auto" || !barVisible || indexOpen || sourcesOpen || aboutOpen) return;
    const id = window.setTimeout(() => {
      if (barRef.current?.matches(":hover, :focus-within")) return;
      useReader.getState().hideBar();
    }, BAR_IDLE_MS);
    return () => window.clearTimeout(id);
  }, [isOpen, navLock, barVisible, position, focus, indexOpen, sourcesOpen, aboutOpen]);

  return (
    <main
      ref={mainRef}
      tabIndex={-1}
      className={styles.reader}
      data-open={isOpen || undefined}
      data-index={indexOpen || undefined}
      data-welcome={welcomeOpen || undefined}
    >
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
        {sessionChecked && coverState === "closed" && !welcomeOpen && (
          <div className={styles.coverAction}>
            <button ref={openButtonRef} type="button" className={styles.openButton} onClick={openBook}>
              Open Quran
            </button>
          </div>
        )}
        {isOpen && phone && readHint && focus == null && (
          <p className={styles.readHint}>Tap a page to read it.</p>
        )}
      </div>

      {isOpen && !(barVisible || indexOpen || sourcesOpen || aboutOpen) && (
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
          data-visible={barVisible || indexOpen || sourcesOpen || aboutOpen}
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
                className={`${styles.secondary} ${styles.indexControl}`}
                aria-pressed={indexOpen}
                onClick={() => {
                  setSourcesOpen(false);
                  setAboutOpen(false);
                  setIndexOpen((on) => !on);
                  useReader.getState().closeVerse();
                }}
              >
                Index
              </button>
              <button
                type="button"
                className={`${styles.secondary} ${styles.hideControl}`}
                aria-label="Hide"
                aria-controls="reader-bar"
                aria-expanded
                onClick={(e) => {
                  e.currentTarget.blur();
                  setSourcesOpen(false);
                  setAboutOpen(false);
                  useReader.getState().setNavLock("hidden");
                }}
              >
                <span className={styles.controlWide} aria-hidden="true">Hide</span>
                <span className={styles.controlPhone} aria-hidden="true">
                  ×
                </span>
              </button>
              <button
                type="button"
                className={`${styles.secondary} ${styles.prevControl}`}
                aria-label="Previous page"
                onClick={() => {
                  setSourcesOpen(false);
                  setAboutOpen(false);
                  requestTurn(-1);
                }}
                disabled={!canPrev}
              >
                <span className={styles.controlWide} aria-hidden="true">Previous page</span>
                <span className={styles.controlPhone} aria-hidden="true">Prev</span>
              </button>
              <button
                type="button"
                className={`${styles.primary} ${styles.nextControl}`}
                aria-label="Next page"
                onClick={() => {
                  setSourcesOpen(false);
                  setAboutOpen(false);
                  requestTurn(1);
                }}
                disabled={!canNext}
              >
                <span className={styles.controlWide} aria-hidden="true">Next page</span>
                <span className={styles.controlPhone} aria-hidden="true">Next</span>
              </button>
              {phone && (
                <button
                  ref={sourcesButtonRef}
                  type="button"
                  className={`${styles.secondary} ${styles.sourcesControl}`}
                  aria-label="Sources"
                  aria-expanded={sourcesOpen}
                  aria-controls="reader-sources"
                  onClick={() => {
                    setAboutOpen(false);
                    if (sourcesOpen) closeSources(true);
                    else {
                      setIndexOpen(false);
                      useReader.getState().closeVerse();
                      setSourcesOpen(true);
                    }
                  }}
                >
                  i
                </button>
              )}
              <button
                ref={aboutButtonRef}
                type="button"
                className={phone ? `${styles.secondary} ${styles.aboutControl}` : styles.secondary}
                aria-label={phone ? "About" : undefined}
                aria-pressed={aboutOpen}
                aria-expanded={aboutOpen}
                aria-controls="reader-welcome"
                onClick={() => {
                  if (aboutOpen) closeWelcome("about");
                  else openAbout();
                }}
              >
                About
              </button>
            </nav>
          </div>
        </header>
      )}

      {isOpen && <VerseCard />}

      {isOpen && phone && focus != null && navLock !== "hidden" && (
        <div className={styles.edgeTurns}>
          <div
            className={`${styles.edgeTurnBackdrop} ${styles.edgeNextBackdrop}`}
            aria-hidden="true"
          />
          <button
            type="button"
            className={`${styles.edgeTurn} ${styles.edgeNext}`}
            aria-label="Next page"
            disabled={!canNext}
            onClick={() => {
              setSourcesOpen(false);
              setAboutOpen(false);
              requestTurn(1);
            }}
          >
            <span className={styles.edgeTurnGlyph} aria-hidden="true">
              ‹
            </span>
          </button>
          <div
            className={`${styles.edgeTurnBackdrop} ${styles.edgePrevBackdrop}`}
            aria-hidden="true"
          />
          <button
            type="button"
            className={`${styles.edgeTurn} ${styles.edgePrev}`}
            aria-label="Previous page"
            disabled={!canPrev}
            onClick={() => {
              setSourcesOpen(false);
              setAboutOpen(false);
              requestTurn(-1);
            }}
          >
            <span className={styles.edgeTurnGlyph} aria-hidden="true">
              ›
            </span>
          </button>
        </div>
      )}

      {isOpen && !phone && (
        <footer className={styles.foot} data-visible={barVisible}>
          <div className={styles.inner}>
            <Attribution />
          </div>
        </footer>
      )}

      {isOpen && phone && sourcesOpen && (
        <SourcesSheet onClose={() => closeSources(true)} closeRef={sourcesCloseRef} />
      )}

      {welcomeOpen && (
        <WelcomeDialog
          onClose={() => closeWelcome(firstVisit ? "open" : "about")}
          continueRef={welcomeContinueRef}
        />
      )}

      {isOpen && segments.length > 0 && (
        <section className={styles.text} aria-live="polite">
          {segments.map((seg) => (
            <article key={`${seg.surah}-${seg.start}`} lang="ar" dir="rtl">
              <h2>{seg.nameArabic}</h2>
              {showsBasmala(seg) && (
                <p>
                  {BASMALA}{" "}
                  <span lang="en" dir="ltr">
                    {BASMALA_ENGLISH}
                  </span>
                </p>
              )}
              <ol start={seg.start}>
                {seg.ayahs.map((a, i) => (
                  <li key={i}>
                    <span>{a}</span>{" "}
                    <span lang="en" dir="ltr">
                      {seg.english[i]}
                    </span>
                  </li>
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
