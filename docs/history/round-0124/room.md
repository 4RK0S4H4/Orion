# Round 124: room in core (GitHub #29), and the button group's first move

Branch `round124/room`, decision 0122.

## Room in core

Core js was 40,814 of 40,960 bytes gzip and core css 45,041 of 45,056. The issue asked for 3 KB of js room, without raising
a budget.

**How usage was counted.** For each component whose script was in core: the 21 templates (which bundle each links), the
Showcase, the other components' reference pages, the examples, and the owner's meal-plan app (read only). Lean templates
that use each candidate:

| Component | Core js it cost (gzip, alone) | Lean templates | Other places |
|---|---|---|---|
| ring | 124 (with milestones 449) | none | landing, index (site bundle); Showcase; meal-plan (links data) |
| milestones | (above) | none | site (site bundle); Showcase |
| slider | 1,487 | settings, tool | pricing (site bundle); Showcase |
| accordion | 291 | none | landing, pricing (site bundle); Showcase |
| toolbar | 342 | none | Showcase only |
| reward | 685 | checkout, onboarding | Showcase |
| tabs | 953 | none | docs (site bundle); Showcase |
| swatches | 999 | onboarding, settings | meal-plan's theme control |
| meter | 621 | calendar, dashboard, kanban, list-detail, settings | meal-plan |
| skeleton | 165 | (drawn by states and the table) | Showcase |

Moved: ring, milestones, slider, accordion, toolbar, reward. Kept: tabs (the navigation family, decision 0059), swatches
(its theme controls run the meal-plan app's Appearance), meter (two lean templates without the data pack, and the meal-plan
app), skeleton (the loading state draws it), and states, expand, progress, search (three to six templates each).

**Where to.** The data pack (43.4 of 44 KB) and the inputs pack (32.5 of 35) have no room for rings or a slider, and a page
that wants one slider should not fetch 30 to 40 KB more. So the six went to a new pack, `extras` (8.5 KB, budget 9.4).

**Before and after (gzip bytes, from `npm run build`):**

| Bundle | Before | After | Budget |
|---|---|---|---|
| core js | 40,814 (39.9 KB) | 37,501 (36.6 KB) | 40 KB: 3,459 bytes of room |
| core css | 45,041 (44.0 KB) | 41,976 (41.0 KB) | 44 KB: 3,080 bytes of room |
| extras pack (css + js) | (new) | 4,324 + 4,364 (8.5 KB) | 9.4 KB |
| full bundle `orion.min.*` | unchanged | unchanged | unchanged |
| site bundle | 43.8 + 29.1 KB | 43.8 + 29.1 KB | unchanged |
| lean templates | 84 to 169 KB | 78 to 163 KB | 170 KB |

**Upgrading.** Nothing public was renamed, so `check:api` needs no entry. But a lean app that draws a ring from its own
script (the meal-plan app does, from `app.js`) would lose it, and `upgrade.mjs` only read the page's markup. It now reads
the page and the app's own scripts it loads and imports. On a copy of the meal-plan app (outside the repo, never pushed)
the dry run says: `index.html: linked the extras pack (.s4-ring, .s4-ring-value, .s4-ring-label)` and `sw.js: lists
Orion's files (a cache list?); add orion.extras.min.css and orion.extras.min.js to it`. `migrations/2.2.0.json` has a review
item that lists the lines that use the six. `npm run test:upgrade` part 6 proves it on a fixture app.

## The button group's first move

Round 123's audit (finding 9) saw the ink jump on its first move after the page opened or a resize: `place()` wrote the
new place, then measured (`getBoundingClientRect`, `inkCopies`), then set `data-animate`, so the browser applied the place
before any transition existed. Round 117 had already moved the measuring before the write. This round sets `data-animate`
before the place is written, so nothing between can apply the place first.

`npm run test:group` part 5 taps once on a group that has not moved since the page opened, and once after a resize, and
reads the frame after the click: a transform transition must be running and the pill must still be on its way. It serves
two older orders of `place()` in place of the script: round 123's (written, measured, marked), which the check must see
jump, and round 117's (written, then marked), whose result it logs.

**What CI showed** (run on the first push, Chromium): as shipped, the first tap after load and after a resize both slide.
Round 117's order also slides (`running: 4` transitions, the pill 146px short of the option a frame after the click), so
the jump round 123 measured was already gone on `main` once round 117's read-before-write landed; the audit had measured the
older order. Round 123's order is seen to jump (no transition, the pill already there), so the check fails it. The fix
stays: with the ink marked first, nothing a later change puts between the write and the mark can bring the jump back.
The lab's workaround (`?lab=1` keeps the ink marked, `explore/lib/selection.js`) is no longer needed and is left as it is.
