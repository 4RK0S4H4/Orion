# Charts

Every chart in Orion (decisions 0118 and 0140): one component, one way to draw, in the charts pack. A chart never says something
that is not true: what is missing is missing, time is drawn to scale, and nothing is left out without saying so.

```html
<figure class="s4-chart" data-type="column" data-labels="2026-06,2026-07,2026-08" data-values="820,,910" data-format="currency:USD" data-name="Spending">
  <figcaption class="s4-chart-title">Spending by Month <span class="s4-chart-subtitle">August was the highest since March.</span></figcaption>
</figure>

<figure class="s4-chart" data-type="line" data-labels="Jun,Jul,Aug" data-refs='[{"y":5000,"name":"Budget"}]'
        data-series='[{"name":"Income","values":[5200,5200,5600]},{"name":"Spending","values":[3820,null,3910]}]'>…</figure>
```

Script: `S4.chart(el, { labels, series: [{ name, values }], refs })` draws or redraws, once for each call. New values for the same labels
roll the chart's numbers; new labels (another range) redraw at once. A chart redraws when its width changes; one in a hidden
screen is drawn when it is first shown.

| Attribute | Values |
|---|---|
| `data-type` | `line`, `area`, `column` (default), `bar` (lying down), `donut`, `scatter`, `histogram`, `heat` |
| `data-labels` | comma-separated names. All of them ISO dates (`2026-11`, `2026-11-02`, `2026-11-02T09:30`): a time axis, by itself |
| `data-values`, `data-name` | one series and what it is called. An empty place is a missing value |
| `data-series` | JSON: `[{ "name": "…", "values": […] }]`, with `null` for a missing value. A scatter's series hold `"points": [[x, y, "label"], …]` |
| `data-stack` | columns, bars and areas: the series stack into one (otherwise they stand side by side) |
| `data-refs` | JSON: what the chart is read against. `[{ "y": 50000, "name": "Budget" }]` is a line, `{ "y": [2, 5], "name": "Safe" }` a band; `x` instead of `y` marks a date, a label or a number along the bottom |
| `data-format` | `number` (default), `currency:USD`, `percent` (values are fractions, as `Intl.NumberFormat` takes them: `0.42` shows 42%, `42` shows 4,200%) |
| `data-axis` | `time` reads any date a browser can (`Nov 2, 2026`) as time; `even` keeps ISO dates evenly spaced |
| `data-base="fit"` | a line only: the axis starts near the lowest value, not at zero (a temperature, a rate) |
| `data-legend="toggle"` | each name in the legend is a button that shows or hides its series (one always stays) |
| `data-total-label` | the word under a donut's total |
| `data-x-name`, `data-x-format`, `data-y-name` | a scatter's axes |
| `data-bins` | a histogram: about how many steps (otherwise from how many values there are) |
| `data-no-table` | drops the Table button (only when the numbers are shown elsewhere on the page) |

**Which chart**
| The data's job | Use |
|---|---|
| A trend over many points | `line`; `area` for one series, or `area` with `data-stack` for parts of a total over time |
| Amounts over a few periods | `column`; several series side by side, or `data-stack` for the parts of each total |
| Ranking things, long names | `bar` (a name too long to sit beside its bar goes above it) |
| Parts of one whole, a few | `donut` |
| Whether two numbers go together | `scatter` |
| How a number is spread | `histogram` (give it the raw numbers) |
| When, or where, there is more | `heat`: a row for each series, a column for each label |
| Which way a stat is going | a [spark](../spark/) beside the number |
| One reading against a whole, a limit or a target | a [meter](../meter/), or a [ring](../ring/) for a share |
| One number | not a chart: a [stat](../stat/) |

Not drawn by Orion: candles, networks and maps. Each needs a library of its own; give it Orion's tokens and put it in a figure with a
title and a table.

**What is missing.** `null`, `undefined`, `NaN`, an empty place and a word are missing values: a gap in a line, an empty place for a bar,
nothing in a donut or a heat grid. The readout and the table say No Data, no total or scale counts them, and the chart's
description says how many there are. A zero is a zero: a hairline on the base. In a stack a missing
part leaves its place empty and the total is of the parts that are known.

