# 0118: The charts pack (2026-12-19)

**Status:** built in round 119 for 2.2.0, from GitHub issue #28 (the owner's plan of 2026-12-19). The look choices below are
our call and are listed for the owner to review. Round 134 (GitHub #40): the quiet palette is now written as tokens,
`--s4-series-quiet-2…6` in `@layer s4.tokens` (like `gray.css`), and the pack reads `var(--s4-series-N, var(--s4-series-quiet-N))`;
every color is unchanged. Extends [0051](0051-ideas-built.md) (charts) and
[0070](0070-one-accent-job-per-screen-brand-trial.md) (thin columns); keeps [0102](0102-small-glass-family-and-hero-figures.md)'s
chart readout; amends [0058](0058-reach-and-proven-dials.md)'s "charts keep their physical axes" for charts of this pack.

## What it is
An opt-in **charts pack** (`components/charts/`, `orion.charts.min.css` and `.js`) layered on the chart in the data pack:
a chart that carries **`data-chart`** is drawn by the pack; one without it is drawn by the data pack exactly as before
(`tests/charts.mjs` proves the chart page unchanged). One component, one markup (`.s4-chart`, `data-type`, `data-labels`,
`data-series`, `data-format`, `S4.chart(el, data)`); the pack reuses the chart's own legend, readout, table and number
formats (`S4.chart._k`) and replaces only the drawing. It needs the data pack (`PACK_NEEDS`), like desktop needs commands.

Why a layer and not a move: the chart already lives in the data pack, and the data-table template, which charts, is at
169.1 of its 170 KB lean budget, so moving the chart into a pack of its own would push it over a budget that is never
raised. Moving every chart into the pack later (and dropping `data-chart`) is a public change for the owner to schedule.

## Types
`line`, `area`, `column` (bars standing up) and `bar` (lying down), each with several series side by side or, with
**`data-stack`**, stacked (areas too); `donut` (parts of one whole, five at most); `meter` (one reading, or its parts,
against `data-max`, with a `data-target` mark); `spark`. Values below zero draw below a zero line (not when stacked).

## Color
- Series wear `--s4-series-1 … 6` in a fixed order; a series keeps its color when the legend switches another off.
- **Series 1 is the accent** (`primary`). **With a seed**, the color kit (`components/core/color-kit.js`, `series()`) finds
  series 2 to 6 at run time, for light, dark and high contrast, neutral or tinted surfaces: for each slot the color (OKLCH,
  every 10 degrees of hue, seven lightness steps, the accent's own chroma held between 0.07 and 0.14) furthest from those
  already chosen, where the distance is the smallest of the OKLab distances under normal vision and under protan, deutan and
  tritan simulation (Machado 2009, full severity); never within 25 degrees of a chosen hue, never a drab olive, and 3.1:1
  or more on every surface a chart sits on (the page, panes and cards). Two passes then trade each slot for a better one, and
  slots 2 to 6 take the order that keeps neighbours furthest apart. When the calm lightness band leaves two series closer
  than 7 (or neighbours closer than 8.5), it searches again with more lightness and hue steps and keeps the better palette.
- **With no seed** the same search starts from monochrome primary at chroma 0.07: a quiet palette (light: black, then
  clay #794a3a, teal #42878b, indigo #423b65, tan #95734b, steel blue #4c648b; dark: white, then lavender gray, sand, clay,
  pale blue, dusty rose), written by `scripts/build-series.mjs` into `components/charts/series.css` (generated). The pack's
  stylesheet reads `var(--s4-series-N, var(--_qN))`, so a seed's colors always win.
- **Proven** by `npm run check:charts` over 568 palettes (every seed and variant `check:accent` sweeps, neutral and tinted,
  light and dark, standard and high contrast, and the four quiet palettes): every series 3:1 or more on every surface
  (worst 3.10:1, including the warm and cool gray dials), every two series 6.2 or more apart in the worst of normal, protan,
  deutan and tritan vision, neighbours 8.0 or more (floors 6 and 8). Known-bad, so it proves something: a naive hue wheel
  from the seed fails for 33 of 33 seeds, and Orion's fixed category colors are 2.17:1 on white.
- Text never wears a series color.

## Look (choices for the owner)
1. **Round bar ends:** columns and bars have a **fully round data end** (radius half the bar's width: a 16-wide column ends
   in a half circle) and a square foot on the baseline; in a stack only the top part is round, with a 2px gap between
   parts. (Alternatives: 4px corners as the data pack draws them; round at both ends.)
2. **Smoothing:** lines and areas are a **monotone curve with its handles at 60%** of their full length: corners are
   rounded, the line never passes a value or wobbles between two equal ones, and stays close to straight between points.
   (Alternatives: straight segments; the full monotone curve, 100%.)
3. **Gridline tone:** gridlines are the `outline-variant` hairline at **half strength**; the zero line is the one firm line
   (full `outline-variant`); a meter's target is `on-surface`, 2px, round-capped. (Alternative: the data pack's full-strength
   gridlines; no gridlines with labels on the marks.)
4. **Palette order:** series 1 is always the accent; 2 to 6 are ordered by the search so that neighbours stand furthest
   apart (they touch in a stack). With no seed the order starts black, clay, teal. (Alternative: a fixed hue order such as
   the category colors, which fail 3:1 on white.)
5. **Columns stay 16 wide at most**, stacked too (0070); bars lying down are 20 thick (12 each side by side).
6. **The donut and the meter** are 14px rings with round-ended parts and a 2px gap; the meter is a 240-degree arc open at
   the bottom, its value large in the middle and what it is out of under it. (Alternative: a half circle.)
7. **One number on what matters:** the tallest column or stack, the end of a single line or a stack, a ring's total; bars
   lying down write each value beyond the bar's end. Numbers are HTML over the chart, so they can roll.

## Motion
- **Reveal on first sight:** a chart first seen after the page's first drawing (scrolled into view, a view opened, data
  arrived) reveals once: columns grow from the baseline, bars along it, a line is uncovered from its start (a clip whose
  rectangle grows by transform, not a stroke-dashoffset draw), a ring turns in from -40 degrees and fades in; numbers fade in
  behind. `--s4-motion-reveal-content` on transform and opacity only. A chart on screen while the page first draws is simply
  there (0093: instant on a page's first drawing). (For the owner: should charts on screen at load reveal too?)
- **Numbers roll** on new values for the same labels (`S4.transition.roll`); new labels (another range) and a refresh are
  instant; reduced motion is instant (the start of Reveal is scaled by `--_travel-on`, which reduced motion sets to 0, so
  not even a fade).

## Access
The svg is an image named by the chart's title and described in words (`aria-describedby` to its own `<desc>`: range and
highest value, or the parts and their shares, or a meter's reading, out of and target); it takes focus and the arrow keys
move point to point (Home, End, Escape; mirrored in right-to-left; a donut's and a meter's parts too); a tap or a click
shows the same glass readout as hovering. Every chart has its numbers as a table: the Table button, or for a spark and a
meter a table kept for screen readers. Bars' names go above their bars when they do not fit in two fifths of the width,
wrapping between words; axis labels thin out to fit; nothing is cut. **Right-to-left mirrors the whole chart** (time runs
from the right, the value axis is on the right, bars grow to the left); this amends 0058's "charts keep their physical
axes" for charts of this pack (the data pack's charts keep it). Container queries step the legend and the big number
down a size in a narrow box.

## Held by
- `npm run check:charts` (the colors) and `npm run check:series` (series.css is the kit's output).
- The page checker (`skill/orion/scripts/charts.mjs`): every drawn chart has a table of its numbers (a bare `data-no-table`
  fails; `data-no-table="#id"` must name a table on the page); a chart drawn by hand in SVG (three marks or more, two
  numbers or more) with fixed colors fails. Known-bad: `tests/fixtures/bad-chart-hand.html`, `bad-chart-no-table.html`.
- `npm run test:charts` (CI): drawing, names and tables, 3:1 measured on the page in both modes with and without a seed,
  the look (tabular Inter, half-strength grid, 16-wide round ends, a curve inside its points), keys and click, no text past
  the chart's box at 390 and 1280, Reveal and its rest state, roll, reduced motion, right-to-left, and the data pack's
  charts unchanged.

## Budgets
The pack is 8.1 KB gzip (1.2 css, 6.9 js; budget 8.9, its size plus 10%, as for copy). The full bundle grows by the
pack's own size, the one allowed growth (0099): `FULL_BUDGET` css 68 to 69.3, js 130 to 136.9; the network budget for a
page on the readable full bundle 345 to 355 (the pack as written, 9.5 KB). The data pack grew 0.06 KB (the hook and the
shared parts), 43.2 of 44. Core, the site bundle and lean templates are unchanged; the dashboard template, which now links
the pack, is about 135 of 170.
