# Phone edge turn arrows

## Purpose

On a phone, opening a page for reading usually hides the thumb bar, so Prev and Next disappear right when the reader is most likely to turn the leaf. Soft edge strips give a turn control that stays with the zoomed page, without removing Prev, Next, or drag-turn.

## Scope

This applies only while the book is open, only at the existing phone breakpoint (`max-width: 699px`), and only while a page is focused (zoomed).

In scope:

- Tall left and right edge turn strips on the zoomed page.
- Shared show / hide / idle-fade with the existing phone chrome.
- Using the same turn path as Prev and Next.

Out of scope:

- Wide layout (700px and up); a later pass may reuse the pattern.
- Turning from the seated book without zooming first.
- Changing Index, jump, Sources, verse-meaning medallions, or the drag-turn gesture itself.
- New reader-store fields or session persistence.

## Behavior

While a page is zoomed on a phone:

- A soft strip along the left edge turns **forward** (next page). A soft strip along the right edge turns **back** (previous page). The book is right-bound, matching today’s keyboard and Prev / Next direction.
- The strips idle-fade with the title and thumb chrome. When the chrome is hidden, the strips do not receive taps (same as the thumb bar). They return whenever the chrome becomes visible again — Show controls, opening Index or Sources, or any other path that already shows the bar.
- Tapping a strip calls the existing turn request used by Prev / Next. The page stays zoomed.
- At the first mushaf page, the right (back) strip is disabled. At the last page, the left (forward) strip is disabled. Same rules as Prev / Next.
- Prev, Next, and drag-from-the-outer-edge toward the spine stay available as they are today.
- A tap on a verse medallion still opens, switches, or closes that verse’s meaning. If a tap could hit both a medallion and a strip, the medallion wins. Strips stay on the outer margins so rings sit inward of them.
- A tap in the middle of the page that misses every medallion still leaves the page (clear focus), same as today.
- Opening Index or Sources keeps today’s chrome rules; strips follow the same visibility as the thumb bar.

## Look and layout

- Each strip is about 36–44px wide, full height of the reading area above the thumb-bar offset (including the bottom safe area). A light gradient fades into the page; a chevron sits near the vertical middle.
- Visual style matches existing phone controls: dark translucent surface, same fade timing as the bar.
- Stacking: above the WebGL page, below the verse meaning card and the thumb bar, so those always receive taps first.
- No text label on the control. Accessible names are “Next page” and “Previous page”.
- Strips are not shown when the chrome is pinned hidden, when no page is focused, or outside the phone breakpoint.

## Build shape

- HTML controls in the reader chrome beside the existing thumb bar and verse card, not hit targets inside the 3D scene.
- Wire both buttons to the existing `requestTurn` path.
- Visibility: book open, phone breakpoint, focus set, and chrome visible (shared with `barVisible` / Show controls).
- No new store fields. No session write.

## Verification

- At ~390px wide with the book open: zoom a page; left and right strips appear with the chrome; they fade with the bar; Show controls or a chrome-revealing tap brings them back.
- Left strip advances one page and stays zoomed; right strip goes back one page and stays zoomed.
- On page 1 the right strip is disabled; on page 604 the left strip is disabled.
- A medallion tap still opens the correct meaning; a middle miss still unzooms.
- Prev, Next, and a drag turn still work.
- At 1280px wide, no edge strips appear.
- `npm run typecheck` passes.
