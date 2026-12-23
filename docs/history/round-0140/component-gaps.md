# Round 140: runtime gaps from five fresh app builds (decision 0133, GitHub #40 item 4)

Five new sessions built an app each with only the packaged skill (logs kept outside the repo). Rounds 138 (skill scripts),
139 (skill docs and templates) and 141 (eval builds) ran beside this one. This round took the components and the runtime.

## What changed
| Item | Change | Files |
|---|---|---|
| Readiness | `S4.ready`, a promise resolved with `S4` after the first `S4.init(document)` | `components/core/core.js` |
| Split title | the split watches `data-detail-title` while open; `S4.pages.sub` returns a renamer; the bar's title cross-fades | `components/layout/layout.js`, `components/page/page.js` |
| Split height | `data-sticky="fill"`: a column as tall as the window under the bars, a spacer before its last part | `components/layout/layout.css` |
| States | `load()`'s promise is marked handled (still rejects for a caller that catches) | `components/states/states.js` |
| Chips | `data-select` on the element that holds several chip sets governs the sets with none of their own | `components/chip/chip.js` |
| Site bundle | `pane/pane.css` in the site stylesheet | `scripts/build.mjs` |
| Month | `data-pick`, `data-disabled`, `data-disabled-days`, full-date `data-min`/`data-max`; paging compares months | `components/month/month.js`, `month.css` |

Reference pages: `components/month/month.html` (Picking a Day) and `components/chip/chip.html` (One Choice Across Groups).
READMEs: layout, states, chip, month, site; `docs/framework.md` lists `S4.ready`.

## Budgets (gzip bytes, before -> after)
- Site runtime 30321 -> 30356 of 30720; site stylesheet 43753 -> 43947 of 45056 (the pane).
- Core runtime 37862 -> 37989 of 40960; core stylesheet 40918 -> 40977 of 45056.
- Data pack 44145 -> 44363 of 45056 (js 36357 -> 36524, css 7788 -> 7839).
- Full bundle js 137428 -> 137749 of 140186; css 69005 -> 69123 of 70963.
No budget changed.

## Not built, for the owner
- Icons `drive`, `battery`, `network`: built, then taken out: the full registry went 66668 -> 69050 bytes gzip, past the
  full page's 66 KB icons budget (67584). See decision 0133.
- A third pane below 1600 (decided rule, issue 56). Recommendation in decision 0133: an opt-in `data-join="large"` in which
  the open thread takes the list's column from 1200.
- The site bundle's states (671 bytes of runtime) and rating (1274 plus 697): 364 bytes of room. Recommendation: sites that
  need them link the lean core plus the site kit (and inputs), as `packs.mjs` already says.

## For round 139 (docs)
- `S4.ready` in setup.md where it says "markup works without app code".
- `S4.states.load`: pass the promise that ends with the data; drawing in `.then()` is safe (first frame).
- The holder `data-select="single"` for headed chip sets; `.s4-month[data-pick]` for an inline date choice (the booking
  recipe); `data-sticky="fill"` in the "Messages beside their conversations" recipe; the site bundle has panes now.
- Rule 7 and sites (states are not in the site bundle; see the owner question).

## Proof
`tests/regress.mjs`, round 140 block (Chromium, CI). Numbers from CI are in the report of this round.
