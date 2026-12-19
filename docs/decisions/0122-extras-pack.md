# 0122: The extras pack: room in core (2026-12-19)

**Status:** built in round 124 for GitHub #29 ("Room in core: move rarely used parts out of core js"), which the owner
listed in the plan of 2026-12-19. Extends 0069 (the lean app bundle) and 0099's rule that the full bundle grows only by a
new pack's own size. Nothing an app writes changes; a lean page links one more pack when it uses one of six components.

## Why
Core js was 40,814 of its 40,960 bytes (gzip) and core css 45,041 of 45,056, so every fix in core had to win bytes back
first. Budgets are never raised. Most of core is what every app uses (the shell, navigation, actions, fields, lists,
menus, dialogs, feedback); a few components are used by almost none.

## What was measured
Each component that core's script carried was counted in the 21 templates, the Showcase, the component reference pages,
the examples and the owner's meal-plan app. Six are rare in apps:

| Component | Lean templates that use it | Elsewhere |
|---|---|---|
| ring | none | site templates, the Showcase, the meal-plan app (which links the data pack) |
| milestones | none | the studio site template, the Showcase |
| slider | settings, tool | the pricing site template, the Showcase |
| accordion | none | site templates, the Showcase |
| toolbar | none | the Showcase |
| reward | checkout, onboarding | the Showcase |

Kept in core although few templates use them: tabs (the navigation family), meter (two lean templates without the data
pack, and the meal-plan app), swatches (its theme controls are how an app's Appearance section works, the meal-plan app
uses them), skeleton (the loading state draws it), states, expand, progress and search (three to six templates each).
The data pack and the inputs pack were the obvious homes for rings and sliders, but neither has room under its budget
(data 43.4 of 44, inputs 32.5 of 35), and linking either would add 30 to 40 KB to a page that wanted one slider.

## The rule
1. **`extras` is a pack** (`orion.extras.min.css` and `.js`): ring, milestones, slider, accordion, toolbar, reward. Their
   class names, attributes (`data-count-to`) and `S4.reward` are unchanged. A lean page that uses one links the pack after
   core; `scripts/packs.mjs`, the build and the page checker say so, as for every pack.
2. **The full bundle and the site bundle are unchanged.** `orion.css`, `orion.js`, `orion.min.*` hold all six as before;
   the site bundle keeps its ring, milestones, slider and accordion.
3. **The upgrade links it.** `upgrade.mjs` reads what a lean page uses from its markup and from the app's own scripts it
   loads (a `<script src>` and what those import), since an app often draws its views from a script; it links the pack,
   copies its two files beside the vendored core, and names a script that lists Orion's files one by one (a service
   worker's cache list) for the person to add them. `migrations/2.2.0.json` has a review item that lists the lines.
4. **Budgets.** Core's budgets stay (js 40, css 44 KB); core is now 36.6 KB js and 41.0 KB css, 3.4 KB and 3.0 KB of room.
   The pack's own budget is its size when added plus 10% (8.5 KB, budget 9.4), as for every new pack.

## Proof
`npm run check` (the build fails a lean page that uses a moved component and does not link the pack; four templates and
the speed fixture link it), `npm run test:lean` (each of those pages draws the same on the lean and the full bundle),
`npm run test:upgrade` part 6 (a lean 2.1.0 app whose module script draws a ring and a slider is upgraded: the pack is
linked and copied, the page checker is clean, both are drawn; on today's core without the pack neither is) and
`npm run test:network`.
