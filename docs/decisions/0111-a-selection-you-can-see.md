# 0111: A button group's selection you can see (2026-12-16)

**Status:** the owner's call, 2026-12-16 ("selected chips and not selected ones looked like pretty much the same color, so it was hard to tell what was selected"; the connected button group, measured, has the same weakness, logged in 0105). Amends [0082](0082-the-ink-track-is-neutral.md) (how the Ink Track's selection looks). Built in round 110.

## What changed
1. **The selected option is the inverted neutral pill**, as a selected chip is (0105): `inverse-surface` with an `inverse-on-surface` label, on a page and on glass. 0082's `on-surface` at 12% over the track measured 1.23 to 1.46:1 from the unselected options on a page and 1.17 to 1.37:1 on glass (light, dark, high contrast, monochrome and seeded, neutral and tinted surfaces). Now 7.2 to 15:1 on a page and 10 to 17:1 on glass, the label 7.1 to 20:1 on its pill. Still neutral (one accent job, 0070, is untouched), still the sliding Ink with its calm trailing copy, multi-select still fills in place and fuses neighbours, and on glass the glass is still the track.
2. **A label turns as the ink arrives under it, not before.** In a single-select group the options' color change waits `--s4-motion-emerge-delay` (80ms, how Emerge's content waits for its glass; none under reduced motion, through `--_travel-on`), then crosses on State. Without it the new label would be light on the light track, and the old one dark on the ink, while the ink travels.
3. **Held by checks.** `check:accent` proves the selected label 4.5:1 on its pill and the pill 3:1 from the track in every accent scheme (worst 7.04 and 9.49). The page checker (`silent.mjs`) fails a connected group whose selected option is under 3:1 from its track, on a page or on glass (`tests/fixtures/bad-group-selected.html`, 0082's tint, 1.27:1).
4. **Tabs and the navigation, measured, not changed.** The tab indicator and the nav pill are 1.2 to 2.0:1 from their bar in monochrome and 1.1 to 1.7:1 with a seed (where the pill also differs in hue); their selected label is 8 to 13:1. Logged for the owner.

## Where it bends a rule
- Glass items are tints (0043): on glass the selected option is a solid pill, as a filled button on a glass toolbar is; the glass itself is unchanged.
- The label's wait is a delay, not a new motion: Emerge's existing content delay token; the color change is still State. Unselected options' hover color in a single-select group waits the same 80ms.
- The private `--_ink-alpha` and `--_ink-fill` are gone (one alpha now); an app that set `--_ink` or `--_on-ink` keeps its values.
