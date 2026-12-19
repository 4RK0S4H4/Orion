# Round 125: test builds of five apps with only the skill (GitHub #26)

Branch `round125/test-builds`. The skill as packaged on `main` after #25 (the shorter SKILL.md) was unzipped five times,
each into an empty folder (`<scratch>/<app>/skill/`) beside an empty output folder. Each app was built the way an Orion user
would: SKILL.md first, then the template and references it names, Orion's files copied from the skill's `assets/`, the
skill's own scripts (`packs.mjs`, `brand.mjs`, `upgrade.mjs`). Nothing in the Orion repo was read while building.

**How they were built.** The plan was five fresh subagents in parallel. This session had no tool for starting subagents,
so one session built the five apps in turn, reading only the unpacked skill for each. That is weaker than five fresh
sessions: the builder had already read the repo's `CLAUDE.md` and the issue, so it knew the rules better than a new user
would. The findings below are what still went wrong; a fresh session would likely find more. Running the five again with
fresh sessions is a good follow-up.

**How they were graded.** No browser here, so the builds went into the branch as evals (`skill/orion/evals/builds/<app>/`,
the app's own files only; `evals/` is left out of the package) and `tests/builds.mjs` ran the page checker on each in CI
(390 dark and 1280 light, every view), first with `--report` (grading run 50516985185), then as `npm run test:builds`,
which must pass. Each build was also read against `docs/spec.md`, and every place the skill was unclear, wrong or missing
something was logged while building.

## Per app

### 1. Habit tracker to install on a phone (`tracker`, "Steady")

- **Checker (grading run):** 0 errors, 0 warnings.
- **Review and log:**
  - SKILL.md's template table sent "installed web app" to `desktop-app.html`; nothing in the skill covered a phone install
    (manifest, `theme-color`, safe areas, offline). The build wrote one `theme-color` per scheme with `media`, which keeps a
    white status bar when someone picks Dark on a light phone (Orion keeps only the meta with no `media` in step).
  - `upgrade.mjs --init` (SKILL.md step 2, every app) threw `Cannot access 'newName' before initialization`: no new app could
    write `orion.json`. It also left `inter-app.woff2` out of the vendored files.
  - `packs.mjs` read only the page, not `app.js`, so classes the app's script writes were not counted.
  - `app-rules.md` still called `follow`, `pop`, `rise` and `tip` aliases (removed in 2.1.0); `patterns.md` had its Theme
    controls heading twice; `app-rules.md` pointed to "the repo's `examples/`", which the skill does not have.
  - Templates show lists without `.s4-states` while rule 7 asks for it on every list: copying `dashboard.html` gives a page
    that breaks rule 7.
- **Changed:** `setup.md` "An app people install" (manifest, one `theme-color` with no `media`, safe areas, an optional
  service worker), SKILL.md's template row, and a line in step 1 that templates show data in place while the app's lists go
  in `.s4-states`; `upgrade.mjs --init` fixed and proven in `test:upgrade` (section 6); `packs.mjs` reads the page's local
  scripts; the three text slips fixed. The build now has one `theme-color`.

### 2. Booking flow (`checkout`, "Ridge Pilates")

- **Checker (grading run):** 2 errors, 2 warnings. Both errors were the same: `mid-motion (own motion moving, 0%):
  something changes at once, before the motion moves (snap)` at the stepper's second step, at 390 dark and 1280 light. The
  warnings: the summary pane's `h2` sat 16px above its list and 16px under the line above it (decision 0106).
- **Why:** the build copied `checkout.html`'s step script, which rewrites each dot's content (number to a check icon) and
  flips `data-state`; the stepper had no transitions at all, so its fill, track, labels and the label a phone shows all
  changed at once. The template never showed it because its Continue has no `data-s4-moves`, so the checker never pressed
  it; the build gave its Continue `data-s4-moves`, as motion.md asks, and the checker caught it.
- **Review and log:** the step machinery (`go(to)`) is hand-written and must be copied from a 519-line cinema template;
  `roll`'s value type was not said; an option with a price at the end has no recipe; `brand.mjs` said "link it right after
  orion.css" on a lean page.
- **Changed:** the stepper (core css) moves on State: dot fill and color, the track, label color, the phone's label fades
  (the others fade out where they are), and a dot written as `<span>2</span>` plus a check icon cross-fades them when done. Moving a
  step is now only `data-state` and `aria-current`. `checkout.html` uses the new dots and no longer rewrites them; the
  stepper README and `patterns.md` ("Moving between steps") give the script, `data-s4-moves`, what `roll` takes, and an
  option with a price. `brand.mjs` names whichever stylesheet the page uses. The build uses the new dots and a group title.
- **Room:** core css had 15 bytes left when this was built and the change cost 75; room was won with no change in
  behaviour (the minifier writes `outline:none` as `outline:0` and the background shorthand's `transparent` as `none`, one
  dead stepper rule with no content, `aspect-ratio: 1` for the dot's height, and a shorter banner on the minified files).
  Round 124 (the extras pack) then landed on `main` and freed about 3 KB of core css, so at the merge the banner went back
  as it was; the minifier change and the stepper's own savings stay. Core css 41.0 KB gzip after the merge.
- **After the merge:** round 124 moved the ring, the slider and rewards into the extras pack, so three builds (tracker,
  checkout, settings) linked too few packs: `test:builds` is the proof that an app made the documented way needs
  upgrading. They now link `orion.extras.min.*` after their other packs, as `upgrade.mjs` does for an app.

### 3. Content site (`site`, "Hedgerow")

- **Checker (grading run):** 0 errors, 0 warnings.
- **Review and log:**
  - `blog.html` opens with a pressed "Everything" chip, which rule 4 forbids; the checker did not fail it (it only warns on
    a second accent fill on the first screen, and the chip row is below it).
  - sites.md said "a site header never opens with a nav item selected" while `blog.html`, `docs.html` and `pricing.html`
    mark their own link `aria-current="page"` (and site.css draws it).
  - `packs.mjs` answered "core + sitekit" for a `body.s4-site` page while sites.md says to link the site bundle.
  - `brand.mjs`'s message named `orion.css`.
- **Changed:** the page checker fails a pressed All, Everything, Any or Show All chip in a chip set
  (`tests/fixtures/bad-all-chip.html`); `blog.html` now uses `data-clearable` with no Everything chip; sites.md and the spec
  say the home page marks no nav item and a destination page marks its own (what every template already does); `packs.mjs`
  names the site bundle on a site.

### 4. Settings-heavy desktop tool (`settings`, "Keepsafe")

- **Checker (grading run):** 0 errors, 0 warnings.
- **Review and log:** two recipes for a settings row (patterns.md's segmented list rows, `desktop-app.html`'s own
  `.pl-set-row`); settings search across categories and Undo that puts each control back are hand-written in the template
  only; `components.md` linked `../../templates/…` (outside the skill) and `examples/shell-bridge.js`; a slider row in
  settings has no recipe.
- **Changed:** `patterns.md` Settings: "Many settings (a desktop tool)" with the search script and what Undo restores for a
  switch, a field, a slider and a button group; the build step rewrites `components.md` links to `../templates/` and the
  copied foundations' links to the repo; the component READMEs say `examples/` is in the repo, not the skill.

### 5. Chat (`chat`, "Huddle")

- **Checker (grading run):** 0 errors, 0 warnings.
- **Review and log:** no recipe for the most common messaging layout (conversations beside the thread); "never make the
  thread its own scroll box" did not say what happens in a sticky split pane, which scrolls inside itself from 840; where a
  New Message action goes when Send is the one filled control; a badge in a list row; `chat.html`'s Walks view had a bare
  list in a pane.
- **Changed:** `patterns.md` List and detail: "Messages beside their conversations" (the detail pane `data-sticky`, the
  composer sticks to the pane from 840 and to the window on a phone, scroll the pane to its end on open, New Message as an
  icon button, unread counts as `.s4-badge`); `chat.html`'s list takes `data-dividers`.

## Repeated mistakes and what fixed them

| Mistake (apps) | Fix |
|---|---|
| `upgrade.mjs --init` threw (all five) | the script fixed; `test:upgrade` runs `--init` on a new lean app |
| Copying a template's hand-written machinery that breaks a rule or must be copied whole (checkout steps, settings search, chat layout: 3) | the stepper moves by itself; recipes in `patterns.md` |
| Templates that teach what a rule forbids (pressed All chip, bare list in a pane, lists without states: 3) | templates fixed; a checker rule for the All chip; SKILL.md step 1 line on states |
| Skill text pointing outside the skill or at removed names (3) | links rewritten by the build; text fixed |
| Tool messages that fit only the full bundle (brand.mjs, packs.mjs: 3) | messages name the lean and site files; packs.mjs reads the app's script |

## Not verified here

- No screenshots: CI saves them but artifacts cannot be downloaded in this sandbox. The stepper's new motion was checked by
  the page checker's mid-motion pass on the booking build (`test:builds`), not by eye.
- The `theme-color` advice was read from `core.js` (it updates the meta with no `media` after every theme change); a phone's
  status bar was not seen.

## For the owner

- Sites keep a `theme-color` per scheme with `media` (sites.md asks for it). Orion's live update only touches the meta with
  no `media`, so on a site with a theme switch the status bar keeps the system's scheme. Recommendation: core.js also
  updates the `media` metas (or drops them once it runs); core js has 170 bytes of room.
- A few templates put a `.s4-list` with no style of its own in a pane (`gallery.html`, `data-table.html`, `desktop-app.html`;
  `settings.html` is covered by its `data-lists="segmented"` default). The checker did not flag them; worth a look against
  "a list in a pane is segmented or data-dividers" in a later pass.
