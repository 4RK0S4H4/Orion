# Round 141: the five test apps built again by fresh sessions (GitHub #40, item 4)

Round 125 (#26) built the five test apps in one session, one after another, by a builder that had already read the repo.
Item 4 of #40 asked for it properly: each app built by a **new session with only the packaged skill** (2.2.1), graded, and
what they found fixed. Five fresh sessions did that, each in an empty folder beside the unzipped skill, with no browser,
and each kept a log of every place the skill was unclear, wrong or missing something (`LOG.md`, kept beside each build).

This round:

- **The builds replace the round-125 eval builds** in `skill/orion/evals/builds/` (same folder names, so the eval cases
  still point at them; `checkout` is the salon booking). Each keeps only its own files, its `orion.json` and its builder's
  `LOG.md`; the Orion files the builder had copied are left out and come from today's skill assets when tested.
- **`npm run test:builds` checks every page in both themes at both widths.** It ran only `index.html` (the bookshop has
  six pages) and only 390 dark and 1280 light. Now every page of every build runs through the full page checker twice:
  as built (390 dark, 1280 light) and in a copy held on the other theme (390 light, 1280 dark), through `data-theme`, the
  attribute a person's theme choice writes. 10 checker runs, 3 at a time: about two minutes of the `site-checker` job (it was one).
- **`skill/orion/evals/builds/view.html?app=<name>`** shows a build on the published site (the builds keep no Orion files
  of their own, so their pages 404 there): it loads the build's page into a frame with its Orion files pointed at
  `skill/orion/assets/`. For looking only.

None of the five had ever been rendered: their sessions had no browser. The grades below give what the checker found the
first time each was rendered (CI run 51309980909), what was fixed, and each builder's own top problems.

## Grades

| App | Build | Rendered, first time | Grade |
|---|---|---|---|
| `tracker`: Daybook, habits and spending, installed on a phone | lean core + charts, data, extras, inputs; 4 views, PWA | clean in both themes at both widths | A |
| `checkout`: Fern & Fade, salon booking and payment | lean core + extras; brand file; 5-step flow | clean in both themes at both widths | A |
| `settings`: Coffer, a backup tool's desktop settings window | lean core + commands, desktop, extras, inputs | clean; 14 Title Case warnings on select options that are values | A- |
| `chat`: Huddle, team chat | lean core only | clean in both themes at both widths | A |
| `site`: Larkspur Books, a bookshop site | 6 pages, three bundle mixes | 3 pages failed mid-motion when a select opened: both causes Orion's, fixed (below); clean after | B+ |

### tracker: Daybook

- **Worked:** the five steps and the template table got to a structure fast; `setup.md` "An app people install" answered
  the manifest, `theme-color`, safe areas and iPhone metas; the app-rules worked example was almost the Spending screen.
  States, amounts, the week and charts were small, predictable APIs. Clean the first time it was ever rendered.
- **Builder's top problems:** (1) the checker and `packs.mjs` fail documented markup: `data-icons` on `.s4-month[data-week]`
  and `.s4-switch` reads as "switches icon sets" and becomes an error; (2) no way to check without a browser (`check.mjs`
  launches Chromium before its static checks, and dies with a raw Playwright stack trace); (3) `packs.mjs` calls `inputs`
  unused although `<input type="date">` needs it, and prints links in the wrong order (charts before data); (4) the
  installed-app guidance is thin: `examples/installed-web-app` is missing from the skill, no sample service worker, the
  lazily fetched `icons-solar.js` and `m3color.js` are not named for the offline cache, an SVG icon gives iOS no Home
  Screen icon; (5) docs that contradict each other (Cancel tonal or text in a panel, "never a filled red button" against
  examples that write one, a shadow on `data-elevated` chips, the dashboard template's seven dials against the three-dial
  rule, dead links).

### checkout: Fern & Fade

- **Worked:** `checkout.html` is a superb starting point (stepped flow, declined card, hold timer, e-ticket); `.s4-form`
  gets the error timing right with no code; `brand.mjs`, `packs.mjs` and `upgrade.mjs --init` each ran first time;
  `writing.md` answered every wording question. Clean in both themes, its five steps pressed through by the checker
  (`data-s4-moves` on each Continue).
- **Builder's top problems:** three different file lists (setup.md's "five files", SKILL.md's lean bundle, the template
  header); the template's links break once copied (`../components/orion.extras.min.*`, `brand/checkout.css`); template and
  `patterns.md` disagree on the stepper recipe (`data-s4-moves`, `S4.transition.roll`/`swap` against `S4.reward.count` and
  `textContent`), and `data-s4-moves` is documented nowhere but patterns.md; no pick-one across several chip sets (times in
  Morning, Afternoon, Evening sets); no inline date chooser (built its own grid, as `calendar.html` does) and no rule for a
  picked cell in a grid; custom validation (`setCustomValidity`), `S4.states.load` ordering and how to show a banner learned
  only from the source; `packs.mjs` matches `data-today` on any element and reads comments.

