# 0116: Speed you can feel, measured and guarded (2026-12-19)

**Status:** built in round 117 for issue 24 (the owner, 2026-12-18: "On mobile an app can feel just a bit laggy, like
switching between tabs in the meal plan app. And same on desktop apps, just laggy in general, even on powerful hardware.").
No decided motion changed: every pattern, spring and delay is as it was. *Amended by [0145](0145-words-at-once.md): the delays were
not harmless, the first frame it counted had no words in it.*

## What was measured
`npm run test:speed` (`tests/speed.mjs`) uses pages in Chromium with the DevTools protocol, the way a person does (real taps,
clicks, keys and wheel turns), at 390 wide with a 4x and a 6x slower CPU and at 1280 at full speed. For each interaction:
input to next paint (Event Timing, as INP counts it, and the same from the page's side with a frame callback), long tasks,
layouts and style recalculations, layout, style and script time, frame gaps, and the layouts a script forced by reading
layout after a write (from a trace, each named with the code that forced it). Interactions: the Showcase (nav destinations,
a button group, tabs, typing, opening a menu and a panel, scrolling a list and a virtual table), the dashboard, data-table
and list-detail templates, the docs template's keymap layer switch, and `tests/fixtures/speed-tabs.html`, a stand-in for an
owner's app whose views draw themselves again each time they are shown (the app's own repository is private, and CI checks
out only Orion; the fixture is written from scratch with the same shape and the same Orion use). The numbers before and after
are in `docs/history/round-0117/speed.md`.

## What was slow, and the rule each fix makes
1. **A loop must not lay out the page.** The indeterminate linear progress moved each bar's start and size every frame,
   and that laid out the whole page 60 times a second whenever a loading bar was on screen: in the Showcase's controls view,
   0.3 s of layout every second at full speed on a desktop and 0.7 s at 4x on a phone, under every tap. Each bar now spans
   the track and is clipped to its stretch (`clip-path: inset(... round ...)`), with the same edges on the same timing: a
   clip only repaints. A loop animates transform, opacity or a clip, never a position, size or edge. (Containment did not
   help: a flex or grid item is never a layout boundary.)
2. **Read everything, then write.** A script that reads layout (a box, a computed style) after something wrote makes the
   browser lay the page out again, once for every read. The keymap's layer switch rolled 47 keys, each reading its motion
   timing and whether it was on screen right after the previous key wrote: 34 forced layouts. The ink copies under a
   moving pill, the nav pill and the button group's ink now read every box before any write. `S4.transition.roll` and
   `swap` take an optional `shown` (whether the element is on screen, read by a caller that changes many at once), and the
   site's `[data-period]` switch reads all its keys first: 2 forced layouts.
3. **In an app, a computed style costs a layout.** The app shell is a size container, so reading any computed style inside
   it (even a custom property) lays the page out first. `S4.transition` reads each motion token once a task (by name and
   energy), so 47 keys read it once.
4. **Work once per change.** A table's search normalized every cell of every row on every key; each row now keeps its
   searchable text, made again only when one of its values changed, and the filter's counts search once, not once per
   facet. A sort from the table's header was drawn twice (the table's and then the filter's); it is drawn once.

## The guard
`npm run test:speed` fails when an interaction goes over its budget: input to next paint and long tasks at 390 and 6x, held
in yardsticks (a fixed piece of script, style and layout work timed first on the same machine and throttle, so a slower CI
machine gets proportionally more room), and forced layouts and layouts at rest (a second with nothing touched) at 390 and 4x
(counts, the same on any machine). The budgets
are about two to three times what each interaction measured after these fixes (`BUDGETS` in the test). The known-bad page
`tests/fixtures/bad-speed-thrash.html` (240 boxes, each read right after the last was written) must fail them, or the test
fails. CI runs it as the `speed` job.

## Not changed, and why
- The 80 ms Emerge delay and the label delays were not the cause: opening a menu or a panel shows its first frame in the
  next paint (input to next paint about 2 yardsticks), and the delay only holds back the words fading in.
- Switching a view still restyles the whole new view (the largest remaining cost of a nav switch, about 0.2 s of style at
  4x in the Showcase). `content-visibility: auto` on long views would skip the part below the fold; it changes how pages
  scroll and print, so it is left as a question for the owner.
