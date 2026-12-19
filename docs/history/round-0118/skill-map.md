# Round 118: where every rule of the old SKILL.md lives now (issue #25)

The old `skill/orion/SKILL.md` was 499 lines (commit b96218c). The new one is about 210: a five-step path, the ten rules
that matter most, a short "Upgrading an app", "Found a problem in Orion?" and an index of the reference files. Nothing
was dropped: every rule below was moved word for word (headings and links to sibling files adjusted), or kept in
SKILL.md, or already stood in a generated reference that now carries it. Line numbers are the old file's.

New hand-written references (each says so on its first line): `setup.md`, `dials.md`, `app-rules.md`, `sites.md`,
`checker.md`. One generated reference changed at its source: `icons.md` (`scripts/build.mjs`).

"SKILL" means the new SKILL.md; a file name alone means `skill/orion/references/<file>`.

## Frontmatter and intro

| Old (lines) | Rule | Now |
|---|---|---|
| 1-4 | name, description, triggers (Orion, "my design system", upgrade, S4 Orion / S4 Material, "update to latest Orion"; not S4 Glass or S4 Flat) | SKILL frontmatter, unchanged byte for byte |
| 6-17 | what Orion is: Inter, Solar icons and the Phosphor alternatives, Title Case, any accent on a neutral base, glass on what floats, simple sturdy motion | SKILL intro, unchanged |
| 19-20 | when a question isn't answered, do what the components do; never invent components, colors or radii | SKILL intro, unchanged |

## Get the files (22-52)

| Old | Rule | Now |
|---|---|---|
| 24-27 | the five assets; copy them next to the page | `setup.md` Get the files; summary in SKILL step 3 |
| 28-41 | lean app: core plus packs, `packs.mjs`, sizes; `icons-app.js` vs `icons.js`; editor toolbar icons load from `icons-solar.js`; `inter-app.woff2`; full bundle for prototypes, `.min` for pages people load | `setup.md` Get the files; summary in SKILL step 3 |
| 42-44 | an app that brings its own elements: `orion.tokens.min.css` + `orion.input.min.js` | `setup.md` Get the files; summary in SKILL step 3 |
| 45-46 | one self-contained file: `inline.mjs` | `setup.md` Get the files; SKILL step 3 |
| 47-50 | a fixed brand color: `brand.mjs` brand file (0063) | `setup.md` Get the files; SKILL step 2 |
| 51-52 | never edit `orion.css` for one app; override with tokens and attributes | `setup.md` Get the files; SKILL rule 3 ("never an edit to orion.css") |

## Start from a template (54-88)

| Old | Rule | Now |
|---|---|---|
| 56-57 | every new app starts from the closest template; keep its structure | SKILL step 1 |
| 59-80 | the template table | SKILL step 1, unchanged |
| 82-85 | every app records its version: `<meta name="orion">`, `upgrade.mjs --init`, `orion.json` | `setup.md` Start from a template; SKILL step 2 |
| 87-88 | mixed apps; one shell per page; the shell writes its own skip link and F6 regions (0084) | `setup.md` Start from a template; mixed apps and one shell also in SKILL step 1 |

## Websites (90-114)

| Old | Rule | Now |
|---|---|---|
| 92-94 | a site is not an app (0057): its templates, `body.s4-site`, no shell | `sites.md`; SKILL step 1 points there |
| 96-97 | order for a product home | `sites.md` |
| 98-99 | site type: one h1, `.s4-site-title`, fluid; start-aligned | `sites.md` |
| 100-101 | one accent a page; toned bands inset; bento spans | `sites.md` |
| 102-103 | one accent job per screen on a site (0070, 0082, 0085); header action does not count; header never opens with an item selected | `sites.md` (line 103 was a broken fragment; repaired as "A second navigation (a docs sidebar) is quieter") |
| 104-106 | pictures: no fetches, no gray boxes, real components in a frame | `sites.md` |
| 107 | glass only on the site header and the phone menu panel | `sites.md` |
| 108-114 | site files (0066), site bundle contents, when to load the full bundle, non-Latin text, meta, roomy density | `sites.md` |

## Using Orion in an app (116-127, decisions 0104, 0107)

