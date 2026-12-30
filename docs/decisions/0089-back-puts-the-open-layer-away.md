# 0089: Back puts the open layer away, and nothing else (2026-12-06)

**Status:** accepted (round 0068, issue 145, review 6's B1; it carries out 0064's "dismissed by Back" on every platform). Clarifies [0050](0050-pages.md),
[0064](0064-calm-dialogs-docked-glass.md) and [0065](0065-place-focus-and-silent-failures.md).

## What was wrong
0064 says a dialog or a modal panel on a phone is dismissed by "a tap outside, a swipe down, Escape or Back", and 0050 gives pages
the Back gesture. `dialog.js` relied on Android's Back sending `cancel` to a modal `<dialog>`; no other platform does. On an iPhone
(the edge swipe), in a desktop browser (Back, Alt+Left, a mouse's back button) the history moved instead: the Showcase went from
`#settings` to Home behind the scrim and "Delete all notes?" stayed open, asking about a screen no longer shown. The same with the
palette and the panels.

## The rule
1. **Back with a layer open closes that layer and does nothing else.** A layer is a dialog, the palette, a modal panel or a tool
   panel (`data-modeless`). Back closes the topmost one as Cancel (value `""`, as Escape and a tap outside do), focus goes back
   as 0065 and 0069 say (the opener, else what had focus, else main), and the address and the view or page behind it stay.
2. **Forward with a layer open does the same.**
3. It is built once, in `dialog.js` (core): the history entry a layer opens on carries a mark (`history.state.s4layer`); when Back
   or Forward leaves it while a layer is open, the step is undone and the views, pages and splits never hear it. Apps write
   nothing for it; a layer an app opens through `S4.dialog`, `S4.sheet` or `S4.palette` has it.
4. A layer never adds a history entry of its own: closing it any other way (Cancel, an answer, Escape, a swipe, a tap outside)
   leaves the history as it was.

## Why not a history entry per layer
Pushing an entry when a layer opens makes Back close it natively, but every other way of closing would then have to step back
through history, and an answer that navigates (a palette command that opens a view) would race that step and could undo its own
navigation. Undoing the step only when Back arrives with a layer open touches the history in that one case.

## Amended 2026-12-30 (round 162)
On a phone, Back with a panel or a question open over a page or a split's detail closed both. Rule 3 relied on a listener that runs in the capture phase
running first; at the window Chromium calls them in the order they were added, and pages and splits add theirs before dialogs do. Core
adds the first one now and hands Back to `dialog.js`. A layer already on its way out (0153) is finished at once, so the page is no longer inert
and the focus goes to the list. A menu is not a layer: Back moves, and the menu closes with what it hung from (it stayed open unseen, its
button said so, and it was there again with the detail). Proof: `test:closing --part=detail`, which failed on the code before.

## Limits
On an iPhone the edge swipe still shows Safari's preview of the screen before while the finger moves; the layer closes and the
screen comes back when it lets go. A layer open on the first entry of a tab has no screen before it: Back leaves the page, as it
does without Orion. Device check: the Back swipe with a dialog open (`docs/device-check.md`).

## Proof
`tests/back.mjs`: the Showcase at 390 dark and 1280 light, from Home to a view, then "Delete all notes?", the palette, a modal panel
and a tool panel each open, then Back: the layer closes, the address and the view stay, focus is on the opener, and a second
Back still goes to Home; Forward with the palette open closes it and Home stays. Each check failed before the fix.

## Rules bullet (for CLAUDE.md)
- Decision 0089 (Back and layers): Back or Forward with a dialog, the palette or a panel open closes the topmost one as Cancel and
  nothing else (the address and the view stay; focus as 0065/0069), from `dialog.js` for every layer opened through
  `S4.dialog`/`S4.sheet`/`S4.palette`; a layer never adds a history entry; `tests/back.mjs` proves it.