**Time.** Dates stand at their true distance, so a week without readings is a week wide; labels are written by `Intl` in the nearest
`lang`, on two lines (days over months, months over years). Months are drawn a month apart. Rows out of order are put in order.
A date is the day it says wherever the reader is; a moment with a zone is shown in the reader's time.

**Labels** thin out until no two touch; the first and the last always stay.

**Limits.** Six series can be told apart. Past that, stacked parts and a donut fold the smallest into one named Other; any other chart draws
the first six and says "6 of 9 series shown" under it. The table always has everything. What cannot be drawn truthfully (a part
below zero in a donut, a type that does not exist) shows its table instead. Each of these warns in the console.

**Many points.** A run with more points than the screen has room for keeps, in each pixel, its first, lowest, highest and last, so the
picture is the same; the keys and the table still have every one.

**Look.** Title, then the finding in a sentence, then the marks, then the axis, each quieter than the last. Inter with tabular figures;
gridlines at half strength and one firm zero line; columns 16 wide at most with fully round data ends and square feet
(stacked parts have a 2px gap and the round end only on top); lines gently smoothed, never past a value; one number on what
matters (the tallest column, the end of a line, a donut's total), the rest in the readout and the table. Text never wears a
series color. The readout stands above the marks where a chart is read along its axis, so it does not cover what it reads.

**Color.** Series wear `--s4-series-1 … 6` in a fixed order, and a series keeps its color when another is switched off. Series 1 is the
accent (`primary`). With a seed, the color kit finds 2 to 6 from it: each 3:1 or more on every surface a chart sits on, in
light and dark, and apart for readers with protan, deutan or tritan color vision (`npm run check:charts`). With no seed they are
the quiet palette, `--s4-series-quiet-2 … 6` (`series.css`, generated): muted clay, teal, indigo, tan and steel blue. An app may set
`--s4-series-2 … 6` itself. A scatter's series differ in shape too; a heat grid has five steps of the accent.

**Motion.** A chart first seen after the page's first drawing is revealed: columns grow from the baseline, bars along it, a line is
uncovered from its start, a donut turns in (Reveal, transform and opacity only). Reduced motion, the page's first drawing and
new labels are instant.

**Accessibility.** The chart is an image named by its title and described in words. It takes focus and the arrow keys move point to
point (Home, End, Page Up and Page Down, Escape; Up and Down between a heat grid's rows; mirrored in right-to-left); a tap, or a finger drawn across,
shows the same readout as hovering. The Table button shows the numbers as rows, made when it is opened. Right-to-left mirrors the
whole chart.

**Pack:** `charts` (`orion.charts.min.css` and `.js`; it needs no other pack; the full bundle holds it).

**Do** title a chart with what it shows, in Title Case, and put the finding in the subtitle; give money and percent a `data-format`;
write dates as `2026-11-02`.
**Don't** send 0 for a value you do not have; don't draw a chart by hand in SVG with fixed colors (the page checker fails it); don't use
two value scales in one chart (make two); don't stack series that are not parts of one total.

**Tokens:** `primary`, `--s4-series-2…6` (seeded), `--s4-series-quiet-2…6` (no seed), `outline-variant`, `on-surface`,
`on-surface-variant`, label, title and body type scale. **Motion:** Reveal (`--s4-motion-reveal-content`), Switch for rolling numbers,
State (marks step back while one is read).

<!-- sheet
<figure class="s4-chart" data-type="column" data-labels="2026-06,2026-07,2026-08" data-values="820,,910" data-format="currency:USD" data-name="Spending"><figcaption class="s4-chart-title">Spending by Month</figcaption></figure>
~ `data-type` line, area, column, bar, donut, scatter, histogram, heat · `data-series` (JSON) · `data-stack` · `data-refs` · `data-legend="toggle"` · an empty place is missing, not 0
> S4.chart
-->
