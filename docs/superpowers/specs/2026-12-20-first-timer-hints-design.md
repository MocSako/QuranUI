# First-timer how to read and close-page hint

## Purpose

The welcome popup now lists the reading steps in order, but first-timers still have to remember those steps after they close it. On a phone, the least obvious actions happen after a page is brought close: numbered circles open a verse meaning, and turning uses the side arrows or a drag from the outer edge. This change rewrites the popup list in plain language and shows one short hint the first time a page is brought close.

## Scope

In scope:

- The How to read list in the welcome and About popup.
- A one-time hint the first time any page is focused, on phone and wide layouts.
- Device storage so that close-page hint never returns after it has been shown.

Out of scope:

- The existing phone hint, “Tap a page to read it.”
- The footer and Sources hint.
- Coach marks that point at circles or arrows.
- Separate phone and laptop How to read lists.
- Changing tap, turn, verse, Index, or edge-arrow behavior.

## Popup copy

Replace the How to read list with:

- Tap Open Quran.
- Tap a page to bring it close.
- Tap a numbered circle for the meaning.
- Drag from the outer edge toward the spine to turn, or use the turn buttons.
- Tap the page again to see both pages.
- Use Index to go to a surah, juz, or page.

The same list is used on every device, including About. Greeting, introduction, and dua stay as they are.

## Close-page hint

Show the hint only while the book is open and a page is focused.

Phone copy:

> Tap a numbered circle for the meaning. Tap the side arrows or drag from the outer edge to turn.

Wide copy:

> Tap a numbered circle for the meaning. Drag from the outer edge, or use Previous page and Next page.

The phone breakpoint stays `max-width: 699px`.

Show it the first time a page is focused on that device. Store `rehal:close-hint` as `seen` in `localStorage`. After that, never show it again. If storage is unavailable, skip the hint rather than blocking reading.

Hide the hint when any of these happens:

- 5 seconds pass.
- The focused page is cleared.
- A verse meaning opens.
- A turn starts.
- Index, Sources, or About opens.

The existing “Tap a page to read it” hint stays session-only and still appears only on a phone, only while the spread is seated.

## Look

Reuse the existing hint treatment: centered, non-interactive, small type, dark translucent pill. The close-page hint may wrap onto more than one line, because the copy is longer than “Tap a page to read it.” On a phone it sits above the thumb bar and does not cover the edge arrows. On a wide layout it sits near the bottom of the stage, above the footer.

## Build shape

Behavior stays in `src/ui/Reader.tsx` and `src/ui/Reader.module.css`. No reader-store fields. Welcome copy remains the `HOW_TO_READ` list.

## Verification

- `npm run typecheck`
- First visit: new How to read list, greeting and dua unchanged
- About: the same list
- Compact width: the list still fits, and the close-page hint appears the first time a page is brought close
- Wide layout: the wide hint appears on first close
- Reload: the close-page hint does not return
- The seated “Tap a page to read it” hint still appears on a first phone open