| Old | Rule | Now |
|---|---|---|
| 118 | apps tailor, Orion supplies | `app-rules.md` Using Orion in an app; SKILL rule 2 |
| 120 | use Orion for anything it has (chips, buttons, type classes) | `app-rules.md`; SKILL rule 2 |
| 121 | signature pieces with an app prefix; never invent `--s4-`/`--md-sys-` tokens or fall back to a missing one | `app-rules.md`; SKILL rule 2 |
| 122 | sections you can see (0106) | `app-rules.md`; SKILL rule 9 |
| 123 | pieces Orion has for apps: `.s4-section-head`, `.s4-month[data-week]`, `data-fallback` | `app-rules.md` |
| 124 | pieces the app picks the look of: recipes in `patterns.md` | `app-rules.md`; SKILL rule 2 points to `patterns.md` |
| 125 | a heading face of its own (`custom`) | `app-rules.md`; SKILL rule 10 (self-host) |
| 126 | log what is broken or missing; promote on a second app | `app-rules.md`; SKILL "Found a problem in Orion?" |
| 127 | end each app round with an Orion report | `app-rules.md`; SKILL step 5 |

## Make it this app's own: brand dials (129-177)

| Old | Rule | Now |
|---|---|---|
| 131-136 | dials in one call before first paint, never by restyling (0055) | `dials.md` The dials; SKILL step 2 and rule 10 |
| 138-150 | the dial table (seed, variant, surfaces, gray, page, corners, display, displayWeight, text, scale, headings, density) | `dials.md` |
| 152 | a value not in the table is a mistake (0067); unknown keys and bad seeds warn; `S4.theme.keys`; roomy only on sites; `save` | `dials.md`; SKILL rule 10 |
| 154-157 | at most three dials; pairings; never `gray` yourself; danger zone pane | `dials.md`; SKILL step 2 and rule 10 |
| 157-159 | what an app can never change; elements only this app has (0053); custom corner 10px or more | `dials.md` |
| 161 | no novelty shapes; precise controls by the finger (0101) | `dials.md`; SKILL rule 6 ("no novelty shapes") |
| 163-165 | energy dial (0056) | `dials.md` More dials ("ten motion patterns" corrected to eight, 0091) |
| 166-170 | themes on any container | `dials.md` More dials |
| 171-173 | drawn things (0060) | `dials.md` More dials |
| 174-176 | app defaults on `<html>` | `dials.md` More dials |
| 177 | roomy density for content sites only | `dials.md` More dials |

## Page shape (179-243)

| Old | Rule | Now |
|---|---|---|
| 181-221 | the page skeleton | `setup.md` Page shape |
| 223-224 | the window scrolls; sticky bars; no fixed bars or inner scroller | `setup.md` The shell |
| 225-226 | window classes; one-screen tool drops both navs | `setup.md` The shell |
| 227 | markup works without app code | `setup.md` The shell; SKILL step 3 |
| 228-229 | page widths | `setup.md` The shell |
| 230-231 | two panes: `.s4-split` | `setup.md` The shell |
| 232 | the rail is side navigation; rail toggle; its FAB steps down (0070) | `setup.md` The shell |
| 233 | desktop apps: `data-window`, density, title bar, shortcuts, context menus | `setup.md` The shell |
| 234 | read `patterns.md` for screen patterns | `setup.md` The shell; SKILL step 3 |
| 236-243 | phone and desktop from one page (0109) | `setup.md` Phone and desktop from one page; SKILL rule 9 |

## Decision rules (245-389)

