# Phone edge turn arrows Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On a phone, while a page is zoomed, show tall left/right edge strips that turn the leaf and idle-fade with the existing chrome.

**Architecture:** Two HTML buttons in `Reader` call the existing `requestTurn` path. They render only at the phone breakpoint when the book is open and a page is focused, and they share the thumb bar’s visible / faded / locked-hidden rules. CSS places soft full-height strips on the outer margins above the scene and below the verse card and thumb bar.

**Tech Stack:** Next.js 15, React 19, CSS modules, existing Zustand reader store (`requestTurn`, `focus`, `barVisible`, `navLock`).

## Global Constraints

- Phone only: `max-width: 699px`, book open, page focused (zoomed).
- Left strip = forward (`requestTurn(1)`). Right strip = back (`requestTurn(-1)`).
- Idle-fade and pointer-events match the thumb bar; when chrome is hidden, strips do not receive taps.
- Prev, Next, drag-turn, medallions, Index, and Sources stay as they are.
- No new reader-store fields and no session writes.
- Wide layout (700px+) gets no edge strips.
- Accessible names: “Next page” (left) and “Previous page” (right).
- Spec: `docs/superpowers/specs/2026-12-18-phone-edge-turn-arrows-design.md`.

## File map

| File | Role |
| --- | --- |
| `src/ui/Reader.tsx` | Render the two edge buttons; wire clicks and disabled state. |
| `src/ui/Reader.module.css` | Phone-only strip layout, fade, z-index, disabled look. |

No new files. No store changes.

---

### Task 1: Edge strip controls

**Files:**
- Modify: `src/ui/Reader.tsx`
- Modify: `src/ui/Reader.module.css`

**Interfaces:**
- Consumes: `phone`, `isOpen`, `focus`, `barVisible`, `navLock`, `indexOpen`, `sourcesOpen`, `canNext`, `canPrev`, `requestTurn`
- Produces: two buttons with classes `styles.edgeTurn` + `styles.edgeNext` / `styles.edgePrev`, visible when `isOpen && phone && focus != null && (barVisible || indexOpen || sourcesOpen) && navLock !== "hidden"` (when `navLock === "hidden"` and Index/Sources are closed, omit the strips entirely, matching pinned-hide)

- [ ] **Step 1: Add the buttons in `Reader.tsx`**

Place them next to the other open-book chrome (near `VerseCard` / the bar), not inside the 3D canvas. Approximate markup:

```tsx
{isOpen &&
  phone &&
  focus != null &&
  navLock !== "hidden" && (
    <div
      className={styles.edgeTurns}
      data-visible={barVisible || indexOpen || sourcesOpen || undefined}
      aria-hidden={!(barVisible || indexOpen || sourcesOpen)}
    >
      <button
        type="button"
        className={`${styles.edgeTurn} ${styles.edgeNext}`}
        aria-label="Next page"
        disabled={!canNext}
        onClick={() => {
          setSourcesOpen(false);
          requestTurn(1);
        }}
      >
        <span aria-hidden="true">‹</span>
      </button>
      <button
        type="button"
        className={`${styles.edgeTurn} ${styles.edgePrev}`}
        aria-label="Previous page"
        disabled={!canPrev}
        onClick={() => {
          setSourcesOpen(false);
          requestTurn(-1);
        }}
      >
        <span aria-hidden="true">›</span>
      </button>
    </div>
  )}
```

Notes:
- Closing Sources on strip tap matches Prev / Next.
- Do not call `closeVerse`; a turn already clears verse via `setTurning` in the store.
- When `navLock === "hidden"` and Index/Sources are closed, do not render the strips (same as chrome pinned away). If Index or Sources is open while lock is hidden, today’s bar still shows via `data-visible` — keep strips in sync: render when `(barVisible || indexOpen || sourcesOpen)` and prefer omitting only when the reveal button is showing: `!(barVisible || indexOpen || sourcesOpen)` means chrome is fully gone; then omit strips. Simpler visibility condition:

```tsx
const chromeUp = barVisible || indexOpen || sourcesOpen;
// render when: isOpen && phone && focus != null && chromeUp
```

Pinned hide sets `barVisible` false and shows the reveal button; Index/Sources force the bar visible. That matches “strips return whenever the chrome becomes visible.”

