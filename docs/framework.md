# Orion as a framework

How Orion is put together, what an app may rely on, and how to grow it without forking it. Read this before building a
new kind of app or changing the system.

## Layers

Everything flows one way. A change at one layer is picked up by every layer after it on the next `npm run build`.

| Layer | Where | What it owns |
|---|---|---|
| 1. Tokens | `tokens/src/*.tokens.json` | Every value: color roles (from one seed), type, shape, spacing, sizes, layout widths, breakpoints, z-index, springs, glass. |
| 2. Base | `components/base/` | Reset, focus ring, state layers, utilities (`.s4-stack`, `.s4-row`, `.s4-grid`, `.s4-num`, type classes), density. |
| 3. Components | `components/<name>/` | 93 components, each with CSS, optional JS, a README and a reference page. |
| 4. Layout | `components/app/`, `components/layout/`, `components/desktop/`, `components/site/` | The app shell (window classes, nav bar / rail, sticky bars), page widths, canonical two-pane layouts, desktop windows (title bar and its variants, pane scrolling, shortcuts, context menus, the inspector, window states; with the menu bar, status bar, document tabs, tree and the command registry beside it, issue 60); for websites, the site shell and sections (a page that scrolls as a document, no app shell; sites load the lighter site bundle, `orion.site.min.css` and `orion.site.min.js` with `inter-site.woff2`, decision 0066). |
| 5. Glass and motion | `components/glass/`, `components/motion/` | The glass layer on chrome and overlays; the eight named motion patterns: pattern tokens in CSS and `S4.transition.*` in script (decisions 0046, 0091; `npm run check:motion`): `S4.transition.reveal`, `S4.transition.emerge`, `S4.transition.sharedAxis`, `S4.transition.enter`, `S4.transition.move`, `S4.transition.fade`; the old names `follow`, `pop`, `rise` and `tip` are gone in 2.1.0 (`migrations/2.1.0.json` renames them to `emerge`). |
| 6. Templates | `templates/` | 24 complete starters, each its own product: 17 app templates, one per kind of app, and 7 site templates (landing, pricing, blog, docs, a studio site; a tool's site of four pages and a restaurant's of three, with the scene pack). |
| 7. Skill | `skill/orion/` | Decision rules for Claude, generated references, the bundled assets and templates, the page checker. |

CSS cascade layers mirror this: `s4.tokens, s4.base, s4.components, s4.glass, s4.motion, s4.utilities`. An app's own
unlayered CSS always wins, so apps never need `!important` or edits to `orion.css`.

## Three places, one system (decision 0043)

| Place | What changes | How |
|---|---|---|
| Phone and tablet | Nav bar at the bottom, one pane at a time, touch sizes, floating panels full width | Nothing: the default |
| Desktop browser window | Side navigation (rows, expands from 1200), two panes, hover and focus states | Nothing; `data-density="auto"` for pointer sizes |
| Desktop app (installed web app, Electron, Tauri) | The window never scrolls as a page; title bar (with the menu bar or document tabs), the rail as a resizable source list, an inspector, a status bar; shortcuts, right-click menus and the palette from one list of commands; compact sizes; settings as a view, never a dialog | `data-window` on `.s4-app`, `data-density="auto"` on `<html>`, `.s4-titlebar`, `S4.commands`; start from `desktop-app.html`; a shell from `examples/` |

**A desktop window's anatomy** (issue 60, `components/desktop/README.md`): title bar (`.s4-titlebar`, variants `tabs`
and `unified`), menu bar (`.s4-menubar`, hidden on a Mac shell that draws the native menu), sidebar (the expanded
`.s4-nav-rail` with folding sections, a `.s4-tree`, account and Settings, `data-resizable`), document tabs
(`.s4-doc-tabs`), content (a resizable `.s4-split`), inspector (`.s4-inspector`), status bar (`.s4-statusbar`), palette.
Every action is a command (`S4.commands.add`) and every menu is a named list of commands (`S4.commands.menu`), so the
menu bar, right-click menus, shortcuts, buttons (`data-cmd`), the palette and a shell's native menu
(`S4.commands.native`) never disagree. Each part steps out on a phone, where the same page is the touch app.