| Old | Rule | Now |
|---|---|---|
| 247-248 | the app is the app (0053); restyling keeps every screen and element | `app-rules.md` The app is the app; SKILL rule 1 |
| 249 | an app on its own framework migrates in steps; the base layer leaves its markup alone; the checker lints only the app's CSS; `--chromium` | `setup.md` An app on its own framework; `checker.md` Options |
| 250 | an accent from a picture (0108) | `app-rules.md` The app is the app |
| 251 | values people copy (0099) | `app-rules.md` The app is the app; SKILL rule 2 (`S4.util.copy`) |
| 252 | make an element Orion lacks; look first at ring, milestones, month, timeline | `app-rules.md` The app is the app; SKILL rule 1 |
| 255 | choose the accent; named accents; `mono` when unsure | `app-rules.md` Color; SKILL step 2 |
| 256-259 | pick the variant by the seed (0060) | `app-rules.md` Color; SKILL step 2 |
| 260-262 | a fixed brand: mode-only restore; FAB labels proven for every seed (0063) | `app-rules.md` Color |
| 263-264 | a color the visitor picks: cache snippet | `app-rules.md` Color |
| 265-268 | roles, never hex; which role where | `app-rules.md` Color; SKILL rule 3 |
| 269 | raise contrast with `S4.theme({ contrast })` | `app-rules.md` Color |
| 272 | one filled button per area and per screen; tonal; text; nothing outlined (0023); pills | `app-rules.md` Actions; SKILL rules 4 and 6 |
| 273 | a FAB only when one action dominates; never two | `app-rules.md` Actions; SKILL rule 4 |
| 274 | icon buttons with `aria-label`; the small-glass family (0102) | `app-rules.md` Actions |
| 275 | tabs, button group or chips (0059) | `app-rules.md` Actions |
| 276 | destructive answer tonal error; Cancel tonal (0064); per-row delete | `app-rules.md` Actions |
| 279-302 | showing data: list, table, hero figure (0102), cards, panes, status (0065), toolbars, stats, description list, meter, board, dense maps, heading slider, prose, messages, charts | `app-rules.md` Showing data; status also SKILL rule 8 |
| 305-308 | data at scale (0061): two Tab stops, `S4.table`, filters, code, chart ranges | `app-rules.md` Data at scale; `S4.table` also SKILL rule 2 |
| 311-314 | desktop windows (0062): `S4.commands`, parts, window buttons (0072), settings view, standard keys | `app-rules.md` Desktop windows; `S4.commands` also SKILL rule 2 |
| 316 | two color modes (0052); nested corners concentric; glass only for what floats | `app-rules.md` Color modes, corners and places; SKILL rule 6 |
| 318 | three kinds of place (0050); one item is a page | `app-rules.md` Color modes, corners and places; SKILL rule 5 |
| 321 | states (0051) | `app-rules.md` App behaviours; SKILL rule 7 |
| 322 | forms: errors on leaving, autosave, Undo | `app-rules.md` App behaviours; SKILL rule 7 |
| 323 | direct manipulation: reorder, swipe, selectable | `app-rules.md` App behaviours |
| 324 | selecting several (0078) | `app-rules.md` App behaviours; SKILL rule 2 |
| 325 | command palette | `app-rules.md` App behaviours |
| 326 | resizable panes | `app-rules.md` App behaviours |
| 327 | charts: types, colors, never two y-scales or more than six series | `app-rules.md` App behaviours |
| 328 | rewards | `app-rules.md` App behaviours |
| 331-336 | the placement ladder (0047) | `app-rules.md` The placement ladder; SKILL rule 5 |
| 337-341 | a dialog only asks (0064) | `app-rules.md` The placement ladder; SKILL rule 5 |
| 342-346 | a question hangs from its button (0090); panels on a phone; persistent; modeless | `app-rules.md` The placement ladder; SKILL rule 5 |
| 347 | snackbar with Undo; tooltip names an icon | `app-rules.md` The placement ladder; SKILL rule 7 |
| 348 | confirm only what can't be undone; `S4.util.release`; `table.restore` (0076) | `app-rules.md` The placement ladder; SKILL rule 7 |
| 351 | CSS transitions name a pattern token (0046, 0091) | `app-rules.md` Motion; SKILL rule 3 |
| 352 | script calls the pattern, never `element.animate()` | `app-rules.md` Motion; SKILL rule 3 |
| 353 | without `orion.js`, the pattern tokens | `app-rules.md` Motion |
| 354 | never put the cursor in a field (0049, 0067, 0087); date fields (0043); errors as `data-error`; a selected chip has no check | `app-rules.md` Motion (kept in place, word for word) |
| 355 | Emerge (0091) | `app-rules.md` Motion |
| 358 | only floating chrome gets glass | `app-rules.md` Glass; SKILL rule 6 |
| 359 | text on glass `on-surface`; two layers; `data-glass="off"` | `app-rules.md` Glass |
| 360-362 | the glass edge line (0088) | `app-rules.md` Glass |
| 363 | `.s4-glass` on a custom floating panel; `data-glass-scope="self"` | `app-rules.md` Glass |
| 366 | system stacks fall back; ship a `custom` face | `app-rules.md` Type and writing |
| 367-368 | type scale classes; `.s4-emphasized` | `app-rules.md` Type and writing; SKILL rule 2 |
| 369-370 | `.s4-num` | `app-rules.md` Type and writing |
| 371-372 | editorial pages: kicker, figure, byline | `app-rules.md` Type and writing |
| 373-374 | Inter is the only bundled face; a brand face | `app-rules.md` Type and writing |
| 375-376 | Title Case labels, sentence case sentences | `app-rules.md` Type and writing; SKILL rule 8 |
| 377 | name actions by what happens; same word through the flow | `app-rules.md` Type and writing; SKILL rule 8 |
| 380-385 | icon markup; common names; unknown names warn | `icons.md` (generated: the common names were added in `scripts/build.mjs`) |
| 386-387 | another Solar icon: `S4.icon.add`; the credit line | `icons.md` (generated: the credit line was added in `scripts/build.mjs`) |
| 389 | task panel or tool panel (0054) | `app-rules.md` The placement ladder |

