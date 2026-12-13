# 0098: A held discrete slider is Magnetic (2026-12-13)

**Status:** accepted (round 0086; the owner's answer to the Glide Between Stops lab, option D). Amends [0096](0096-slider-follows-the-finger.md).

## What the owner said
Option D, "Magnetic", of [`explore/review-stop-glide.html`](../../explore/review-stop-glide.html).

## The rule
A slider with stops, while a finger holds it, draws its thumb, fill, gap and stop dots (`--_vis`, one fraction, so they move as one)
at the finger's stop plus 30% of the finger's offset from it. They follow the finger continuously but are pulled toward the nearest
stop. When the finger crosses the midpoint between two stops they glide to the next one on the `follow` spring, which keeps its position
and speed when the target changes (never restarted) and stiffens with the finger's speed and with how far behind it is, so a fast
drag stays within a stop. On release the thumb lands exactly on the stop. The value chip shows the finger's stop, at full opacity, in
every frame. A tap and the keys keep the ink glide; a continuous slider is unchanged. Reduced motion is instant: the thumb sits on the
stop, with no pull.

`S4.transition.chase({ from, write, n, at }).to(stop)`: `at()` is the finger's place (0 to 1) while held and `null` after; `write(x, true)`
says the chase has ended. The loop runs on the finger's place, not on a CSS transition (WebKit never moves a transition changed every
frame, 0096).

## The bug it fixed
`S4.motion.spring('follow')` read 0ms: core.js named Orion's own springs in a regex that lacked `follow`, so the 0096 chase landed on
every stop at once. The picker now takes the `--s4-motion-spring-<name>` token when it exists, else M3's. `follow` is 140ms (stiffness 1540,
critically damped). `npm run check:springs` runs core's own picker against the tokens and fails any spring name that resolves to 0ms with
reduced motion off (known bad: `tests/fixtures/bad-spring-token.js`).

On release the thumb is put on the stop in the pointerup handler itself, not a frame later (CI's WebKit draws a frame only every 100ms or so; a glide or a frame after release took 150 to 300ms there, over the 120ms limit). The loop's stiffness is capped at 360 (1/s) with a 2ms step, and the drawn fraction stays within 0 to 1: a cap of 260 with a 4ms step was unstable (CI: WebKit's slow frames threw the thumb off; Firefox: an overshoot past the last stop made the page 2px wider).

## Proof
`skill/orion/scripts/slider.mjs` keeps every 0096 threshold (lag within 2 stops, on the last stop 120ms after release, the chip, the fill)
and adds: held still 0.4 of a stop past a stop, the drawn thumb must be 12% to 55% of the way from the stop to the finger (about 30%), not on
the stop (`tests/fixtures/bad-slider-snap.html`) and not on the finger (`bad-slider-follow.html`). Measured in Chromium: lag 0.4 to 0.8 stops
on a 150ms drag, on the last stop 25ms after release, pull 0.31.

## Budget
The core script stays inside its 40 KB: the build's minifier now also joins a line that starts with `) ] } , : ?` or a dot, and a
multi-line comment after a token that cannot end a statement (same syntax tree, checked by compiling), and the version-stamp warning is shorter.
