# Round 134: review follow-ups, items 2 and 5 (2026-12-20)

Branch `round134/followups`, GitHub #40 (the review of 2.2.0 and 2.2.1). Items 1, 3 and 4 of #40 are left for other
rounds; #40 stays open.

## Item 2: decision 0123 is unused
Round 123 recorded no decision, and round 127 took 0124. `docs/decisions/README.md` now has a row for 0123 that says so,
so nobody goes looking for a missing record.

## Item 5: the quiet chart palette is tokens
`components/charts/series.css` carried the no-seed palette as private `--_q2 … 6` on `.s4-chart[data-chart]` in
`@layer s4.components`: raw hex in a component layer. It is now generated the way `components/base/gray.css` is: tokens on
the root in `@layer s4.tokens`.

- `scripts/build-series.mjs` writes `--s4-series-quiet-2 … 6` on `:where(:root)`, each a `light-dark()` pair, and the same
  high-contrast pairs under `prefers-contrast: more` (no `data-contrast`) and `data-contrast="high"`, as before.
- `components/charts/charts.css` reads `var(--s4-series-N, var(--s4-series-quiet-N))` (five lines). A seed's
  `--s4-series-N` still wins, since it is the first choice.
- `light-dark()` in a custom property is resolved where the color is used, so a light or dark region inside the page still
  gets its own pair, exactly as when the pair sat on the chart.
- The hex values stay in the file: it is build output from the color kit, like `gray.css`, and `check:series` fails it if
  stale. The spec now says so, and `docs/framework.md` lists the five names as public knobs (new names; nothing renamed).

## Proof
- Every value is identical: the 30 hex values in `series.css` before and after are the same, in the same slots.
- `npm run check:charts` prints the same line before and after (diffed, byte for byte).
- `tests/charts.mjs` (CI, Chromium) now probes `--_c2 … 6` inside a chart with no seed, in light, dark, and both with
  `data-contrast="high"`, and expects exactly the kit's quiet palette (`quietPalettes()` from `scripts/build-series.mjs`),
  and every mark drawn to be the accent or one of those colors.
- Budgets: the charts pack stays 8.1 KB gzip (budget 8.9).