## Common mistakes, worked example, checks (391-461)

| Old | Rule | Now |
|---|---|---|
| 393-408 | the common mistakes table | `app-rules.md` Common mistakes; the main ones also in SKILL rules 3, 4, 6 and 8 |
| 410-447 | the worked example and why it looks like that | `app-rules.md` Worked example |
| 451-456 | run the page checker; what it reports; look at the screenshots; fix and run again | `checker.md` Running it; summary in SKILL steps 4 and 5 |
| 458 | what else it warns on and fails (0070, 0073, 0078, 0099) | `checker.md` Running it |
| 460-461 | check by eye | `checker.md` Running it; SKILL step 5 |

## Update, problems, references (463-499)

| Old | Rule | Now |
|---|---|---|
| 465-477 | update to latest Orion: the six steps (0075) | SKILL "Upgrading an app", unchanged; in full in `upgrading.md` |
| 479-480 | a major version: redraw, keep every screen (0053) | SKILL "Upgrading an app", unchanged |
| 484 | found a problem in Orion: log it, never patch; one problem per report; workaround in the app's stylesheet | SKILL "Found a problem in Orion?", unchanged (the heading is kept: `upgrade.mjs` and `docs/upgrading.md` cite it) |
| 486-499 | the reference index | SKILL "Reference files", one row per file, with what it holds and when to open it |

## What points at the moved text

- `references/patterns.md` pointed at "the page shape in SKILL.md": now `setup.md`.
- The page checker's messages name decisions, not files; its summary line now names `references/checker.md` when it
  finds anything, and `checker.md` names the reference for each kind of rule.
- `skill/orion/evals` cite no SKILL.md section; nothing to change.
- `upgrade.mjs` and `docs/upgrading.md` cite SKILL.md "Found a problem in Orion?", which stays.

## Judgment calls in this round

- **Hand-written, not generated.** The moved text is guidance for building sessions, not a foundation of the language,
  so it went into hand-written references beside `patterns.md` rather than into `docs/foundations/` (which the build
  copies). Only the icon names and credit went into a generated file, because `icons.md` is where a name is looked up.
- **Which ten.** Rules 1, 7, 8 and part of 5 (a page, not a dialog) are ones the checker cannot see; rules 2, 3 and 10 are
  what the first real app broke (0104, 0107) and the `from-app` issues keep showing (a gray picked by the session, #17);
  rule 4 is only a warning; rules 6 and 9 hold most of the known-bad fixtures. The cursor rule (0049) is left to the
  checker (`bad-cursor.html`) and `app-rules.md`.
- **Two mends.** The energy dial said "ten motion patterns" (there are eight, 0091), and a websites bullet had lost its
  first half; both are fixed where they now live.
