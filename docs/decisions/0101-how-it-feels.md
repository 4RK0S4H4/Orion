# 0101: How it feels: precise controls by the finger; rounded while reordering; no novelty shapes (2026-12-14)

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
1. **Precise controls go by where the finger is, not momentum.** Anything that picks a value or a place (a slider's value or stop,
   a reorder's landing spot, a swipe action that commits) decides only on where the person's input actually is when they let go (a
   distance or position past a threshold); a fast throw never decides it. It still settles smoothly, with a spring to what the input
   chose, never to a prediction. **Refined by the owner on 2026-12-14** ("I didn't realize it was used for cases like that. That actually
   makes sense for closing or maybe opening stuff. I was more talking about things that should be precise like a slider or a drag
   list."): a gesture that opens or closes something, such as swiping a dialog or panel down on a phone to put it away, may also leave
   on a flick (24px or more at over 0.5px/ms), because that is the platform convention. Native scroll momentum is the system's.
   Audit (2026-12-14): swipe actions (half way, or past the long-swipe line), the slider incl. Magnetic (the finger's own stop; its speed
   only stiffens the chase so the ink keeps up), reorder (the dragged row's middle decides), resizers and boards were already
   position-only and stay so. The dialog and panel swipe-down flick stays as it was.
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
