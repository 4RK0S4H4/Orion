# Charts Pack

Orion addition (decision 0118). An opt-in layer on the [chart](../chart/): a chart that carries `data-chart` is drawn by
this pack, with stacked and side-by-side series, bars lying down, a meter, series colors that follow the seed, Reveal on
first sight and numbers that roll. A chart without `data-chart` is drawn by the chart in the data pack, exactly as before.

```html
<!-- a lean page links the data pack, then this one -->
<link rel="stylesheet" href="orion.data.min.css"> <link rel="stylesheet" href="orion.charts.min.css">
<script src="orion.data.min.js"></script> <script src="orion.charts.min.js"></script>

<figure class="s4-chart" data-chart data-type="column" data-stack data-format="currency:USD" data-labels="Jul,Aug,Sep"
        data-series='[{"name":"Rent","values":[1400,1400,1400]},{"name":"Food","values":[540,610,580]}]'>
  <figcaption class="s4-chart-title">Spending by Month</figcaption>
</figure>

<figure class="s4-chart" data-chart data-type="meter" data-values="7.2" data-max="12" data-target="6" data-name="Months"
        data-total-label="of 12 months"><figcaption class="s4-chart-title">Runway</figcaption></figure>
```

Script: `S4.chart(el, { labels, series })` draws or redraws, as for any chart. New values for the same labels roll the
chart's numbers; new labels (another range) redraw at once.

| Attribute | Values |
|---|---|
| `data-chart` | draw this chart with the charts pack (the opt-in) |
| `data-type` | `line`, `area`, `column` (default), `bar` (lying down), `donut`, `meter`, `spark` |
| `data-stack` | columns, bars and areas: the series stack into one (otherwise they stand side by side) |
| `data-max`, `data-target` | a meter: what the reading is out of (default 100), and a mark for a target or a limit |
| `data-labels`, `data-values`, `data-name`, `data-series`, `data-format`, `data-total-label`, `data-legend="toggle"` | as for the [chart](../chart/) |

**Which chart**
| The data's job | Use |
|---|---|
| A trend over many points | `line`; `area` for one series, or `area` with `data-stack` for parts of a total over time |
| Amounts over a few periods | `column`; several series side by side, or `data-stack` for the parts of each total |
| Ranking things, long names | `bar` (a name too long to sit beside its bar goes above it) |
| Parts of one whole, five at most | `donut` |
| One reading against a whole, a limit or a target | `meter` (in a row of a list, the [meter](../meter/) bar) |
| Which way a stat is going | `spark` beside the number |

**Look.** Inter with tabular figures; quiet gridlines (the outline-variant hairline at half strength) and one firm zero
line; columns 16 wide at most with fully round data ends and square feet (stacked parts have a 2px gap and the round end
only on top); lines gently smoothed (a monotone curve at 60% of its full handles: it never passes a value); a donut's and
a meter's parts have round ends and a 2px gap; one number on what matters (the tallest column, the end of a line, a ring's
total), the rest in the readout and the table. Text never wears a series color.

**Color.** Series wear `--s4-series-1 … 6` in a fixed order, and a series keeps its color when another is switched off.
Series 1 is the accent (`primary`). With a seed, the color kit finds 2 to 6 from it: each 3:1 or more on every surface a
chart sits on, in light and dark, and apart for readers with protan, deutan or tritan color vision
(`npm run check:charts`). With no seed (monochrome) they are a quiet palette: black (white in dark mode), then muted clay,
teal, indigo, tan and steel blue, found the same way and written as tokens, `--s4-series-quiet-2 … 6` (`series.css`,
generated like `gray.css`). An app may set `--s4-series-2 … 6` itself.

**Motion.** A chart first seen after the page's first drawing (scrolled into view, a view opened, data arrived) is
revealed: columns grow from the baseline, bars along it, a line is uncovered from its start, a ring turns in (Reveal,
transform and opacity only). New values roll the numbers (`S4.transition.roll`). Reduced motion, the page's first drawing
and new labels are instant.

**Accessibility.** The chart is an image named by its title and described in words (its range and highest value, or its
parts); it takes focus and the arrow keys move point to point (Home, End, Escape; mirrored in right-to-left); a tap or a
click shows the same readout as hovering (the glass chart readout, decision 0102). Every chart has its numbers as a
table: the Table button, or for a spark or a meter a table kept for screen readers. Right-to-left mirrors the whole
chart. Text is never cut: axis labels thin out to fit, a bar's long name wraps above its bar.

**Do** link the data pack before this one; title a chart with what it shows; give money and percent a `data-format`.
**Don't** draw a chart by hand in SVG with fixed colors (the page checker fails it); don't use two value scales in one
chart; don't stack series that are not parts of one total.

**Tokens:** `primary`, `--s4-series-2…6` (seeded), `--s4-series-quiet-2…6` (no seed), `outline-variant`, `on-surface`, `on-surface-variant`,
`surface-container-highest` (a ring's track), label and title type scale. **Motion:** Reveal (`--s4-motion-reveal-content`),
Switch for rolling numbers, State (marks dim on hover).
