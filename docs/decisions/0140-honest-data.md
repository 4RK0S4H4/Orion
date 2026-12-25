# 0140: Honest data: one chart that says only what the data says (2026-12-25)

**Status:** built in round 150 for Orion 3.0. Extends [0118](0118-the-charts-pack.md) and [0051](0051-data-at-scale.md); replaces 0118's
opt-in (`data-chart`), its meter and its spark; amends [0069](0069-lean-bundle.md)'s packs. From the 3.0 review (coverage F4, proposal 6,
"what to cut or merge" 1 and 2; engineering 12) and GitHub #43, #45, #46, #52 and #53.

## 1. What was wrong

- A missing value (`null`) was drawn as zero, so an empty day read as a day of nothing.
- Dates were words, evenly spaced: a week without readings looked like one day. Their labels were dropped by a fixed step, and the
  last one could sit on its neighbour (#46).
- A seventh series disappeared without a word.
- 5,000 points were 15,059 elements and 1.6 to 2.5 seconds.
- Two drawers (the data pack's and the charts pack's) drew the same markup two ways, and a page with one chart loaded 52 KB for them.
- A chart was measured label by label, a style pass each (#52), and drawn twice when it was added and charted in the same tick, or
  when it had padding (#53).
- A table fitted a column to the value behind a cell, not to what `cell()` writes in it, so a cell with a name was cut (#43).

## 2. One drawer

`components/chart/` is the only chart, and its pack `charts` needs no other. `data-chart` says nothing now; the data pack draws no
chart. Everything 0118 decided about looks, colors, motion, keys and the table stays.

**A spark is not a chart.** It has no axis, no keys and no table; the number beside it says the value. It is `.s4-spark` with
`S4.spark`, in a pack of its own (1.4 KB), and measures nothing, so a column of them in a long table is cheap.

**The chart's meter goes.** `.s4-meter` already shows one reading in the app's own units against a whole (`data-max`) with a mark for a
target or a limit, and `.s4-ring` shows a share. The review proposed merging the chart's meter into the ring. That is worse: a ring's
rules allow no marker, because an arc with a tick is hard to compare, and a straight track is read more exactly. So the ring is unchanged and
the chart's meter is `.s4-meter`.

## 3. What a chart may not do

1. **Say zero for "unknown".** `null`, `undefined`, `NaN`, an empty place and a word are missing: a gap in a line, an empty place for a bar, No
   Data in the readout and the table. No total, scale or largest value counts them, and the description says how many there are. With no
   data at all the chart says No Data and draws no axis.
2. **Bend time.** Labels that are all ISO dates are a time axis, with no attribute: nobody writes `2026-11-02` for people, and knowing they are dates
   is what lets `Intl` write them in the page's language. Dates stand at their true distance and in order. Months are drawn a month apart
   (February is not narrower). `data-axis="even"` opts out; `data-axis="time"` reads other dates.
3. **Hide something.** Past six series, which is as many as can be told apart by color (0118), parts of a whole fold the smallest into a named
   Other; any other chart draws six and says so under it. The table has everything. Labels that do not fit thin out, but the first and
   the last stay and no two touch.
4. **Start its axis where it flatters.** Zero is on the value axis; `data-base="fit"` is for a line whose zero means nothing (a temperature).
5. **Draw what it can't.** A part below zero in a donut, or an unknown type, shows its table and warns.

## 4. New forms

`scatter` (series differ in shape as well as color), `histogram` (from the raw numbers), `heat` (a row for each series, a column for each
label, five steps of the accent) and `data-refs` (a line, a band or a marked date on any chart with an axis). **Refused:** candles,
networks and maps. Each is a library of its own; an app that needs one brings it and gives it Orion's tokens.

## 5. The cost

- One drawing for each call, none while hidden, one when first shown. One style pass to measure a chart, whatever the number of labels.
- A run with more points than the screen has pixels keeps the first, lowest, highest and last of each: 5,000 points are 54 elements and 7 to
  18 ms.
- **Packs.** (With round 148's shorter local names on both sides.) charts 7.6 -> 18.5 KB: it took over the forms the data pack drew, and grew by the four new ones, the time axis and the rules above. data 41.6 -> 34.1 KB.
  A page with a chart and no table loads 18.5 KB for it instead of 49.3 (41.6 without the charts pack); a page with both, 52.6 instead of 49.3. Core and the site
  bundle did not grow.
- **The full bundle's limits did not move** (css 69.3, js 136.9). They grow only by a brand-new pack's own size (0099), and charts is a pack the full
  bundle already held. It is 0.2 KB css and 6 KB js larger, in the room it had: the chart's css was trimmed, and shorter local names (0138) made room in the js.
- **Room for the data-table template** (170 KB, not raised): code and diffs left the data pack for `code` (4.6 KB), since a page with a table
  rarely shows code; and the selection bar's stylesheet and script are in both packs that show one (`PACK_SHARED` in `scripts/build.mjs`: `data` and
  `direct`), so a table no longer needs the direct pack for it.

## 6. Moving an app

`migrations/3.0.0.json`. `upgrade.mjs` takes `data-chart` off every `.s4-chart`, turns a chart of `data-type="spark"` into `.s4-spark` (in markup and in
the markup a script writes) and links the charts, spark and code packs. For that it learned one new kind of entry, `rewrites`: the attributes of
one component's tag that change together, so an app's own attribute of the same name is left alone. By hand: a chart of
`data-type="meter"`, places where an app sent 0 for a value it did not have, and CSS that reached into the old drawing.

## 7. The proof

`tests/charts.mjs`: section 9 (missing values, true distances, labels that never touch, nothing dropped), section 10 (drawings for each call and style
passes for each drawing, counts that are the same on any machine, with a draw that runs twice and one that measures each label as the
known-bad cases) and 11 (sparks). `tests/regress.mjs` has the table's columns (#43), `tests/upgrade.mjs` 6b the upgrade.
