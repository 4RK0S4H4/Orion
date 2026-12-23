# 0133: Runtime gaps from five fresh app builds (2026-12-23)

**Status:** accepted (round 140, GitHub #40 item 4). Five new sessions each built an app with only the packaged skill
(a habit tracker, a salon booking flow, a bookshop site, a backup tool's settings window, a team chat). This record covers
what they hit in the runtime and the components; round 138 took the skill's scripts, round 139 its docs and templates,
round 141 the eval builds. Everything here is opt-in or a bug fix: markup that does not ask behaves as before, and no
budget went up. Refines [0050](0050-pages.md) (the split's "one level in"), [0051](0051-ideas-built.md)
(states), [0053](0053-the-app-is-the-app.md) (the month), [0066](0066-light-sites-wide-showcase-new-dials.md) (the site bundle) and
[0070](0070-one-accent-job-per-screen-brand-trial.md) (single-choice chips).

## Built
1. **`S4.ready`.** Orion sets components up on `DOMContentLoaded`, which comes after an app's own script at the end of
   `<body>`, so a tag input, a time field or a button group read at startup gave nothing, and there was no signal.
   `S4.ready` is a promise that resolves with `S4` once every component is set up (once, after the first `S4.init`); a
   page reads its values in `S4.ready.then(...)`. A promise, not an event, because a listener added late would miss an event;
   setting up synchronously from the script was not chosen, because it would run before the markup after the script exists
   and would change the order every existing page relies on.
2. **The split's title follows the item.** Under 840 the top app bar named the open item from `data-detail-title` once, when
   the split opened, so an app that named it after the click showed the previous item's name. The split now watches the
   attribute while the detail is open and the bar's title cross-fades to the new name (`S4.transition.swap`; nothing just
   changes). `S4.pages.sub` returns the function that renames the borrowed page.
3. **`data-sticky="fill"`.** A sticky detail pane was only as tall as what it held, so a short conversation put its
   composer halfway up the screen. With `data-sticky="fill"` the pane is a column as tall as the window under the bars (from
   840 its own sticky height; on a phone the window under the top app bar) and a spacer before its last part keeps that part
   at the bottom. A plain `data-sticky` pane is unchanged.
4. **`S4.states.load` failures.** The returned promise still rejects as the given one did (a caller that catches still gets
   the error), but it is marked handled, so a failure the app never catches is no longer an unhandled-rejection console
   error: the error part is the answer to it. The claim that `.then()` runs after the ready part has faded in is not a bug:
   the part is shown and the app's `.then()` runs in the same task, before the first frame, so rows drawn there are on
   screen in the part's first frame (proven). An app that passes a promise which settles before its data does (a bare
   `fetch` response) sees an empty part: that is a docs point (round 139).
5. **One choice across headed chip sets.** `data-select="single"` (with `data-clearable` if wanted) on an element that holds
   several `.s4-chip-set`s with no `data-select` of their own makes them one choice: pressing 14:00 under Afternoon unpresses
   9:00 under Morning. A set with its own `data-select` keeps its own rule. No builder unpresses chips by hand any more.
6. **The site bundle draws a pane** (`pane/pane.css`, 194 bytes of the site stylesheet gzip): the Card docs tell sites to
   put a form in a pane.
7. **Picking a day in the month** (`.s4-month[data-pick]`). A tapped day stays picked (a second tap does not clear it) and
   wears the inverted neutral of a picked chip (`inverse-surface` with `inverse-on-surface` words, 0124 and 0125), never the
   accent: today keeps the accent. Days that can't be picked: `data-disabled` (dates), `data-disabled-days` (weekdays, 0 is
   Sunday) and a full-date `data-min` or `data-max` (days before or after; paging still stops at the month). They are dimmed
   like any disabled control, `aria-disabled="true"` (still reachable with the arrow keys and read out), and a tap does
   nothing. In Mono the accent's today and the black pick were one color (seen on the published page), so in a picking
   month today takes the where-you-are gray, `--s4-color-current` (0130); with a seed that token is unset and today keeps
   the accent. A field that takes a date is still the date picker.

## Not built (owner questions)
- **Icons for drive, battery and network.** Solar has them (`ssd-round`, `battery-full`, `server-path`) and Phosphor too
  (`hard-drive`, `battery-full`, `network`, from `@phosphor-icons/core` 2.1.1 with `scripts/add-icons.mjs`), but a name must
  exist in all three sets, and the three names in three sets grow the full registry (`icons.js`, which the Showcase and the
  brand trial load) from 66668 to 69050 bytes gzip, past the full page's 66 KB icons budget (67584 bytes, 916 bytes of room);
  even two names (drive, and network as Solar `server`) measure 67773. Not added. Recommended: win room in `icons.js` first
  (for example, the `fill="currentColor"` that `add-icons.mjs` writes on every Phosphor path, which the icon's own color
  already gives), then add the three names; meanwhile an app adds one with `S4.icon.add`.
- **A third pane below 1600.** `data-join="extra-large"` shows from 1600 only, by a decided rule (issue 56): "it never joins
  at large: the rail expands there and a third column would squeeze the detail under 400". At 1280 with the rail expanded
  (240) the content is about 990 wide; list 360 + detail + join 360 + two gaps leaves the detail about 220. Recommended: an
  opt-in `data-join="large"` for the 1200 to 1599 band in which the open thread takes the list's column (the list collapses
  while the thread is open, as `S4.split.collapse` does now, and comes back when it closes), so the detail keeps 400 or more.
- **The site bundle's states and rating.** The site runtime has 364 bytes of room (30356 of 30720 gzip); the states script
  costs 671 and the rating 1274 (plus 697 of stylesheet). Recommended: keep the site bundle as it is; a site page that loads
  or empties a list, or shows a rating, links the lean core plus the site kit (and the inputs pack for a rating), which
  `packs.mjs` and the checker already verify, and rule 7 says "an app's list" (round 139 words it).

## Proof
`node tests/regress.mjs` (round 140 block, in CI): the values read inside `S4.ready.then`; the bar's title after a late
name, a rename and the next item; the composer's distance from the foot at 390 and 1280 with `fill`, and a plain sticky pane
unchanged; `load` with an ignored failure (no unhandled rejection, no page error), a caught one, and rows on the first frame;
the chip holder, a multi set and a plain set; disabled days, paging, a picked day that stays, its inverted neutral, and a
month without `data-pick` unchanged; the site bundle's pane.