**One page, phone and desktop (decision 0109).** The shell follows the window; every piece inside follows its **box**
(panes, split panes, cards, panels, forms and tables are size containers). The same markup is a phone layout in a narrow
side pane and a desktop layout in a wide main area. A phone has all the information; a wide box adds, never removes
(`data-wide-only`, `data-adapt`: the `fit` pack). An app's own pieces use unnamed `@container` queries; only the shell's
rules name `s4-app`.

**One page, any language (decision 0150).** The nearest `lang` decides Orion's own words, dates, figures, sorting and plural forms, and `dir` the side things stand on, for the page or for a part of it, and again
when they change on a live page. English is built in; another language is one file beside the words pack, loaded by the page that is in it. The app's own words are the app's: it may keep them in the same tables.

Size follows the **pointer** (density), layout follows the **width** (window classes for the shell, boxes for the pieces). They are separate on purpose: a
touch laptop keeps touch sizes in a wide layout, a narrow desktop window keeps pointer sizes in a phone layout.

## Choosing a starting point

| The app is mostly… | Start from | Then add |
|---|---|---|
| Numbers and trends | `dashboard.html` | a list-detail view for the records behind the numbers |
| Records people pick and act on | `list-detail.html` | a dashboard view if people ask "how are we doing" |
| Hundreds or thousands of records compared, filtered and changed in bulk | `data-table.html` | a page per record (`S4.pages`), saved views for the questions people ask every week |
| One calculation or transformation | `tool.html` | nothing; keep it one screen |
| Reading | `article.html` | a list of articles (list-detail) for a help center |
| Talking | `chat.html` | a list-detail of conversations on wide screens |
| Asking about data the tool holds, and having it do things with it | `assistant.html` | the same assistant in a small side sheet where it is rarely used |
| A front door | `landing.html`, `sign-in.html` | `pricing.html`, `blog.html`, `docs.html` from the website kit |
| A website (marketing, studio, portfolio, docs) | `landing.html` or `site.html` | sections from `components/site/`; posts open `article.html` |
| Settings for any of the above | `settings.html` | — |
| A desktop app | `desktop-app.html` | the views of whichever template fits its content |
| A room of panes kept in view all day (control, dispatch, monitoring, an editor) | `workspace.html` | a rail only if the app has other views |

**An existing app with its own framework** (React, Vue, Svelte: the framework owns the DOM and no orion.js loads) moves
to Orion in steps, and each step is first class:

