# Phone chrome implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On viewports at `max-width: 699px`, put reader controls in a bottom thumb bar and move the hint and credit into a Sources sheet.

**Architecture:** The reader keeps one header. At the phone breakpoint, CSS stretches that header into a transparent overlay: the surah title pins to the top, the controls pin to the bottom, and the wordmark is removed. Sources is React state in `Reader`, same as the Index flag, and is not written to the reader store. A `matchMedia("(max-width: 699px)")` flag decides whether Sources and the phone footer omission apply, so the wide layout never offers Sources.

**Tech Stack:** Next.js 15, React 19, CSS modules, existing Zustand reader store (unchanged).

## Global Constraints

- Phone rules apply only while the book is open, and only at `max-width: 699px`.
- Wide layout (700px and up) keeps the Rehal wordmark, the top bar, and the footer hint and credit.
- English panel, closed cover, camera, page turning, and the north mark’s scene position stay as they are.
- Sources is component state, not reader-store or session state.
- Credit and hint copy stay the current sentences and the current Tanzil and AllahsWord links.
- Prev’s accessible name is “Previous page”. Next’s is “Next page”. Hide’s is “Hide”. Sources’ is “Sources”.
- Coarse-pointer controls stay 44px tall (`--hit`).
- Title keeps a right inset of at least 48px.
- No new copy source and no network request.

---

### Task 1: Phone overlay and thumb bar

**Files:**
- Modify: `src/ui/Reader.tsx`
- Modify: `src/ui/Reader.module.css`

**Interfaces:**
- Consumes: existing `barVisible`, `navLock`, `indexOpen`, `TitleChrome`
- Produces: `data-phone` is not required; layout is the `@media (max-width: 699px)` block. Visible labels on the phone are Index, English, Prev, Next, i, ×.

- [ ] **Step 1:** Replace the phone bar grid with a full-height transparent header. Title at the top with `padding-right: 48px`. `.brand { display: none }`. `.turns` at the bottom with a solid ground background, nowrap, bottom safe area, and `pointer-events: auto` only while the bar is visible.
- [ ] **Step 2:** Swap wide and phone labels with `.controlWide` / `.controlPhone`. Accessible names come from `aria-label`.
- [ ] **Step 3:** Hide `.title` when the reader has `data-index`. Pad `.index` from the top safe area only, and from the bottom by `--thumb-offset`.

### Task 2: Sources sheet

**Files:**
- Modify: `src/ui/Reader.tsx`
- Modify: `src/ui/Reader.module.css`

**Interfaces:**
- Consumes: `phone` from `matchMedia("(max-width: 699px)")`
- Produces: `sourcesOpen` state. Sheet id `reader-sources`. Close callback restores focus only for Sources, Close, backdrop, and Escape.

- [ ] **Step 1:** Render Sources only when `phone` is true. Opening focuses Close. `aria-expanded` and `aria-controls="reader-sources"` sit on the button.
- [ ] **Step 2:** Sheet is a dialog above the thumb bar (`bottom: var(--thumb-offset)`, `max-height: 40vh`). Backdrop covers the scene and the English panel and does not cover the bar (`z-index` below the bar).
- [ ] **Step 3:** Sheet body is the existing hint paragraph, then the existing credit paragraph.
- [ ] **Step 4:** Do not render the footer when `phone` is true.
- [ ] **Step 5:** Escape closes Sources, then Index, then clears page focus. Index, English, Prev, Next, and Hide close the sheet and still perform their action. Idle fade also pauses while `sourcesOpen`.

### Task 3: Verify

- [ ] **Step 1:** `npm run typecheck` passes.
- [ ] **Step 2:** At 390×844 with touch emulation, open the book and confirm the footer is gone, Sources shows both links and the hint, Close returns focus to Sources, and the thumb row is one line.
- [ ] **Step 3:** At 1280px, confirm the top bar and footer have no Sources control.
