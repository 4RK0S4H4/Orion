# Round 116: the from-app reports, triaged (GitHub #18 to #23, #33)

Branch `round116/from-app`. Decision [0115](../../decisions/0115-rows-that-glide-a-ring-you-can-see.md). Issues 219 to 225 in
`docs/issues/README.md`. For 2.2.0 (`package.json` 2.2.0, `migrations/2.2.0.json`).

## Triage
The six reports came from the Bank Reconciliation app (React, no orion.js). Judged for every app:

| GitHub | What | Call |
|---|---|---|
| #18 | checkbox and radio input is 1px, only the label takes a click | fixed: the input covers the 40dp control |
| #19 | a filled button straight in the top app bar gets dark text | fixed: the bar's leading color has no weight |
| #20 | a collapsed rail's section titles jump when it starts to expand | fixed: their padding moves with the edge |
| #21 | a pressed neutral toggle is a black slab, not a 12% layer | partly: the tonal neutral toggle no longer turns to the accent's secondary; the inverted neutral pill stays (0105, 0111 chose it over the 12% layer, which could not be seen) |
| #22 | a field's padding takes no click without text-field.js | fixed in CSS: the label spreads a layer under the field |
| #23 | a card made into a row collapses its meter | not a defect: README recipe (a row in the body) and the box note |
| #33 | the nav highlight's focus ring; an unused legacy token | measured weak (1.00:1 worst, 286 of 286 schemes under 3:1), fixed; token removed with a migration |

## How each is proven
- `npm run test:navlabels`: on the green-seeded bar, the focused current destination's ring is inside the highlight and
  3:1 or more on it (GitHub #33).
- `npm run test:regress` (Chromium): #18 the input is under the middle of the box and covers it, a Playwright click on the
  input checks it, the words still do; #19 the filled button in the bar has the same color as one outside it, the bar's
  icon button and title are as before; #21 neutral tonal pressed and unpressed, neutral filled and accent tonal; #22 without
  orion.js a click on the padding, the label row and a native select's padding focuses the control and one on the helper
  text does not, with orion.js the select opens once; #23 the README's card with a row, and a card in a centred column.
- #20: `midmotion.mjs` records where a rail's shown rows stand before a toggle, at its first frame, at its held end and once
  settled, and fails a `row jump` of 2px or more; `tests/fixtures/bad-rail-title-jump.html` (the old CSS) fails it at the
  expand's 0% and after the collapse. The rail's reference page now has a section title in each rail, so the suite runs it.
- #33: `check:accent` measures the current destination's ring on its highlight in every scheme (worst 7.17:1) and keeps the
  old accent ring as its known-bad (worst 1.00:1); the page checker (`silent.mjs`) fails a ring under 3:1 on the highlight
  (`bad-nav-ring.html`); the reach pass measures the inside ring against the highlight. The token: `test:upgrade` proves the
  removal is listed for an app that wrote it and that `check:api` fails without the 2.2.0 entry.

## Budgets
Core css 45015 -> 45034 bytes gzip (budget 45056) on the round's own base; merged with round 117 (which took main to 45046),
45041. Won back inside the files touched, with no change in behaviour: the
checked checkbox's mask (the same check as the default mask), a transition overridden later and a `border: 0` on the
checkbox box and the radio ring, the checkbox's `--_state` and the radio's default `--_ring` (set, never read), the
checkbox's and radio's shared label rules, the top app bar's rule, the token; after round 117 merged, a text field rule that
set its placeholder's opacity to the 0.85 the rule before it had already set. Core js untouched (40843 of 40960). The data
pack's table.js gives a clicked row checkbox focus (a click on its label did; a few bytes, data 43.2 of 44 KB).

## Bends
- A rail section title's padding animates (Morph lists padding), so the rows glide with the edge. Never on glass.
- The current destination's focus ring sits inside its highlight now (it was around the icon in a bar under 600 wide).
