# First-timer how to read and close-page hint Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rewrite the popup How to read list in plain language, and show a one-time hint the first time a page is brought close.

**Architecture:** Keep welcome and About on the existing `HOW_TO_READ` list in `Reader.tsx`. Add a second hint beside the current phone “Tap a page to read it” hint. Persist `rehal:close-hint` in `localStorage`. Hide the close-page hint after 5 seconds, or when focus, verse, turn, Index, Sources, or About interrupts it. No reader-store fields.

**Tech Stack:** Next.js, React, TypeScript, CSS modules. This repo has no unit-test runner; verify with `npm run typecheck` and the browser.

## Global Constraints

- Same How to read list on every device, including About. Greeting, introduction, and dua stay as they are.
- Phone copy: “Tap a numbered circle for the meaning. Tap the side arrows or drag from the outer edge to turn.”
- Wide copy: “Tap a numbered circle for the meaning. Drag from the outer edge, or use Previous page and Next page.”
- Phone breakpoint stays `max-width: 699px`.
- Store `rehal:close-hint` as `seen` in `localStorage`. If storage is unavailable, skip the hint rather than blocking reading.
- Hide the hint when 5 seconds pass, the focused page is cleared, a verse meaning opens, a turn starts, or Index, Sources, or About opens.
- Leave the existing phone hint, “Tap a page to read it,” session-only and seated-only.
- Do not change tap, turn, verse, Index, or edge-arrow behavior.
- Do not commit unless the user asks.

---

### Task 1: Rewrite the How to read list

**Files:**
- Modify: `src/ui/Reader.tsx` (`HOW_TO_READ`)

**Interfaces:**
- Consumes: existing `HOW_TO_READ.map` in `WelcomeDialog`
- Produces: the six approved strings below, used by first visit and About

- [ ] **Step 1: Replace `HOW_TO_READ`**

In `src/ui/Reader.tsx`, replace the current list with:

```ts
const HOW_TO_READ = [
  "Tap Open Quran.",
  "Tap a page to bring it close.",
  "Tap a numbered circle for the meaning.",
  "Drag from the outer edge toward the spine to turn, or use the turn buttons.",
  "Tap the page again to see both pages.",
  "Use Index to go to a surah, juz, or page.",
] as const;
```

- [ ] **Step 2: Typecheck**

Run: `npm run typecheck`  
Expected: exit 0

- [ ] **Step 3: Check the popup copy in the browser**

Run `npm run dev` if needed. Clear `localStorage` key `rehal:welcome-seen`, reload, and confirm the six new lines. Open the book, tap About, and confirm the same list. Greeting, introduction, and dua stay unchanged.

---

### Task 2: Add the one-time close-page hint

**Files:**
- Modify: `src/ui/Reader.tsx`
- Modify: `src/ui/Reader.module.css`

**Interfaces:**
- Consumes: `phone`, `isOpen`, `focus`, `indexOpen`, `sourcesOpen`, `aboutOpen` from Task 1’s reader; `useReader` `verse` and `turning`
- Produces: `closeHint` boolean and `.closeHint` styles. Storage key `rehal:close-hint`

- [ ] **Step 1: Add storage helpers and copy constants**

In `src/ui/Reader.tsx`, after `WELCOME_KEY`, add:

```ts
const CLOSE_HINT_MS = 5000;
const CLOSE_HINT_KEY = "rehal:close-hint";
const CLOSE_HINT_PHONE =
  "Tap a numbered circle for the meaning. Tap the side arrows or drag from the outer edge to turn.";
const CLOSE_HINT_WIDE =
  "Tap a numbered circle for the meaning. Drag from the outer edge, or use Previous page and Next page.";
```

After `writeHintSeen`, add:

```ts
function readCloseHintSeen(): boolean {
  try {
    return window.localStorage.getItem(CLOSE_HINT_KEY) === "seen";
  } catch {
    return true;
  }
}

function writeCloseHintSeen(): void {
  try {
    window.localStorage.setItem(CLOSE_HINT_KEY, "seen");
  } catch {
    // Unavailable storage must not block reading.
  }
}
```

Returning `true` from the `catch` skips the hint when storage is unavailable.

- [ ] **Step 2: Drive hint visibility from reader state**

In `Reader()`, also subscribe to verse and turning:

