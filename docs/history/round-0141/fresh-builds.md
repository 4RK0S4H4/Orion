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
  attribute a person's theme choice writes. 10 checker runs, 3 at a time; about the same CI time as before.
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
| `site`: Larkspur Books, a bookshop site | 6 pages, three bundle mixes | 3 pages fail mid-motion when a select opens (see below) | B |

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

SITE_FINDINGS

## Skill problems across the five builds, and which round takes each

Rounds 138 (the skill's scripts: checker, `packs.mjs`, `upgrade.mjs`, `brand.mjs`), 139 (the skill's docs and templates) and
140 (components) ran beside this one. The numbers count how many of the five builders hit each.

### Tools (round 138)

| # | Problem | Builds |
|---|---|---|
| T1 | `check.mjs` launches Chromium before its static checks: with no browser it reports nothing, with Playwright's raw stack trace instead of a one-line hint. A `--static` mode (or the static half first, then "no browser: N checks skipped") would have given every builder most of the value; all five wrote their own stand-in. | 5 |
| T2 | `iconsOf()` (packs.mjs and check.mjs) reads any `data-icons` as switching icon sets, and errors on the documented `.s4-month[data-week][data-icons]` and `.s4-switch[data-icons]`. | 1 |
| T3 | `packs.mjs` calls `inputs` unused on a page whose `<input type="date">` needs it (the full checker sees it rendered; `packs.mjs` alone does not), and prints the packs alphabetically (charts before data, against `needs`). | 1 |
| T4 | `packs.mjs` matches a pack attribute on any element (`data-today` on an app's own button) and reads comments (in scripts and in `<style>`), so a comment naming a class fails the page. | 2 |
| T5 | `upgrade.mjs --init`: `seed: null` for a named accent (`mono`), reads only inline scripts and not a brand file's `--s4-brand`, records a mixed site as `lean`; its dry run reads any number in an override note as an issue id. A service worker's cache name that carries the Orion version is not mentioned. | 4 |
| T6 | Title Case audit: the particle list misses "catch" (Catch Up); two small-word lists disagree (`so`, `yet`); "Title, A to Z" warns (the letter A read as an article). | 3 |
| T7 | Small: `lessons.mjs` points at `tokens/tokens.css` (a repo path); the CSS lint takes `white`/`black` but no other named color as a color; the brand file's own comment says "link it right after orion.css" on any bundle. | 3 |
| T8 | Rendered (this round): the site's select pages fail mid-motion at 1280 with scrollbars; see above. | 1 |

### Docs and templates (round 139)

| # | Problem | Builds |
|---|---|---|
| D1 | SKILL.md says 88 components, the skill's description 78. | 5 |
| D2 | Templates that break once copied beside the assets: `../components/orion.extras.min.*` (settings, checkout, onboarding, tool), `brand/checkout.css`, and `chat.html`'s `icons-phosphor-bold-duotone.js`. Three file lists that disagree (setup.md's "five files", SKILL.md's lean bundle, template headers). | 4 |
| D3 | Dead references inside the skill: `examples/installed-web-app`, `examples/`, `components/app/README.md`, `components/map-overlay/…`. | 3 |
| D4 | "At most three dials" against templates that set five to seven (dashboard, blog, desktop app); what counts as a dial (energy, density, app defaults). | 3 |
| D5 | Contradictions: Cancel tonal or text in a panel; a filled red answer in the Dialog and inline-confirm examples against "never a red slab"; `data-elevated` chip "level 1 shadow" and outline; the nav rail's 96dp body text; glass.md's "items on glass are tints" against 0125's solid pick; the supporting split on a phone (one pane, or stacked); two shapes of `S4.theme.restore` for a fixed brand; rule 9's group heading level; settings rows (patterns.md against desktop-app.html); `s4-chip-check` in the worked example; the stepper recipe (template against patterns.md); Emerge on a solid bubble in `chat.html`; rule 7 against the templates and the site bundle. | 5 |
| D6 | Behaviour only in the source: core boots on DOMContentLoaded (no ready event); the view change is `s4-change { view }`, shared with every component; `.s4-states` is a polite live region and keeps an `aria-live` the page writes; `S4.states.load` rethrows and its `.then` runs after the fade; `setCustomValidity` shows through `.s4-form`; `data-msg-length`/`-min`/`-max` names; `S4.transition.emerge` returns a promise; `S4.position` re-pins; how a banner appears; Banner's `warning`, `info`, `success` tones; `paletteLabel`; `data-cmd` sets `aria-pressed` (`data-cmd-plain`); `.s4-month` mark labels keyed by icon name; a chart's percent scale (0 to 1); the empty Empty State table; `--s4-category-*` missing from tokens.md; icon file sizes given gzipped without saying so. | 5 |
| D7 | Installed apps: no sample `sw.js`; lazily loaded `icons-solar.js` and `m3color.js` not named for the offline cache; iOS needs PNG icons; SKILL.md step 1 does not point a phone install at setup.md. | 1 |
| D8 | Sites: the SKILL.md path is app-first; `article.html` is an app template; no reading width; whether a site page may be core + sitekit (+ a pack) and which font and icon file go with it; Pane and Rating not in the site bundle; the signup recipe against the checker's form warning; no catalog recipe; the article title against one `h1` per page. | 1 |
| D9 | Chat: no table pointer to patterns.md "Messages beside their conversations"; where a reply thread goes under 1600; the Messages scroll sentence against `data-sticky`; listbox with group headings. | 1 |
| D10 | Patterns missing: a sixth destination on a phone; a rail FAB when the main action belongs to one view; recording a workaround with no issue number (app sessions with only the skill). | 3 |

### Components (round 140)

| # | Problem | Builds |
|---|---|---|
| C1 | No pick-one across several chip sets (one choice over headed groups). | 1 |
| C2 | No inline date chooser for a booking (`.s4-month` cannot disable days); no rule for a picked cell in a grid (the seat plan in `checkout.html` uses the accent, against 0124). | 1 |
| C3 | A checkbox as a list row's leading part has no markup (`label.s4-checkbox` cannot nest in `label.s4-list-item`). | 2 |
| C4 | Icons missing for these apps: drive, battery, network, server, speed; a channel `#`, reply, mute. | 2 |
| C5 | Messages: the speaker-change spacing breaks when an app element sits between bubbles; the composer floats half way up a short conversation's pane. | 1 |
| C6 | `data-detail-title` is read once, when the split opens, so the bar can show the previous conversation. | 1 |
| C7 | No ready event (or documented boot order) for reading a component's value at start. | 1 |
| C8 | No 2:3 ratio on `.s4-media-box` (book covers). An opt-in at most. | 1 |

## Not taken as Orion problems

- Reactions, an emoji picker and composer attachments (chat): the app's own pieces, made from Orion's rules (0053).
- The bookshop's three bundle mixes: the builder's reasonable reading of an open question (D8), not a defect.
- The 14 Title Case warnings in Coffer: values in a select, not labels.
