---
name: orion
description: "Orion, the user's own design language for web apps and sites: one seed color drives the accent roles on a neutral base, with Inter, Solar icons, Title Case labels, round filled shapes, eight named springy motion patterns and a very clear, contrast-guaranteed glass layer on what floats (monochrome by default). Ships orion.css + orion.js with 93 components (app shell, navigation, cards, lists, data tables, filters, fields, menus, dialogs, desktop menu bar…), 17 app templates (dashboard, data table, desktop app, board, chat, assistant…), 7 site templates, tokens, and a page checker. Use it whenever the user wants a web app, tool, dashboard, page, prototype or mockup built or restyled in Orion or in \"my design system\". Also use it to upgrade an app that already uses Orion or the older S4 Orion or S4 Material skills, or when the user says \"update to latest Orion\". Not for S4 Glass or S4 Flat, and not for documents, slides or charts on their own."
---

# Orion

Orion is the user's own design language for web apps and sites: one seed color drives the accent roles on a neutral base,
Inter is the typeface, shapes are round and filled, motion is eight named springy patterns, and a clear, contrast-guaranteed
glass layer covers only what floats. Roles, scales and components have fixed names. In short:

- **Inter** as the typeface, **Solar** icons (Bold Duotone, Linear arrows) behind neutral names. Phosphor Duotone and Phosphor Bold Duotone are built in as alternatives: `S4.icon.use('phosphor-duotone')` switches the page (credit the set in use).
- **Title Case** labels; sentences stay sentence case.
- **Any accent color on a neutral base.** Surfaces, text and outlines are neutral gray; one accent colors the main button, FAB, selection, switches and focus (decisions 0043, 0045). The accent can be any color; black and white (`mono`, what the stylesheet ships with) is one choice, not the rule. Status uses the fixed tones `success`, `warning`, `info`, `error`.
- **Very clear glass on what floats, or lies over content** (app bars over scrolled content, nav bar, toolbars, menus, dialogs, sheets,
  the selection bar, a jump pill, chips and a play strip over a picture, controls over a map, a slider's chip), with a contrast floor that keeps text WCAG AA over any backdrop. Content is always solid.
- **Simple, sturdy motion:** glass (menus, dialogs, panels, snackbars, tooltips) emerges out of what caused it, its content fading in behind (Emerge), ink (state fills) moves with a subtle liquid spring, shared axis between views; only movement and fades, on Orion's springs.

When a question isn't answered here or in the references, do what the existing components do. That keeps every app
predictable. Inventing new components, colors or radii is how a design system drifts.

This file is the path and the rules that matter most. Everything else is in `references/` (index at the end): open a
reference when a step names it, not up front.

## Build an app in five steps

### 1. Pick a template

Every new app or page starts from the closest file in this skill's `templates/` folder: copy it, the files its first
comment names (from `assets/`) and its `brand/<name>.css` (from `templates/brand/`) into one folder, rename, replace
the content. They are complete, checker-clean pages; keep their structure and swap the words and data.
The app is in the language of the person's request: replace every English word and follow `references/languages.md`; ask
when the request is in one language and its people speak another.
They show their data in place: a list, table or pane your app loads or can empty goes in `.s4-states` (rule 7).

| Template | For | Layout |
|---|---|---|
| `dashboard.html` | analytics, finance, admin, status, trackers | shell + views; stats, chart pane, attention list, table view; in English, German and Arabic (its first comment says what an app in one language takes out) |
| `list-detail.html` | mail, CRM, tickets, orders, contacts, any CRUD | `.s4-split` list-detail, reply composer in place (`.s4-expand`), compose panel, FAB |
| `desktop-app.html` | anything that ships as a desktop app or lives in a desktop window all day (a desktop install, Electron, Tauri; a phone app people install starts from its own kind of template, plus `setup.md`, "An app people install") | `data-window`, title bar with menu bar, source-list rail with trees, document tabs, list-detail, inspector, status bar, settings view, all from `S4.commands` |
| `workspace.html` | a window that is a room of panes kept in view together and arranged by the person: control rooms, dispatch, monitoring, editors | `data-window`, menu bar, `.s4-workspace` (panes in rows and columns that fold into tabs, a console at the bottom, arrangements by name), status bar; no rail, on a phone one pane and tabs |
| `assistant.html` | a tool with an assistant beside its data (when one belongs and when not: `app-rules.md`, "An assistant in a tool") | supporting split: the records, `.s4-assistant` in a sticky pane; on a phone its own pane |
| `data-table.html` | registers, inventories, admin tables, anything with hundreds or thousands of records compared, filtered and changed in bulk | filter bar and saved views, a virtual `S4.table` with pinned and resizable columns, editing in place, bulk actions, a page per record |
| `settings.html` | any app's settings | reading width; theme controls, segmented lists, danger pane |
| `sign-in.html` | sign-in, sign-up, onboarding, one-task screens | no navigation, reading width, centered pane |
| `article.html` | help, release notes, legal, long reading inside an app (a site's post is `sites.md`, "A post") | reading width, breadcrumbs, `.s4-prose` |
| `chat.html` | messaging, support, comments between people (a list of conversations beside the thread: `patterns.md`, "Messages beside their conversations") | thread + glass composer |
| `tool.html` | calculators, converters, generators, editors | supporting-pane split: inputs + sticky result |
| `landing.html` | a product or app home page | site: split hero with the real product, logos, feature rows, bento, quote, numbers, FAQ, one accent band, footer |
| `pricing.html` | plans and prices | site: period switch, plans with one featured, comparison table, FAQ |
| `blog.html` | a blog, news or changelog index (each post: `sites.md`, "A post") | site: featured post, post list |
| `docs.html` | product documentation | site: sidebar, prose at reading width, On This Page, previous and next |
| `product.html` | a site for a tool or an app: home, features, pricing, sign in (`product-*.html`) | site with the scene pack: the app's own screen on the cover, a held picture, edge to edge screens |
| `restaurant.html` | a place with a brand look: home, menu, visit (`restaurant-*.html`) | site with the scene pack and a character; only when asked for a brand look |
| `site.html` | a studio, portfolio or personal site | site: hero, work, quotes, contact |
| `kanban.html` | tasks, pipelines, hiring, orders, anything that moves through stages | columns with `data-reorder-group`, add in place, a card page, charts view |
| `calendar.html` | schedules, bookings, shifts, content plans | month grid (a table of buttons) + day agenda in a resizable supporting split, event page |
| `editor.html` | notes, docs, wikis, posts, anything people write | reorderable document list, document page, formatting toolbar, outline pane, autosave |
| `gallery.html` | photos, files, products, designs, anything browsed as a grid | tile grid, filter chips, `data-selectable` with the bar in the top app bar, viewer page |
| `checkout.html` | checkout, booking, sign-up, applications, any task in a few steps | stepper + `.s4-form` steps (Switch between them), summary in a supporting split, done mark |
| `onboarding.html` | first-run welcome and setup | no shell; steps with dots, Skip, accent swatches, done mark |

Mixed apps combine them: a dashboard app whose Clients view is the list-detail screen, with the settings screen as its
last destination. Keep one shell (`.s4-app`) per page. A website (the rows marked "site") is not an app: read
`references/sites.md` first.

### 2. Set the seed and brand

Before first paint, in one call, with the app's accent and a few dials beyond it, chosen as one character (about three
of your own; a template's set counts as one choice: keep it whole or swap it, never add to it; `references/dials.md`, decision 0055):

```js
S4.theme.restore('my-app-theme', { seed: '#a33a12', corners: 'soft', display: 'serif' });
```

- **The accent:** a brand or named color wins (`'#2e7d32'`, or `mono`, `blue`, `indigo`, `violet`, `pink`, `red`,
  `orange`, `amber`, `green`, `teal`). With nothing to go on, ask, or use `mono` (the owner's own favorite). Leave
  `variant` out: `auto` keeps a muted or deep seed's own color.
- **A fixed brand color:** write its brand file once with `node <skill>/scripts/brand.mjs --seed '#4c7a2a' --out
  brand.css` and link it right after the stylesheet, so the brand paints on the first frame. A brand the person never
  changes saves only their light or dark: `S4.theme.restore(key, brand, { only: ['mode'] })` (every template with a
  fixed brand does). The two-argument form saves everything, for an app whose people pick their own accent.
- **The other dials** (surfaces, page, corners, display face, scale, headings, density, energy, a themed region) and
  their pairings: `references/dials.md`. Never pick `gray` yourself.
- **Record the version:** keep the template's `<meta name="orion" content="…">`, and once the files are in place run
  `node <skill>/scripts/upgrade.mjs <app-dir> --init`. It writes `orion.json`, which "update to latest Orion" reads later.

### 3. Build from components

- **Copy the files** from `assets/` next to the page: the one list is `references/setup.md`, "Which files to copy" (a
  template's first comment names the same files). A prototype or one-file page links `orion.css` and `orion.js`; a
  finished app links the lean core plus only its packs (`node <skill>/scripts/packs.mjs page.html` prints the tags); a
  site links the site bundle; an app on its own framework starts with `orion.tokens.min.css`. A single self-contained
  file: `node <skill>/scripts/inline.mjs page.html`. Fonts, icon files, the page's shell, and an app people install
  (manifest, service worker, icons): `references/setup.md`.
- **Markup** for any component is in `references/components.md`: search it for the class you need (`s4-table`,
  `data-select`), don't read it all. Screen layouts (dashboard, list and detail, settings, forms, states, theme controls,
  saving data, the recipes for pieces an app makes) are in `references/patterns.md`.
- **Choosing between components** (list or table, tabs or a button group, a dialog or a panel, how states, forms, undo,
  selection and motion work): `references/app-rules.md`.
- Markup works without app code: `orion.js` wires every component on `DOMContentLoaded` and anything added later. An
  app script at the end of `<body>` runs before that: read a component's value (`S4.tagInput.values`,
  `S4.buttonGroup.value`) inside `S4.ready.then(...)` (`references/setup.md`).

### 4. Run the page checker

```sh
node <skill>/scripts/check.mjs page.html
```

It loads the page as a 390px dark phone and a 1280px light desktop (every view), and fails what breaks a rule it can
see: contrast as rendered (glass too), sideways scroll, unknown icons and classes, hex colors, raw durations, shadows,
invented tokens, dialogs that don't ask, words split mid-motion. It warns on a second filled action. With no browser it
still runs the checks that need none, names what it skipped and exits 3 (`--static`: only those). What each message
means and what it cannot see: `references/checker.md`.

### 5. Fix what it reports

Fix every error, run it again, then look at the two screenshots it saves. Check by eye what it cannot: one filled button
per area, Title Case labels, status words, the nav bar on a phone and the rail on a desktop, and both themes. End each
app round with a short **Orion report**: pieces used, custom pieces made (and why Orion had none), deviations from a
rule, issues logged.

## The ten rules that matter most

These are the rules app sessions break most, or the ones the checker can't catch. Each names its decisions; the full rule
is in `references/app-rules.md` unless another file is named.

1. **The app is the app** (0053). Design from what the app does, then draw it in Orion. Restyling an app keeps every
   screen, their order and its own elements (its calendar, its road, its hero); never drop one or swap it for the
   nearest stock component. Where Orion lacks an element, make it in the app's stylesheet from Orion's rules.
2. **Orion for everything it has; your own pieces from its rules** (0104, 0107). A choice is `.s4-chip`, an action
   `.s4-button`, a text style `.s4-<role>`; never your own button with its own hover and focus. Never hand-roll what
   Orion owns: selection (`S4.util.multiselect`), the clipboard (`S4.util.copy`, the copy pack), tables past about 50
   rows (`S4.table`), desktop actions (`S4.commands`). Signature pieces go in the app's own stylesheet with an app
   prefix (`.mp-cup`, `--mp-gap`); never invent a `--s4-` token or reach for a missing one with a fallback.
   Recipes: `references/patterns.md`.
3. **Roles and tokens, never values.** Colors are roles (`surface`, `on-surface`, `on-surface-variant`, `primary`…),
   never hex, rgb or alpha gray. Motion is one of eight patterns through `--s4-motion-*` and `S4.transition.*`, never a
   raw duration, easing or `transition: all`. No shadows of any kind, no `!important`, no bare element selectors, never
   an edit to `orion.css`. The checker fails these; they are still the most common failures.
4. **One accent job per screen** (0070, 0082, 0085). At rest: one filled action (the next act on the work in front of
   the person) and one accent selection (the navigation's). Actions beside the main one are `data-color="neutral"`;
   button groups select neutral; no pressed "All" chip. One FAB at most. The checker only warns.
5. **In place first; a dialog only asks** (0047, 0050, 0064, 0090). Use the first rung that fits: in place, expand,
   menu, pane, floating panel, dialog. A dialog asks a question the app cannot go on without, with two or three named
   answers (Cancel and the answer, never "OK"), never a form; it hangs from the button that asked. Reading or working on one
   item is a page (`.s4-subpage`), never a dialog.
6. **Glass only on what floats; everything filled and round** (0004, 0023, 0052, 0088, 0101). Menus, tooltips,
   snackbars, FABs, panels, dialogs and docked bars over scrolled content are glass (the components already are);
   cards, lists, panes, fields and tables are solid. Nothing is outlined; nested corners are concentric; no novelty
   shapes. `references/glass.md` before adding any glass.
7. **Every collection in an app has its states; forms never nag** (0051). Every list, table and pane an app loads or can empty sits
   in `.s4-states` with loading, empty, error and offline parts, never a blank box or a lone spinner (fixed content needs
   none; the site bundle has no states: a site hides and shows a `.s4-empty` itself, as `blog.html` does). Errors appear on leaving a field;
   settings save as they change; reversible actions just happen and offer Undo in a snackbar. Confirm only what can't
   be undone.
8. **Words** (0065). Title Case for labels (buttons, tabs, headings, column headers, menu items, chips, nav labels);
   sentence case for sentences (helper text, snackbars, dialog questions, empty states). Title Case is for English: other
   languages use their own case (0150). Name actions by what happens
   ("Pay Bill") and keep the word through the flow ("Bill archived"). A status is a tinted pill with a word, never
   color alone and never a filled pill.
9. **Sections you can see; one page for phone and desktop** (0106, 0109). Group rows in a `.s4-pane` (headed `h2.s4-pane-title`)
   or a `.s4-card`; a group inside a pane is headed `h3.s4-group-title`; lists segmented or with dividers. A phone has all the information; a wide box adds,
   never removes: use the canonical layouts (`.s4-split`, `.s4-grid`, `th[data-priority]`) and container queries,
   never a window media query. Check at 390 and 1280. `references/setup.md`.
10. **Character comes from the dials, never from restyling** (0055, 0067). A dial takes only its listed values (a
    wrong one writes nothing); a few beyond the accent, as one character (a template's set counts as one); `gray` only when the person asks; no font loaded from
    another origin (self-host a heading face). Never restyle a component to make it smaller, quieter or brighter: a
    dial, density or a region's theme does it. `references/dials.md`.

## Upgrading an app

When the user says **"update to latest Orion"** (or "upgrade Orion", "move this app to Orion 2"), follow
`references/upgrading.md`. In short (decision 0075):

1. **Get the latest Orion first**, even if this skill is older: the attached repo `4RK0S4H4/Orion` (pull it), else download
   `https://github.com/4RK0S4H4/Orion/raw/main/skill/dist/orion.skill` and unzip it; use that folder as `<source>`.
2. Read the app's `orion.json` (and its last `orion-upgrade.md`).
3. Dry run: `node <source>/scripts/upgrade.mjs <app-dir> --source <source>`; read the plan.
4. Apply with `--write`: vendored files replaced, URLs pinned to `releases/<version>/` (never a moving address), renames
   applied by context, packs linked, brand file regenerated, stamps and `orion.json` updated, `orion-upgrade.md` written.
5. Work through every judgment item in the report (each names its decision); try removing workarounds whose issue it
   says is fixed.
6. Run the page checker on every page and look at the screens at 390 and 1280, light and dark; commit
   ("Update to Orion x.y.z"); log any Orion defect as below.

A **major** version changes how things should look: after the script, redraw each screen in the new rules and keep every
screen and element the app has (decision 0053); never swap one for the nearest stock component.

## Found a problem in Orion?

If a component, token, rule or the checker is broken, missing something the app needs, or surprising: do not patch
Orion's files from the app and do not work around it silently. Log it. Where the repo `4RK0S4H4/Orion` is attached,
follow "If you are a session building another app with Orion" in its `CLAUDE.md`: a GitHub issue with the `from-app`
form (app name, component or page, what happened, what was expected, steps, screenshot, browser/device/shell, Orion
version from `CHANGELOG.md`), else an entry in the repo's [`docs/issues/inbox.md`](https://github.com/4RK0S4H4/Orion/blob/main/docs/issues/inbox.md) on a branch `issues/<app>-<date>` (never push
`main`). With only this skill, tell the owner in chat in that same shape. One problem per report. The app's workaround
goes in its own stylesheet with a comment naming the issue. A missing element Orion's rules can make is not a defect:
build it in the app's stylesheet (decision 0053).

## Reference files

Open one when a step or a rule names it. One line per file; `components.md` is long, so search it.

| File | What it holds | Open it when |
|---|---|---|
| `templates/*.html` | complete starter pages, one per kind of app or site | starting any new app or page (step 1) |
| `references/setup.md` | the files and bundles (lean packs, site, tokens only, single file, brand file, fonts, icon files), the page shape, the shell, phone and desktop from one page | copying Orion in, linking files, writing the shell or laying out for both sizes |
| `references/dials.md` | every brand dial and its values, pairings, energy, themes on a region, app defaults | giving an app its character (step 2) |
| `references/components.md` | markup, attributes, events and do/don't for all 93 components | writing markup for any component (search for the class) |
| `references/patterns.md` | screens (dashboard, list and detail, settings, forms, states, theme controls, saving data) and recipes for pieces an app makes | laying out a screen or drawing an app's own piece |
| `references/app-rules.md` | the full decision rules (color, actions, data, desktop, places, behaviours, placement, motion, glass, words), common mistakes, a worked example | choosing between components or deciding how a behaviour works |
| `references/sites.md` | websites: order, type, accent, pictures, files | building a marketing page, product home, portfolio, pricing, blog or docs |
| `references/characters.md` | making a brand's own look and proving it | a person asked for a brand look and none of the four characters fits |
| `references/checker.md` | what the page checker fails and warns on, its options, what it cannot see | running the checker or reading its report (steps 4 and 5) |
| `references/frameworks.md` | React, Vue, Svelte, server rendering, htmx and Turbo; modules, types, a strict Content-Security-Policy; every event with its detail | building in a framework or TypeScript, importing Orion, listening to an event |
| `references/upgrading.md` | `orion.json`, the upgrade script, migrations, releases | updating an app to a newer Orion |
| `references/tokens.md` | every token name and value (roles, type, shape, spacing, sizes, z-index, springs, glass) | you need a token name |
| `references/icons.md` | every icon name, the common ones, the credit line | picking an icon |
| `references/glass.md` | where glass goes, its numbers, its edge and its fallbacks | anything about glass, transparency, blur or overlays |
| `references/motion.md` | the eight patterns, their tokens and script calls, energy | choosing or writing an animation or transition |
| `references/color.md` | how seeds become roles, roles to reach for, color on a region | choosing an accent or a role |
| `references/typography.md` | Inter, the type roles, faces, the fluid site scale | setting type or bringing a face |
| `references/shape.md` | corners and the shape scale | choosing a corner |
| `references/spacing.md` | spacing, sizes, layout widths, site rhythm | spacing a layout |
| `references/elevation.md` | why nothing has a shadow and how surfaces step | raising a surface |
| `references/accessibility.md` | what Orion guarantees and what the app must still do | checking an app's accessibility |
| `references/languages.md` | an app in another language or in several: which language to pick, `lang` and `dir`, the language files, `S4.words`, plural forms, right to left, long words | the request is not in English, names another language or country, or asks for a language switch |
| `references/writing.md` | the words: Title Case labels, empty states, errors, loading, success snackbars, a question's named answers | writing any words on screen |