- [ ] **Step 2: Style the strips in `Reader.module.css`**

Add base rules (hidden on wide by default — only enable inside the phone media query):

```css
.edgeTurns {
  display: none;
}

.edgeTurn {
  position: absolute;
  top: env(safe-area-inset-top);
  bottom: var(--thumb-offset);
  width: 40px;
  z-index: 6;
  margin: 0;
  padding: 0;
  border: 0;
  color: var(--text, #f2efe8);
  background: transparent;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  line-height: 1;
  transition: opacity var(--fade) var(--ease-out);
}

.edgeNext {
  left: 0;
  background: linear-gradient(90deg, rgba(0, 0, 0, 0.35), transparent);
}

.edgePrev {
  right: 0;
  background: linear-gradient(270deg, rgba(0, 0, 0, 0.35), transparent);
}

.edgeTurn:disabled {
  opacity: 0.25;
  cursor: default;
}

```

Put all edge-strip rules inside `@media (max-width: 699px)` (where `--thumb-offset` already exists). Wrapper can be `display: contents` so only the two buttons take part in layout. Fade the same way as the bar:

```css
@media (max-width: 699px) {
  .edgeTurns {
    display: contents;
  }

  .edgeTurn {
    position: absolute;
    top: env(safe-area-inset-top);
    bottom: var(--thumb-offset);
    width: 40px;
    z-index: 6;
    /* …gradient, chevron, transition as above… */
  }

  .edgeTurns[data-visible="false"] .edgeTurn {
    opacity: 0;
    pointer-events: none;
  }
}
```

Use `data-visible={chromeUp ? true : false}` so the fade matches `.bar[data-visible="false"]`. Keep `z-index: 6` so `.verse` (7), Sources/Index (8), and `.bar` (9) stay above. Hit target width 40px (within 36–44). Bottom stops at `var(--thumb-offset)` so strips clear the thumb bar.

Also under the coarse-pointer phone query if needed, keep the hit area at least `--hit` wide (44px) so taps are comfortable:

```css
@media (max-width: 699px) and (pointer: coarse) {
  .edgeTurn {
    width: var(--hit);
  }
}
```

- [ ] **Step 3: Typecheck**

Run: `npx tsc --noEmit`  
Expected: exit 0

- [ ] **Step 4: Commit**

```bash
git add src/ui/Reader.tsx src/ui/Reader.module.css
git commit -m "$(cat <<'EOF'
Add phone edge strips for turning a zoomed page.

EOF
)"
```

---

### Task 2: Verify in the browser

**Files:** none (manual / browser)

- [ ] **Step 1:** Start or reuse `npm run dev -- --port 3000`. Open `http://localhost:3000/` with device metrics ~390×844, `mobile: true`.

- [ ] **Step 2:** Open the book, zoom a page. Confirm left and right strips appear with the chrome, fade after idle with the bar, and return via Show controls.

- [ ] **Step 3:** Tap left → advances one page, stays zoomed. Tap right → goes back one page, stays zoomed. On page 1 the right strip is disabled; jump to 604 and confirm the left strip is disabled.

- [ ] **Step 4:** Tap a verse medallion → meaning card still opens. Tap the middle of the page (miss) → unzooms. Prev / Next and a drag turn still work. Verse card and thumb bar still receive taps over the strips.

- [ ] **Step 5:** At ~1280px width, confirm no edge strips.

- [ ] **Step 6:** If verification needed a follow-up fix, commit it separately with a clear message.

---

## Spec coverage check

| Spec requirement | Task |
| --- | --- |
| Tall L/R strips while zoomed on phone | Task 1 |
| Left = forward, right = back | Task 1 |
| Idle-fade / no pointer when chrome hidden | Task 1 |
| `requestTurn`, stay zoomed | Task 1 |
| Disabled at ends | Task 1 (`canNext` / `canPrev`) |
| Below verse card and thumb bar | Task 1 (`z-index: 6`) |
| Medallion wins; middle miss unzooms | Task 2 (gesture unchanged; strips outer) |
| Prev/Next/drag unchanged | Task 1–2 |
| Wide: no strips | Task 1 (`phone` + media) + Task 2 |
| Typecheck | Task 1 Step 3 |
