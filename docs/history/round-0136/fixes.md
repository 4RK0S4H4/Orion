# Round 136: fixes after the review of rounds 130 to 134 (2026-12-21 to 12-23)

Branch `round136/fixes`. Decision [0129](../../decisions/0129-floating-parts-that-stay-in-place.md) records the rules
that changed (items 1, 3 and 5). Items 2 and 4 change no rule: one is the test suite, the other a review lab.

## 1. A collapsed rail's tooltip sits beside the rail
- **Cause.** Round 131 (0127) made a collapsed rail's labels Orion's glass tooltips. A tooltip sits above its control, so in
  a column of rows it covered the icon of the row above. The rail's own page (and the app shell, desktop and themes pages)
  did not load `tooltip.js`, so there it showed nothing.
- **Fix.** `tooltip.js`: inside `.s4-nav-rail` the tip goes past the rail's edge (the right in left-to-right, the left in
  right-to-left, read from the rail's own `direction`), centred on its item, still kept inside the window. The four pages
  load `tooltip.js`.
- **Proof.** The production suite's `rail tooltip` unit (each engine, 1000 wide, ltr and rtl) hovers an item and measures:
  Chromium tip 100 to 148 against the rail's 24 to 96, rtl 364 to 412 against 416 to 488, centre offset 0px; WebKit and
  Firefox the same within 1px; no other rail item under the tip. Before: the tip sat above the item, over the row above.

## 2. Two Firefox flakes in the production suite
**"upload: S4.upload.progress did not move the bar".** The upload page pretends to upload each file and reports progress
every 350ms. The suite set 0.5 in one round trip and read the bar in a second one; in Firefox the page's next tick often
landed between the two. The suite now sets and reads in one `evaluate` (round 136's first commit). It has not shown since
(about 70 Firefox shard runs).

**"menu ... not shown (events: none)"** (the desktop app's third menu bar menu, twice in a row on `main` on 2026-12-20; also
`m-actions` on the menu page and the Showcase's More menu earlier). Three temporary hunts on CI:
1. The menu pages alone, again and again, with three suites loading the runner: about 80 runs, no repeat. (It found a
   different, rarer one: the desktop app's rail "snap at 0%" in the first round, under that extra load only.)
2. The real production shards one after another in all four Firefox jobs (about 70 shard runs), with a probe that logged
   every pointer and focus event and what changed on the page. One repeat, in shard 2:
   `pointerover`, `pointerdown`, `mousedown` on the button, `focusin` on it 11ms later, then nothing: no `pointerup`, no
   `mouseup`, no `click`, although Playwright's click returned after 96ms. The button was the same element, in the same
   place, not inert, nothing covered it, no error, no other menu open.
3. A stress mode (`node tests/stress.mjs --what=clicks --browser=firefox --parallel=4 [--own]`): 4,800 menu clicks with four
   pages in one browser and 4,800 with a browser each, none lost. So pages sharing a browser is not the cause on its own.

- **Cause.** The release half of the click never reached the page. Nothing in a page can stop a `mouseup` before the
  document's own capture listener hears it (only a window capture listener could, and Orion has none that stops a pointer
  release); so it was lost in Firefox's automation layer, not in Orion. The page is left with the button held and nothing
  clicked. It is rare (one in about 70 shard runs here; more often on 2026-12-20).
- **Fix.** In Firefox the suite records every trusted mouse press and whether its release followed (an init script), and its
  click helper, after each click, waits up to a second for that release; if it never came it releases the button where the
  click left it, once, and prints `firefox: a click's release never reached the page (pressed on ...)`. A click whose
  release arrived is untouched, and every check after the click is the same as before: the menu must still show, fit the
  screen and close with Escape. Nothing is skipped or retried.
- **Cleaned up.** The temporary hunt step is gone from `check.yml`, and the menu check's probe is back to what `main` had.
  The stress mode stays (it is a tool, not part of any suite).

## 3. The chart readout stays on the screen
- **Cause.** The glass readout was one line that never wrapped; at 500 wide, with a few series, it was wider than its
  chart and the screen, so the charts page scrolled sideways.
- **Fix.** Its parts keep their line but wrap within the chart (`flex-wrap`, `max-inline-size: 100%`, room above and
  below), and `chart.js` measures it at the chart's full width and clamps it inside the chart.
- **Proof.** `tests/charts.mjs` step 8 shows every chart's first and last point, by the keys and by a tap on its last mark,
  at 320, 390, 500 and 768, dark, and fails a readout past the screen or a page wider than it: 41 readouts each, the
  widest 240, 310, 420 and 304px, the page never wider than the screen.

## 4. The round-123 selection lab's option B
- **Cause.** Since round 130 (0126) the tab indicator is a moving window; the lab's option B put its copies of the tab
  labels on the window itself, so they sat at its corner, nowhere near the tabs.
- **Fix.** `explore/lib/selection.js` puts them in the window's fourth part (`s4-w4`), which holds them still against the
  list, and `explore/selection.css` drops their own transform. Shipped components are untouched. The selection audit
  (`tests/selection-audit.mjs`, a dev tool) reads the window's parts (`s4-w3` the fill, `s4-w4` the copies) and its slide
  pattern knows the window.
- **Proof.** `tests/regress.mjs`: light and dark, the selected tab's copy sits on its tab (0px off) inside the holder, in
  the inverse words on the inverse fill, and again after a tap on Overdue.

## 5. The app shell's bottom inset with no script
- **Cause.** Round 130 set the inset (what a FAB or a floating toolbar reads to clear the nav bar) only once nav-bar.js
  marked the shell (`data-s4-navbar`), so without the script a FAB sat behind the bar.
- **Fix.** `.s4-app:has(> .s4-nav-bar)` gives the shell the bar's height (`--_app-bar`); inside the window class's container
  query every part adds it to `--s4-app-inset-bottom`. The `:has()` names its subject (0126 holds); it is not set on the shell
  inside the container query because a container query never styles the container itself. The mark is gone.
- **Proof.** `tests/regress.mjs` with JavaScript off and on: 80px inside the app body at 390 (the bar's height), 0px at 1280.
- **Budgets.** app core 40.1 KB css + 37.2 KB js gzip (budgets 44 and 40), site 42.8 + 29.9 (44 and 30); no budget changed.

## Found on the way: a tooltip in a mid-motion picture
With `tooltip.js` now on the desktop page, one Chromium run reported `mid-motion (menu closing, 0%): something changes at once`
in a 28 by 9 patch above the title bars' Filter and Share buttons, where their tooltip shows. The page checker already
leaves out a tooltip that rises under a pointer that stayed put, but it read where the tooltips were before taking each
picture, so a tip that rose in the two frames between was in the picture and not on the list. `shot()` in
`skill/orion/scripts/midmotion.mjs` now reads the tooltips again after the picture. Only tooltips are left out, as before.
