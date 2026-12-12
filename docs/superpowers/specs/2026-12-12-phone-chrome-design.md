# Phone chrome for the reader

## Purpose

On a phone, the open reader spends its space on the mushaf and the English panel. The attribution and the turn hint stay available, one tap away, and they no longer sit under the translation.

## Scope

This applies only while the book is open, and only at the existing phone breakpoint, `max-width: 699px`.

In scope:

- The top title, the bottom control bar, and where the hint and credit live on a phone.
- How that bar shows, hides, and interacts with the Index and the Sources sheet.

Out of scope:

- The English panel, including its default-on state and its 20% cap.
- The closed cover and the Open Quran button.
- The layout at 700px and wider: the Rehal wordmark, the top bar, the footer hint, and the footer credit stay as they are.
- Camera, page turning, and the north mark’s position in the scene.

## Phone layout

The surah name and the existing meta line (meaning, page, juz) sit at the top left, over the scene. They keep a right inset of at least 48px so they do not cover the north mark. They use the top safe area.

The Rehal wordmark is not shown on the phone and is not exposed to assistive tech there.

A single row along the bottom, in this order:

| Control | Visible label | Accessible name |
| --- | --- | --- |
| Index | Index | Index |
| English | English | English |
| Previous | Prev | Previous page |
| Next | Next | Next page |
| Sources | i | Sources |
| Hide | × | Hide |

Each control keeps the existing 44px hit target on a coarse pointer. The row uses the bottom safe area. Prev and Next keep today’s enabled and disabled rules.

The title and this row show and hide together. They use the current idle fade (4 seconds, paused while the pointer is over the bar, while focus is inside it, and while the Index or Sources is open). Hide still pins the controls away until Controls is used. When the chrome is hidden, the existing Controls button comes back at the top left. The title is hidden whenever the row is hidden, and whenever the Index is open.

## Sources

Sources is component state on the reader, the same kind of flag as the Index being open. It is not stored in the reader session.

The sheet is a dialog labeled “Sources”. It sits above the thumb bar and does not cover that bar. It grows with its content up to 40% of the viewport height, then scrolls inside itself. A Close button in the sheet header dismisses it.

Content, in this order, using the current copy and the current links:

1. The turn hint: “Tap a page to read it. While it is open, drag it from the outer edge in toward the spine to turn it.”
2. The credit: Arabic text, Tanzil Project (https://tanzil.net), CC BY 3.0. Transliteration, AllahsWord.com (https://www.allahsword.com), with permission. English, M. A. S. Abdel Haleem, The Qur’an (Oxford University Press), with permission.

Opening Sources moves focus to Close. The Sources button exposes `aria-expanded` and points at the sheet. The idle fade pauses while the sheet is open.

The sheet closes when:

- Sources is pressed again.
- Close is pressed.
- The backdrop behind the sheet is pressed. The backdrop covers the scene and the English panel, not the thumb bar.
- Escape is pressed.
- Index, English, Prev, Next, or Hide is pressed. That control still performs its own action. Hide still pins the controls hidden.

Focus returns to the Sources button when the sheet closes from Sources, Close, the backdrop, or Escape. When another thumb control closes the sheet, focus follows that control. The Index still moves focus to its search field.

Escape order while the book is open: close Sources if it is open, otherwise close the Index if it is open, otherwise clear the focused page.

Opening the Index closes Sources. The Index keeps its own “Go to” header. On a phone it does not reserve space for a top bar. It pads the bottom by the thumb-bar height, including the bottom safe area, so the last entries clear the row. The row stays above the Index, as the bar already stacks above it.

On a phone the footer is not rendered, so the hint and the credit are absent under the translation. They exist in the Sources sheet.

There is no request and no error state. The sheet repeats copy that is already in the app.

## Wide layout

At 700px and wider, none of the phone rules apply. The wordmark, the top bar (Index, English, Hide, Previous page, Next page), the footer hint, and the footer credit stay as they are today. Sources is not offered there, because the credit is already on screen.

## Files

Behavior lives in the reader view and its stylesheet. The Index padding change lives with the Index styles. No reader-store fields, no session fields, and no new copy source.

## Verification

- At 390px wide with a coarse pointer, and the book open: the footer credit and hint are absent, the north mark is clear of the title and of every control, and the thumb row is one line of 44px targets. Sources shows the full hint and the full credit, including both links. Closing the sheet from Close returns focus to Sources. Escape closes Sources before the Index. Hide pins the chrome away and the Controls button brings it back.
- At 1280px wide, with the book open: the top bar and the footer match the current wide layout, and there is no Sources control.
- `npm run typecheck` passes.
