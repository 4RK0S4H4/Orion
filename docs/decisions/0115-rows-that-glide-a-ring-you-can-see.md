# 0115: Rows that glide with the rail, a ring you can see on the highlight (2026-12-19)

**Status:** decided in round 116 while triaging the from-app reports GitHub #18 to #23 (an app session's) and the owner's
small item GitHub #33. Extends [0072](0072-window-controls-and-nothing-wraps-mid-motion.md) (nothing snaps while the rail
moves) and [0114](0114-labels-in-their-own-accent.md) part 3 (where the current destination's ring is drawn). For 2.2.0.

## What changed
1. **A rail's rows glide with its edge.** A collapsed rail's section title is a 16dp gap (its line, no padding); it was full
   height the moment the rail started to expand and shrank only once a collapse had arrived, so every row under it jumped,
   at the start of the expand and after the collapse (GitHub #20). Now the title's padding opens and closes with the rail's
   state (`data-expanded`), on Morph, so the rows move with the edge. The page checker's mid-motion pass measures where the
   rail's shown rows stand before a toggle, at its first frame, at its held end and once it has settled, and fails a row
   that moves 2px or more at once before the edge moves or after it has arrived (`row jump`,
   `tests/fixtures/bad-rail-title-jump.html`).
2. **The ring on the highlight is the highlight's label color.** The current destination's keyboard focus ring is drawn on
   its highlight (0114 part 3); in the accent (monochrome: `secondary`) on the strong accent highlight it read 1.00:1 at
   worst and stayed under 3:1 in all 286 schemes `check:accent` sweeps. In a bar or rail with the sliding highlight, the
   current destination's ring is now drawn inside the highlight in `--s4-color-on-nav-selected` (monochrome
   `on-primary-container`): 7.17:1 or more. Other destinations keep the accent ring on the bar. `check:accent` proves it
   and keeps the old ring as its known-bad; the page checker fails a ring under 3:1 on the highlight
   (`tests/fixtures/bad-nav-ring.html`); the reach pass measures that ring against the highlight, not the bar.

## The rest of the triage (no new rule)
- #18: a checkbox's and a radio's native input covers the 40dp control and takes the click itself (it was a 1px input
  under the label); the label still widens the touch target to 48 and covers the words.
- #19: the top app bar's leading slot gives its color with no weight of its own, so a component in the bar keeps its own
  colors (a filled button's `on-primary`).
- #21: a neutral tonal toggle stays neutral (0085): unselected the neutral fill, selected the inverted neutral pill that a
  selected chip and a group's option are (0105, 0111), as an outlined toggle already was. Not built: the report's 12% layer,
  which 0111 replaced because it could not be seen (1.2 to 1.5:1).
- #22: with no script, the field's label spreads a layer under the field's parts, so a click on the box's padding or the
  label's row focuses its control; `text-field.js` still does it for a field with no label and opens a select's list.
- #23: not a defect. The card's README says how to hold a row in a card (a `.s4-row` in its body) and that a card, a box
  since 0109, takes its width from where it sits.

## Where it bends a rule
- A rail section title's padding animates (a size, not transform or opacity), on Morph, which lists padding; it moves the
  rows under it with the rail's edge, as the rail's own width does. Never on glass.
