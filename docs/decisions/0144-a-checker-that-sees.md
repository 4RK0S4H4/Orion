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
