# Phone edge turn arrows

## Purpose

On a phone, opening a page for reading usually hides the thumb bar, so Prev and Next disappear right when the reader is most likely to turn the leaf. Soft edge strips give a turn control that stays with the zoomed page, without removing Prev, Next, or drag-turn.

## Scope

This applies only while the book is open, only at the existing phone breakpoint (`max-width: 699px`), and only while a page is focused (zoomed).

In scope:

- Tall left and right edge turn strips on the zoomed page.
- Visible and tappable while a page stays focused, independent of thumb-bar idle fade (unless navigation is pin-hidden).
- Using the same turn path as Prev and Next.

Out of scope:

- Wide layout (700px and up); a later pass may reuse the pattern.
- Turning from the seated book without zooming first.
- Changing Index, jump, Sources, verse-meaning medallions, or the drag-turn gesture itself.
- New reader-store fields or session persistence.

## Behavior

While a page is zoomed on a phone:

- A soft strip along the left edge turns **forward** (next page). A soft strip along the right edge turns **back** (previous page). The book is right-bound, matching today’s keyboard and Prev / Next direction.
- While a page is zoomed, the strips stay visible and tappable even when the thumb bar has idle-faded. They are omitted only when navigation is pin-hidden (`navLock === "hidden"`), when focus clears, or when the book closes—not when the bar alone has faded.
- Tapping a strip calls the existing turn request used by Prev / Next. The page stays zoomed.
- At the first mushaf page, the right (back) strip is disabled. At the last page, the left (forward) strip is disabled. Same rules as Prev / Next.
- Prev, Next, and drag-from-the-outer-edge toward the spine stay available as they are today.
- A tap on a verse medallion still opens, switches, or closes that verse’s meaning. If a tap could hit both a medallion and a strip, the medallion wins. Strips stay on the outer margins so rings sit inward of them.
- A tap in the middle of the page that misses every medallion still leaves the page (clear focus), same as today.
- Opening Index or Sources keeps today’s chrome rules; strips follow the same visibility as the thumb bar.

## Look and layout

- Each margin shows a tall soft gradient (non-interactive) about 36–44px wide over the reading area above the thumb-bar offset. A ~44px chevron chip on the vertical middle of that band is the tap target so outer-edge drag-turn and medallions still receive pointer events outside the chip.
- Visual style matches existing phone controls: dark translucent chip and gradient, chevron readable on cream page paper.
- Stacking: above the WebGL page, below the verse meaning card and the thumb bar, so those always receive taps first.
- No text label on the control. Accessible names are “Next page” and “Previous page”.
- Strips are not shown when the chrome is pinned hidden, when no page is focused, or outside the phone breakpoint.

## Build shape

- HTML controls in the reader chrome beside the existing thumb bar and verse card, not hit targets inside the 3D scene.
- Wire both buttons to the existing `requestTurn` path.
- Visibility: book open, phone breakpoint, focus set, and `navLock !== "hidden"` (not tied to thumb-bar `barVisible`).
- No new store fields. No session write.

## Verification

- At ~390px wide with the book open: zoom a page; left and right strips appear and stay tappable after the thumb bar idle-fades; pin-hide removes them; clearing focus removes them.
- Left strip advances one page and stays zoomed; right strip goes back one page and stays zoomed.
- On page 1 the right strip is disabled; on page 604 the left strip is disabled.
- A medallion tap still opens the correct meaning; a middle miss still unzooms.
- Prev, Next, and a drag turn still work.
- At 1280px wide, no edge strips appear.
- `npm run typecheck` passes.
