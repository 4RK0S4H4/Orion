# 0101: How it feels: input, not momentum; rounded while reordering; no novelty shapes (2026-12-14)

**Status:** accepted (owner, 2026-12-14, the "How It Feels" quiz, `explore/review-feel.html`). Refines 0046, 0052, 0072, 0093 and 0098. Focus rings are
a separate round and are not touched here.

## What the owner said
Things you drag keep your speed: A (Today, no throw or momentum). Shapes that change form: A (Today). Notes: "So I'd like to avoid
the idea of things using momentum to where something is done based on a prediction of where it will go. Ideally everything like
that would match user input but still be smooth at the same time, it should never be something the user didn't intend just based on
momentum. Also just want to make sure for the drag list that we don't have sharp corner elements suddenly, ideally when I start
lifting the first element or any element the list items get rounded corners so it stays consistent as they are reordered. [...]
One thing I want to leave behind in M3E are the wacky shapes."

## The rules
1. **Input, not momentum.** An action commits on where the person's input actually is (a distance or position past a threshold at
   the moment they let go), never on a fast flick alone and never on a predicted end point. Things still settle smoothly (a spring to
   the position the input chose), but the position is the person's. Native browser scroll momentum is the system's and stays.
   Audit (2026-12-14): swipe actions (half way, or past the long-swipe line), the slider incl. Magnetic (the finger's own stop; the
   finger's speed only stiffens the chase so the ink keeps up, it never moves the stop), reorder (the dragged row's middle decides),
   pull-down on panels, resizers, carousels and boards (native scroll snap, proximity) were already position-only. One offender: a
   dialog or panel swiped down on a phone also left on a fast flick of 24px or more. Now only a quarter of its height decides.
2. **Rounded while reordering.** From the moment any row is lifted, every row of that list (and of the lists in its group) is its own
   fully rounded box: `data-reordering` on the lists switches a segmented list's rows to the group corner
   (`--s4-shape-list-group`) in one frame, so the lifted middle row never keeps 4px-style small corners and the end rows never
   change corners as rows trade places. It comes off once the dropped row has settled. The radius is never animated. Default inset
   lists and cards are already fully rounded and are unchanged.
3. **No novelty shapes.** Orion leaves behind the M3 Expressive novelty shapes (cookie, clover, sunny, blob, flower, and morphing between
   them). Shapes are circles and rounded rectangles from the corner scale; the pill to square press of a button stays (quiz: Today).
   The page checker fails an Orion element clipped with `polygon()`, `path()`, `shape()`, `circle()` or `ellipse()`
   (`tests/fixtures/bad-novelty-shape.html`) and `npm run check:words` bans the phrases. Grep found none in the system.

## Proof
`tests/fixtures/bad-novelty-shape.html` (page checker), the suite's direct-manipulation passes, and the before and after pictures of a
segmented list mid-reorder (round 95).
