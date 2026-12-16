# 0110: Focus appears, nothing more (2026-12-16)

**Status:** the owner's call, 2026-12-16 (Orion review answers, Focus That Fills In, Round 2: "let's just abandon this and make it a super simple animation akin to Orion's motion style"). Amends [0105](0105-focus-that-barely-moves.md)'s focus ring (how it appears, and where). Built in round 110.

## What changed
1. **The ring fades in with State, nothing more.** Moving focus with the keyboard, the ring on the new control fades in from transparent to its full color in the State pattern (`--s4-motion-state`, 90ms). No dim start (0105's 32%), no fill, no sweep from the side you came from: those ideas are dropped. The ring at rest is exactly as before (color, width, offset, corners, 3:1). Touch, a click, reduced motion (the system setting or `data-motion="reduced"`), forced colors and apps without the input script show the ring at once.
2. **The same on every control.** 0105 left out, for budget, the rings a control draws on a part. Every ring now fades in the same way: buttons, chips, links, rows, tabs and menu items (the focused element's own outline) and checkbox, switch, radio, slider handle, nav indicator, a text field's box, a tree row, a table row's cells, the tag input's and code field's boxes, the search bar, the message composer, a list row that is a label, a rating star, a document tab and a window control.
   - How: base.css sets `--_fi` to the State beat on `<html>` only while the person is on the keyboard (`data-s4-input="key"`, no reduced motion, no forced colors); unset, `animation` is `none`. The focused element's rule and each part's ring rule say `animation: s4-focus-in var(--_fi)`; `@keyframes s4-focus-in { from { outline-color: transparent } }`. A table row's cells draw their ring with borders, so theirs (`s4-focus-in-b`, table-edges.css) fades `border-color`.
   - `check:motion` reads `--_fi` as the pattern base.css gives it (State), and nothing else.
3. **Proof.** The page checker (`focusring.mjs`) presses Tab, gives keyboard focus to one control of every kind on the page and in every app view, finds every ring that focus drew (an outline, or a part's border, that was not there before), reads it frozen at the start of its animation and again at its end: it fails a ring that is visible at its start (skips the fade), one whose fade is not the State beat, and one that ends under full. Run on the code before this round it failed the checkbox and text field pages and the Showcase's code field; `tests/fixtures/bad-ring-fade.html` (a checkbox whose box ring has no fade) fails it.
4. **The lab** (`explore/review-focus-fill.html`) is marked Answered: abandoned in favour of the simple fade.

## Where it bends a rule
- The ring's animation is a color change (`outline-color`, a table cell's `border-color`) in the State pattern, which is State's own (0046), so no motion exception.

## Room (budgets never raised)
Core css was 45054 of 45056 bytes gzip before round 110. Won: the text field's dead ring shadow (`--_ring: 0px` and its `0 0 0 var(--_ring)` box-shadow, and the composer's `--_ring: 0px`), and the minifier drops the spaces around `*` and `/` between two values (calc, grid-area, rgb alpha, container), which every bundle gets. With 0111's own saving core css is smaller than before the round.
