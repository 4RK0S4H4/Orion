# Month

S4 addition (decision 0053). A month you read, with marks on its days. The date picker is for choosing a date; this is
for seeing a plan: what is due, when you are busy, the day that must not be missed.

```html
<div class="s4-month" data-month="2026-11" data-legend aria-label="Schedule"
     data-marks='{"2026-11-18":"dot","2026-11-26":"band","2026-11-27":"band","2026-11-30":"flag"}'
     data-mark-labels='{"dot":"Course Due","band":"Busy","flag":"Deadline"}'></div>
```

Four marks, all filled (nothing outlined, nothing hatched):

| Mark | Looks like | Means |
|---|---|---|
| today | the accent circle | set by itself (or `data-today`) |
| `dot` | a small accent dot under the number | something happens that day |
| `band` | a tonal band; days in a row join into one capsule | a stretch of time: busy, away, booked |
| `flag` | a filled error-tone circle | the day that must not be missed |

| Attribute | Values | Default |
|---|---|---|
| `data-month` | `YYYY-MM` | this month |
| `data-marks` | JSON, date to mark(s), space separated | — |
| `data-mark-labels` | JSON, mark to words (read out, and the key) | — |
| `data-legend` | draws the key under the grid | — |
| `data-week-start` | `0` Sunday, `1` Monday | 0 |
| `data-min`, `data-max` | `YYYY-MM`: how far you can page | — |
| `data-week` | one week as a joined track; `YYYY-MM-DD` names a day in it (empty: this week) | — |
| `data-icons` | JSON, date to an icon name under that day. Its words are in `data-mark-labels`, keyed by the icon's name: `data-icons='{"2026-12-14":"tick"}' data-mark-labels='{"tick":"Every habit done"}'` | — |
| `data-pick` | picking a day: a tapped day stays picked (a second tap does not clear it), in the inverted neutral of a picked chip (decisions 0124, 0125, 0133) | — |
| `data-disabled` | dates that can't be picked, space separated (`2026-12-25 2026-12-26`): dimmed, `aria-disabled`, a tap does nothing | — |
| `data-disabled-days` | weekdays that can't be picked, `0` Sunday to `6` (`"0 1"`: closed Sundays and Mondays) | — |
| `data-min`, `data-max` as `YYYY-MM-DD` | also disable the days before or after that date (paging still stops at its month) | — |

Tapping a day presses it and fires `s4-change` (`{ value, marks }`, `value` the date as `2026-11-04`; the older `s4-select { date, marks }` still comes until 4.0); show what is on that day right below the month
(placement ladder: in place first). Paging fires `s4-month` (`{ month, week }`). `S4.month.set(el, { month, week, icons, marks, today })`,
`S4.month.select(el, date)`; `S4.month.set(el, { disabled: [dates] })` too. Arrow keys move between days.

**Picking a day (decision 0133).** With `data-pick` the month is an inline date chooser: a booking's day beside its times,
always on screen. The picked day is what you pick, so it wears the inverted neutral (`inverse-surface`) like a picked
chip, never the accent (one accent job: today keeps the accent). Closed, full and past days are disabled with the
attributes above. While another day is picked, today is a pale wash of the accent under a bold number, so the pick is the one
solid disc (decision 0141); with nothing picked it is solid (in Mono the where-you-are gray, 0130). A field that
takes a date is still the date picker.

**One week (decision 0107).** `data-week` draws the week holding that day (or this week) as one joined tonal track:
48 tall days, the title is the range ("December 14 – 20"), the arrows page a week. An icon under a day (`data-icons`, at
most one a day: done, under way, planned) is read out with its words. It is a reading first: today is the one filled day,
a tapped day is a neutral selection (one accent job, decision 0070), and a band would not show on the track, so a week
uses icons, dots and flags only.

**Do**
- Keep the same marks meaning the same thing across the app, and show the key.
- Pair it with a list of the same things (a calendar is never the only way to read a plan).

**Don't**
- Don't add a fifth mark; if a day needs more, say it in the line that opens when it is tapped.
- Don't use it to pick a date for a field (that is the date picker); to pick a day on the page itself, add `data-pick`.

<!-- sheet
<div class="s4-month" data-month="2026-11" data-pick aria-label="Schedule" data-marks='{"2026-11-18":"dot"}' data-mark-labels='{"dot":"Course Due"}'></div>
~ marks: dot, band, flag · `data-legend` · `data-week` · `data-min`, `data-max` · `data-disabled`, `data-disabled-days="0 6"` · `data-week-start="1"`
> S4.month.set S4.month.select s4-change
-->