### settings: Coffer

- **Worked:** `desktop-app.html` gives the window anatomy; `S4.commands` made the menu bar, palette and shortcuts almost
  free; custom `.s4-states` names fit the backup run; the placement ladder answered every "where does this go". Clean in
  both themes; the 14 warnings are Title Case on select options that are values ("7 days", "1 year", a drive's free
  space), left as they are (data, not labels).
- **Builder's top problems:** (1) the checker has no static mode and a poor no-browser error; (2) four templates link
  `../components/orion.extras.min.*`; (3) component readiness is undocumented (core boots on DOMContentLoaded, after an
  end-of-body app script; no ready event), so reading a tag input, time field or button group at start returns empty;
  (4) contradictions (`h3.s4-group-title` in rule 9 against `h2.s4-pane-title`, settings rows in patterns.md against the
  desktop template's own grid, the inline confirm's filled red, six dials on the desktop template); (5) behaviour only in
  minified code (the view-change event shared with every component's `s4-change`, `.s4-states` as a polite live region,
  `S4.states.load` rethrowing, `.s4-form` message keys, `data-cmd` setting `aria-pressed` on radio commands). Also: no
  pattern for a sixth phone destination, no drive, battery or network icon, Banner's `warning` tone undocumented.

### chat: Huddle

- **Worked:** `patterns.md` "Messages beside their conversations" was exactly the brief; `list-detail.html` showed the
  listbox and split wiring; split, pages, menus, panels, snackbars, autosave forms and theme buttons came from markup alone.
  Clean in both themes, core bundle only.
- **Builder's top problems:** `chat.html` loads `icons-phosphor-bold-duotone.js`, which the skill does not ship; SKILL.md's
  table never points a team chat at the patterns.md recipe; a reply thread has no home at 1280 (the third pane is from 1600
  only); `.s4-states` makes the thread a live region that would read the whole conversation on each redraw; a short
  conversation leaves the composer half way up the pane; the speaker-change spacing breaks when anything sits between two
  bubbles; `data-detail-title` is read once when the split opens; `upgrade.mjs --init` records `seed: null` for `mono`;
  `S4.transition.emerge` returns a promise no doc mentions; no reaction, emoji or attachment parts (the app's own, rightly).

### site: Larkspur Books

- **Worked:** the site templates (header, phone menu, footer theme switch, signup band, filter chips with a hidden empty
  state) were excellent copy sources; `brand.mjs` and the dials are quick; `packs.mjs` explains why each pack is needed.
  Three of six pages clean in both themes the first time they were rendered.
- **Rendered:** see "What the checker found" below.
- **Builder's top problems:** SKILL.md's path is app-first (a site is one sentence); `article.html` is an app template that
  sites.md says to use for posts; no reading width for a site's long article; rule 7 (every list in `.s4-states`) cannot
  hold on the site bundle; Rating and Pane are not in the site bundle, and "core + sitekit (+ a pack)" on a site page, which
  `packs.mjs` offers, is documented nowhere (the build mixes three bundles); the signup recipe trips the checker's own
  native-form warning; `packs.mjs` counts class names in CSS comments; `upgrade.mjs --init` records a mixed site as lean
  with no seed; no 2:3 cover ratio; no catalog (search, sort, filter) recipe.

## What the checker found when rendered

Four builds were clean in both themes at both widths the first time they were rendered (Coffer with 14 Title Case warnings
on select options that are values). The bookshop failed on its three pages with a select (Books, Book, Events), and both
causes were Orion's, not the app's. Proved in CI with a throwaway diagnostic beside test:builds (three runs), then fixed:

1. **The page checker's own full-page picture took the scrollbar away** (checker, round 138's file). At 1280 with classic
   scrollbars, `check.mjs` takes its full-page screenshot just before the mid-motion pass. Chromium then leaves the root
   without its classic scrollbar (`clientWidth` 1265 before the picture, 1280 after, still 1280 500ms later and after
   scrolling) until something lays the root out again. The select's opening did, so the page grew its scrollbar back and
   shifted 15px sideways in the first frame: "select opening, 0%: something changes at once ... 42 words moved -7,0". An app
   shell never showed it (it keeps its gutter); a site page keeps none, and no site template had a motion at 1280 before.
   Fix: right after the picture, the checker lays the root's overflow out once more, as it was (CI: 1265 again; a viewport
   resize also works, `setViewportSize` to the same size does not). All six bookshop pages then pass as built.
