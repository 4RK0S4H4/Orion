# Round 117: speed (issue 24)

Branch `round117/speed`, decision [0116](../../decisions/0116-speed-you-can-feel.md). The owner (2026-12-18): "On mobile an app
can feel just a bit laggy, like switching between tabs in the meal plan app. And same on desktop apps, just laggy in general,
even on powerful hardware."

## How it was measured
`npm run test:speed` (`tests/speed.mjs`), Chromium with the DevTools protocol, real input (taps at 390, clicks at 1280, keys,
wheel turns), five runs per interaction, medians. Columns: input to next paint (Event Timing, the longest entry of the
interaction, as INP counts it; "<16" when under the browser's 16 ms floor), long tasks in the second after the input, layout
time, and forced layouts (from a trace: a layout inside a script, named with the code that forced it). The meal-plan app is a
private repository and CI checks out only Orion, so its tab switch is measured on `tests/fixtures/speed-tabs.html`, written
from scratch with the same shape: the lean bundle (core, data, inputs), the app shell with rail, top bar and nav bar, five
views that a script draws again (innerHTML) each time one is shown, with the same kinds and counts of content (a hero with a
picture, a checklist, segmented lists, a week strip, a ring, a 50-row checklist, 35 rows each with a three-option connected
button group, a recipe list). No code of the app was copied.

## Before and after
One CI machine, one run (`Speed (dev)` run 50496359844): the round's base (b96218c) first, then this branch, with the same
test. Yardstick (the machine's speed): 44 ms at 4x, 69 ms at 6x, 11 ms at full speed.

| Interaction | INP 390 4x | INP 390 6x | INP 1280 | Long tasks 390 6x (ms) | Layout ms 390 4x | Forced layouts |
|---|---|---|---|---|---|---|
| showcase: nav destination | 72 → 80 | 104 → 112 | 24 → 24 | 429 → 418 | 25 → 25 | 9 → 8 |
| showcase: button group | 232 → 176 | 360 → 240 | 48 → 40 | 193 → 187 | 712 → 206 | 2 → 2 |
| showcase: tabs | 152 → 120 | 272 → 160 | 40 → 32 | 262 → 207 | 674 → 198 | 5 → 5 |
| showcase: typing | 16 → 16 | 16 → 16 | 16 → 16 | 0 → 0 | 9 → 8 | 9 → 9 |
| showcase: open menu | 104 → 104 | 144 → 152 | 24 → 24 | 117 → 138 | 3 → 3 | 5 → 4 |
| showcase: open panel | 144 → 128 | 216 → 216 | 32 → 40 | 202 → 182 | 5 → 4 | 6 → 4 |
| showcase: scroll list | <16 → <16 | <16 → <16 | <16 → <16 | 0 → 0 | 0 → 0 | 0 → 0 |
| showcase: scroll table | <16 → <16 | <16 → <16 | <16 → <16 | 0 → 0 | 11 → 10 | 8 → 8 |
| dashboard: nav destination | 56 → 56 | 72 → 72 | 24 → 16 | 65 → 54 | 9 → 8 | 9 → 8 |
| dashboard: button group | 24 → 24 | 40 → 40 | 16 → 16 | 0 → 0 | 1 → 3 | 0 → 0 |
| data-table: search typing | 216 → 120 | 328 → 168 | 72 → 56 | 937 → 519 | 43 → 41 | 16 → 17 |
| data-table: sort column | 272 → 208 | 400 → 312 | 104 → 88 | 368 → 278 | 25 → 16 | 4 → 2 |
| data-table: scroll table | <16 → <16 | <16 → <16 | <16 → <16 | 376 → 360 | 12 → 13 | 6 → 6 |
| list-detail: open item | 56 → 64 | 96 → 88 | 16 → 16 | 65 → 61 | 6 → 5 | 3 → 3 |
| list-detail: scroll list | <16 → <16 | <16 → <16 | <16 → <16 | 0 → 0 | 0 → 0 | 0 → 0 |
| docs: keymap layer switch | 344 → 72 | 504 → 104 | 160 → 24 | 464 → 56 | 101 → 20 | 34 → 2 |
| app stand-in: tab switch | 80 → 72 | 104 → 96 | 24 → 16 | 167 → 160 | 16 → 14 | 8 → 7 |
| known bad: layout thrash | 112 → 112 | 160 → 160 | 24 → 24 | 143 → 142 | 76 → 76 | 229 → 229 |

Layouts at rest (nothing touched, a second, 390 at 4x) in the Showcase's controls view: 48 before (658 ms of layout a second;
296 ms a second at 1280 at full speed), 0 after.

## What was slow
1. **The indeterminate linear progress laid out the page every frame.** It moved each bar's start and size (`inset-inline-start`
   and `inline-size` from animated custom properties), so while a loading bar was on screen the whole page was laid out 60 times
   a second, under every tap: most of the button group's and tabs' cost in the Showcase. Found by pausing every running
   animation and letting one kind run at a time: only `s4-progress-linear` laid out (the spinner, its arc and the skeleton
   sheen did not). `contain: strict` did not help (a flex item is never a layout boundary). Fixed by clipping each bar to its
   stretch (`clip-path: inset(... round ...)`), same edges, same timing, mirrored in right-to-left.
2. **The docs keymap's layer switch forced 34 layouts.** Each of the 47 keys rolled through `S4.transition.roll`, which read
   the key's motion token (`getComputedStyle`) and whether it was on screen (`getClientRects`) right after the previous key
   wrote. Inside a size container (an app shell, a site section) a computed style read lays the page out too. Fixed with
   tokens read once a task and an optional `shown` that the site's `[data-period]` switch reads for every key first.
3. **Read-after-write in the pills.** `S4.util.inkCopies` (under the button group's ink and the nav pill) and the nav pill's
   own placing read each item's box after writing the previous one's. They read all, then write.
4. **The data table's search normalized every cell on every key**, and the filter's counts searched again once per facet;
   a header sort was drawn twice. Each row keeps its searchable text, counts search once, a sort is drawn once.

## What is left
- A nav switch restyles the whole new view (about 0.2 s of style at 4x in the Showcase): `content-visibility: auto` on long
  views would skip what is below the fold; a question for the owner (it changes scrolling and printing).
- The app stand-in's switch (72 ms at 4x) is mostly the app's own redraw of the view on every show and the style of the new
  content; Orion's part (the pill, the shared axis's reads) is a few forced layouts. An app that draws a view only when its
  data changed would gain more than anything left in Orion.
- A table scrolled in its own box forces one layout a frame (the edge cue reads the scroll after the rows are drawn).
- The 80 ms Emerge and label delays are not a cause (a menu's first frame is in the next paint); unchanged.

## The guard
CI job `speed` runs `npm run test:speed`: input to next paint and long tasks at 390 and 6x in yardsticks, forced layouts and
layouts at rest at 390 and 4x, per interaction (`BUDGETS`); the known-bad `tests/fixtures/bad-speed-thrash.html` (240 boxes,
each read right after the last was written: 229 forced layouts) must fail them. Before this round the guard would have failed
the keymap (34 forced layouts, 7.3 yardsticks) and the controls view at rest (48 layouts a second).