```ts
const verse = useReader((s) => s.verse);
const turning = useReader((s) => s.turning);
```

Add state next to `readHint`:

```ts
const [closeHint, setCloseHint] = useState(false);
```

After the existing `readHint` effect, add:

```ts
useEffect(() => {
  if (!isOpen || focus == null || verse != null || turning != null || indexOpen || sourcesOpen || aboutOpen) {
    setCloseHint(false);
    return;
  }
  if (readCloseHintSeen()) return;
  setCloseHint(true);
  writeCloseHintSeen();
  const id = window.setTimeout(() => setCloseHint(false), CLOSE_HINT_MS);
  return () => window.clearTimeout(id);
}, [isOpen, focus, verse, turning, indexOpen, sourcesOpen, aboutOpen]);
```

Writing `seen` when the hint first appears means a reload during the 5 seconds does not show it again.

- [ ] **Step 3: Render the hint**

In the stage, after the existing seated phone hint, add:

```tsx
{isOpen && closeHint && focus != null && (
  <p className={styles.closeHint}>{phone ? CLOSE_HINT_PHONE : CLOSE_HINT_WIDE}</p>
)}
```

Leave this block unchanged:

```tsx
{isOpen && phone && readHint && focus == null && (
  <p className={styles.readHint}>Tap a page to read it.</p>
)}
```

- [ ] **Step 4: Style the wrapping hint**

In `src/ui/Reader.module.css`, after `.coverAction`, add wide-layout hint styles:

```css
.closeHint {
  position: absolute;
  left: 50%;
  bottom: calc(52px + env(safe-area-inset-bottom));
  z-index: 6;
  transform: translateX(-50%);
  width: min(calc(100% - 2 * var(--gutter)), 360px);
  margin: 0;
  padding: 8px 14px;
  border-radius: 16px;
  background: rgba(14, 13, 12, 0.72);
  color: var(--text);
  font-size: var(--size-small);
  font-weight: 500;
  line-height: 1.4;
  text-align: center;
  pointer-events: none;
  text-shadow: 0 1px 6px rgba(0, 0, 0, 0.7);
}
```

Inside the existing `@media (max-width: 699px)` block, after `.readHint`, add:

```css
  .closeHint {
    bottom: 16px;
    width: min(calc(100% - 2 * var(--gutter) - 96px), 320px);
  }
```

The extra 96px keeps the wrapped pill clear of the edge arrows. `z-index: 6` stays under the verse card and edge chips.

- [ ] **Step 5: Typecheck**

Run: `npm run typecheck`  
Expected: exit 0

---

### Task 3: Verify first-timer hints in the browser

**Files:**
- None, unless a verification failure requires a fix in `src/ui/Reader.tsx` or `src/ui/Reader.module.css`

**Interfaces:**
- Consumes: Task 1 list and Task 2 hint
- Produces: evidence for every spec verification bullet

- [ ] **Step 1: Reset first-timer storage**

In the browser console on the local Rehal origin:

```js
localStorage.removeItem("rehal:welcome-seen");
localStorage.removeItem("rehal:close-hint");
sessionStorage.removeItem("rehal:read-hint");
sessionStorage.removeItem("rehal:tab-state");
location.reload();
```

- [ ] **Step 2: Wide layout**

At a width of 700px or more: first-visit list matches Task 1; Continue, Open Quran, tap a page. The wide close-page hint appears. Wait 5 seconds and confirm it hides. Bring a page close again and confirm it does not return. Reload, open About, confirm the same How to read list, bring a page close, and confirm the hint stays gone.

- [ ] **Step 3: Compact layout**

Set the viewport to 390×844. Repeat the storage reset. After Open Quran, confirm “Tap a page to read it.” still appears on the seated spread. Tap a page. Confirm the phone close-page hint appears, wraps if needed, and does not cover the edge arrows. Confirm the How to read list still fits in the popup.

- [ ] **Step 4: Interruptions**

With a fresh `rehal:close-hint`, bring a page close, then open a numbered circle, turn, tap the page to leave focus, and open Index, Sources, and About in separate passes. Each action hides the hint. After any of those, the hint does not return.

- [ ] **Step 5: Typecheck again**

Run: `npm run typecheck`  
Expected: exit 0
