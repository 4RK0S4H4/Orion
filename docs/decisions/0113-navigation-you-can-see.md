# 0113: Navigation you can see (2026-12-16)

**Status:** the owner's call, 2026-12-16, in the Tabs and Navigation: How Selected Looks lab
([`explore/review-nav-selection.html`](../../explore/review-nav-selection.html)): tabs A (a stronger neutral indicator), the
navigation bar and rail A (a stronger accent highlight). Notes: "Only issue I have is font color, I feel like for both it
doesn't stand out well, especially for the nav bar, I like the accent highlight, but the actual font color seems muted."
Amends [0059](0059-button-groups-and-tabs.md) (the tab indicator's tone), [0085](0085-quieter-accents-and-selection-polish.md) and [0082](0082-the-ink-track-is-neutral.md) only
in how the navigation's accent selection looks; the one accent job (0070) is unchanged. Built in round 113.

## What changed
1. **The navigation's selected destination is the accent's container tone made strong.** The nav bar's and rail's sliding
   highlight is `--s4-color-nav-selected` with its label and icon in `--s4-color-on-nav-selected`. With a seed, the color kit
   writes them from the calm palette (0063): tone 35 with tone 100 on it in light, tone 70 with tone 10 in dark (neutral and
   tinted surfaces). Without a seed they fall back to the monochrome `primary-container` and `on-primary-container` (dark
   gray with white in light, light gray with black in dark; every gray dial and high contrast follow it). It was
   `secondary-container`, 1.1 to 1.2:1 from the bar.
2. **Its label and icon are crisp: 7:1 or more on the highlight, in every scheme.** Measured in `check:accent` (286
   schemes): from the bar 6.65 to 7.8:1 seeded (light and dark land within a point of each other), 9.8 to 11.8:1 monochrome;
   the label and icon 7.42 to 7.8:1 seeded, 11 to 14:1 monochrome. Unselected labels stay `on-surface-variant`, so selected
   stands out by fill and by text; the selected label keeps its heavier weight.
3. **The label turns as the highlight arrives**, as a button group's does (0111): with the sliding highlight the label and
   icon colors wait `--s4-motion-emerge-delay` (none under reduced motion), so a light label never shows on the bar, nor a
   dark one on the highlight, while it travels. Without JS under 600 the highlight is the icon's pill only, so the label stays
   `on-surface` on the bar.
4. **The tab indicator is a stronger neutral.** The text color over whatever the tabs sit on: `on-surface` at 34% in light,
   25% in dark (`light-dark()`), the label `on-surface` and heavier. Primary and secondary tabs share it (secondary is still
   smaller). 2.0 to 2.3:1 from a page or pane, the label 7.2 to 8.3:1 on the neutral base; on tinted surfaces, whose text tone
   is lighter and chromatic, 1.9:1 and 5.9:1 at worst. Still neutral, still visibly a tab (the nav indicator's corner, no
   track), never the button group's inverted pill.
5. **Held by checks.** `check:accent` proves nav 3:1 from the bar and 7:1 for label and icon, tabs 2:1 and 7:1 on the neutral
   base (1.8 and 4.5 on tinted), and fails the old `secondary-container` highlight (1.10:1). The page checker (`silent.mjs`)
   fails a nav highlight under 3:1 from its bar, a current label or icon under 7:1 on it, and a tab indicator under 1.8:1
   from its page (`tests/fixtures/bad-nav-muted.html`, `bad-nav-faint.html`).

## Where it bends a rule
- **Contrast forced the deep tone in light.** A highlight 3:1 from a light bar cannot carry a dark label at 7:1 (the most it
  allows is about 6:1 with pure black), so in light the highlight is a deep accent with a white label rather than the lab's
  light tint; in dark it is the light tone with a dark label, as the lab showed. It now reads about as strong as a filled
  button; it stays in the calm palette (less colorful than the vivid primary of the main action), and it is still the one
  accent selection.
- **Tinted tabs** fall a little under the 2:1 and 7:1 the neutral base meets (one share cannot reach both on a chromatic text
  tone); they are held to 1.8:1 and 4.5:1.
- An app's **brand file** (`brand.mjs`) written before 2.0.1 lacks the two nav roles and falls back to the container tones
  until it is regenerated.
- `light-dark()` in the tabs follows the element's `color-scheme`, which every mode block and scope sets.