2. **A select's list sat on a fractional pixel** (components, round 140's area). `S4.position` placed the list at the field's
   own fractional edge (left 837.828px, min-width 394.656px), so the glass's one-pixel edge line (0088) was drawn soft across
   two pixels at rest and crisp while Emerge held it: once the motion let go, a 1x133 strip at the list's end edge changed
   ("select opening, after: something appears or disappears after the motion has ended (late)", and a snap closing). Seen on
   Books in light at 390 and dark at 1280 (the other-theme pass; the edge line's contrast is under the check's threshold in
   the other two). Fix: `S4.position` puts a popup on whole device pixels, and a select's list takes its field's width
   rounded up to a whole device pixel (`components/core/core.js`, `components/text-field/text-field.js`). The diagnostic ran
   the checker's own mid-motion pass on the select with and without device-pixel placement: late and snap as is, clean with
   it, in both views. Budgets (gzip bytes, against `main` after rounds 138 to 140): core js 37971 -> 38034 (of 40960), site js
   30338 -> 30411 (of 30720), full js 137736 -> 137802. No budget changed.

Nothing was changed in any build's own code.

## Skill problems across the five builds, and which round takes each

Rounds 138 (the skill's scripts: checker, `packs.mjs`, `upgrade.mjs`), 139 (the skill's docs and templates) and 140
(components and runtime) ran beside this one, from the same five logs. "Builds" counts how many of the five builders hit
each. "Taken" is what those rounds' own notes say they did; "open" is left for a later round or the owner.

### Tools (round 138)

