# 0126: Slides that never lay out, taps that restyle only what changed (2026-12-20)

**Status:** built in round 130 for GitHub #34 ("Speed, round 2", from the owner-requested review of 2.2.0 and 2.2.1; the
owner's lag report is #24, decision [0116](0116-speed-you-can-feel.md)). Amends 0116's guard (tighter budgets, two new
ones) and the spec's motion rule (Ink moves by transform alone; the sizes that still animate are named). No decided motion
changed: every pattern, spring, delay and look is as it was, proven mid-motion. Decision 0115's rail title padding stays on
Morph, the owner's to confirm (below).

## What was slow
Measured with `tests/speed.mjs` in CI on the round's base (2.2.1) and on the branch, the same machine for both, three
machines (the table is in `docs/history/round-0130/speed.md`):

1. **Sliding highlights laid the page out every frame.** The button group's ink, the tabs' indicator, the nav bar's and
   rail's highlight and the determinate progress bar moved their size (`inline-size`, `block-size`, an inset) on Ink: 225 ms
   (button group) and 198 ms (tabs) of layout per tap at 390 with a 4x slower CPU; now 0 and 79 (the rest is the tab panel
   that appears). Input to next paint 168 to 64 ms and 120 to 96 ms.
2. **A tap restyled the whole page three times.** In Chromium every `:has()` shares one set of what to restyle when
   something under a `:has()` subject changes. Five rules ended in a part that named nothing (`.s4-app:has(> .s4-nav-bar) > *`,
   `[data-fallback]:has(> [data-loaded]) > :not(img)`, `fieldset:has(...) > legend + *`) or had a subject that named nothing
   (`:has(> [data-s4copy])`, `:has(> [data-split-back]:only-child)`), which put every element into that set: three
   recalculations of about 600 elements under every tap in the Showcase, whatever was tapped. Now about half as many
   elements are restyled a tap (button group 2613 to 1195, tabs 2300 to 1120, nav 1424 to 781), and style time is down by a
   quarter to a third.

## The moving window (Ink, transform alone)
A fill that slides and changes size is a **moving window**: `S4.util.win(el)` fills el with four nested parts, each a square
as large as twice the bar it slides in, clipped round at all four corners (`--_wr`), and moved by `translate` so that one
of its corners sits on one corner of the box; together they show exactly the box. The third part paints the fill (`--_wf`);
the fourth holds the labels' copies (`S4.util.inkCopies`, held still by the opposite translate). `S4.util.winAt(x, y, w, h,
size, rtl)` gives the five translates for a box; the component sets them and `transition: translate` on Ink or calm Ink.
Each translate is a straight line from one box to the next on the same timing, so every edge and corner moves exactly as a
moving size would: the group-labels pixel test finds no pixel of a label outside the pill or uncovered at 0, 25, 50, 75 and
100%, and the page checker's mid-motion shapes pass. The window grows only up and back from the bar's far corner, so it
never adds scroll overflow, in either direction. Used by the button group's ink, the tabs' indicator and the nav bar's
highlight; the rail's highlight is as wide as its row (its width is the rail's, not a slide), so it moves only vertically.
The determinate progress bar spans its bar and slides its indicator and track by `translate` inside the bar's own clip.
The slider already moved its tracks by transform.

`check:motion` now allows Ink and calm Ink only transform, translate, scale and rotate (`tests/fixtures/bad-ink-size.html`).

## Sizes that still animate, on Morph, each named
A shape changing, not something sliding, so not Ink: the rail's edge (its own width, and the app beside it), a rail section
title's padding (0115), a standard button group's pressed button and its neighbours, and a slider handle narrowing under the
finger. **0115's title padding:** the rail's width already lays the app out every frame while it opens or closes, so the
padding adds no layout of its own: at 1280, 61 layouts a toggle with it and with the titles snapping, 15 to 26 ms of layout
against 15 to 23 ms (six CI machines, never more than 3 ms apart on one), and no frame over 17 ms either way. Moving it to transform would make the rows under a title slide
while the space they leave snaps (or the title would leave a gap under the edge that closes at the end): a visible change
for no measured gain, so it stays on Morph as a named exception, the owner's to confirm.

## Taps that restyle only what changed
- A `:has()` selector names its subject and its last part (a tag, a class, an attribute or a state), never `*` or a bare
  `:not()`; `check:motion` fails one (`tests/fixtures/bad-has-nameless.html`). Where a script already knows the state it
  sets an attribute: `data-loaded` on a picture that holds the loaded image (picture.js), `data-s4-navbar` on an app with a
  nav bar (nav-bar.js), `data-s4copy-host` on a copy button's table's parent (copy.js). The radio legend's `clear` needs no
  `:has()` (with no floated legend it does nothing); the split's back-button holder is named by tag.
- Nothing writes a custom property on `:root` or `body` during an interaction. What changes on `<html>` on purpose is the
  input mode (`data-s4-input`, `data-s4-focus`), once when the person moves between keys and taps, never per tap; it restyles
  the page that once (the focus ring's fade-in, `--_fi`, follows it), which was measured and kept.
- `contain` was not used: in Chromium `contain: style` scopes only counters and quotes, not recalculation, and layout
  containment takes away a box's baseline and makes it the containing block of fixed children (a group or a tab strip
  would sit differently); a flex or grid item is never a layout boundary anyway (0116).

## The guard
`npm run test:speed` holds every interaction to 1.75 times what it measured after round 130 (`MEASURED` in the test, medians
of three CI machines), so a twofold regression in any of them fails: input to next paint and long tasks at 390 and 6x in
yardsticks, and, new, **style recalculations** and **elements restyled** (all recalculations added up) at 390 and 4x, beside
forced layouts and layouts at rest. Anything not measured there takes `DEFAULT` (input to next paint 1.6 yardsticks), and
the known-bad `bad-speed-thrash.html` must now fail on input to next paint as well (about 2.5 yardsticks), not only on forced
layouts. CI's `pages` and `browsers` aggregates wait on the `speed` job.

## The meal-plan app
Its tab switch was measured on its own terms: the app (read-only clone, unchanged since round 117) ships Orion 1.3.0 and
draws each view again with `innerHTML` when it is shown. `tests/fixtures/speed-tabs.html` stays its stand-in and now also
runs on `releases/1.3.0` (`?orion=1.3.0`, the files the app vendors), measured beside it and never budgeted. At 390 and 4x
the switch takes 56 ms to next paint on 1.3.0 and 64 ms on today's Orion (72 before this round): today's restyles fewer
elements (487 against 624) but spends more style time on them (88 against 74 ms), because every element tries more rules.
Its cost is the app's own redraw and the new view's restyle; what Orion and the app could still do is in the round notes.
