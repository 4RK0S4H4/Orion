# 0096: A held discrete slider follows the finger (2026-12-12)

**Status:** accepted (round 0082; the owner reported it on an iPhone). Amended by [0098](0098-magnetic-slider.md): the held thumb is drawn Magnetic, and the `follow` spring now really runs. Refines [0093](0093-nothing-just-changes.md) (a
discrete slider glides to its stop).

## What the owner said
"For the slider with stops it seems like there is a delay when dragging it fast. It should be responsive."

## Cause
Each stop the finger passed started a new 250ms ink glide (the spring restarts from rest at the thumb's current place), so
at about 67 stops a second the thumb was always starting out and never caught up: up to six stops behind a 150ms drag
across ten stops, arriving only after the finger stopped.

## The rule
While a `data-stops` thumb is held and the finger has moved, `slider.js` chases the drawn position (`--_vis`: thumb, fill,
gap and stop dots) each frame with `S4.transition.chase`: one frame loop on the `follow` spring (35ms, critically damped),
retargeted from where it is with the speed it has, never queued, ending exactly on the stop. Not a CSS transition,
because in WebKit a transform transition whose last change is still pending restarts from its start: changing the value
every frame (a finger) it never moved (found in CI: the thumb stayed on stop 0 through a whole drag). A tap and the keys keep the full ink glide.
Thumb, fill and gap move as one: the fill and the gap are placed by the handle at rest (`--_bar-w`), not by its pressed width, because the press changing that width started a second, slower glide on the fill that had it ahead of the thumb for its first frames (the gap between the fill's end and the thumb's edge may not drift by more than 1px in any frame). Under that moving finger the value bubble's glass and its number have no transition either: they are simply there, the number the value of the stop the thumb is on, at full opacity in every frame (the Emerge belongs to the press; a number never fades in behind a finger that is already moving). Reduced motion lands at once (the spring is 0ms with the others). Measured: lag 1.1 stops (the finger itself moves a stop a frame) and
on the last stop 25ms after release.

## Proof
`skill/orion/scripts/slider.mjs` drags the first slider with stops (2 to 20 steps) across all of them in about 150ms and
fails a thumb more than 2 stops behind the pointer at any frame or not on the last stop 120ms after release, and a bubble whose number is not at full opacity and the thumb's stop (or within two stops of it) at every frame while held (`bad-slider-chip-late.html`), and a fill that is more than 1px out of step with the thumb at any frame (`bad-slider-fill.html`)
(`tests/fixtures/bad-slider-lag.html`).
