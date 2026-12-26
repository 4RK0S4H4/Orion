# 0144: A checker that sees, and steady CI (2026-12-26)

**Status:** Accepted (round 152)

## The rail stands where it will stay

CI failed once on `templates/gallery.html` at 1280: "the page shifts sideways when the view changes", main's left edge 234, then 240. Two
things were wrong.

- **The page.** `data-expand="auto"` was answered by a script after the first paint, and as a move: on every load of a wide app the rail
  sprang from 72 to 240 and the whole page slid 168px. Seven templates and the Showcase did it, a layout shift of 0.11 to 0.49 (0.1 is the web's
  own limit for a good page).
- **The checker.** Playwright's full-page picture makes the window 1px wide for a moment. With no width the rail folded, sprang open again
  after the picture, and on a slow machine main's edge was read during the spring.

Now:

- From 1200 the stylesheet keeps the open rail's width free until the script has answered (`data-s4-rail`), and the first answer is not
  a move. `data-expand="off"` and `data-rail="collapsed"` opt out. A page with a board starts collapsed; the stylesheet cannot know that before the
  script runs, so such a page writes `data-rail="collapsed"` too.
- No width is no answer: a hidden app keeps its rail as it was.
- The checker waits for the page to hold still after its picture.
- `test:regress` holds the scripts back until the page has drawn itself, and asks that the content never moves sideways.

## What the checker sees now

The reviews of 2.3 found faults on pages the checker had passed: near-black words on a night photo, white words on a photo failed at 1.00:1 (it
read the page's color, not the picture's), money split over two lines at 1440 and at no width it looked at. Five things are new, in
`skill/orion/scripts/sight.mjs`.

- **Words over a picture, on its pixels.** Where words lie on an image, a video, a canvas or a background picture or gradient, they are hidden for one
  picture of the screen and their color is held against what is left in their own lines: the worst twentieth of it must keep 4.5:1, or
  3:1 for large words. It is an error. Words on glass keep the older, stricter rule (the worst backdrop there could be), and words on a
  surface of their own are judged by their styles as before.
- **Five more widths:** 320, 768, 1024, 1440 and 1920, in every view, without motion. Sideways scroll, split words, cut words and controls too
  full are errors there too. A figure split across lines ("+$11,5" over "20") is a split word at every width.
- **Content that moves while it loads.** The scripts are held back until the page has drawn itself, at 390 and 1280, so the answer does not hang on
  how fast the machine is. A layout shift over 0.05 is an error and names what moved. The web's own limit is 0.1; a page
  where only the scripts come late can do better. On a page with a board the message names the rail's fix.
- **Time until words can be read.** It is printed for every page. Two warnings: words in the markup that wait for the scripts, and
  first words after more than a second with every file already on the machine.
- **What the content costs to put in.** The page's own markup is put in again in one go and the forced layouts are counted, each with the line of script that
  asked for it. More than 12 from one line of the page's own is an error that names the line: it is one for each copy of a part. It is a count, never
  a time. What Orion's own parts ask for is printed apart and never blamed on the page: today a button group asks for two, and a tab bar and a nav
  bar for one each, which is Orion's to mend.

It also warns on **an app rule on one of Orion's internal `--_` names**, which the `.min.css` files write short, so the rule does nothing there. A name the
app both sets and reads is its own.

**False warnings are gone:** words on glass were said to be selected in the wrong tone (the glass gives its own containers to what stands
on it, a selection takes the theme's), units were said to be missing a capital (250 g), and a drop cap was called a split word. A scroller was said to hide its scrollbar when it was
the checker's own full-page picture that had left it off, and a field on a page that imports Orion's stylesheet was said to lose its fill to autofill.

**It is quicker, not slower.** The two close looks and the new one run side by side where there are cores for it (`S4_CHECK_JOBS` sets how many; the tests, which
run several checkers at once, use one).

## What it found in Orion's own pages

No page got an exception. Fixed:

- A resizable split drew its second pane in the grip's column, one letter to a line, until its script ran (calendar, list and detail, the desktop app).
  The pane now stands in its own column from the start.
- A chart had no height until it was drawn, and pushed what was under it down. It keeps its room now (a bar chart, whose height follows its rows, and a
  donut do not).
- The desktop app template kept its inspector open when its window was made narrower, and the line being worked on was left 104px. The
  inspector goes with the room and comes back with it.
- A month and a week strip had no height until their script drew them, in every app that used one. They keep their room now.
- Two of the five apps built from the skill alone (`skill/orion/evals/builds`) failed: the backup app showed a state it was not in until its script ran, and
  broke a folder's name in two at 320. Both are mended in the apps, and the states README says to write `hidden` on what is not shown first.
- The calendar, checkout and gallery templates, the Showcase and the component pages kept no place for what their scripts fill. "Pressroom" was
  split on the hub at 320.

The room for the chart's rule in the full stylesheet came from the gray dial: dark mode is the same for warm and cool, and was written twice.

## Steady CI

- A test that compared two short times now counts the work instead (styles recalculated, layouts, elements restyled).
- `test:layout` and `test:lean` run in CI, in `site-pages`; `test:speed` and `test:desktop` are three jobs side by side.
- What each old failure was is written in `docs/history/round-0152/failures-to-explain.md`.

## The upgrade reads past the end of a line

`upgrade.mjs` looked for a row read after `setRows()` on the same line only. A judgment can now say `find.after` (`call` and `read`, two
patterns): from each call that stands as a statement, past its closing bracket, the two lines behind it are searched, unless `now()` comes first. Each
step looks at a bounded piece, so a file is read in one pass.