| # | Problem | Builds | Taken |
|---|---|---|---|
| T1 | `check.mjs` launches Chromium before its static checks: with no browser it reports nothing, with Playwright's raw stack trace. All five wrote their own stand-in. | 5 | 138: a static pass first, `--static`, one line and exit 3 when no browser ran (0131) |
| T2 | `iconsOf()` reads any `data-icons` as switching icon sets and errors on the documented `.s4-month[data-week]` and `.s4-switch` markup. | 1 | 138 |
| T3 | `packs.mjs` calls `inputs` unused on a page whose `<input type="date">` needs it, and prints packs alphabetically (charts before data). | 1 | 138 |
| T4 | `packs.mjs` matches a pack attribute on any element (`data-today` on an app's own button) and reads comments in scripts and `<style>`. | 2 | 138 (scoped attributes, comments stripped) |
| T5 | `upgrade.mjs --init`: `seed: null` for a named accent, no seed from a brand file or the app's own script, a mixed site recorded as `lean`; the dry run reads any number in an override note as an issue id. | 4 | 138 |
| T6 | Title Case audit: the particle list misses "catch" (Catch Up); two small-word lists disagree (`so`, `yet`); "Title, A to Z" warns (the letter A read as an article). | 3 | open (138 left each as a rule change of its own) |
| T7 | `lessons.mjs` points at `tokens/tokens.css`; the CSS lint takes only `white`/`black` as named colors; the brand file's comment says "link it right after orion.css" on any bundle. | 3 | 138 fixed the first; the other two open |
| T8 | Rendered: the checker's full-page picture took the root's classic scrollbar away until the next layout, so a site page's first motion at 1280 read as a 15px shift. | 1 | 141 (this round) |

### Docs and templates (round 139)

| # | Problem | Builds | Taken |
|---|---|---|---|
| D1 | SKILL.md says 88 components, the skill listing the builders saw says 78. | 5 | not a skill defect: the listing came from an older installed copy of the skill, not from the package |
| D2 | Templates that break once copied beside the assets (`../components/orion.extras.min.*`, `brand/checkout.css`, `chat.html`'s Phosphor icon file); three file lists that disagree. | 4 | 139 (`check:skill-links`, one file list written by the build) |
| D3 | Dead references inside the skill (`examples/installed-web-app`, `components/app/README.md`, `components/map-overlay/…`). | 3 | 139 |
| D4 | "At most three dials" against templates that set five to seven; what counts as a dial. | 3 | 139 (reworded: a template's set counts as one choice) |
| D5 | Contradictions: Cancel tonal or text; filled red answers against "never a red slab"; chip shadow and outline; the rail's 96dp text; the supporting split on a phone; two `restore` shapes; rule 9's heading level; settings rows; `s4-chip-check`; the stepper recipe; rule 7 and the site bundle. Also glass.md's "items on glass are tints, never solid patches" against 0125's solid pick, and `chat.html`'s Emerge on a solid bubble. | 5 | 139 settled the list; open: the glass.md line, `chat.html`'s Emerge, the chip CSS comment (140's file), rule 7 on sites (owner) |
| D6 | Behaviour only in the source: boot timing, the view event, `.s4-states`'s live region and `load()`, custom validity and `data-msg-*` names, `emerge`'s promise, how a banner shows, Banner tones, `paletteLabel`, `data-cmd-plain`, week icon labels, percent scale, `--s4-category-*`, icon file sizes. | 5 | 139 |
| D7 | Installed apps: no sample `sw.js`, lazily loaded files not named for the offline cache, iOS needs PNG icons, SKILL.md does not point a phone install at setup.md. | 1 | 139 |
| D8 | Sites: an app-first path, `article.html` an app template, no reading width, whether a site page may be core + sitekit (+ a pack), Pane and Rating outside the site bundle, the signup recipe against the form warning, no catalog recipe. | 1 | 139 (a post pattern, a site page with an app part); 140 put panes in the site bundle; core + sitekit on a site is an owner question |
| D9 | Chat: SKILL.md never points a team chat at patterns.md's recipe; where a reply thread goes under 1600. | 1 | 139 (the chat row); the thread: owner (0133 recommends an opt-in `data-join="large"`) |
| D10 | Patterns missing: a sixth destination on a phone; a rail FAB when the main action belongs to one view; recording a workaround with no issue number. | 3 | 138 (overrides with no issue number); the other two open |

### Components (round 140)

| # | Problem | Builds | Taken |
|---|---|---|---|
| C1 | No pick-one across several chip sets. | 1 | 140 (`data-select` on the holder) |
| C2 | No inline date chooser (`.s4-month` cannot disable days); no rule for a picked cell in a grid. | 1 | 140 (`data-pick`, disabled days); 139 (the seat plan's pick is neutral) |
| C3 | A checkbox as a list row's leading part has no markup. | 2 | open |
| C4 | Icons missing: drive, battery, network, server, speed; a channel `#`, reply, mute. | 2 | open (140 added drive, battery and network, then took them out again for the full icon registry's budget; owner question in 0133) |
| C5 | Messages: the composer floats half way up a short conversation; the speaker-change spacing breaks when an app element sits between bubbles. | 1 | 140 (`data-sticky="fill"`); the spacing open |
| C6 | `data-detail-title` is read once, when the split opens. | 1 | 140 |
| C7 | No ready event for reading a component's value at start. | 1 | 140 (`S4.ready`) |
| C8 | No 2:3 ratio on `.s4-media-box` (book covers). | 1 | open (an opt-in at most) |
| C9 | Rendered: a select's list on a fractional pixel drew its glass edge soft, then crisp once Emerge let go (late). | 1 | 141 (this round) |

## Not taken as Orion problems

- Reactions, an emoji picker and composer attachments (chat): the app's own pieces, made from Orion's rules (0053).
- The bookshop's three bundle mixes: the builder's reasonable reading of an open question (D8), not a defect.
- The 14 Title Case warnings in Coffer: values in a select, not labels.
