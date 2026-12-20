# Round 130: speed, round 2 (GitHub #34)

Branch `round130/speed2`, decision [0126](../../decisions/0126-slides-that-never-lay-out.md). Base: round 117
([notes](../round-0117/speed.md), decision 0116) and 2.2.1. The issue (from the owner-requested review of 2.2.0 and 2.2.1):
taps still spent 120 to 255 ms of style recalculation at 4x, sliding highlights still animated their size, and the speed
guard let the known-bad thrash page through on input delay.

## How it was measured
`tests/speed.mjs` in CI, run by a temporary workflow on three machines at once. On each machine the test first measured the
round's base (d6213f9, 2.2.1, served with `SPEED_ROOT` from a second checkout) and then the branch, so every before and after
pair comes from one machine; the table gives the medians of the three machines' medians (five runs each). Input to next
paint is Event Timing's, in steps of 8 ms ("<16" under the browser's floor); recalculations, elements restyled and forced
layouts come from one traced run at 390 with 4x (counts, the same on any machine). New in the test: **elements restyled**
(every recalculation in the second after the input, added up), **`--selectors`** (one more traced run per interaction with
Chromium's selector statistics and invalidation tracking: which rules cost style time, and why each element was restyled)
and two `info` interactions, measured and never budgeted: the app stand-in on Orion 1.3.0 and the desktop rail toggle with
and without decision 0115's title padding.

## Before and after

Medians of three CI machines (`Speed (dev)` run 50654353819, commit 20fe2f0, each machine measuring the base and then the
branch). Yardsticks (the machines' speed): 47, 44 and 56 ms at 4x, 68, 67 and 84 at 6x, 11 to 14 at full speed, the same
before and after on each machine. Times in ms; counts from the traced run.

| Interaction | INP 390 4x | INP 390 6x | INP 1280 | Layout ms 390 4x | Style ms 390 4x | Recalcs 390 4x | Elements restyled 390 4x | Forced layouts |
|---|---|---|---|---|---|---|---|---|
| showcase: nav destination | 80 → 64 | 112 → 88 | 24 → 24 | 21 → 19 | 217 → 151 | 53 → 53 | 1424 → 781 | 8 → 8 |
| showcase: button group | 168 → 64 | 256 → 104 | 40 → 32 | 225 → 0 | 154 → 111 | 67 → 70 | 2613 → 1195 | 2 → 0 |
| showcase: tabs | 120 → 96 | 168 → 152 | 32 → 32 | 198 → 79 | 149 → 113 | 69 → 73 | 2300 → 1120 | 5 → 5 |
| showcase: typing | 16 → 16 | 16 → 16 | 16 → 16 | 8 → 8 | 73 → 61 | 17 → 16 | 1248 → 1254 | 9 → 9 |
| showcase: open menu | 104 → 96 | 168 → 128 | 24 → 24 | 2 → 2 | 85 → 67 | 31 → 31 | 1529 → 1170 | 4 → 4 |
| showcase: open panel | 144 → 136 | 216 → 208 | 40 → 40 | 4 → 4 | 109 → 104 | 33 → 33 | 1450 → 1460 | 4 → 4 |
| showcase: scroll list | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 5 → 4 | 17 → 17 | 230 → 205 | 0 → 0 |
| showcase: scroll table | 0 → 0 | 0 → 0 | 0 → 0 | 11 → 9 | 121 → 86 | 16 → 16 | 24 → 8 | 8 → 8 |
| dashboard: nav destination | 56 → 48 | 72 → 64 | 24 → 16 | 8 → 8 | 47 → 35 | 37 → 38 | 558 → 334 | 8 → 8 |
| dashboard: button group | 24 → 32 | 40 → 40 | 0 → 16 | 3 → 0 | 9 → 15 | 19 → 21 | 107 → 198 | 0 → 0 |
| data-table: search typing | 120 → 104 | 192 → 168 | 56 → 40 | 43 → 41 | 178 → 156 | 66 → 67 | 1521 → 1450 | 17 → 17 |
| data-table: sort column | 208 → 168 | 328 → 256 | 88 → 64 | 18 → 16 | 134 → 95 | 25 → 25 | 2286 → 1428 | 2 → 2 |
| data-table: scroll table | 0 → 0 | 0 → 0 | 0 → 0 | 12 → 11 | 165 → 147 | 6 → 6 | 0 → 0 | 6 → 6 |
| list-detail: open item | 64 → 48 | 88 → 72 | 16 → 16 | 4 → 5 | 30 → 20 | 33 → 34 | 337 → 159 | 3 → 3 |
| list-detail: scroll list | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1 → 2 | 7 → 7 | 116 → 116 | 0 → 0 |
| docs: keymap layer switch | 72 → 72 | 104 → 96 | 24 → 24 | 20 → 15 | 38 → 39 | 27 → 27 | 703 → 687 | 2 → 2 |
| app stand-in: tab switch | 72 → 64 | 96 → 96 | 16 → 16 | 18 → 17 | 115 → 88 | 48 → 49 | 888 → 487 | 7 → 7 |
| app stand-in on 1.3.0: tab switch | 56 → 56 | 80 → 80 | 16 → 16 | 16 → 16 | 78 → 74 | 47 → 48 | 625 → 624 | 6 → 6 |
| known bad: layout thrash | 112 → 112 | 160 → 160 | 24 → 24 | 79 → 79 | 12 → 11 | 232 → 232 | 236 → 236 | 229 → 229 |

The desktop rail toggle (1280 only, `info`): 16 to 24 ms to next paint before and after, style 183 to 214 ms before and 74 to
93 ms after (the `:has()` fixes), 56 to 61 layouts, no frame over 17 ms after (33 on one machine before). Scroll rows have no
input to next paint (0).

## What was slow, and what changed
1. **Sliding highlights laid out every frame.** The button group's ink and the tabs' indicator moved their size on Ink: about
   250 ms of layout a tap at 390 and 4x. They are now moving windows (`S4.util.win`, `winAt`): four nested squares, each
   clipped round at all four corners and moved by `translate` so one of its corners sits on one corner of the box; the third
   paints the fill and the fourth holds the labels' copies still. A straight line from box to box for each translate on the
   same timing moves every edge exactly as the size did, so nothing looks different: the group-labels pixel test counts no
   label pixel outside the pill or uncovered at 0, 25, 50, 75 and 100%, the page checker's mid-motion shapes and the label
   copies line up on every page (the debug run printed each copy's offset from its item: 0 px), and right-to-left mirrors.
   The window grows only up and back from the bar's far corner, so it adds no scroll overflow. The nav bar's highlight is
   the same window; the rail's is as wide as its row and moves only vertically. A determinate progress bar slides its
   indicator and track by `translate` inside the bar's own clip. The slider already moved by transform (its handle's narrowing
   under the finger is Morph, a shape change, named in the spec).
2. **Every tap restyled about 600 elements three times.** Found with invalidation tracking: before each large recalculation,
   "Affected by :has()" on `<html>`, the app, its body and `main`, then every element of the view invalidated. In Chromium
   all `:has()` rules share one set of what to restyle when something under a `:has()` subject changes, and five rules put
   "every element" into it: `.s4-app:has(> .s4-nav-bar) > *`, `[data-fallback]:has(> [data-loaded]) > :not(img)`,
   `fieldset:has(...) > legend + *`, `:has(> [data-s4copy])` and `:has(> [data-split-back]:only-child)`. The scripts that
   already knew the state now set an attribute (`data-s4-navbar` from nav-bar.js, `data-loaded` on the picture from
   picture.js, `data-s4copy-host` from copy.js), the legend rule needs no `:has()`, and the split rule names its subject by
   tag. A button group tap went from three recalculations of 598 elements (and the input mode's one of 618, the first tap
   only) to 210, 152 and 152; a tab tap to 161 and 176. `check:motion` now fails a `:has()` selector whose subject or last
   part names nothing; it finds all five on the base.
3. **The guard was loose.** Budgets were two to three times the measure, in yardsticks, with input delay at 6: the thrash
   page (about 2.5) passed it and was caught only by its forced layouts. Every interaction is now held to 1.75 times its
   median after this round (three machines), with floors where a number is too small to double cleanly, on input to next
   paint, long tasks, style recalculations, elements restyled and forced layouts; anything new takes `DEFAULT` (1.6
   yardsticks); the thrash page must fail on input to next paint. CI's `pages` and `browsers` wait on `speed`.

## Measured and kept
- **Decision 0115's rail title padding** (Morph, the owner's question in the issue). At 1280 a rail toggle lays the app out
  61 times either way (the rail's own width moves on Morph for 220 ms and lays out every frame), with 15 to 26 ms of layout
  with the padding and 15 to 23 ms with the titles snapping (six machines, two runs; never more than 3 ms apart on one
  machine), and no frame over 17 ms. Moving the padding to transform would
  make the rows slide while the space they leave snaps, a visible change for no measured gain. Kept as a named Morph
  exception in the spec; the owner's to confirm.
- **The input mode on `<html>`** (`data-s4-input`, `data-s4-focus`) restyles the page once when the person moves between keys
  and taps (618 elements), never per tap; the keyboard ring's fade (`--_fi` on the root) follows it. A narrower menu rule
  would not have saved that one recalculation, and cost bytes the site budget does not have.
- **`contain`**: not used. `contain: style` scopes counters and quotes only, not recalculation; layout containment takes away
  a box's baseline and makes it the containing block of fixed children; a flex or grid item is never a layout boundary
  (0116).

## The meal-plan app
The read-only clone was pulled (unchanged since 2026-12-19, commit 109b50c, the same as round 117's look). It ships Orion
1.3.0 (its vendored files are byte for byte `releases/1.3.0`), and each view draws itself again with `innerHTML` when it is
shown. `tests/fixtures/speed-tabs.html` stays its stand-in (no app code copied) and now also runs on 1.3.0 (`?orion=1.3.0`).
Medians of three machines, after this round:

| | INP 390 4x | INP 390 6x | INP 1280 | Style ms 390 4x | Elements restyled |
|---|---|---|---|---|---|
| Stand-in on today's Orion | 64 | 96 | 16 | 88 | 487 |
| Stand-in on 1.3.0 (what the app runs) | 56 | 80 | 16 | 74 | 624 |

Before this round the stand-in on today's Orion took 72 ms at 4x (style 115 ms, 888 elements restyled). What Orion could
still improve there: on today's Orion the same view restyles fewer elements than on 1.3.0 but spends more style time on them
(the stylesheet has grown; selector statistics show no single rule over about 3 ms a tap, the largest being the scoped
theme rules that every element tries three times and the shared state lists), so the next speed step is fewer rules every
element must try, above all in the lean core. What the app could do: draw a view only when its data changed instead of
each time it is shown (the redraw and the new view's restyle are most of a switch), and move to today's Orion for the
moving window and the fixed `:has()` rules once the core's style cost is down.

## Not changed
- A view switch still restyles the whole new view (about 0.2 s of style at 4x in the Showcase's nav destination).
- The desktop rail toggle forces about 58 layouts at 1280 (the split's limits and a scroll handler read layout every frame
  while the rail moves): no frame went over 17 ms, so it was left for a later round.
