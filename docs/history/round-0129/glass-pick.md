# Round 129: a pick you can see on glass, and Orion 2.2.1 (2026-12-20)

Branch `round129/glass-pick`. Decision [0125](../../decisions/0125-a-pick-you-can-see-on-glass.md), from the owner's own
words on the menu page (Mono, dark, Sort By open over the white tile, "Due Date" checked and nearly invisible): "I like how
it looked before where it was clear what you selected. Find a solution that works for everything."

## Why it was faint
Round 127 (0124) gave rows on glass `--_pick` = `on-surface` at `--s4-glass-fill-selected-opacity` (0.14 light, 0.07 dark),
the most a see-through fill keeps under the glass guarantee. Before 0124 it was the accent at the same share, so a seed's
hue showed it; in Mono it was as faint then. Measured over every backdrop (glass tint 75% over black to white):

| | Light, Mono | Dark, Mono | Worst, any seed |
|---|---|---|---|
| Thin tint (round 127), from the glass | 1.29:1 | 1.18:1 | 1.15:1 |
| The tab's strong neutral made solid (34% / 25% over the glass tint), from the glass | 1.17:1 (over black) | 1.00:1 (over white) | 1.00:1 |
| Its words | 7.33:1 | 6.70:1 | 5.63:1 |
| **The inverted neutral, solid (shipped), from the glass** | **6.49:1** (over black) | **6.24:1** (over white) | **5.03:1** |
| **Its words** | **12.13:1** | **11.60:1** | **7.04:1** |

The direction first given (a solid backing under the strong neutral) fails in the owner's own case: dark glass over a white
page is about the gray of that fill. With `on-surface` words no solid fill can do it in dark mode at all (light words need a
dark fill, and the glass over white is that dark); in light the best is 1.33:1. Turning the fill the other way works
everywhere, so no check mark was needed: the fill alone is 5:1 or more.

## What changed
- `glass.css`: the items-on-glass block sets `--_pick: inverse-surface` and `--_pick-on: inverse-on-surface` (the thin tint
  is gone).
- The rows read `--_pick-on` for their words and ring before their own `on-surface`: `menu.css` (checked radio and check
  items; icons, supporting text and the trailing column inherit; a `data-check` item keeps its check, no fill and an
  `on-surface` ring; a disabled checked item dims `--_pick-on`), `combobox.css` (the chosen option, its ring; disabled the
  same), `list.css` (`--_fg`, `--_fg-variant`, ring), `tree.css` (words; the ring moved from the item to its row, so the
  items inside a selected folder keep their own ring), `direct.css` (picked rows and cards), `table.css` (checked rows:
  `--_row-bg` reads `--_pick`, so pinned cells match).
- Motion unchanged: every row already moves `background-color` and `color` with State.
- `check-glass.mjs`: the pick proof (above), over 291 schemes per mode (Mono and 96 seeded schemes, each at standard, medium
  and high contrast) and every tint (float, medium, modal, modal on a phone, dense, dense on a phone; high contrast solid).
  The schemes at medium and high contrast are worked out on threads first, like the rest (the check takes about 7 seconds
  alone, 20 inside `npm run check`, which is still bound by `check:accent`).
- Page checker (`silent.mjs`, `rows`): a picked row on glass is judged against the glass's own tint over black and white after
  its backdrop filter: see-through, under 3:1, or words under 7:1 fail. `bad-glass-pick-thin.html`,
  `bad-glass-pick-faint.html`.

## Room
The site stylesheet had 46 bytes left (45010 of 45056). A first version put the words in one rule in glass.css that listed
every row kind (about 110 bytes gzip in the site bundle). The shipped version passes the words as `--_pick-on` (two
declarations in glass.css, read in each row's own rule) and merged the menu's two `data-check` rules into one.

| Bundle (gzip bytes) | Before | After | Budget |
|---|---|---|---|
| site css | 45010 | 45053 | 45056 |
| core css | 42088 | 42137 | 45056 |
| direct pack css | 2613 | 2622 | 10240 |

The site stylesheet has 3 bytes left: the next change to it wins room first.

## Not changed, noticed
- A disabled selected list row on glass (rare) keeps 0124's disabled words (`on-surface` dimmed) on the solid pick: dim on
  dark in light mode. A disabled menu item and combobox option are handled; the list had no room in the site stylesheet.
- A table on glass reads `on-surface-variant` in a few cells; tables do not sit on glass in Orion's patterns.

## Release 2.2.1 (2026-12-20)
Cut the way 2.2.0 was (round 128): the CHANGELOG entry is `## [2.2.1] - 2026-12-20` (Fixed: the pick on glass and its
proofs); `migrations/2.2.1.json` (nothing renamed or removed; one judgment item, `2.2.1-pick-on-glass`, finds app CSS that
gave selected rows on glass a see-through fill); `package.json` 2.2.1; `npm run build`, `node scripts/release.mjs --date
2026-12-20` (`releases/2.2.1/`, latest 2.2.1), `npm run build` twice (the second changed nothing), `npm run check` 15 of 15;
NEXT.md (a Now section, question 1 of 2.2.0's list answered and removed), PLAN.md, README phase row 41; the skill
re-packaged. No git tag or GitHub release (decision 0075; none exist).

CI on the release commit: `test:builds` (site-checker) failed all five test builds of round 125 with "stamped Orion 2.2.0 but
loads Orion 2.2.1": they run beside today's skill assets, so a version bump makes their stamp stale, as for any app. Their
`<meta name="orion">` now says 2.2.1, the one line `upgrade.mjs --write` changes in them (nothing else in 2.2.1 applies to
them). The next release bumps them the same way. A Firefox run of the desktop template's menubar menu not showing (suite
firefox 2/4) passed on the first push and is the known WebKit/Firefox timing family.
