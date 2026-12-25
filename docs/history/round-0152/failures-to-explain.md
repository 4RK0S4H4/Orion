# Test failures, explained

Each failed once in CI on a commit that did not touch the part it tests. For each: was the page wrong or the test, how it was reproduced, and
what changed (round 152, decision 0144). None was answered with a rerun or a looser limit.

## 1. Desktop page, phone, dark: the menu's way out "snaps" at 0% (`407908b1`, `3f626ba0`)

**The page was wrong.** People on a slow machine saw it too.

- *What it was:* 28x9 at 273,517 is the word "Tabs" of the tooltip "All Tabs". Escape closed the menu and gave the focus back to its button; the
  tooltip answers keyboard focus, so it opened, and the same Escape, one listener later, closed it: a flash of about a quarter of a second.
- *Reproduced* in about half of the runs at 6 times slower, with the tooltip's opening and closing logged (open at 991 ms, close at 1002 ms, gone at
  1251 ms). On a fast machine the check happened to filter it out as a tooltip; on a slow one the tip came and went between two of its looks.
- *Fixed* in `components/tooltip/tooltip.js`: after Escape no focus shows a tip until the next key. `test:regress` counts every showing of a tip, so
  no machine is too fast to see it.

## 2. The selected tab's copy sits 2.1px off its tab (`74881315`)

**The lab page was wrong**, Orion was not.

- *What it was:* option B in `explore/selection-frame.html` placed its copies of the labels before Inter had arrived, and looked again only when the list
  changed its size. A scrolling list does not: its labels do.
- *Reproduced* with the font held back 900 ms and no Inter on the machine: 8.4px off, for good.
- *Fixed* in `explore/lib/selection.js` with Orion's own `S4.util.onLayoutChange`, which hears fonts. `test:regress` holds the font back and measures the
  lab, every button group and the nav bar: 0px.

## 3. Wheel through a virtual table: 375 ms of long tasks against 102 (`74881315`)

**The test was wrong.** A long task is anything over 50 ms, so the same work in 49 ms counts nothing and in 51 ms counts 51.

- *Reproduced:* 252 ms against 101, with the same 8 layouts, no forced one and 131 script calls against 128.
- *Fixed* in `tests/speed.mjs`: the scrollbar's cost is held by the work counted (recalculations, elements styled again, the largest pass, layouts,
  forced layouts, script calls), never by the clock. A known-bad scrollbar that styles its list again on every frame must fail it, and does. GitHub #55 (sizes read
  right after rows were written) is gone too: 0 forced layouts, since round 148.

## 4. Wheel through a list: 30.7 ms of style against 16.7 (`24486f33`)

**The test was wrong**, for the same reason: two short timings compared, the same 19 recalculations. Same fix. Looking at it showed a worse fault: on
`templates/list-detail.html` the list did not scroll at the height the test used, so that pair measured nothing. The window is lower now and the test fails if
the wheel moved nothing.

## 5. The page shifts sideways, main's left edge 234 then 240 (`38cc8516`, `templates/gallery.html`, 1280)

**Both were wrong.** The rail opened from 72 to 240 by a spring after the first paint, on every load of a wide app; and the checker's own
full-page picture made the window 1px wide for a moment, which folded the rail and sprang it open again while main's edge was read.

- *Reproduced* at 6 times slower, with the rail's width logged: `innerWidth` 1, rail 0, then 72 to 240.
- *Fixed* in the rail (its width is kept free from the first paint, its first answer is no move, no width is no answer) and in the checker (it waits for the
  page to hold still after its picture). `test:regress` holds the scripts back and asks that the content never moves sideways.

## 6. `test:layout` failed on `main`

**The test was old.** The only thing it found was the unit of the Showcase's large figure (`.s4-amount[data-size="hero"]`, decision 0102, newer than the
test) called a second title. The rule knows that figure now, and the test proves itself: it puts one of each fault into a clean page and must find all of them. In CI.

## 7. `test:lean` failed on `main`

**The test read too early.** The chat template scrolls itself to its end as it opens, and the scrollbar's fade was read halfway (0.00454 against 0.00451). The
test also read a page again when it differed, which hid such things. It now waits for the page to be at rest, scrollbar included, reads once, and tells a
core with one changed rule apart. 49 seconds instead of over five minutes. In CI.

## Also asked

- **The corner audit took opaque black for transparent:** its pattern for "no color" matched any color with no blue, `rgb(0, 0, 0)` and `rgb(200, 80, 0)`
  alike, so square black corners passed. Fixed in `tests/suite.mjs` and, the same mistake, `tests/copy.mjs`; the known-bad cells in `test:regress` are drawn in
  both colors now.
- **A chart's readout came and went without its Emerge.** Fixed in `components/chart/chart.js` with `S4.transition.emerge`, so it costs no CSS.
  `test:charts` holds it.
- **Three false "selected text" warnings** on the data table and dashboard templates: see decision 0144.
