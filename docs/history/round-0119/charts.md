# Round 119: the charts pack (GitHub #28, decision 0118)

Branch `round119/charts`. The owner's plan of 2026-12-19, item 4.

## What was there
Orion already had a chart (decision 0051) in the data pack: column, bar, line, area, donut and spark, one series in the
accent and several in the fixed category colors, a legend, the glass readout, the keys and a Table button. The issue asked
for an opt-in pack with stacking, a meter, colors from the seed, Reveal and rolling numbers.

## What was built
- **A layer, not a second chart.** `components/charts/` (`orion.charts.min.*`) draws a chart that carries `data-chart`;
  everything else stays the data pack's chart. The data pack's `draw()` hands such a chart to `S4.charts.draw` and shares
  its parts as `S4.chart._k` (reading the data, number formats, the legend, the readout, the table): 0.06 KB in the data
  pack. The pack needs the data pack (`PACK_NEEDS`). A move of the whole chart into the pack was not possible: the
  data-table template charts and is at 169.1 of its 170 KB.
- **Types:** line, area, column, bar, each side by side or stacked (`data-stack`), donut, meter (`data-max`,
  `data-target`), spark. Values below zero draw below a zero line.
- **Colors from the seed:** `series()` in the color kit (written up in the decision), run for every scheme `pageCss` and
  `scopedCss` write, so a scoped accent's charts follow it too. The neutral surfaces of each mode are written into the kit by
  the build from `tokens.json` (`scripts/build-series.mjs`'s `neutralSurfaces`). With no seed the same search gives the quiet
  palette, generated into `components/charts/series.css` (a new generated file; it is not in `tokens.css` because the site
  and core stylesheets have no room: they are at 43.8 and 44.0 of 44 KB). It costs about 16 ms a scheme in Node, beside about
  100 ms for the color utilities' own scheme.
- **Proofs:** `scripts/check-charts.mjs` (in `npm run check`): 568 palettes, worst 3.10:1 on a surface (series 4 of a
  green seed's fidelity scheme on the warm gray dial's surface-container), every two series 6.2 or more apart in the worst
  of normal, protan, deutan and tritan vision, neighbours 8.0 or more. The first try (one calm band, hue every 10 degrees)
  missed in high contrast, where the band of lightness that keeps 3:1 on `surface-container-highest` is narrow; the second
  search (wider band, hue every 5 degrees) fixed every case. `surface-dim` is left out of the surfaces a chart sits on.
- **The page checker** (`charts.mjs`) and two fixtures; **`tests/charts.mjs`** in CI (site-misc job).
- **Templates:** the dashboard's money chart (12 months, in and out) is a pack column chart in its brand's series colors
  (its hand-drawn paired bars, legend and table expand are gone); the Showcase's notes chart is a stacked pack chart (notes
  and lists, the same totals). Both stay inside their budgets (dashboard about 135 of 170; the Showcase on the minified full
  bundle, about 202 KB).

## Measured in CI (tests/charts.mjs, Chromium)
- 17 charts on the reference page, every type drawn by the pack, named, described, each with a table.
- Series on panes: light no seed worst 3.80:1, light with seed #0b57d0 3.73:1, dark no seed 4.77:1, dark with seed 4.64:1.
- Axis text Inter, tabular figures; gridlines `outline-variant` at 0.5; columns 16.0 wide, radius 8 ends; 5 round tops of
  20 stacked parts; the line's box exactly between its highest and lowest point.
- The readout is 44 px tall, glass (blur 8, saturate 1.5); keys Mon → Tue … End Sun, Escape; a click shows "Thu 30".
- 3 charts on screen at load drawn at rest, 13 below the fold revealed on scroll (the donut mid-turn at about -8 degrees);
  30 → 35 rolls; new labels do not; reduced motion at rest at once.
- The data pack's 9 charts on the chart page unchanged; the dashboard's chart in its brand primary and series 2.

## Speed
Round 117's speed suite (merged while this round ran) caught the dashboard's view switch forcing 26 layouts (budget 14): each
return to Overview redrew the chart, measuring its text again. A hidden chart (width 0) now keeps its drawing, and showing it
at the width it was drawn at redraws nothing; a chart drawn while hidden still redraws at its first real width (data pack's
observer, both packs' draw; `tests/charts.mjs` checks both).

## Not verified by eye
No browser here: nothing was looked at. The owner should look at `components/charts/charts.html` and the dashboard at 390
and 1280, light and dark, with and without a seed: the quiet palette, the round ends, the smoothing, the meter's arc, and
the bars whose names wrap above them.