1. `orion.tokens.min.css` (tokens and their modes, the dials, the base layer; about 16 KB gzip, GitHub #6), the brand file
   if it has one, and `orion.input.min.js` (a few hundred bytes: `data-s4-input` and `data-s4-focus` from the last key or
   pointer, so fields ring after keyboard use only, GitHub #12). The app maps its own colors, type and corners to Orion's
   roles and draws its own elements from Orion's rules (decision 0053). The base layer leaves the app's markup alone:
   an inline `<svg>` stays inline, words wrap as the browser wraps them outside Orion's own components, and tabular
   figures are only on `.s4-num`, number fields, `output` and `time` (GitHub #5, #11).
2. `orion.core.min.css` (it includes everything in step 1, so drop `orion.tokens.min.css` then) and the packs it uses, as
   it starts using Orion's components. Without orion.js a component's look is complete and its behaviour is the app's.
3. Check it with the page checker on the built page, a single-file build included: Orion's own layers are recognised and
   only the app's CSS is linted (GitHub #4); `--chromium=<path>` or `S4_CHROMIUM` points it at any installed Chromium.

Screen by screen: plain views for siblings (bar/rail destinations), `.s4-split` for pick-one-then-act, the supporting
layout for one main thing with context. Page width by content: `reading` for text, forms and settings; default for
dashboards; `wide` for tables and editors.

## Public API (what apps may rely on)

These are stable within a major version. Anything not listed (internal `--_` properties, undocumented classes, the
inside of `orion.js`) can change at any time. Most `--_` names are shortened in the `.min.css` files since 3.0, so one an app
sets by its long name does nothing there; the upgrade points at each place (`3.0.0-private-names`).

- **Classes** prefixed `s4-` that are documented in a component README.
- **Attributes** documented in READMEs: `data-variant`, `data-size`, `data-color`, `data-tone`, `data-width`,
  `data-layout`, `data-open`, `data-sticky`, `data-expand`, `data-menu`, `data-dialog`, `data-sheet`, `data-close`,
  `data-split-open`, `data-split-back`, `data-theme-mode`, `data-theme-contrast`, `data-theme-seed`, `data-glass`, `data-corners`, `data-gray`, `data-page`, `data-type-display`, `data-type-text`, `data-energy`, `data-accent`,
  `data-accent-variant`, `data-surfaces`, `data-buttons`, `data-cards`, `data-lists`, `data-rail`, `data-scrollbar`, `data-density="roomy"`,
  `data-density`, `data-window`, `data-shortcut`, `data-context-menu`, `data-cmd`, `data-menus`, `data-item-menu`, `data-lazy`,
  `data-modified`, `data-resizable` (splits and the rail), `data-resize-key`, `data-native-menu`, `data-shell`, `data-platform`,
  `data-window-blurred`, `data-window-state`, `data-autofocus`, `data-placement`, `data-range-end`, `data-wide-only`, `data-adapt`,
  `data-image-pick`, …
- **ARIA state** as the styling hook: `aria-pressed`, `aria-selected`, `aria-current`, `aria-expanded`, `aria-checked`.
- **Tokens**: every `--md-sys-*` and `--s4-*` custom property in `tokens/tokens.css` (not `--_*`). `--md-sys-*` is a historical token namespace: Orion's own roles and scales keep those names so apps never break; renaming it would be a breaking change under decision 0075.
- **Public knobs**: `--s4-content-max`, `--s4-gap`, `--s4-min`, `--s4-split-list`, `--s4-split-support`, `--s4-stat-min`,
  `--s4-pane-padding`, `--s4-workspace-pad`, `--s4-app-inset-bottom` (read only), `--s4-scrollbar-clear` (how far a scrollbar's track stays from a rounded scroller's ends, decision 0134), `--s4-nav-rail-expanded-width`, `--s4-inspector-width`, `--s4-tree-guides`,
  `--s4-series-2` … `--s4-series-6` (a chart's series colors in the charts pack; the color kit writes them for a seed, decision 0118),
  `--s4-series-quiet-2` … `--s4-series-quiet-6` (the charts pack's palette with no seed, generated tokens; read them, set `--s4-series-N` to change a chart's colors).
- **JavaScript**: `S4.theme(…)`, `S4.theme(options, element)` (a scoped theme), `S4.theme.restore(key, defaults)`, `S4.theme.audit()`, `S4.theme.dials/keys`, `S4.theme.fromImage(source, opts)` (imagecolor pack, decision 0108), `S4.transition.energy(el)`, `S4.snackbar(…)`, `S4.app.go(app, view)`,
  `S4.split.open(split, on)`, `S4.transition.*`, `S4.motion.animate/spring/reduced`, `S4.icon.add/use/names/set`,
  `S4.init(scope)`, `S4.destroy(el)`, `S4.start()` (with `<html data-s4-start="manual">`, or after importing a module), `S4.register(name, selector, init)` (and the older `S4.register(name, init(scope))`), `S4.ready` (a promise: every component is set up, decision 0133), `S4.util.css/emit/copy/release/land/onLayoutChange/measure/live/once/follow/own/inkCopies/say/multiselect/esc`, `S4.desktop.platform/format/matches/inspector/regions`,
  `S4.commands.add/remove/run/get/list/enabled/checked/menu/refresh/native/accelerator`, `S4.menubar.render/focus`,
  `S4.docTabs.add/select/close/reopen/move/modified/tabs/current`, `S4.tree.render/load/select/open/rename/selected/cut/paste/reveal/focus`,
  `S4.menu.open/close` (with submenus: `data-submenu`), `S4.palette.*`, `S4.undo`, `S4.undo.add/redo/clear/holds/on/can/canRedo`, `S4.cells.parse` (decision 0146), `S4.workspace(el, options)`, `S4.workspace.menu` (decision 0147), `S4.assistant(el, options)`, `S4.assistant.words/format` (decision 0149), `S4.words([element,] [language,] map)` (the words pack; decision 0150), `S4.util.words/locale/intl/rtl/digits/number/weekStart` (words, dates and figures in the language of an element; decision 0150), `S4.desktop.enter`.
  A table's own methods, options and events are in one list, [`components/table/README.md`](../components/table/README.md#every-method-option-and-event), held against the code.
- **Events** (bubbling `CustomEvent`s; each one's detail is in the table of [`docs/foundations/frameworks.md`](foundations/frameworks.md), and every control's value is `s4-change`'s `detail.value`, decision 0151): `s4-change`, `s4-select`, `s4-toggle`, `s4-open`, `s4-close`, `s4-theme`, `s4-context`, `s4-window`, `s4-command`, `s4-commands`, `s4-reorder`, `s4-resize`, `s4-rename`, `s4-move`, `s4-copy` (the code block's Copy and the copy pack, decision 0099), `s4-undo` (`type`: `add`, `undo`, `redo`, `clear`; decision 0146), `s4-arrange` (a workspace changed; decision 0147), `s4-ask`, `s4-answer`, `s4-decide`, `s4-source` (an assistant; decision 0149).
- **The English of Orion's own words** as the keys of `S4.words` (decision 0150): `components/words/en.json`. A key that changes leaves the app's word for it unused and the English showing, so a changed
  key is listed in the CHANGELOG. The shipped languages are files of their own, `orion.words.<lang>.min.js`.
- **Modules** (decision 0151): the names in `package.json`'s `exports` (`orion`, `orion/auto`, `orion/core`, `orion/packs/*`, `orion/words/*`, `orion/icons/*`, `orion/css`,
  `orion/css/*`), the files `orion*.mjs` and `icons-*.mjs`, and the types in `orion.d.ts`. `orion.page.mjs` is what they share, not an import of its own. The package is private and published nowhere.
- **Icon names** in `components/icons/names.json`.
- **The version** (decision 0075): `S4.version`, the bundle banners and the app's `<meta name="orion" content="…">` stamp,
  all from `package.json`; the shipped file names and pack names. `components/api.json` is this list as built
  (`scripts/api.mjs`).

## Versioning

Semantic versioning on the public API above, recorded in `CHANGELOG.md`:

- **Patch:** fixes that don't change markup or tokens.
- **Minor:** new components, attributes, tokens, icons, templates; visual refinements decided by the owner. A minor may
  also remove or move a public name **when `upgrade.mjs` migrates apps over automatically**: a rename, a name that moves
  to a pack (the pack is linked), or a removed token whose old value the upgrade writes in its place. Its migration entry
  is mechanical, and `npm run test:upgrade` proves it on an app written against the version before (owner, 2026-12-23,
  decision 0136).
- **Major:** a removal or rename that `upgrade.mjs` cannot migrate (the app has to be changed by hand), or a rule that
  changes how existing apps should look. Such a name is deprecated first: it keeps working as an alias for at least one
  minor version, listed under "Deprecated" and in that version's migration file, and goes only in the next major.

The skill ships the matching `orion.css`/`orion.js`, so a page built by the skill always matches the rules it was built
with.

**Migrations and releases (decision 0075).** One version, in `package.json`: the build writes it into `S4.version`, every
banner and every template's `<meta name="orion">`, and `core.js` warns (the page checker fails) when a page's stamp and its
files disagree. The policy:

- An old name keeps working as an **alias for at least one minor version** before it is removed, and is listed in that
  version's migration as a rename with `"alias": true`, so `upgrade.mjs` moves apps off it at once. A removal that
  `upgrade.mjs` migrates by itself may ship in a minor; one it cannot migrate waits for a major (decision 0136, above).
- **Every removal or rename of a public name needs a migration entry** in `migrations/<version>.json` (renames, removals,
  and judgment items for rules and behaviour that changed, each with its decision; `fixed` lists the issues fixed). A judgment item's `find` says where to look: `classes`, `attrs`, `text`
  (patterns read a line at a time) and `after` (a `call` and the `read` that must not follow it, over lines; decision 0144).
  `npm run check` (`scripts/check-api.mjs`) compares the public API with the last release's snapshot and fails a name
  that is gone without an entry, a rename to a name that does not exist, and any change to a released file.
- **Releases** are cut by `node scripts/release.mjs` once the CHANGELOG entry is dated: `releases/<version>/` holds the
  shipped files (minified bundles, packs, icons, fonts, `packs.json`) and `api.json`, recorded with their SHA-1 in
  `releases/index.json`. They are immutable and kept forever, so `https://4rk0s4h4.github.io/Orion/releases/<version>/<file>`
  never breaks. No git tags are needed.
- Apps upgrade with `skill/orion/scripts/upgrade.mjs` (dry run by default); the steps are in `docs/upgrading.md`, which
  the skill carries as `references/upgrading.md`.

**Bundles (decisions 0066 and 0069).** Three ways to load Orion, all built from the same folders and held by budgets in
`scripts/build.mjs`: the full bundle (`orion.css`/`orion.js`, the readable source with comments, or `orion.min.css`/`orion.min.js`, the same code without comments and spare whitespace, which pages shown to people load: the Showcase, with its own copies `demo/orion.min.*`, and the brand trial, round 115), the
site bundle (`orion.site.min.*`, one document with no app shell) and the lean app bundle: `orion.core.min.*` plus packs
(`data`, `commands`, `desktop`, `direct`, `inputs`, `sitekit`, `copy`, `fit`, `imagecolor`, `charts`, `spark`, `code`, `extras`) listed in `components/README.md`. A pack never depends on
another except through core, apart from `desktop` calling `commands` (declared in `PACK_NEEDS`); the selection bar's stylesheet is in both `data` and `direct` (`PACK_SHARED`, decision 0140), since either may show one; every cross-pack call in
a script is guarded, so a missing pack loses a feature and never throws. `components/packs.json` (generated) says which
classes, attributes and `S4.` names belong to which pack; `scripts/packs.mjs` and the page checker read pages with it. Re-package the skill (`skill/dist/orion.skill`) on every release.

## Extending without forking

1. **App-level:** the app's own CSS, unlayered, using tokens only. Layout grids, a chart, a custom panel (`.s4-glass`
   opt-in for something that floats). Never restyle components by class from the app.
2. **Override by token:** set a token on `:root` or on a container (`--s4-content-max: none`). Color only through
   `S4.theme({ seed, variant, contrast })`.
   The look beyond color only through the brand dials (decision 0055): `S4.theme({ gray, page, corners, display, text, energy, scale, headings, density })`.
   Every key is in `S4.theme.keys` (with the attribute it writes) and every value in `S4.theme.dials`; anything else (a value off a list,
   a seed that is not `#rrggbb` or an accent name, an unknown key) warns in the console and writes nothing (decisions 0067, 0076; issue 108).
   Every dial and the light or dark mode also work on any container (`data-theme="dark"` on a sidebar, `data-accent` on a band,
   or `S4.theme({ … }, element)`); the nearest one wins. App defaults (`data-buttons`, `data-cards`, `data-lists`, `data-rail`)
   pick which existing variant is unmarked. See `components/base/themes.html`.
3. **Propose to the system:** when two apps need the same thing, it becomes a component: a folder in `components/`
   following `components/CONVENTIONS.md`, a README, a reference page, an entry in `components/index.css` and in the
   README groups in `scripts/build.mjs`, and a numbered decision record. New icons: `scripts/add-icons.mjs` adds a name
   to all three icon sets at once.

## Quality gates

| Gate | Command | Guards |
|---|---|---|
| Tokens | `npm run check:tokens` | Token validity; 78 text/background pairs (roles, status colors, the badge) at WCAG AA in light, dark and both high-contrast modes. |
| Icons | `npm run check:icons` | Every semantic name resolves in every set. |
| Glass | `npm run check:glass` | Text on glass stays AA over pure black and white backdrops across 97 color schemes; text on the tints of items on glass; FAB icons 3:1. |
| Bundle | `npm run check:bundle` | Every generated file (bundle, skill assets, references, templates, cache stamps) is fresh. |
| API | `npm run check:api` | No public name disappears without a migration entry; renames point at real names; released files never change (decision 0075). `npm run test:upgrade` proves it and the upgrade script on fixture apps. |
| Sites with a scene | `npm run test:scene`, `npm run check:characters` | Covers, the held picture, the bar, paper, no script and less motion in three engines; every color pair of a character (decision 0148). |
| Frameworks | `npm run test:frameworks`, `npm run test:modules` | A strict security policy, one event for each control, modules and types, the React example, htmx and Turbo, in three engines (decision 0151). |
| Pages | `node skill/orion/scripts/check.mjs page.html` | Console errors, unknown icons, overflow, rendered contrast (also on glass), app-CSS rule lint; 390 dark + 1280 light. |

CI runs the first four on every push. Run the page checker on every template, the showcase and any new page.

## Browser support

Current Safari (iOS and macOS), Chrome, Edge and Firefox. The system leans on container queries, `:has()`, cascade
layers, `color-mix()`, `light-dark()` and `@scope` (scoped gray, page tone and accents), `<dialog>` and `backdrop-filter`; without blur support glass turns solid. Safari on iPhone is the
owner's main device: anything visual is checked there before it's called done.
