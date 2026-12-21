# 0129: Floating parts that stay in place (2026-12-21)

**Status:** built in round 136, the review of rounds 130 to 134. Amends [0126](0126-slides-that-never-lay-out.md) (the app
shell's nav-bar mark), [0127](0127-the-browsers-own-parts.md) (a collapsed rail's tooltip) and [0102](0102-small-glass-family-and-hero-figures.md)
(the chart readout is "one line").

## The problems
- **A rail's tooltip covered the item above it.** Round 131 (0127) made a collapsed rail's labels Orion's glass tooltips. A
  tooltip sits above its control, so in a rail of rows it lay on the icon of the row above. The rail's own page did not load
  the tooltip script, so it showed no tooltip at all.
- **The chart readout ran off a narrow screen.** It was one line that never wrapped; at 500 wide a readout with a few series
  was wider than its chart and the screen, and the charts page scrolled sideways.
- **The app shell's bottom inset waited on a script.** Round 130 (0126) replaced a `:has()` whose subject was every child
  of the shell with a mark nav-bar.js set (`data-s4-navbar`). Without the script (or before it ran) a FAB or a floating
  toolbar sat behind the nav bar.

## The rule
- **A tooltip in a navigation rail sits beside the rail**, past its edge (the right in left-to-right, the left in
  right-to-left), centred on its item. Everywhere else a tooltip still sits above its control (below with no room). Every
  page with a collapsed rail loads `tooltip.js` (the core and full bundles hold it).
- **The chart readout stays inside its chart.** Its parts (the heading, each series) keep their own line but wrap within the
  chart's width; it is placed inside the chart, never past it. At a normal width it is still one 44 pill.
- **Layout a page needs with no script never waits on one.** `.s4-app:has(> .s4-nav-bar)` gives the shell the bar's
  height (a private `--_app-bar`), and while the bar shows (the window class's container query) every part of the shell adds
  it to `--s4-app-inset-bottom`, as every part read it before. The `:has()` names its subject (the shell), so 0126's rule
  holds; it is not set on the shell inside the container query because a container query never styles the container itself.
  `data-s4-navbar` is gone (it was never public: nav-bar.js set it, no page wrote it).

## Proof
- The production suite's `rail tooltip` unit hovers a collapsed rail's item in Chromium, WebKit and Firefox, left-to-right
  and right-to-left, and measures the tip past the rail's edge, centred on the item, over no other item.
- `tests/charts.mjs` shows every chart's first and last point (by the keys and a tap) at 320, 390, 500 and 768 and fails a
  readout past the screen or a page wider than it.
- `tests/regress.mjs` measures the inset inside the app body with JavaScript on and off, at 390 (the bar's height) and 1280
  (none).
