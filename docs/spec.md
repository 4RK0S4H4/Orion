# Orion: the current spec

The one current statement of Orion, by topic. Each rule says only what holds today, with the decision record(s) it comes
from in brackets, e.g. [0088]. A rule that a later decision replaced is not stated at all; the history lives in
[`decisions/`](decisions/README.md). Where this page and a decision disagree, the decision is the source and this page is
stale: fix this page. Where this page and the code disagree, see [Discrepancies](#appendix-b-discrepancies).

- **Numbers** below were read from `tokens/src/*.tokens.json` (via `tokens/tokens.css`), `components/*/*.css`,
  `components/core/core.js` and `scripts/budgets.mjs`, not copied from older prose.
- Words: Title Case for labels (buttons, tabs, headings, column headers, menu items), sentence case for sentences (helper
  text, toasts, questions, empty states). The whole writing guide is `docs/foundations/writing.md` (§3, Words). [0120]

## Contents

1. [Principles](#1-principles)
2. [Color](#2-color)
3. [Type](#3-type)
4. [Shape and corners](#4-shape-and-corners)
5. [Space, density and the dials](#5-space-density-and-the-dials)
6. [Glass](#6-glass)
7. [Motion](#7-motion)
8. [Placement and places](#8-placement-and-places)
9. [Components by family](#9-components-by-family)
10. [Behaviours](#10-behaviours)
11. [Desktop apps](#11-desktop-apps)
12. [Focus and keyboard](#12-focus-and-keyboard)
13. [Reach](#13-reach)
    - 13a. [The browser's own parts](#13a-the-browsers-own-parts-0127)
14. [Sites](#14-sites)
15. [Bundles, packs and budgets](#15-bundles-packs-and-budgets)
16. [Versions and upgrades](#16-versions-and-upgrades)
17. [Checks: what is proven](#17-checks-what-is-proven)
18. [Writing Orion's own code](#18-writing-orions-own-code)
- [Appendix A: in review](#appendix-a-in-review)
- [Appendix B: discrepancies](#appendix-b-discrepancies)

---

## 1. Principles

- **A language, not a kit.** Adapting an app keeps its screens and its own elements and redraws each in Orion's style;
  never drop one or swap it for the nearest stock component (a chart is not a calendar). An element Orion lacks is made
  from Orion's rules (tokens, filled, round, a named motion pattern or none, text beside the picture, both color modes),
  first in the app's stylesheet, then in `components/` once it is general. [0053]
- **Apps tailor, Orion supplies.** An app uses Orion for everything Orion has and makes its signature pieces (a lead card,
  number tiles, a step screen) from Orion's rules in its own stylesheet with its own prefix; a piece two apps need is
  promoted by the owner, never copied between apps. Recipes: `skill/orion/references/patterns.md`. [0107]
- **Orion is its own design language**: color roles from one seed on a neutral base, Inter on a fixed type scale, round filled
  shapes, named springy motion, and clear, contrast-guaranteed glass on what floats. Content is always solid. [0004, 0020, 0021, 0103]
- **Filled, never outlined.** Buttons, fields, chips and cards are filled; the focus ring is the only line. [0023, 0024]
- **No shadows.** Depth on glass comes from the transparency; solid things sit flat. [0013, 0017]
- **Round where you click, medium-round where you type, never sharp.** [0023, 0024, 0025, 0055, 0092]
- **Any accent on a neutral base.** A seed colors only the accents; surfaces stay neutral unless the app picks the tinted
  mode. Monochrome is one accent (the shipped one), never "the" look: nothing may work only in black and white. [0043,
  0045, 0052]
- **One accent job per screen.** At rest a window shows one filled action and one accent selection. [0068, 0070, 0082, 0085]
- **Motion says what happened.** Every transition is one of eight named patterns; glass comes out of its cause. [0046, 0091]
- **In place first.** New content goes where it was asked for; a dialog only when the app cannot go on without an answer;
  do, then offer Undo. [0047]
- **Behaviours are part of the language**: states, forms, direct manipulation, selection, tables at scale, filters,
  commands. [0051, 0061, 0062, 0078]
- **A rule is a rule once a check fails a known-bad page for it** (`tests/fixtures`, `npm run test:checker`). [0067]
- **Fixed in every app** (no dial changes them): filled, no shadows, glass only on what floats, concentric corners, the
  motion patterns, the behaviours. [0055]

## 2. Color

### Accent and seed
- One seed (`S4.theme({ seed })`, `data-accent`) colors only the accents: primary, the selection, focus. Surfaces stay
  neutral (the default) or are tinted on request. [0043, 0052]
- A seed is `#rrggbb` or an accent name: `mono` (`#000000`, the default), `blue`, `indigo`, `violet`, `pink`, `red`,
  `orange`, `amber`, `green`, `teal` (`S4.theme.accents`). Anything else warns and writes nothing. [0081]
- A seed with no variant is `auto`: fidelity for a muted or deep seed, vibrant for a vivid one. Name `vibrant` only to
  ask for a brighter version. Variants (`data-accent-variant`): `auto`, `tonal`, `vibrant`, `fidelity`, `expressive`,
  `content`, `neutral`, `monochrome`, `rainbow`, `fruit-salad`. [0060]
- The selection a seed writes is never more colorful than its tonal palette. [0063]
- `npm run check:accent` proves 216 accent schemes on the neutral base: text on accent fills at 4.5:1 or more, accent on
  neutral surfaces at 3:1 or more. [0045]

### An accent from a picture [0108]
- `S4.theme.fromImage(source, { count, swatches, done, fail })` (the `imagecolor` pack) reads a picture on the device (at
  most 128 pixels a side, nothing sent) and resolves to up to three suggestions with distinct hues, most fitting first:
  `{ seed: '#rrggbb', name, variant }`, named in words, `variant` what `auto` picks. Near-grays are dropped; a picture with
  no color suggests Mono. **Never applied by itself:** the person picks, then `S4.theme({ seed })`, the normal seed path.
- It never rejects: an unreadable picture resolves to `[]` and calls `fail('load' | 'cors' | 'empty', sentence)`.
- The pattern is `.s4-image-color` (a `data-image-pick` button, a file input, the picture, a `.s4-swatches[data-theme-seed]`).
- `npm run check:accent` runs the pack's own suggestion code on nine test pictures through the accent checks.

### Two color modes
- **Neutral** (default) and **tinted** (`S4.theme({ seed, surfaces: 'tinted' })`, `data-surfaces="tinted"`, the
  everything-is-colored look) are both first class. Never design for only one; keep an already tinted app tinted. [0052]

### Base grays
- Base grays are "Crisper": a white page, a deep black; set by hand in `scripts/generate-color.mjs`. [0045]
- The `gray` dial (`pure`, `warm`, `cool`) is a light-mode temperature only: dark mode keeps pure grays under any gray
  (`npm run check:gray` fails a dark role with a hue). The skill and templates never pick `warm` or `cool`; only the
  person does. `components/base/gray.css` is generated (`scripts/build-gray.mjs`). [0055, 0056]
- **The page [0143, on 0055]:** an app's page is soft: in light mode the page takes `surface-container`, and cards, panes, lists, tables
  and the fields straight on it are white; in the dark the page is the black and they lift a clear step off it (#282828 on
  #0e0e0e, 1.32:1: `--_s4-lift` in `brand.css`, the one place; the rail, the bars and a window's frame stay a step under them, #1e1e1e). A website
  (`body.s4-site`) keeps the white page with gray cards. Nothing has to be written: it is `components/base/brand.css`, on `<body>`. The
  roles move, not the components: `surface`, `surface-container-low`, `-high` and `-highest` are worked out from the scheme's own, so a tint,
  a gray and high contrast follow. The `page` dial still says otherwise: `plain` on `<html>` is the white page, on a container inside
  an app a plain region; `soft` makes a website's page or a band soft.
  - A filled card and a field are white straight on the page and a step of gray inside a pane, card, panel or dialog, as before (0106).
  - What lies on the page or a card is 1.09:1 or more from it (`tests/regress.mjs`, light, dark, Mono, seeded); `check:accent` holds the accent, picked
    rows, tabs and selected text on the soft page too. In the dark a pick's words are
    white (`--s4-color-on-pick`), so it can stand 2:1 from a lifted card and keep them at 7:1. The chips', tags' and fields' grays step up from
    the card there, so they show on it; rows inside a card are a step under it, as in light mode, so an avatar or a tag on them shows too.
  - A board's lane is a quiet trough in the page and its cards are white (`surface-container-low`). An open accordion section steps 3% toward the text.
  - Solid glass (high contrast, reduced transparency, no backdrop filter) has no line, so it takes the firmest gray, not the page's.
  - `core.js` gives `theme-color` the color the page really has.

### Status, categories, charts, code
- Status colors are fixed tokens, not seed roles: `--s4-color-success`, `-warning`, `-info` (each with a `-container`)
  and `--s4-color-badge`. [0043]
- A status is a tint, never a loud fill: no more than 2:1 from its surface; accent tones are washes; only the state that
  needs action now is warm. [0065] In progress is `primary` (in Mono the fixed blue, where a wash is gray), done `success`;
  `secondary` and `tertiary` are for kinds of things. [0141]
- Kinds of things take `--s4-category-1…6`, always named in words too; drawings of real objects take the fixed roles;
  seams `--s4-space-hairline` (2px). [0060]
- Charts wear `--s4-series-1…6`: the accent, then five colors the color kit finds from the
  seed (each 3:1 or more on every surface a chart sits on, in light, dark and high contrast, neutral or tinted, and every two
  6 or more apart in OKLab under normal, protan, deutan and tritan vision, neighbours 8; `check:charts`), or with no seed a
  quiet palette found the same way. A series keeps its color when others are switched off. Never a chart drawn by hand in
  fixed colors (the page checker fails it). [0118]
- The quiet palette is tokens, written the way the gray dial is (`components/base/gray.css`): `--s4-series-quiet-2…6` on
  the root in `@layer s4.tokens`, each a `light-dark()` pair, with high-contrast pairs under `prefers-contrast: more` and
  `data-contrast="high"`. `components/chart/series.css` is generated by `scripts/build-series.mjs` from the color kit, so
  its hex values are build output, like `gray.css`, never written by hand. The pack reads
  `var(--s4-series-N, var(--s4-series-quiet-N))`, so a seed's `--s4-series-N` always wins. `check:series` fails a stale
  file; `check:charts` proves the colors. [0118, round 134]
- Code is `.s4-code` with the fixed `--s4-syntax-*` colors, never colored by hand (proven on 282 tinted schemes). [0061]
- An empty checkbox or radio is a pale patch, `on-surface` at 14%, no ring; a chosen radio has a dot. Whoever asks for more contrast
  (`data-contrast="high"`, the system setting) gets the firm patch, 62%, 3:1 or more on every surface; forced colors draw the outline.
  Its label always says what it is. [0143, amending 0042, 0044 and 0063] An empty star and a seat use `--s4-color-control` (3:1). Placeholders are `on-surface-variant` at 85%. [0044]

### Selection and accent jobs
- **One accent job per screen** [0070, refining 0066 and 0068]: at rest the window shows **one filled action** (the next
  act on the work in front of you) and **one accent selection**, the navigation's (the accent at full strength, 0143).
  - The rail's main action is neutral on every view, so the accent beside it is where you are. [0143, amending 0070, 0085]
  - **One selection language** [0124, the owner's A, A, A]: accent for where you are, neutral for what you pick. The
    navigation is the one accent selection (0113, 0114). Chips and connected button groups invert (0105, 0111). Tabs wear the
    strong neutral (`on-surface` at 34% light, 24.5% dark with white words, 0113), and so does every row you pick: a selected or current list
    row, a picked row, a selected tree row, a checked menu item (radio or check, not a `data-check` item), a selected
    combobox option and a checked or picked table row, words `on-surface` and a step heavier (a table row keeps its weight;
    a table row and a swiped face are solid, the same color mixed into their surface; on glass, a menu's, a combobox's, a
    dialog's or a panel's picked row is solid, the inverted neutral, below [0125]; a selected row's focus ring is drawn on
    its fill in its words' color). 2:1 from a page or pane and 7:1 for
    the words (`check:accent`: 2.05 and 7.22 at worst; 1.8 and 4.5 on a card, menu, rail or tinted surface). Switches,
    checkboxes and radios keep the accent. Strips (navigation, tabs, button groups) slide; rows, the tree, menus and tables
    fill in place with State, a menu's radio item included. Every fill that moves carries its label (0112, 0114). The page
    checker fails a row tinted with the accent, under 1.8:1 from what it sits on, with words under 7:1 (4.5 on a tinted or
    raised surface), and a row kind whose fill changes with no State (`bad-row-tint.html`, `bad-menu-instant.html`).
  - **Selection in Mono** [0130, the owner's A; 0136]: with no accent, where you are takes a mid gray, `--s4-color-current`
    (#535353 light, #a6a6a6 dark, `on-surface` at 74% and 68% into the page; words and icons `--s4-color-on-current`, the
    page's white or black): the nav bar's and rail's highlight, the current step and the current page. What you pick stays
    black (the inverted pill: button groups, chips, pressed toggles, picked rows) and so does the filled main button. Where
    you are stands 1.77:1 (light) and 2.08:1 (dark) from a pick, 2.73 and 2.43:1 from the filled button (it was 1.21 and
    1.27:1), 7.69 and 7.93:1 from the page, 6.69 and 6.85:1 from the bar, its words 7.69 and 7.93:1 on it, and 3:1 or more
    from the nav bar's glass over a pure white or black backdrop (light 6.93 and 3.67:1, dark 3.02 and 7.36:1; the owner
    lightened dark's gray from round 137's #a1a1a1, 2.84:1 over white, decision 0136). A seed writes
    both tokens as `initial`, so with an accent nothing changes: the navigation takes the accent's highlight, the current step
    `primary` and the current page `inverse-surface`, as before. `check:accent` holds 1.5:1 from a pick and from the filled
    button and 3:1 from a page or pane in every mode (the old `primary-container` pill fails) and 3:1 from the nav bar's glass
    over white and black in light and dark (#a1a1a1 fails); the page checker fails, in
    Mono, a current destination, step or page under 1.5:1 from either (`bad-mono-place.html`). A pressed toggle is a pick: in
    Mono every variant of a button or icon button takes the inverted neutral, `text` and the bare icon included; with a seed the
    variant's own colors stay. [0141]
  - **Everything on a picked row reads in the pick's words** [0141]: a shortcut key, a link, a status, a quiet line. The page
    checker reads every child with text (`bad-pick-child.html`).
  - **The open row beside its detail is inverted** [0143]: dark in light mode, light in the dark (`inverse-surface`, words the page's
    white or black, everything in it turned with it, an error still red). It is a picked `data-split-open` row in an `.s4-split`
    from 840 wide. A place in the sidebar (the picked file or language of a tree) is not the open row: it keeps the strong neutral, a mid gray
    with dark words in light mode, even beside an inverted row. Where several rows can be picked (`aria-multiselectable`), `aria-current="true"` alone says which one is open; rows that are only picked keep the strong neutral (0124), quieter than the open one [round 162], and so does the picked day beside its pane. Under 840 a list beside a closed detail shows no resting selection. [0070, 0085, 0124]
  - In any region (rail, pane, card, header) at most one accent selection fill and one filled main action; other
    selections neutral; other buttons `elevated` or `text`; a tree's selection in a rail is the rows' strong neutral.
    [0068, 0124]
  - Other actions in a row or bar with the main action take `data-color="neutral"` (text `on-surface-variant`; elevated
    and tonal `on-surface`). Inside an accent band a neutral button keeps the page's neutral pair. An app's own scores
    are `on-surface-variant`. [0085]
  - Several headed chip sets that are one choice sit in one element with `data-select="single"` (and `data-clearable`),
    the sets with none of their own: one chip in all of them is pressed. [0133]
  - No pressed chip at rest: no "All" chip; use `data-select="single" data-clearable`. The page checker fails a pressed
    chip reading All, Everything, Any or Show All in a chip set (`bad-all-chip.html`, round 125). [0070]
  - A connected button group's selected option is a neutral selection, inverted so it reads at a glance: `inverse-surface`
    with an `inverse-on-surface` label, on a page and on glass, at least 3:1 from the track (`check:accent` in every scheme;
    the page checker fails less); in a single-select group a label changes exactly where the pill covers it: the real
    labels keep the track's color and the ink carries a copy of each in the inverse color, held still against the track by
    the opposite transform (no timed color change; the page checker fails a recolored label and a copy more than 1px off its
    label at rest or mid-slide). [0082, 0111, 0112]
  - A selected filter or input chip is inverted and neutral: `inverse-surface` fill, `inverse-on-surface` label, at least 3:1 from an unselected chip in both modes and any accent (the page checker and suite fail less); never an accent fill. [0105]
  - Readings are not selections and are not counted: today, the current step or time, chart marks. [0082]
- The page checker warns on a second filled action, or more than one accent selection fill, on the first screen, and on
  an accent tonal, elevated or text button in the filled main action's row or bar. [0070, 0082, 0085]

## 3. Type

- **Inter** is the default and the only bundled face; load it from the bundle so `tnum`, `case`, `zero` and `frac` work.
  Three cuts: `inter-variable.woff2` (the whole font) for `orion.css`, `orion.min.css` and `orion.tokens.min.css`;
  `inter-app.woff2` for the lean bundle (`orion.core.min.css`: Latin and Latin Extended, punctuation and symbols, weights
  400 to 900, the features Orion uses; budget 118 KB); `inter-site.woff2` (Latin and Latin-1) for sites. An app that needs
  a character the app cut lacks, or a weight under 400, loads `inter-variable.woff2` with its own `@font-face` after
  Orion's. `npm run check:font` fails a template or runtime script that uses a character its cut lacks
  (`tests/fixtures/bad-glyph.html`). [0007, 0063, 0066, 0094]
- The 15 roles with sizes and line heights; **letter spacing tuned for Inter**, not Roboto. [0055]
- Display, headline and title-large are weight 600; titles and labels 500; body 400; emphasized (700) for the one moment
  that needs more. [0055]
- Body text is 16px (`body-large`); `body-medium` (14px) for dense secondary content. Tabular figures on anything compared
  or scanned; figures are `.s4-num` (right-aligned in tables). [0065] A figure people read first is `.s4-amount` (§9). [0102]
- Faces: `S4.theme({ display, text })` with `inter`, `serif`, `rounded`, `mono`, `system`, `geometric`, `humanist` or a
  font-family value (written as `custom`). The display face covers display, headline and title-large; the text face
  the rest. Any face but Inter and system drops Inter's letter spacing. [0055, 0060]
- **One way to say a text style [0104]:** the class `.s4-<role>` (`s4-title-medium`, `s4-body-large`, ...) sets face, size,
  line height, tracking and weight together, and `.s4-emphasized` the heavier weight (`--md-sys-typescale-emphasized-<role>-weight`),
  in markup a script writes too. Never a `font:` shorthand assembled from the type tokens: it drops the tracking (and resets
  tabular figures). Generated `--s4-font-<role>` shorthand tokens were built and declined (budget, and `font` resets
  `font-variant-*`). The page checker warns on the hand-written form.
- **Bring your own heading face [0104, on 0055, 0060]:** the app self-hosts one woff2 with its own `@font-face`
  (`font-display: swap`), then sets `data-type-display="custom"` on `<html>` and `--md-ref-typeface-brand: "Brand Display",
  Inter, system-ui, sans-serif` (declaratively, so nothing flashes; or `S4.theme({ display })`, the same). Display,
  headline and title-large take it with zero tracking; text, labels, numbers and controls stay Inter; a region may go back
  with `data-type-display="inter"`. Orion bundles no second face. The page checker warns on `custom` that still names Inter,
  and on a face loaded from a remote host.
- `displayWeight` (`semibold` default, `medium`, `regular`) draws the display face lighter, for faces drawn lighter than
  Inter. [0060]
- A fixed brand links its brand file (`scripts/brand.mjs`, generated for templates) right after the Orion stylesheet, so
  it never paints monochrome first. [0063]
- `.s4-kicker`: the label above an editorial title, real small caps where the face has them, never faked; `figure.s4-figure`
  for editorial figures. No old-style figures dial. [0063]
- Dials `scale` (`default`, `compact`, `large`: type and spacing together) and `headings` (`default`, `tight`,
  `editorial`), on any element. [0066]
- Fluid site type only on sites (`body.s4-site`). [0057]

### Words [0120]
The guide is `docs/foundations/writing.md` (copied to the skill's `references/writing.md`).
- **Labels are Title Case, sentences and questions sentence case.** A label names a thing or an action (buttons, tabs,
  chips, menu items, nav labels, headings and titles, column headers, field labels, an empty state's title, a snackbar's
  action); a sentence says something (helper text, errors, snackbar text, banners, an empty state's line, every question,
  a dialog's headline and a label that is a question included). [0001, 0120]
- **Title Case:** every word capitalised except, in the middle, a, an, the; and, but, or, nor; and short prepositions (as,
  at, by, for, from, in, into, of, off, on, out, over, per, to, up, via, with, vs). A word that belongs to the verb (Sign In,
  Set Up, Catch Up) or does another job ("No Letters Yet") is capitalised; names keep their spelling; a capital letter that
  is a letter ("A to Z") is not the article. The one list lives in `skill/orion/scripts/titlecase.mjs`, which the page
  checker and `check:words` share; `check:words` fails when it is not this list word for word. [0120, 0135]
- **Buttons say what they do:** a verb and its thing, never OK, Yes, No, Submit or Confirm; the same verb from the button
  to the question's answer to the snackbar (Delete Bill, "Delete this bill?" Delete, "Bill deleted"). [0120]
- **Empty states:** a title, one sentence saying what will appear and how, at most one action. **Errors:** what failed,
  then what is safe or what to do; a field's error says how to fix it; a page error offers Try Again; never a dialog for a
  retryable error. **Offline:** keep the content, one banner. **Loading:** nothing for 300ms, then a skeleton where the
  layout is known, determinate progress where the fraction is, a circular one only in a small spot, never a lone spinner
  on an empty page. **Snackbars:** the thing then what happened, past tense; one sentence has no full stop, two both end
  in one; one action, Undo where it can. [0047, 0051, 0120]
- **A question asks about the thing** ("Delete this bill?"), never "Are you sure?", with two (rarely three: Cancel,
  Discard, Save) answers named by what they do: Cancel or "Keep …" first, then the act. The page checker fails a dialog
  or `.s4-confirm` that asks "Are you sure?" or answers OK, Okay, Yes, No, Sure or Confirm
  (`tests/fixtures/bad-confirm-words.html`), and `check:words` fails the same in markup in the docs, skill, component
  pages, templates and the Showcase. [0064, 0090, 0120]
- `check:words` fails a label on a component reference page that is not Title Case: a small word capitalised in its middle
  ("Parts Of A Whole", "Mark As Paid"; a word that belongs to the verb before it, Sign In, is fine) or a heading in sentence
  case ("Single open"); its own known-bad list proves it. The page checker warns on the same in any page (`label may not be
  Title Case`, `loud-title-case.html`). [0120, round 132]
- **Title Case is for English.** A label takes the case of its own language, the nearest `lang`: French, Spanish and most others write it
  as a sentence, German keeps its nouns' capitals and no others, scripts without case (Arabic, Bengali, Japanese) have none to get wrong. The
  page checker's rule follows the `lang` (`loud-title-case-lang.html`, `ok-language.html`): in French, Spanish, Portuguese and Italian it goes by the
  plain words of the language that stand in no name (Comme, Cambios), so a person, a place or a product keeps its capitals with nothing said. [0150]

### Other languages [0150]
Markup, the list of forms and how to add a language: `components/words/README.md`. For an app: the skill's `references/languages.md`.
- **English is the key.** Every word a component shows, titles or announces is asked for by its English, as a whole sentence with places for names and numbers
  (`S4.util.words(el)`, always called `W`). English is built in; a page that asks for nothing shows it. Two meanings of one word are told apart after a `^`.
- **`S4.words` (the words pack) says another word:** for every language, for one language, or inside one element. The nearest part of the page answers first, then the page,
  then the language file, then English; `zh-Hant-TW`, then `zh-Hant`, then `zh`. A label or message a component takes in its markup or options wins over all of them.
- **A counted word has every form its language chooses between** (`Intl.PluralRules`), in the app's own tables too. Never a word glued to a number.
- **One source of language: the nearest `lang`** (`S4.util.locale`), never the browser's while the page has one. Dates, times, numbers, percent, lists, sorting, plural forms, typed numbers and
  the first day of the week (`data-week-start` wins) follow it, and follow it again when it changes on a live page; what is half typed stays. What stands elsewhere in the page has the `lang` and
  `dir` of the part it belongs to. Counts have the language's thousands separator, in English too.
- **Only what changed is written again:** a `lang`, a `dir` or an app's word on one part reaches that part and what belongs to it. A table is sorted again when its language changed, not for a direction. A part that was
  out of the page, or moves to one in another language, speaks that when it is back.
- **`lang` and `dir` are read as attributes,** never as properties: a form with a field of that name has the field there. `S4.util.right(el)` is the direction by the nearest `dir`, with no style asked for.
- **One calendar on a page, the Gregorian,** in every language: `S4.util.intl` says so for tables, charts and apps as the date field does for itself. A page asks for another with its `lang` (`fa-u-ca-persian`) or an app with `calendar`;
  the date field and the month step through Gregorian months all the same.
- **A language is one file** (Arabic, Bengali, French, German, Japanese and Spanish; `components/words/<lang>.js`, built to `orion.words.<lang>.min.js`), in no bundle: linked after the words pack, or fetched when the person picks it. It holds every word,
  every plural form, every placeholder, and says in its first comment whether a native speaker has read it. None has been read yet.
- **An amount is one piece in text that runs from right to left:** sign, digits and currency stand together, the currency whole and to the left of the digits ("US$ 29,100", "$ 29,100" in Hebrew, "−$۸٬۶۰۰" in Persian, "-$8,600" in Urdu).
  `S4.util.intl(el, 'NumberFormat', …)` with a currency or a unit writes it so, for every component and for apps; `S4.util.piece(el, text)` does it for a number the app puts a unit to itself. `.s4-amount` orders its parts by the language
  (`84.320 $` in German) and starts at the reading side; a page in English is as it was written. Digits keep their order while they roll. Proof: `test:language`'s `money` part, by where each character is drawn.
- **Figures of any script are typed as they are written:** Arabic, Persian, Hindi, Bengali, Myanmar, Thai, full-width and every other script's digits count as 0 to 9 in every field that takes a number or a code
  (`S4.util.digits`), so a field never drops what a person's own keyboard types. A number is read by its language's own marks (`S4.util.number`): in a field, beside a slider (which shows the plain number in
  that language while it is typed over) and in the cells of a table that is sorted as it was written.
- A language file needs the words pack, linked before it. `packs.mjs`, the page checker (`bad-words-pack.html`) and the build report one without it.
- **Left and right are said where they are:** in right to left, the tab before is on the right, so doc tabs call moving there Move Right, and closing the tabs after it Close to the Left; a table's columns move to the side named.
- `check:language` fails a string in a component's script that reaches a person without being asked for, and an incomplete language file.
- **A template in three languages:** `dashboard.html` opens in English and has German and Arabic in its More menu; the choice is kept. A language is named in its own words, in a menu or a setting,
  never as an accent.

## 4. Shape and corners

- **Things you click are round; things you type into are medium-rounded (12, `--s4-shape-text-field`), never pills or
  squared.** [0024]
- Everything you click reads `--s4-shape-control` (full on `round`), clamped to half its height; never write a pill as
  `corner-full` on a control. [0055]
- **No sharp corners anywhere a hover or press layer shows** (list segments 12, `--s4-shape-list-segment`; list groups 20,
  `--s4-shape-list-group`). A state layer never has a square corner, including a fused multi-select option's seam. [0025,
  round 0067]
- A button with `data-shape="square"` rests square-ish (12; 16 at m; 28 at l and xl; never rounder than round); a selected
  toggle keeps its shape (0023) and squares off only while pressed. The page checker fails a button, icon button, chip or
  FAB whose corners are all 0 (`bad-button-sharp.html`; round 127 fixed a custom-property cycle that made both 0px). [0023,
  0024, 0052, 0124]
- **No novelty shapes**: no cookie, clover, flower or blob, no polygon, `path()` or `shape()` clip, no changing form between shapes
  (a button's pill-to-square press stays). The page checker and `check:words` fail them. [0101]
- **Nested corners are concentric**: inner radius = outer radius minus the gap, or a full pill (the suite fails a
  mismatch). Press-to-square never inside a rounded container. [0043, 0052]
- **A checkbox is a rounded square**: `min(box × 0.28, --s4-shape-control / 3)`, so 28% of the box on `round` and a third
  of the control corner on `soft` and `firm`; never sharp, never a circle. **Only a radio is round.** [0092]
- The **corners** dial: `round` (default), `soft`, `firm`; never sharp. It reaches containers too, computed from the steps
  `small` (8) and `extra-small` (4), which never change [0055, 0066]:

  | | control | medium | large | large-increased | extra-large | extra-large-increased | extra-extra-large |
  |---|---|---|---|---|---|---|---|
  | `round` | full | 12 | 16 | 20 | 28 | 32 | 48 |
  | `soft` | 14 | 10 | 14 | 18 | 20 | 28 | 40 |
  | `firm` | 10 | 8 | 12 | 16 | 20 | 24 | 32 |

  On `firm` the text field and a pressed button are 8. Toolbars and snackbars are the control corner plus their gap.
- Role corners at `round`: card 12, pane 16, menu, dialog and sheet 28, search 16, snackbar and toolbar full,
  `--s4-shape-screen` 48. [token file]
- The nav bar's highlight is never given its own corner: under 600 it is the 32dp pill's rounded rectangle holding its
  label. [round 0061]

## 5. Space, density and the dials

### Density
- `comfortable` (default; 48px targets, `--s4-size-touch-target`), `compact` (pointer-first, 32px targets, 14px body;
  opt-in, never the default), `auto` (compact only where the main pointer is fine), `roomy` (content sites only: wider
  margins, gaps and reading column, body 18/28; controls unchanged). `S4.theme({ density: 'roomy' })` warns and writes
  nothing outside `body.s4-site`. Only tokens change. [0043, 0044, 0056]
- Controls that hold text use `min-block-size`, never a fixed height. [0058]
- The switch is 52×32 (`--s4-size-switch-width` × `--s4-size-switch`), 40×20 in compact density. [0086]
- `data-dense` only on maps of real things (seats, keys, calendar cells): each target drawn at least 18px and at least
  24px from its nearest neighbour's centre, arrow keys between them. Never on ordinary controls. [0063]

### Breakpoints that carry rules
- **Under 600:** a phone. Dialogs and modal panels are the bottom card; every panel is modal; the nav bar.
- **From 600:** a question a button asked hangs from it; tool panels are modeless (no scrim). [0054, 0090]
- **From 840:** the selection bar's actions are words beside their icons (`.s4-button-label`); under 840 the icon alone. [0085, 0097]
- **Wide windows** get more real content, not a capped shell. [0068]

### Boxes: phone and desktop from one page [0109]
- **A phone has all the information; a wide box adds, never removes.** Pieces lay themselves out by the box they sit in,
  not the window; the window classes above are for the shell only (nav bar or rail, one pane or two, the bottom card).
- Boxes (`container-type: inline-size`): panes, split panes, cards, panels, forms, tables (the app is the box of what sits
  straight in its content). Box sizes: narrow under 400, medium 400 to 599, wide from 600.
- By their box: a list's gaps tighten under 300; a stepper shows only the current label under 480; a filter's views and
  chips are one scrolling row under 600; form rows take two columns from 600; stat rows take as many columns as fit; a data
  table folds its low-priority columns. A pane's padding follows the window class (`@container s4-app`).
- The `fit` pack: `data-wide-only` (extra information only in a wide box, never a control, heading or status: the page
  checker fails one, `tests/fixtures/bad-wide-only.html`), `.s4-card[data-adapt]` (picture above the words when narrow,
  beside them from 400), `.s4-dl[data-adapt]` (two columns of rows from 600). A row of an `.s4-dl` is a `.s4-dl-row` or a bare `<div>`, the same. [0152]
- An app's own piece uses an unnamed `@container (…)`; a rule meant for the whole app names `s4-app`. Never a window media
  query for a piece's own layout.

### The dials
What an app may change is a short list of attributes, set by `S4.theme` (or written in markup), each with a fixed list of
values (`S4.theme.dials`; every dial is an `S4.theme` key, `S4.theme.keys`). A value off the list, a seed that is not
`#rrggbb` or an accent name, or an unknown key **warns in the console and writes nothing**; the page checker fails a bad
dial value in markup (`S4.theme.audit()`). Never invent a value. [0055, 0067, 0076, 0081]

| Key | Attribute | Values (default first) |
|---|---|---|
| `mode` | `data-theme` | `light`, `dark`, `system` |
| `contrast` | `data-contrast` | `standard`, `medium`, `high` |
| `seed` | `data-accent` | `#rrggbb` or an accent name |
| `variant` | `data-accent-variant` | `auto`, `tonal`, `vibrant`, `fidelity`, `expressive`, `content`, `neutral`, `monochrome`, `rainbow`, `fruit-salad` |
| `surfaces` | `data-surfaces` | `neutral`, `tinted` |
| `gray` | `data-gray` | `pure`, `warm`, `cool` |
| `page` | `data-page` | `soft` in an app, `plain` on a website |
| `corners` | `data-corners` | `round`, `soft`, `firm` |
| `display` / `text` | `data-type-display` / `-text` | `inter`, `serif`, `rounded`, `mono`, `system`, `geometric`, `humanist`, `custom` |
| `displayWeight` | `data-type-display-weight` | `semibold`, `regular`, `medium` |
| `energy` | `data-energy` | `standard`, `calm`, `lively` |
| `scale` | `data-scale` | `default`, `compact`, `large` |
| `headings` | `data-headings` | `default`, `tight`, `editorial` |
| `density` | `data-density` | `comfortable`, `compact`, `auto`, `roomy` |
| `buttons` | `data-buttons` | `filled`, `tonal` |
| `cards` | `data-cards` | `elevated`, `filled` |
| `lists` | `data-lists` | `plain`, `segmented` |
| `rail` | `data-rail` | `auto`, `expanded`, `collapsed` |
| `scrollbar` | `data-scrollbar` | `orion`, `system` (the browser's own scrollbars in a region, decision 0134) |

- The icon set is not an `S4.theme` dial: switch it with `S4.icon.use(…)` (Solar is the default; Phosphor duotone sets
  exist). [0007, 0079, 0081]
- **Every dial works on any element and nests** (`S4.theme(opts, el)`); scoped themes are for regions (a dark sidebar, a
  band), never one component. Contrast and reduced motion / transparency stay page-wide (`npm run check:scopes`). [0056]
- `data-energy` is for the app or a region, never per component. [0056]
- **App defaults** on `<html>` (`buttons`, `cards`, `lists`, `rail`) only pick the unmarked variant; the main action still
  names `data-variant="filled"`. [0056]
- `S4.theme`'s `save` takes a storage key, `true` or `false`; anything else warns and saves nothing. A fixed brand is
  restored with `S4.theme.restore(key, brand, { only: ['mode'] })`, never hand-written; every template with a fixed brand
  does it (round 139). The two-argument form saves the whole theme, for an app whose people pick their own. [0056, 0060]
- **How many dials** (guidance, round 118, worded in round 139): choose them as one character; about three of the brand
  dials (`surfaces`, `page`, `corners`, `display`/`displayWeight`, `text`, `scale`, `headings`) of an app's own; density,
  energy and the app defaults are not counted. A template's set (up to seven attributes) is one worked-out character: keep
  it whole or replace it, never add to it. The attributes on `<html>` and the `restore` call carry the same values. [0055]
- Other page-wide switches (not dials): `data-motion="reduced"`, `data-glass="off"`.

## 6. Glass

### Where
- **Only on what floats over content**: floating chrome and overlays. Floating glass: menus (and selects' lists, the date
  picker), tooltips and rich tooltips, snackbars, FABs, floating toolbars, floating panels, dialogs, the palette, the site
  header's phone panel, a slider's value chip, the selection bar, a jump pill, media chips and the play strip over a picture,
  the fast-scroll index bubble, a chart readout, controls over a map,
  and an app's own `.s4-glass`. [0097] Docked glass: the top app bar once content scrolls under it, the
  site header once scrolled, the nav bar (tab bar), a docked toolbar, a modal or overlay rail. [0004, 0043, 0064]
- **Never** on cards, panes, lists, fields, tables, body text, or anything in the page flow; a toolbar in the page flow is
  a solid joined button group. [0004, 0052]
- **Two layers at most**; a third nested glass surface turns solid (`--s4-glass-max-stack: 2`). [0004]
- Text on glass is `on-surface` (glass redefines `on-surface-variant` as `on-surface`). Labels and controls over a picture
  or a map are glass chips, a glass strip and glass buttons at fixed sizes, never dark scrims (§9 Feedback and overlays). [0004, 0097]
- **Everything that lies over content counts as floating** (0097): the glass rule is "glass on what floats, plus small things
  you hold". Glass never grows: each of these keeps one size. No moving part is touch glass (0100).
- **One family of small glass [0102, refines 0097]:** the tooltip (28), the slider value chip and the fast-scroll letter bubble
  (36), the jump pill and the chart readout (44) are one full pill with the one hairline; heights are tokens
  (`--s4-size-glass-small|medium|large`), each piece is at least its height (`min-block-size`) and grows with its words; one type
  style per size (small label medium, medium and large label large). All Emerge out of their cause with the same motion and
  leave the same way back; their text never scales. The page checker fails one off its height or not a full pill
  (`tests/fixtures/bad-glass-size.html`).
- Glass is a surface, not a state: primary actions on glass stay solid. [0004]

### The numbers
| | Value | Token |
|---|---|---|
| Tint (floating and docked) | 75% of `surface-container` | `--s4-glass-tint-opacity-float` |
| Blur / saturate | 8px / 150% | `--s4-glass-blur-float`, `--s4-glass-saturation-float` |
| Shadow | none | |
| Modal (dialog or modal panel over a scrim) | 90%, 96% on a phone | `--s4-glass-tint-opacity-modal`, `-modal-phone` |
| Dense (opt-in, `data-glass="dense"`) | 90%, 96% under 600 | `--s4-glass-tint-opacity-dense`, `-dense-phone` |
| Medium contrast | 86% | `--s4-glass-tint-opacity-medium-contrast` |
| Default FAB | 75% of its own color | `--s4-glass-tint-opacity-fab` |
| Colored FABs, vibrant toolbar | 90% (tertiary-container 99% light) | `--s4-glass-tint-opacity-fab-<color>`, `-toolbar-vibrant` |
| Scrim | 16% light, 32% dark and high contrast | `--s4-scrim-opacity` |

[0021, 0025, 0032, 0060, 0063, 0064, 0066; dense: GitHub #10]

- The 75% tint keeps text at 4.5:1 or more over any backdrop and any seed: `npm run check:glass` proves 97 schemes per
  mode. Never lower it. [0004, 0021]
- An anchored question (no scrim) and a tool panel (`data-modeless`) keep the float tint. [0054, 0090]
- Dense glass is opt-in only, for a menu or popup whose items are sentences over busy text; nothing turns dense by itself.
- **Glass FAB labels are proven for every seed**: `core.js` picks the label and raises the tint only as far as needed
  (`check-glass`: 192 seeded schemes). Never switch a FAB's color for contrast. Every FAB color and the vibrant toolbar
  follow one label rule (per-color tint tokens, no exemptions). [0060, 0063]
- **Items on glass are tints, except a row you pick** (below, 0125): inside glass the neutral containers become `on-surface` at
  `--s4-glass-fill-opacity` (0.07 light, 0.06 dark) and the selection the accent at `--s4-glass-fill-selected-opacity`
  (0.14 light, 0.07 dark), with `on-surface` text; `check-glass` proves them. Error keeps the field's normal fill. [0043]
- **A row you pick on glass is solid, the inverted neutral** (the one opaque patch beside the navigation's highlight): a
  checked menu radio or check item (not `data-check`), a selected combobox option, a selected or current list row, a selected
  tree row, a picked row or card and a checked or picked table row inside glass wear `inverse-surface` (`--_pick`, set by
  glass.css), their words, icons, supporting text and focus ring `inverse-on-surface` (`--_pick-on`), a step heavier; the
  rows around stay glass; the fill and words change with State. `check-glass` proves it 3:1 or more from the glass over any
  backdrop (5.03 at worst; Mono 6.49 light over black, 6.24 dark over white) and its words 7:1 (7.04 at worst) in every
  scheme, contrast and tint; the thin tint (1.15:1) and the tab's strong neutral made solid (1.00:1) are its known-bad. The
  page checker fails a picked row on glass that is see-through, under 3:1 from the glass at the worst backdrop, or with words
  under 7:1 (`bad-glass-pick-thin.html`, `bad-glass-pick-faint.html`). The owner confirmed it, light mode's dark row
  included, in the Selection in Mono lab (2026-12-20). [0125, amends 0124 and 0043; confirmed in 0130]
- `.s4-glass` makes an app's own floating panel glass (and remaps the roles inside); `.s4-glass[data-glass-scope="self"]`
  is glass for the surface alone (nothing inside remapped). `data-glass="off"` keeps one element solid. [0043; GitHub #15]

### The edge: one line
- Every glass surface draws **one device-pixel line** and nothing else: no rim, glow, shade, lit top or bottom, lightness
  flip, or shadow. [0088]
- Width `--s4-size-hairline` (public; `--_hair` is its old name): 1px, .5px at 2x, `1px / 3` at 3x.
- Color `--s4-glass-edge-line`: the glass's **own text color** at 20%, scaled by that color's oklch lightness
  (`min(1, 1.03 − .18 l)`) to about 17% on dark glass. On surface glass that is `on-surface` (light glass gets a dark
  line, dark glass a light one); on a FAB it is the FAB's own on-color. Never the accent, never a fixed white or ink. A
  browser without relative colors from `currentColor` draws 20% everywhere. [0088 as amended 2026-12-04 and 2026-12-05]
- **Floating** glass draws it all the way round as an inset ring that follows the corners
  (`box-shadow: inset 0 0 0 var(--s4-size-hairline) var(--s4-glass-edge-line)`). **Docked** bars draw the same line only on
  the edge facing the content (top bar and site header at their bottom, nav bar and docked toolbar at their top, an
  overlay rail at its end, mirrored in right-to-left). The tab bar stays docked and is the reference. [0064, 0088]
- It reads 1.27 to 1.64:1 from its own glass; `edgeAudit` fails a line under 1.2:1, a rim, a glow, a line on only some
  sides, a line wider than one CSS pixel, and a docked bar with more than its one line. [0088]

### Solid fallbacks
| Situation | Glass becomes |
|---|---|
| High contrast (`data-contrast="high"` or the system's `prefers-contrast: more` with no `data-contrast`) | Solid, no blur, **no line** |
| `prefers-reduced-transparency: reduce`, or `data-glass="off"` | Solid, no line |
| No `backdrop-filter` support | Solid |
| Forced colors | Solid with a real 1px system-color border |
| Reduced motion | Unchanged (glass does not move; its entrance follows the motion rules) |

`edgeAudit` fails a line on solid glass; the reach suite's `contrast` pass proves it. [0088, issue 142]

## 7. Motion

### The rules every pattern keeps
- **Eight named patterns, nothing else**: State, Ink, Morph, Bend, Reveal, Emerge, Switch, Loop. CSS uses only pattern
  tokens (`--s4-motion-<pattern>`); script only `S4.transition.<pattern>()`; components never call `element.animate()` or
  pick a spring. `npm run check:motion` rejects anything else. Never add a pattern without the owner. [0046, 0091]
- **What the scroll leads** has no time of its own and is not a ninth pattern: only the scene pack uses it (`animation-timeline: view()`), only on transform and opacity (`check:motion` reads its keyframes), on a screen, inside `prefers-reduced-motion:
  no-preference` and `@supports`, and the page is whole without it. It never takes the scroll: no snapping, no wheel handler. [0148]
- **Only transform and opacity animate** a surface: never its size (width, height, inset, padding), clip-path, blur or
  backdrop-filter; nothing is cloned. [0022, 0091] **A fill, an ink or a highlight that slides changes size by transform
  alone** (Ink and calm Ink take transform, translate, scale and rotate, nothing else; `check:motion` fails a size or an
  edge on them, `tests/fixtures/bad-ink-size.html`): the button group's ink, the tabs' indicator and the nav bar's and
  rail's highlight are moving windows (`S4.util.win`, `S4.util.winAt`, base.css: four squares, each clipped round at one
  corner of the box and moved by translate), and a determinate progress bar slides its indicator and track by translate
  inside the bar's own clip. [0126] **Where a size still animates, on Morph, each named here** (a shape changing, not
  something sliding): the rail's edge (its width; the app beside it follows), a rail section title's padding, which moves
  the rows under it with that edge (0115; the rail's width already lays the app out every frame, and the padding adds no
  layout of its own: 61 layouts a toggle at 1280 with it or with the titles snapping, layout time within 3 ms; kept, the
  owner's to confirm, 0126), a
  standard button group's pressed button and its neighbours (padding, an icon button's width) and a slider handle
  narrowing under the finger (4 to 2dp).
- **Words at once** [0145]: what a tap or a key brings can be read within 100 ms of the release on a desktop, and the motion happens
  around it. Nothing waits for something else to leave, no content waits for its glass, and a row of things that arrive together is
  25 ms from first to last. What brings words starts two frames in (`--s4-motion-lead`, -32ms), so the first frame drawn has them. On a
  touch screen the pressed control is drawn first and the view comes in the frame after. `test:words` counts the frames.
- **What changes around a view goes with it:** the bar's title cross-fades, gliding over when Back comes or goes; Back and a phone's navigation bar fade out where they
  stood. What stands under tabs of different heights moves at once, with the panel. [0093, 0145]
- One transition per element at a time; a new one starts from where the old one was. Nothing longer than 300ms outside
  Loop. [0022, 0046]
- **Nothing re-wraps mid-motion**: whatever changes size keeps its contents laid out at their end size and is clipped or
  faded by its moving edge (the FAB's label is a one-column grid at its full measured width, `--_label-w`). The page
  checker freezes every motion at 25, 50 and 75%. [0072, issue 190] Nothing jumps at its start or after its end either: a
  rail's rows stand where they stood until the edge moves, and stay where the edge left them (`row jump`). [0115]
- Never re-insert an element while it is touched; never animate it under the finger. [0052] The one exception: a
  discrete slider (`data-stops`) glides its thumb, fill and gap to the nearest stop on the ink spring (the native input
  under the finger never moves); continuous sliders stay under the finger. [0093]
- **Reduced motion**: every spatial spring takes 0ms and the travel tokens go to 0; only fades remain. Loop is still.
  [0046, 0091]
- Nothing slides in from a screen edge as a sheet; nothing docks. Docked bars never emerge. [0043, 0091]

### The patterns
| Pattern | When | Timing (standard energy) | Use |
|---|---|---|---|
| **State** | a control answers in place: hover, press, focus, selected, disabled; a plain fade (a scrim) | color, opacity; 90ms, no overshoot | `--s4-motion-state`; `S4.transition.fade(el, open)` |
| **Ink** | a state fill moves or grows: nav and tab pill, the Ink Track, switch handle, check and radio fill, the row lean | ink spring 250ms, small overshoot; calm 200ms to land exactly | `--s4-motion-ink`, `--s4-motion-ink-calm` |
| **Morph** | a control changes its own shape or size: press to square, a segment widening, the FAB's label, the rail's edge | 220ms; calm (settle) 220ms | `--s4-motion-morph`, `--s4-motion-morph-calm`; `S4.transition.move(el, dx, dy)` for rows after a sort |
| **Bend** | an icon turns into its next state: chevrons, sort arrows | on the ink spring | `--s4-motion-bend`; `--s4-bend: 1` on the icon or its row |
| **Reveal** | content opens in the page and pushes what is below: accordion, expand, a composer, a row's details | box on a calm 300ms spring; content fades in behind, rising 4px | `S4.transition.reveal(el, { open })`; `--s4-motion-reveal-content` without script |
| **Emerge** | glass appears out of its cause: menus, selects, date picker, tooltips, snackbars, questions, floating panels, the palette | ink spring 250ms in; as one piece out, 120 or 180ms (0153) | `S4.transition.emerge(el, { open, from })`; `--s4-motion-emerge`, `-emerge-calm`, `-emerge-content`, `-emerge-delay` (the lead) |
| **Switch** | sibling views: tabs, destinations, steps, a pane on a phone, the next month | the old view goes at once; the new one slides 30px on the ink spring and fades in | `--s4-motion-switch`, `--s4-motion-switch-fade`; `S4.transition.sharedAxis(from, to, dir)`, `enter(view, dir)` |
| **Loop** | waiting: skeleton wave, progress | one slow cycle (`--s4-loop-cycle` 1600ms for an app's own loop) | `--s4-motion-loop` |

[0046, 0091; timings from `components/motion/motion.css` and `tokens/src/motion.tokens.json`]

### Emerge in detail [0091]
- Everything that appears comes out of its cause: its button (menus, selects, the date picker, tooltips, anchored
  questions, a panel from a button or the FAB), or the screen edge it lives at (snackbars, the phone's bottom card, a
  question nothing on screen asked).
- Only the glass layer (tint, blur, line) grows, by transform, from the edge touching its cause: the far edge leads on the
  ink spring with ink's small overshoot, the near edge holds. Growth scales with size (14% of it, 4 to 44px, times
  energy), so every surface lands in the same time.
- **Text never stretches**: the content fades in with the glass, which is two frames ahead of it, so words never stand on the bare page
  (`--s4-motion-emerge-delay`, the lead; an app may set a wait, 0ms or more), rising 4px (`--s4-travel-emerge-content`), a menu's items in turn, 24 ms in all. Words straight in the glass, with no
  element of their own, fade with it as one (nothing is wrapped around them, 0138): give them a `<p>` or a `<span>`.
- **Leaving, words and glass go as one**: the surface itself fades and moves a little way back to where it came from, on one animation, quicker than it came. What hangs
  from its button, a tip and a message slip 8px in 120 ms; a panel, a question, the palette and the bar for picked rows sink 40px to the edge they came from in 180 ms, the
  page's dimming in step; a question lights up the button that asked. No glass layer moves by itself on the way out (WebKit stopped drawing one and left the words). A
  bar that a box in the page would cut steps out of that box, or, where it cannot, slips 8px. The checker fails a word that is more or less there than its
  glass (`bad-leave-glass.html`, `bad-leave-apart.html`); `npm run test:closing` holds every surface. [0153, issues 202 and 226]
- A transition is done when its animations reach their end **by the clock** (`settle` in `components/motion/motion.js`),
  not when the browser settles their `finished` promises, which WebKit can put off for half a second. [issue 210]
- While it runs, the surface hands its glass to a `::after` layer (`[data-s4-emerge]`); at rest it draws its own glass
  again, so every glass rule holds at rest.
- A modal's page dims with `S4.transition.scrim(dialog, open)`.
- An app without `orion.js` uses the travel tokens (`--s4-travel-emerge` 0.86, `--s4-travel-emerge-cross` 0.93,
  `--s4-travel-emerge-content` 4px, `--s4-travel-switch` 30px at standard energy) and the recipe in
  `docs/foundations/motion.md`. `--s4-motion-hover-delay` (350ms) is how long a pointer rests before a tooltip. [GitHub #3,
  #14, #16]
- `S4.transition.follow`, `pop`, `rise` and `tip` are gone in 2.1.0 (aliases for Emerge since 1.3.0; `migrations/2.1.0.json` renames an app's calls to `emerge`); `npm run check:motion` still refuses them in Orion's own code.

### Bend is a hinge [round 0070, issue 191]
- A chevron (`chevron-down`, `chevron-up`) is drawn as two arms (`.s4-arms`, every icon set) hinged at their joint: each
  swings in the plane, they pass through a straight line halfway and land on the opposite chevron, strokes constant. Any
  other two-stroke icon turns in the plane. Never `rotateX`, `rotateY`, a perspective or an upside-down scale
  (`check:motion` fails them; `tests/fixtures/bad-bend-flat.html`).

### Switch clips [round 0070, issue 192]
- While Switch runs, the box the views switch in clips them sideways (`data-s4-switching`), so nothing slides out past its
  card or pane.

### Energy [0056]
- `data-energy="calm|standard|lively"` changes amounts, never patterns: calm takes critically damped, slightly quicker
  springs and 60% of the travel; lively a little more overshoot (7% at most) and 125% of the travel. State, Reveal, Loop
  and the `-calm` patterns never change. Reduced motion still wins.

### Nothing just changes [0093]
- Every visible change on a person's action names a pattern: words a control swaps cross-fade (State,
  `S4.transition.swap(el, text)`); icons bend (chevrons) or cross-fade (`S4.icon.set` does it); numbers roll per digit,
  only the digits that changed, up or down with the value (Switch at digit size, `S4.transition.roll(el, value)`; tabular
  figures; the element's text is always the final value). Used by toggle labels, the copy button, chart and table toggles,
  selection counts, filter badges and counts, board lane counts, the tag counter, slider values and site pricing. The roll
  is calm: a third of a line, the fade leading (the old digit out on State, the new one in on Switch's fade). Never under
  a finger: while a slider's thumb is held its number follows it directly; it rolls only for keys and the exact field.
- Instant only for typing (and what follows each keystroke), under reduced motion (except fades), on a page's first
  drawing and for large data refreshes.
- A discrete slider glides to its stop (above). The track is two bars in a clip (`.s4-slider-track`), the handle rides
  `.s4-slider-thumb`.
- Proof: `skill/orion/scripts/swap.mjs` (page checker and suite) presses every toggle and fails words that change with
  nothing moving (`tests/fixtures/bad-swap.html`).
- **The slider thumb is solid, its value chip is glass** (0095, owner 2026-12-12, amending 0093 part 1): the thumb is the
  solid bar, narrowing to 2dp while pressed, held or not; never glass. The value chip (`data-label`) is standard floating
  glass (tint 75%, blur 8, saturate 150%, one `--s4-glass-edge-line` hairline, `on-surface` text, through the glass
  tokens) that comes out of the thumb by Emerge (the number never scales), sits close above the thumb, never under the
  finger, always centred over it, also at both ends, where it may reach past the slider's row or card (round 0082, owner,
  amending the round 0080 clamp). Only the screen's edge holds it back: if centred it would cross the visual viewport's
  edge it shifts in just enough to keep `--s4-space-2` from it (`--_sh`, from four lengths `slider.js` measures on hold and
  through `S4.util.onLayoutChange`; a slider in its gutters never shifts). While it shows (held, or keyboard focus) the row's own value (a heading's output, an `<output for>`) fades
  and keeps its place, so the value never shows twice. Solid where glass is solid and in forced colors. No other moving part
  (thumb, nav tab, button group, dragged row) turns to glass; the switch knob is not glass at all (0100).
  Proof: `skill/orion/scripts/slider.mjs` (page checker and suite) holds each slider, freezes press and release at
  25/50/75%, and fails a thumb that turns to glass, a chip that is not glass, wraps, is more than 1px off its thumb's centre at the start,
  middle or end (unless the screen's edge holds it in; a chip cut by the screen fails) or is see-through where glass is
  solid, a number that rolls while dragging and a value shown twice (`tests/fixtures/bad-slider-glass.html`,
  `bad-slider-chip-off.html`, `bad-slider-chip-cut.html`, `bad-slider-roll.html`, `bad-slider-twice.html`).
- **A held discrete slider is Magnetic** (0098, amends 0096): the drawn position (`--_vis`: thumb, fill, gap, dots) is the finger's stop plus 30% of the finger's offset from it, gliding to the next stop when the finger crosses the midpoint (the `follow` spring, 140ms, critically damped, keeps position and speed on retarget, stiffer with finger speed), landing exactly on release; reduced motion sits on the stop with no pull; proof: `slider.mjs` and `bad-slider-snap.html`, `bad-slider-follow.html`; every spring name must resolve above 0ms (`npm run check:springs`). Before that, **a held discrete slider keeps up with the finger** (0096): a finger that moves while a `data-stops` thumb is held sets
  `data-s4-following` and `slider.js` chases the displayed position each frame (`--_vis`, `S4.transition.chase`: one frame
  loop on the follow spring, 35ms, critically damped, retargeted with the speed it has, ending exactly on the stop; thumb,
  fill, gap and the stop dots all read it) instead of restarting the 250ms ink glide per stop, which in WebKit never moved
  at all while the change came every frame (and the value bubble's glass and number stop transitioning, so the number is there in every frame, never fading in behind a moving finger), which left the thumb up to six
  stops behind a fast drag. A tap and the keys glide on ink. Proof: the same audit drags the first slider with stops across
  all of them in about 150ms and fails a thumb more than 2 stops behind the pointer or not on the last stop 120ms after
  release (`tests/fixtures/bad-slider-lag.html`).

## 8. Placement and places

### The placement ladder [0047]
1. In place: `.s4-expand`, an inline `.s4-confirm`, add in place.
2. A menu.
3. A pane.
4. A floating panel.
5. A dialog, only when the app cannot go on without an answer.

Do, then offer Undo, instead of "Are you sure?".

### Three kinds of place [0050]
- A **view** (`.s4-view`) is a destination.
- A **page** (`.s4-subpage`, `data-page-open`, `S4.pages`) is going into one thing: Back in the bar, a title, a URL
  `#view/page/id`, the Back gesture. A page for an id that is not there calls `preventDefault()` in `s4-open`, so the URL
  never names what is not shown. [0050, 0076]
- **Acting without leaving** is the placement ladder. Never a dialog for reading.

### Layers: dialogs, questions, panels
- **A dialog only asks a question the app cannot go on without** (delete for good, leave unsaved work, a permission), with
  two or three named answers. Never one answer, never a form. [0064] **The safe answer is neutral whatever the accent; a
  destructive answer is the one filled answer, in the error color** (write it `tonal` + `error`: Orion fills it, and leaves it
  pale beside a filled Save). The page checker fails either (`bad-question-answers.html`). [0141]
  In a form, an expand or a floating panel, Cancel is `text` beside the filled main action (what every template writes);
  whatever opens a destructive question is tonal `error` too, never a filled red button (round 139). [0064, 0066]
- **A question a button asked hangs from that button** from 600 wide: a small floating glass card aligned like a menu
  (`S4.position`, gap 8), flipping to stay on screen, no arrow, no scrim, float tint; focus held inside; Escape, Back or a
  click outside is Cancel, with focus back on the button. The anchor is `opts.anchor`, `opts.from` or the trusted click
  that opened it (a menu item's question hangs from the menu's button). [0090]
- **Under 600, and on every width for a question nothing on screen asked**, it is the **bottom card**: inset 16, bottom
  corners `--s4-shape-screen` minus the inset, answers filling the width, over the scrim, dismissed by a tap outside, a
  swipe down, Escape or Back. Automatic; never position a question by hand. **Never centred in the window.** [0064, 0090]
- Modal panels on a phone have a grabber and a scrim that follows the drag; dialogs do not. [0066]
- **Sheets are floating glass panels** that emerge; nothing slides from a screen edge, nothing docks. [0043, 0091]
- **Tool panels** (filters, an inspector) take `data-modeless`: from 600 wide no scrim, the page stays live, controls act
  at once, no Apply. Task panels (a form you save or cancel) and all dialogs are modal; on a phone every panel is modal.
  [0054]
- **Danger zones** are neutral panes with a `tonal` + `error` button; the dialog carries the weight. [0066]

### Floating layers stay on their anchor [issue 215]
- **An anchored floating layer follows its anchor** while the page or any scroller scrolls, and while the window resizes:
  menus (a button's, a select's, the Copy All As formats, a submenu beside its item), a rich tooltip, an anchored question
  (a dialog hung from its button, 600 wide and up) and the date picker. `S4.position` remembers the anchor and its options;
  core places every open layer again on each scroll (capture, passive) and resize event, which the browser sends once a frame.
  Nothing is positioned by hand and a component never listens to scroll for this. `S4.position` puts the layer on whole
  device pixels, and a select's list takes its field's width rounded up to one, so the glass's one-pixel edge (0088) stays
  one crisp line at rest and while Emerge holds it. [round 141]
- **When the anchor leaves the screen** (outside the window or out of a scrolling pane it sits in) the layer gets
  `s4-anchor-out`: a menu and a rich tooltip close (focus goes back to the anchor without scrolling it, never to `<body>`);
  a question and the date picker keep following (they are held open by what they ask). A plain tooltip is not anchored: it
  goes when the pointer leaves. `tests/follow.mjs` (`npm run test:follow`) proves it. [issue 215]

### Back
- Back restores the view's scroll and focuses what opened the page. Back and Forward change the screen. [0065, 0076]
- **The last call wins.** An app's views and pages are one stage with one change running at a time: a click on the
  navigation, `S4.app.go`, `S4.pages.open` or Back takes over from a change still running, from where it stands. Once it
  settles the screen, its title, the highlight, the address and the focus agree. A click on the highlighted item puts its
  view back if another one shows. `S4.app.go` writes the address itself, also for a view with no navigation item. The
  address of a page names its view, and going back to an entry brings back its own page and id. `test:navigate`. [0141]
- **Navigation answers.** `S4.app.go`, `S4.pages.open`, `back` and `home` return a promise: true once the screen can be used (it shows
  and has its focus; its slide may still be landing), false when it will not come (a later call took over, a handler refused, no
  such view or page, nothing to go back to). Code that needs the new screen waits for it, never for a timer. [0145]
- **Back or Forward with a layer open** (dialog, palette, modal or tool panel) closes the topmost one as Cancel and nothing
  else; the address and the view stay. A layer never adds a history entry. Built once in `dialog.js` for every layer
  opened through `S4.dialog`, `S4.sheet`, `S4.palette`; core hears Back first and hands it over, so a page or a detail under the
  layer never hears it. A menu is no layer: it goes with the detail or the page it hangs in. One still on its way out is done at once. [0089, 0153]

## 9. Components by family

90 components in eight families (the hub's count, from `GROUPS` in `scripts/build.mjs`), plus `core`, `base`, `glass`,
`motion` and `icons`. Each folder has `.css`, `.js` where needed, a reference page and a README (rules in
`components/CONVENTIONS.md`). Key rules per family:

### Actions (button, icon-button, button-group, fab)
- Buttons are filled, tonal, elevated or text; one filled main action per screen (see §2). [0023, 0070]
- **Button group or tabs or chips** [0059]: swaps what is on the screen = tabs; changes a value or how the same thing is
  shown = a button group; narrows a collection with possibly many options = chips. The page checker fails a group that
  swaps panels and tabs without panels.
- **Connected button groups are the Ink Track**: a filled track, the neutral selection slides on Ink with a calm-Ink
  trailing copy; multi-select fills in place and fuses neighbours; on glass the glass is the track; the selection is the
  inverted neutral pill; its labels change under the pill (copies of the labels ride in the ink, `aria-hidden`, held on their
  options by the opposite transform; both copies of the pill carry them, the front hiding the back's words). [0059, 0082,
  0111, 0112]
- **A neutral toggle stays neutral** [0085, 0105, 0111; GitHub #21]: a `data-color="neutral"` toggle button selects with the
  inverted neutral pill a selected chip and a group's option are (`inverse-surface`, filled or tonal), unselected
  it is a neutral fill; only an accent toggle selects in the accent (tonal: `secondary`). A column of on and off states in a
  table is checkboxes, not toggle buttons.
- One tonal tool per toolbar. [0065]
- FABs are glass in their own color (§6). The rail's FAB label sizes freely. [0025, round 0070] An extended FAB's label is
  one line at rest: its words never wrap, their width is read with a Range and read again when a face loads, the text or
  the room changes; only a label too long for its room wraps (`data-s4-wrap`). [round 0072, issue 200]
- No hover halos: controls answer in place. [0043]

### Navigation and shell (app, layout, page, top-app-bar, nav-bar, nav-rail, tabs, toolbar, search, desktop, menubar, doc-tabs, statusbar, commands, breadcrumbs, pagination, stepper)
- **A page stands where it will stay from its first paint:** from 1200 an app keeps the open rail's width free before its script runs, and the
  rail's first answer is no move. An app whose rail starts collapsed there says so in its markup (`data-rail="collapsed"`). A resizable split's panes stand in their columns before
  the grip does, a chart keeps its room until it is drawn, and so does an upload's zone. What an app's own script fills keeps its place too (rows in the markup, a
  `min-block-size`, a state that does not show first written `hidden`): the page checker fails a layout shift over 0.05 while the page loads (`bad-load-shift.html`, `bad-board-rail.html`). [0144]
- The rail is rows with a hamburger and a solid main action; its items scroll between a fixed header and footer. [0043, 0086]
  Collapsed, a section title is a 16dp gap; its padding opens and closes with the edge (Morph), so the rows under it glide
  and never jump when the rail starts to expand or once a collapse has arrived; the mid-motion pass fails a `row jump`. [0115]
- The top app bar's leading slot is `on-surface` with no weight of its own: a component in the bar (a filled button, a chip)
  keeps its own colors. [GitHub #19] The title is written in a `.s4-app-bar-title-group`; a title written bare still has the title's place, so the
  Back that an open page or detail brings stands beside it. The checker fails a control that lies on a title, also in the bar once Back is in it (`titles.mjs`, `bad-title-covered.html`). [0152]
- Tabs are the navigation family: no tray, labels on the surface, a neutral indicator (`on-surface` at 34% light, 24.5% dark with white words
  over what the tabs sit on, 2:1 or more from it), an `on-surface` heavier selected label (7:1 on the indicator), every tab
  has a panel. [0113]
- **Navigation you can see** [0113, 0114]: the nav bar's and rail's current destination is the accent at full
  strength [0143], `--s4-color-nav-selected` (with a seed `primary`; in Mono `--s4-color-current`, the mid gray of 0130), 3:1 or more from the bar,
  its label and icon `--s4-color-on-nav-selected`, 4.5:1 or more in this one place (7:1 in Mono): with a seed the accent itself from its
  own palette, tone 90 in light and 20 in dark, never white, black or gray (Mono: `--s4-color-on-current`); unselected labels
  `on-surface-variant`. **Labels change under the highlight** [0114, as 0112]: the highlight is drawn over the items and
  carries a copy of each (`S4.util.inkCopies`), held still by the opposite transform, so a label and icon change exactly
  where it covers them; the real ones never change color, no timed recolor; the current destination's ring is drawn over it,
  inside the highlight in the highlight's label color (`--s4-color-on-nav-selected`; the accent ring there was
  1:1 to 1.5:1). [0115] The items of a bar or rail with the highlight are not stacks of their own (`isolation: auto`), so
  that ring paints over the highlight (round 127: isolated, it sat under it and never showed). The icon on the highlight is
  the label's color in both of its tones: its duotone part at 68% (3:1 or more on the highlight, 1.5:1 from its strong
  part). [0124]
  `check:accent` proves it in every scheme (and the label's hue); the page checker fails a highlight under 3:1, a current
  label or icon under 4.5:1 or with no hue on a seeded highlight, an icon whose duotone part is under 3:1 on it, a current destination's focus ring under 3:1 on it or inside a stack of its own (`bad-nav-ring-under.html`, `bad-nav-icon-gray.html`), a recolored or
  late label, copies off their items, a tab indicator under 1.8:1. A nav tab's hover, focus and press layer is exactly the selected highlight's box.
  [0059, 0073]
- A stepper moves on State (round 125, under 0093): its dots' fill and color, the track and the labels' color transition, the
  label a phone shows fades in (the others fade out where they are, still read out), and a dot written as its number in a span plus a
  check icon cross-fades them when its step is done; moving a step is only `data-state` and `aria-current`. Rewriting a
  dot's content changes at once and the mid-motion pass fails it as a snap. The done dot's check is `tick`, a plain check in
  `inverse-on-surface` on the `inverse-surface` dot (a check in a circle read as a circle in a circle; round 132, GitHub #38).
  The current dot is `primary`; in Mono `--s4-color-current`, and so is the current page of a pagination (`inverse-surface`
  with an accent). [0130]
- **The nav bar's highlight under 600** covers the current item's icon and label with 10px of the bar above and below it
  (the item's top padding less 2, its bottom padding less 6; it sat 6px from the bar's edges), inside the 80 bar, before the
  safe area. [round 132, GitHub #38]
- A site header never opens with a nav item selected: the home page marks none; a page that is one of the header's destinations (pricing, the blog, docs) marks its own link `aria-current="page"`, as the templates do. [0066]
- An app grid names its column (`minmax(0, 1fr)`); children of `.s4-stack` and `.s4-split-pane` may shrink. [0073]
- `data-resizable` splits. [0051]
- Under 840 the top app bar names the open item by the split's `data-detail-title`, read again whenever it changes while the
  detail is open (the title cross-fades). `data-sticky="fill"` makes a sticky pane as tall as the window under the bars, with
  its last part (a composer) at the bottom; a plain `data-sticky` pane is as tall as what it holds. A third pane
  (`data-join="extra-large"`) joins from 1600 only. [0133, issue 56]
- **Where one pane replaces the other, the focus goes with it** [0050, 0152]: to the detail pane, and back to the row that opened it, in an app and in a split on a page of its own; from 840 it stays on the row. Since 1.0.0 it fell to `<body>` when the list was hidden. (`test:regress`)
- **One Back** [0093, 0152]: under 840 the pane's own `data-split-back` button steps aside, with a row that holds only it, wherever the top app bar shows Back for that detail; where no bar shows one it stays. From 840 it is gone. It leaves no empty row and takes no focus. (`test:regress`)
- **A table beside its detail** [0152] is a split whose first pane holds the table and takes the width (`--s4-split-list: calc(100% - 22rem)`, so the table keeps 600). Its rows say `data-split-open`, the open one `aria-current="true"`, inverted like every
  open row (0143), with no mark under 840 while the table stands alone (0085). The detail opens on the table's own `s4-select`, so a checkbox, a menu or a click that picks never opens it. The recipe is in `patterns.md`; `test:regress` runs it from there.
- **Never a split in a split** [0147]: a split keeps no smallest size. Three or more panes people arrange are a `.s4-workspace` (§11). The page checker fails a split's pane under 200 px.
- **A view that fills the window** [0146]: `data-fill-view` on the `.s4-view` and on each part in it that takes the rest and scrolls (a table's wrap, a list, a
  `.s4-split`, whose panes scroll each on their own). The page does not scroll. Under 600 wide or 480 high it scrolls as ever. In a workspace the pane is the view:
  `data-fill-view` on the `.s4-workspace-pane` and on the part that fills it, at any size; in a pane too low for it the part keeps 192 and the pane scrolls [round 162]. Never `:has()` rules on the shell for it. More in it
  than fits with no part that scrolls fails the page checker.

### Containment and data (card, pane, list, table, stat, meter, board, description-list, divider, avatar, accordion, expand, empty-state, states, direct, filter, tree, chart, spark, ring, milestones, timeline, month)
- A card's parts stack. A row inside a card (a title beside a meter) is a `.s4-row` in its `.s4-card-body`, the part that
  fills the rest `flex: 1`; never turn the card itself into a row. A card is a box (0109): it takes its width from where it
  sits, so a parent that sizes its children by their content gives it one. [GitHub #23]
- Lists are inset on every side; table rows are flat bands. [0043]
- List rows hover with **Edges Lean** (own box per row, scale from `--_lean`), never a travelling highlight. [0044]
- List dividers sit in the gap between rows, inset, and fade beside a hovered or selected row. [0045]
- **Sections you can see [0106]:** a segmented list in a pane, card, dialog or sheet steps its rows 8% of on-surface from that
  container (`--s4-row-fill`; on the bare page they stay `surface-container-low`, white in an app), so rows never share the tone of what holds them.
  A group inside a pane, card or view has a heading: `.s4-list-subheader` inside a list, `.s4-group-title` above one (title-small,
  emphasized, `on-surface`; more room above than below: 24 and 8 in a pane); a heading is never body text. A line of text (`p`,
  `h1`-`h6`) directly in a `.s4-view` or `.s4-content` puts 16 before the block under it, so text never touches a pane, card or list.
  A plain list in a pane or card takes `data-dividers` or `data-style="segmented"`.
- **A section's heading outranks what is under it [0143]:** `.s4-section-title`, and an h2 or h3 in a `.s4-section-head`, is 18, bold, `on-surface`; a
  pane's title is 16 at 600, the page's 22 or more. Never a muted or medium-weight heading over rows whose names are in the full text color.
- **Pieces Orion supplies to apps [0107]:** a heading with an action is `.s4-section-head` (core): the heading, then one
  `data-variant="text" data-color="neutral"` button at its end (its focus ring stays inside the box); it wraps under on a narrow box. A
  week is `.s4-month[data-week]` (data pack): one joined tonal track, days 48 tall, `data-icons` for an icon under a day,
  today the one filled day, a tapped day a neutral selection; a band does not show on a week. **Picking a day** is
  `.s4-month[data-pick]`: a tapped day stays picked, in the inverted neutral of a picked chip (`inverse-surface`), never the
  accent; `data-disabled` (dates), `data-disabled-days` (weekdays) and a full-date `data-min`/`data-max` dim the days that
  can't be picked (`aria-disabled`, a tap does nothing). [0133] **One solid disc a month:** while another day is picked today is
  a pale wash of the accent under a bold number (with nothing picked it is solid, in Mono the where-you-are gray). [0141] A picture that may be missing
  or fail is a frame with `data-fallback` (inputs pack) holding the `img` and one quiet tile (`on-surface` 8%, an icon, a word
  where there is room); the photo fades in with State once loaded.
- `.s4-meter` is a labelled track; `.s4-board` is lanes of cards (Alt+arrows, add in place, never drag-only). [0063]
- In tables an empty checkbox is the same pale patch as everywhere. [0143, replacing 0063's dot]
- **A bar's round end takes at most half its length** , and a bar shorter than its thickness takes a
  square end with corners a quarter of its length: a short bar is a stub, never a half disc. **A name above its bar is never crossed by a line:** the axis and gridlines break where they would run
  through a bar's name (`npm run test:charts` measures both at 390 and 1280). [round 132, GitHub #38]
- **An avatar's status dot** is `--s4-color-success` (online), `error` (busy) or `on-surface-variant` (away), never the
  accent (in Mono it was black); it sits inside the disc touching its rim at the bottom end (the disc's clip never cuts it)
  and is ringed in the surface the avatar sits on (`--s4-surface-here`: a card's, a pane's; the page's otherwise). [round 132]
- **One chart, one drawer [0118, 0140]:** every `.s4-chart` is drawn by the charts pack, which needs no other: `line`, `area`,
  `column`, `bar` side by side or stacked (`data-stack`), `donut`, `scatter`, `histogram`, `heat`. A small line beside a number is
  `.s4-spark` (its own pack); one reading against a whole is `.s4-meter` or `.s4-ring`. No candles, networks or maps.
- **A chart never says something that isn't true [0140]:**
  - Missing is missing: `null`, `NaN`, an empty place and a word draw nothing (a gap, an empty place), read No Data, and count
    in no total or scale; the description says how many. A zero is a zero. Zero is on the value axis (`data-base="fit"` for a
    line whose zero means nothing).
  - Time to scale: labels that are all ISO dates make a time axis; dates stand at their true distance, in order, written by
    `Intl` in the page's language; months stand a month apart; `data-axis="even"` turns it off.
  - No two labels touch, on either axis, at any width; the first and the last stay (GitHub #46).
  - Nothing is left out unsaid: past six series a stack or a donut folds the smallest into a named Other, any other chart shows
    six and says "6 of 9 series shown"; the table has all. What cannot be drawn truthfully shows its table and warns.
  - Many points are thinned to the first, lowest, highest and last of each pixel: the same picture, 54 nodes for 5,000 points.
  - One drawing for each call, none while hidden, one when first shown; one style pass to measure it (GitHub #52, #53).
    `npm run test:charts` counts both, and a draw that measures each label, or draws twice, fails it.
- **How a chart looks [0118, 0140]:** fully round data ends (columns 16 wide at most, bars 20 thick, 12 each side by
  side; stacked parts a 2px gap, the round end on top), lines a monotone curve at 60% (never past a value), gridlines
  `outline-variant` at half strength with a firm zero line, Inter tabular figures, one number on what matters (HTML, so it
  rolls). Lines and bands to read against (`data-refs`) are dashed `on-surface`, named at the end, and stand on a line of the
  surface where they cross bars. A scatter's series differ in shape as well as color; a heat grid is five steps of the accent.
  Reveal once when first seen after the page's first drawing (transform and opacity; a line uncovered by a clip that
  grows by transform), numbers roll on new values for the same labels, new labels and reduced motion instant. Every chart: an
  image named by its title with a `<desc>`, focusable, arrow keys point to point (Home, End, Page Up and Down, Escape), a tap
  or a finger drawn across shows the readout, a table of its numbers behind the Table button, made when it is opened; names wrap
  above bars rather than being cut. The readout stands above the marks where a chart is read along its axis, inside its
  chart's width: its parts wrap rather than run past the
  screen's edge (round 136; `tests/charts.mjs` reads every chart's first and last point at 320, 390, 500 and 768). A table elsewhere replaces the chart's only when `data-no-table="#id"` names it.
- **A table's columns are measured as they are drawn [0140]:** fitting reads what a column's `cell()` writes, not the raw value
  behind it, so a cell with a name, a mark or a unit is never cut (GitHub #43).
- Made from Orion's rules for apps: `.s4-ring`, `.s4-milestones`, `.s4-month` (marks: today, dot, band, flag),
  `.s4-timeline`. [0053]
- **Hero figures [0102]:** `.s4-amount` (data pack): tight tabular display figures (`data-size="hero"` display-large; otherwise the
  holder's size). The currency and a unit are half size and `on-surface-variant`; **decimals are the whole part's size and color**,
  so a dollar value reads as one number (the page checker fails smaller or quieter decimals,
  `tests/fixtures/bad-amount-decimals.html`). A tinted up or down mark (a shape and an `aria-label`, never color alone) sits
  beside the change figure; a short-lived delta ("+$42") fades about two seconds after the figure rolls
  (`S4.amount.set`; reduced motion: no fade, it still shows for the same time; the value is said through `S4.util.say`).
- Tables at scale, filters, tree, selection: §10.

### Content (prose, message, assistant, code, copy)
- `.s4-code` with fixed `--s4-syntax-*` colors. [0061]
- **Copy [0099]:** a copy box (`button.s4-copy`: label, value, icon) is one button: tap, click, Enter, Space or (focused,
  nothing selected on the page) Ctrl/⌘ C copies; solid, neutral (`surface-container-high`), never glass, no control inside.
  After a copy only its icon moves: it shrinks and pops to a check (Shrink and Pop: transform and opacity, Morph out, Ink in; back, calmer) and the box does not flash (0099, 2026-12-16); a polite live region says what
  went. Long unbroken values wrap between their parts, never truncated, whenever they are written [0137]. A field with `data-copy` gets a trailing Copy once it
  has text (its place kept while empty, so nothing shifts). Copy All (`data-copy-all`): one format by default (values one per
  line), another single one by `data-copy-format` (`labels`, `row`), a format menu (`data-copy-formats`) only as a rare
  opt-in; **the same rule for any export (CSV, Excel): one format by default, a format menu only as a rare opt-in.** A batch is
  `.s4-copy-list` with Copy All; generated text has a neutral New beside the box (`.s4-copy-gen`, `data-copy-new`,
  `data-generate`). The page checker fails a `.s4-copy` that is not a button or has no value or name.

- **An assistant** [0149]: `.s4-assistant` around the chat's own thread and composer, `S4.assistant(el, { ask })`; the app hands in text, steps and sources, Orion knows no service. The end stays
  in view while the person is at it and is let go at the first scroll up; one way back, Latest. Formatted text is read again as it grows and only what changed is touched. **Text from a model is never
  HTML:** a small part of Markdown becomes a few known elements, links are `https:`, `http:` and `mailto:` only, a picture is its words.
- Stop stands where Send was. A stopped or failed answer keeps its words, says which, and offers Try Again; an earlier try is kept as a version. [0149]
- **Before it sends, pays, deletes or publishes it asks in the thread** (`answer.approve`), never in a dialog: the whole message or consequence in the normal text color, two answers named by what they do,
  the choice and its time kept as a record. While it waits nothing runs, the line says "Waiting for your answer", and a new message leaves the question undone. Enter in the composer never answers. A pointer's
  press counts only when it began after the card had stood still for half a second, and one that did not says so, in words and aloud; a key counts at once. [0149]
- The thread is no live region: whole sentences are said every three seconds, code and tables by their size, the end once; an answer never moves the focus. State is said in words: no sparkle, no glow. [0149]

### Websites (site): §14.

### Inputs (form, text-field, combobox, tag-input, number-field, code-field, upload, time-field, rating, date-picker, chip, switch, checkbox, radio, slider, swatches, color-field, password, inline-edit)
- Fields are filled, corner 12 (8 on `firm`); errors keep the field's normal fill and say so in words. [0024, 0043]
  The whole field is the hit area: `text-field.js` focuses the control on a click anywhere in it, and with no script the label
  (with its `for`) spreads a layer under the field's parts, so a click on the padding or the label's row still focuses it; a
  click on the helper text never does. [GitHub #22]
- A checkbox's and a radio's native input covers its 40dp control and takes the click itself; the label widens the touch
  target to 48 and covers the words. [GitHub #18]
- **Selects open the glass menu**; the list hangs from its field's start edge, at least its width, below with the standard
  gap or above when there is no room. [0024, issue 193]
- **A scrolling chip row [0104]:** `.s4-chip-set[data-scroll]` is one line that scrolls sideways (scrollbar hidden, touch
  and wheel), never cutting a chip at rest without a cue: the side with chips out of sight fades into the surface (a mask,
  never a shadow, like the table cue) only over chips mostly out of view: a label that is in view is never faded (`--_fl`, `--_fr`, at most 24px, 0105), and it is gone at the ends or when the row fits; Tab
  scrolls the focused chip fully into view; right-to-left mirrors it. It is the same chip set: single, clearable, multi,
  input chips and `s4-change` behave as before (`tests/chip-scroll.mjs`).
- **A chip stands off its surface [0105]:** every chip's fill is at least 1.1:1 against what it sits on (an elevated chip is a tint of the text color, not the card's own fill); the page checker and suite fail one that is not (`tests/fixtures/bad-chip-invisible.html`).
- A chip never changes size. Small things are pills, except the checkbox (§4). [0023, 0043, 0092]
- **The switch knob speaks in color [0100, amends 0097]:** never glass. At rest the solid knob of 0043 (off h/2, 3h/4 with icons,
  in the off handle color; on 3h/4 `on-primary` on the primary track). Unchecked and hovered (a pointer), pressed (`:active`) or
  travelling (`data-s4-moving`, set by `core.js` from `change` until 70% of the ink spring), it is the on size in the accent
  (`primary`, the color the track turns when on; `on-primary` would vanish on the off track), at the off place on the unchanged
  off track. Checked, it is `on-primary` at the on size, travelling to the on side included. Turning off, it keeps the on size
  while it travels (accent on the now-off track) and turns to the off size and color only on arrival. An on switch does not
  change on hover or press. One 3h/4 box scales (Morph), recolors (State) and travels by `translate` (Ink); reduced motion is
  instant; forced colors keep their system colors. Proof: `skill/orion/scripts/switch.mjs` (page checker and suite;
  `bad-switch-knob-size|color|checked|stuck|glass.html`) and `check:accent` (the `primary` knob is 3:1 on the off track in
  monochrome and every accent scheme; the `on-primary` knob it replaced fails the same sweep).
- A number a person types is refused with `aria-invalid` and a message, never coerced. [0076]
- No script ever puts the cursor in a field (§12). [0049]

### Feedback (badge, status, progress, banner, skeleton, reward, snackbar, tooltip)
- Statuses are tints (§2). Snackbars and tooltips are glass and emerge. `S4.snackbar` gives focus back to what had it.
  [0042, 0065, 0076, 0091]
- A badge host beside other things (not alone in a button or the nav's indicator) is as wide as its icon and the number past
  it, so a number never lands on what is next to it; the page checker fails one that does (`bad-badge-spill.html`). [round
  132, GitHub #38]
- Small rewards. [0051]
- **Over content [0097]:** a jump pill (`.s4-jump-pill`, `S4.jumpPill`), media chips and a play strip over a picture
  (`.s4-media-overlay`), the fast-scroll index and its bubble (`.s4-index`), a chart readout (`.s4-chart-tip`) are glass at
  fixed sizes (the small glass family, §6). Controls over a map or canvas are glass buttons and a glass pill (pattern, `components/map-overlay/`; no map
  component). `skill/orion/scripts/floating.mjs` fails one that is not glass.

### Overlays (menu, dialog, sheet, palette)
- Menus emerge from their button, their items in turn, 24 ms in all. [0091, 0145]
- Dialogs and sheets: §8. The palette: §10.

## 10. Behaviours

### States and forms [0051]
- **Cursors are the system's:** what you click shows the pointer (`cursor: pointer`, buttons, copy boxes, cells that copy), text the text cursor, a handle the grab or resize cursor it does; never a cursor that names a verb (`copy`, `cell`, `crosshair`, `alias`): they draw as old, unrelated arrows. [issue 216]
- `.s4-states`: loading, empty, error, offline for every list and pane. `S4.states.load` rejects as its promise did, but
  a failure the app never catches is not an unhandled rejection (the error part answers it); rows drawn in its `.then()`
  are there on the ready part's first frame. [0133]
- **Ready:** `S4.ready` is a promise that resolves with `S4` once every component is set up (after `DOMContentLoaded`); an
  app reads a component's value at startup inside `S4.ready.then(...)`, since its end-of-body script runs first. [0133]
- `.s4-form`: errors on blur, autosave, Undo.

### Direct manipulation [0051, 0052, 0076]
- `components/direct/`: reorder with a finger, swipe, select several. **Never the only way to do a thing**; every
  direct-manipulation action has a keyboard path (swipe actions take Tab; Shift+Space starts selecting).
- Undo restores an item at its original index (`table.remove` then `table.restore`); several pending Undos each stay
  undoable. [0076]

- **Precise controls go by where the finger is.** What picks a value or a place (a slider's value or stop, a reorder's landing
  spot, a swipe action that commits) decides on the input's position at release, never a fast throw, and settles smoothly to
  what the input chose. A gesture that opens or closes something (a dialog or panel swiped down) may use a flick (owner refined,
  2026-12-14). Native scroll momentum is the system's. [0101]
- **Rounded while reordering.** From the lift until the drop has settled, every row of a `[data-reorder]` list is fully rounded
  (`data-reordering`; a segmented list's rows take the group corner), so nothing goes small or square as rows change places;
  the radius never animates. [0101]

### Selecting several [0078]
- One selection model (`components/core/select.js`, `S4.util.multiselect`) drives every collection that selects several:
  `S4.table` and static `.s4-table`s with a select column, multi-select `.s4-tree`s and `.s4-list` listboxes,
  `data-selectable`. Never hand-roll selection; the page checker fails a multi-select collection without
  `data-s4-multiselect`.
- Click selects one; Shift+click the range from the anchor (replacing the last range); Ctrl/⌘+click one more;
  Ctrl+Shift+click another range; a row's checkbox one more. Shift with Up, Down, Home, End, Page extends; Ctrl with them
  moves only. Space, Shift+Space, Ctrl/⌘+A (every row the filter shows); Escape clears when nothing else took it. Touch is
  unchanged; single select ignores range keys. Rows, never cell ranges.
- Selection is data (ids): it survives virtual rows, sorting and filtering; hidden selected rows are counted ("N Not
  Shown"). A mouse click on a data-table row selects it (open by its link, Enter or double-click). Every change is said
  through `S4.util.say`.
- **Tables that copy (opt-in) [0099]:** without `data-copy-cells`, `data-copy-range` or `data-copy-rows` a table is unchanged.
  `data-copy-cells`: a tap or click on a value cell copies its plain text and flashes it, and neither selects nor opens the
  row (rows: checkbox, Space, selection keys, Ctrl/⌘+click; open: link, Enter, double-click); a click ending a text
  selection, on a control, or with Ctrl, ⌘ or Alt never copies; Right from a row enters the cells, Enter copies, Escape
  returns. `data-copy-range`: a rectangle by Shift+click, a mouse drag across cells or Shift with the arrows (never
  drag-only); there cell ranges are allowed (amends "rows, never cell ranges"). Ctrl/⌘ C (no text selected): the range, else
  the selected rows, else the focused cell; `[data-copy-selection]` copies the selected rows. Rows and ranges go as TSV
  (Excel quoting) and an HTML table, so they paste as a table in Excel, Sheets and Numbers. Headers never copy.
  **They look like Orion (owner, 2026-12-14):** a range is one rounded shape over its cells' rectangle (`.s4-copy-shape`,
  inside the grid lines by `space-1`, `--s4-shape-list-segment`, the neutral selection fill, no row line across it); one
  cell's hover, flash and keyboard ring (`:focus-visible` only) are the cell's own rounded layer, concentric with a range;
  a copied range or copied rows flash as one rounded shape per run of touching rows. State only; the text never moves;
  forced colors draw a Highlight outline on the same shape. [0099]
  **Clearer feedback (owner, 2026-12-14, round 99):** only the cell hovers (the row draws no hover or press; a keyboard-focused
  row keeps its focus layer; ticked rows keep their look); nothing hovers mid-drag or over a fresh copy; a copy fills what
  went under its text in a stronger neutral (`on-surface` at 1.5 x `--s4-selection-neutral-opacity`, 18%, no hue, never an
  accent job; the owner's pick, 2026-12-14; copied rows drop their selected fill and take the table's text) for 1.5 s, with a "Copied" pill: the tooltip (glass, 0042/0097, hairline
  0088, Emerge from what was copied 0091) with a check, "Copied" / "Copied 9 Cells" / "Copied 2 Rows", above (below where
  there is no room), inside the window, one at a time, describing nothing (the live region says it); reduced motion: at
  once. `S4.tooltip.show(el, words, { icon, ms })` in core. The copy box and a field's Copy keep the check (Shrink and Pop), without a flash.
  It is one table: the layer changes nothing else (proved on the table page with copying on). [0099]

### The selection bar [0085, 0097]
- When rows are picked, `.s4-selection-bar` is a floating glass bar near the bottom at its own fixed size (56 tall, at most
  `--s4-selection-bar-max` 640 wide), a child of `.s4-app-body` after the content, never in the top app bar. It sticks above
  the nav bar on a phone and is centred over the content pane on a wide window. It emerges from the bottom edge. Its count
  rolls, Clear and Escape end selecting, and `S4.util.release` runs before it hides what holds focus (0076, 0085). The
  page checker and suite fail a selection bar docked in a top bar (`tests/fixtures/bad-selection-docked.html`).

### Data at scale [0061, 0065, 0067, 0083, 0146]
- `redraw()` draws the rows on screen again (what `cell`, `row` or `detail` would write has changed), the focus where it was. A stacked row carries its hover, focus and press layer whole, and its checkbox stays in its corner when the row has the focus. [0152]
- More than about 50 rows, or rows from data: `S4.table(el, opts).setRows(rows)` (virtual rows, a real `<table>`, the
  identifying column `data-pin`ned; `data-resizable`, `data-key`, `data-column-menu` for daily tools; `data-edit` only for
  short values, with Undo).
- Only the rows in view are drawn, and the one with the focus, alone, however far it is scrolled away (`test:table`, part 15). [round 162]
- Data tables are the grid pattern: one Tab stop for the header and one for the body. They say their header keys (Up from
  the first row, then arrows) in an `aria-description` and a `p.s4-table-hint`; keep both. On a touch screen the hint shows
  after the first navigation key.
- Phones stack rows; `data-layout="scroll"` only for numbers compared across a row.
- Low-priority columns fold away when the window is too narrow (`th[data-priority="1…5"]`, highest folds first; the
  scanned column has none); folded columns are unticked "Folded to Fit" in the Columns menu and shown in a row's details.
- A table that hides columns to one side fades that side into its surface inside the pinned columns (`.s4-table-cue`,
  never a shadow). A focused row's ring is drawn by its cells, visible on all four sides over pinned cells.

- **Work in it all day** [0146]: `data-cells` on the table (the cells pack) makes one cell current: typing, Enter or F2 edits, Enter and
  Tab save and go on, Escape puts back. `options.parse` turns text into a value or refuses it with words that stay on the cell with what was typed.
  A click picks a cell, not the row. Without the attribute nothing changes.
- A block of cells wears the strong neutral of a picked row, 1.8:1 or more from the row in every scheme, words 7:1 (4.5:1 on a picked row). [0124, 0146]
- A paste that will not all fit, or has values that are refused, asks before it writes; the question stands beside the block, never over it. Paste
  and fill are one undo step each, and fill has a key and a button as well as the handle (8 to look at, 24 to take). [0146]
- `data-dense-rows`: rows 28 high for a mouse only; every control still takes 24. It is not a density dial. [0146]
- `data-fit-columns`: text columns squeeze to their longest word, then fold by priority, then the table scrolls with the `data-primary` column in place.
  **A column out of sight always says so** ("2 Columns Hidden", which opens the Columns menu); a copied row has its folded columns, and a copied block or range says how many hidden ones
  it leaves out. [0146]
- Every table method, option and event is in one list (`components/table/README.md`) that `check:api` holds against the code both ways. [0146]

### One history [0146]
- `S4.undo` is the one history: the app (`S4.undo.add({ label, undo, redo, el })`), tables, boards, reordering and every snackbar with Undo write to it. Off until a page
  asks (`<html data-undo>`, a table with `data-cells`, the first `add`).
- mod+Z, mod+Shift+Z and Ctrl+Y never act while someone types in a text field, also when they are an app's command, unless the field says
  `data-undo="app"`. A step made in a dialog is taken back only while that dialog is in front. What was undone is said.

### Filters [0061, 0070]
- Narrowing a collection is `.s4-filter`: views and filters as chips, a tool panel with counts, state in the address
  query, never an Apply button. No pressed chip at rest.

### Commands and the palette [0051, 0062, 0067, 0087, 0146]
- A desktop app writes every action once in `S4.commands`: menus, the menu bar, shortcuts, `data-cmd` buttons, the palette
  and a shell's native menu all read it.
- `S4.palette` opens with mod+K. The cursor goes into its search field only for the person's own act: the shortcut, or
  their own trusted click on a search button (§12).
- The app's own things come from `S4.palette.source({ id, group, find })`: commands show at once and results under them when they come; only what still matches
  stays meanwhile, a late answer to older words is dropped, the picked row stays picked, and a failure says so with Try Again. [0146]
- A control's shortcut hint (`.s4-kbd` in a button, chip, FAB, menu item, `data-cmd` or `data-shortcut` element) is not
  shown where the pointer is a finger and nothing hovers (`(hover: none) and (pointer: coarse)`); keys written in running
  text (`.s4-keys`) still show. [0135]

### The clipboard and layout [0073, 0076]
- The clipboard is `S4.util.copy(text, { done, fail })` only: it never rejects and says when it could not. Any other
  `clipboard.writeText` or `clipboard.write` fails `check:clipboard` and the page checker; only the call marked
  `/* s4-clipboard-helper */` or `/*! s4-clipboard-helper */` is exempt. `opts.items` (a ClipboardItem list) is written in
  place of the text: `S4.copy.write(text, { html, rows })` builds one with text/plain and text/html where the browser has
  ClipboardItem (rows and ranges paste as tables). [0073, 0099]
- A script that measures layout once re-measures through `S4.util.onLayoutChange(fn)` (dir, lang, type and density dials).

## 11. Desktop apps

- Desktop apps use `data-window` and `.s4-titlebar` (`components/desktop/`); shells start from `examples/`. [0043, 0062]
- From 840 wide the content is a rounded sheet in the window's frame: title bar, rail, document tabs, inspector and status bar are one
  `surface-container` with no lines between them, `.s4-app-body` stands in it with 16 corners and 8 of frame at its end and bottom (at its
  start too without a rail). The sheet is the white page with gray cards (the darkest surface in the dark), whatever the page dial says.
  `.s4-doc-tabs` is a child of `.s4-app` before the body; inside the body (markup from before 3.0) it looks the same. [0143]
- Add `.s4-menubar`, `.s4-doc-tabs` (only for things opened and closed; labels may truncate), `.s4-tree`, `.s4-inspector`
  (solid, in the layout) and `.s4-statusbar` only for the jobs the app has; the rail is the source list. [0062]
- Settings is a view with search and instant changes plus Undo, never a dialog. [0062]
- **A room of panes** [0147]: `.s4-workspace` in `.s4-content`, its panes `.s4-workspace-pane[data-pane][aria-label]` with `data-min` (the smallest size they are useful at) and
  `data-priority` (5 gives way first). What does not fit becomes a tab of its neighbour and comes back; under 600 it is one pane and its tabs, and no nav bar. Each group is document
  tabs on the frame and a sheet under them; dividers are the split's grip. Every move is a command (`S4.workspace.menu` in the menu bar), a drag does the same.
  A pane keeps its scroll, selection and typed text wherever it goes. `data-place="bottom"` is the log or console under everything (mod+J).
- The pane with the keyboard has its tab inverted. Moving panes is not a step in `S4.undo`. An arrangement is plain data, safe to load when a pane is gone. [0147]
- F6 / Shift+F6 (and Ctrl+F6) move between regions (menu bar, rail, main or a workspace's panes, inspector, status bar), each to what last had
  focus in it (`desktop.js`, `S4.desktop.regions()`). [0084]

### Window controls [0072, 0074, 0077, 0079, 0086, 0141]
- Only in a frameless Windows or Linux shell, never beside the system's own buttons.
- Full cells like Windows': 46 wide (`--s4-size-window-control`), the bar's height, no gap to the window's top and end
  edges, so the corner pixel hits Close; mirrored to the start in right-to-left.
- Marks: `window-minimize`, `window-maximize`, `window-restore`, `window-close`, written in by
  `desktop.js`, spanning 10px (`--s4-size-window-control-icon`) with a 1px stroke (`--s4-size-window-control-stroke`), in one
  tone; the straight ones are drawn as lines on whole pixels, crisp at 100%. [0141] Restore while maximized. A script names an icon whole, never
  `'window-' + action`. [0081]
- Hover and press: a firm 8 layer inset 4, as tall as in the plain bar also in the unified one (wider than tall), so Close's is as far from the top edge as from the end edge;
  Close's outer corner is the window's corner (`--s4-window-corner`) minus 4. A state layer fades with opacity, never by
  animating its color.
- Close hovers in Windows' red `--s4-color-window-close` (#c42b1c) with `--s4-color-on-window-close` in both modes, a step
  lighter on press, never red at rest, never `error`.

## 12. Focus and keyboard

- **No script ever puts the cursor in a text field, textarea or select**: no `autofocus`, no `.focus()` on a field when
  anything opens, not even after a validation error. [0049] The person's own act is the exception:
  - a palette or search their own keyboard shortcut opened (mod+K; mod+comma when it ends in the palette) [0067];
  - their own trusted click or tap on a search button (`[data-palette]`, the search icon in the bar, an expanding search
    field), inside the click's own turn, on desktop and phone; never from `S4.palette.open()` or for another field. [0087]
- Dialogs never focus a text field. [0043]
- **No flow leaves focus on `<body>`**: Back, Escape, close, add in place, `S4.app.go`, a commit, cancel, Undo, a hidden
  bar, a removed row, a closed tab, a command, a window made narrower (the same place in the nav bar has it, else main; round 162). Call `S4.util.release(box, to)` before hiding what may hold focus. Closing
  a dialog, sheet or palette with no opener returns focus to what had it, else to main (`S4.util.land()`). [0065, 0069,
  0076]
- **Escape** closes whatever an opener opened and leaves focus on the opener, from any of its buttons. [0073]
- **Skip link**: every app shell gets "Skip to Content" as its first Tab stop from `app.js` (hidden until focused, an
  Orion pill; Enter focuses main and never changes the address); never write one by hand. [0084]
- A container that takes focus only to hold the place (`tabindex="-1"` on main, a view, a page, a dialog's box) rings only
  while `<html data-s4-input="key">` (set by `core.js`, or `orion.input.min.js` without it). Never write a ring on `:focus`
  alone or rely on `:focus-visible` for such containers. [round 0061, 0069]
- **Inside a popup a finger opened, nothing rings**: a menu, a select's list, a listbox or a popover puts focus on its
  first or chosen item from script, and WebKit counts that as `:focus-visible`; while `data-s4-input` is `pointer` nothing
  inside them (and no combobox's active option) draws a ring, and the first navigation key brings it back. The page checker
  and suite tap every popup opener and fail a ring (`tests/fixtures/bad-tap-ring.html`). [round 0072, issue 201]
- Every focusable thing shows the focus ring at 3:1 or more against what it is drawn on (the current destination's ring: its highlight, §9). [0058, 0115] **It appears, nothing more [0110, amending 0105]:** by keyboard the ring on the new control fades in from transparent to its full color in the State pattern (90ms, `@keyframes s4-focus-in` in `base.css`), the same on every control, including a ring a control draws on a part (a checkbox's box, a switch's track, a radio, a slider handle, a nav indicator, a field's box, a tree row, a table row's cells and the rest): `animation: s4-focus-in var(--_fi)` (`--_fi` is the beat only on the keyboard; a table's cells fade their borders with `s4-focus-in-b`). None for touch, a click, reduced motion, forced colors or without `data-s4-input`; the end state is the ring above. The page checker (`focusring.mjs`) gives keyboard focus to one control of every kind and fails a ring that skips the fade (`tests/fixtures/bad-ring-fade.html`).
- Grid tables, selection keys, F6 regions: §10 and §11.

## 13. Reach

- **`lang` and `dir` go together**: a language written from right to left stands right to left, and a part in another language says both.
  The page checker fails a page or a part where they disagree (`bad-lang-dir.html`); a few words inside a line need only `lang`, and one word alone
  (a language's name on a button) is a warning. With no browser it says nothing of a page whose script sets `dir`. [0150]
- **Read from left to right in every language**: code, keys, one-time codes, phone numbers, web and mail addresses and color values as they are typed,
  the color spectrum. A figure or an amount goes by what it holds, so its minus stays first. [0150]
- **An icon that points along the text mirrors; nothing else does**: a clock, a check, play and skip, a phone stay as drawn, and so do the
  figures of the numbered list and the checks of the checklist, which move with their icon but are never drawn backwards. [0094, 0150]
- **`check:logical`** fails a side named left or right in a component's or a template's CSS, a four-value `padding`, `margin` or `inset` with
  two different sides included, unless it says why it stays put (`physical: …`, a `:dir()` rule, both sides, a safe area). [0150]
- **Faces and lines by language** come with the words pack and hang on the `lang` attribute: no letter spacing in Arabic, Bengali, Devanagari, Thai,
  Japanese, Korean and Chinese, and a line of 1.5 times the size where the scale is tighter than 1.4 (headings, the smallest labels), so
  no mark is cut and none meets the next line; no slant or weight the face does not have. Japanese, Korean and Chinese come after Inter from
  the browser's own face for the language (`sans-serif`), not the computer's (`system-ui`), so each has its own forms. [0150]
- **Long words**: a word of 12 letters or more in German, Dutch, Swedish, Danish or Finnish may end a line with a hyphen in running text,
  headings, field labels, rows, buttons and chips (`hyphens: auto`, words pack). Tabs scroll, table heads and menus keep their longest word,
  navigation labels wrap between words. A field's label wraps like any other label. [0058, 0150]
- **Right-to-left**: `dir="rtl"` mirrors everything; logical properties only; directional icons flip (`data-mirror`,
  `data-mirror="off"`); a chart mirrors (time from
  the right, the value axis on the right, bars growing to the left, the left arrow moving forward), and so does a spark [0118, 0140].
- **Print is light**: dark is screen-only; `components/base/print.css` gives a white page and hides chrome;
  `data-s4-print="hide"` hides anything else. [0058]
- **Text grows, it is not cut**: controls use `min-block-size`; labels wrap; tabs scroll. **Truncation only in six
  places**: the timeline label, the top app bar title, the title bar title, a text field's value, the date value and a
  document tab's label (0062). A truncated name gets a `title` or shows in full somewhere. [0058, 0062]
- **A word is never split to fit a box** outside those places: wrap between words, move under, scroll inside a wrap, or
  scale. Trailing, meta and status text wraps and is not a truncation place. No sideways page scroll at 320 wide with text
  at 200%. [0073]
- **A number is never split while there is room for it** [0141]: `.s4-num`, `.s4-amount` and a stat's value keep their column as
  wide as they are and the row wraps; a unit is bound with a no-break space. Proof: `test:reach`'s `figures` pass, 320 to 1920.
- **What has the keyboard focus is never under a bar** (scroll padding, and `app.js` for what floats); **in a window under 360
  tall, a page at 400% zoom, the bars scroll away with the page.** [0141]
- A button, link, tab, chip or day whose content (not its `::after` hit area) sticks out of its box fails. [0073]
- **Forced colors**: controls and fields get a system-color border; checkboxes and radios stay visible; glass gets a real
  border. [0058] A selected part is `Highlight` with `HighlightText` and `forced-color-adjust: none` (the browser's plate hid the
  words without it); a bar shows its value. [0141]
- Contrast: WCAG AA as rendered (text 4.5:1, controls and their boundaries 3:1); the glass guarantee (§6). [0004, 0044]
- `data-dense` maps keep WCAG 2.5.8 spacing (§5). [0063]

## 13a. The browser's own parts [0127]

Where the browser's own look or behaviour would show through, Orion owns it, paints it with tokens, or leaves it native on
purpose. Everything below lives in `base.css` (core, site and tokens bundles) unless named. The plan and the inventory:
[`plans/browser-parts.md`](plans/browser-parts.md).

- **Owned or painted:**
  - **Links in running text** (an `<a href>` that is no Orion component): `primary`, underlined 1px at 0.2em, 2px under the
    pointer, pressed a step toward `on-surface` (70% accent), in State. Components draw their own links.
  - **No tap flash:** the root's `-webkit-tap-highlight-color` is transparent; what you tap answers with its own press state.
  - **Caret:** a bare input, textarea or editable region uses `primary`; Orion's fields set their own (`--_caret`).
  - **Native controls an app writes** (checkbox, radio, range, progress) take `accent-color: primary`.
  - **Autofill:** `.s4-text-field` and `.s4-search` keep their fill and words when the browser fills them: an inset
    box-shadow in the field's fill over the browser's paint, `-webkit-text-fill-color: on-surface`, no filter. **The one
    box-shadow the shadow ban allows** (0104); app CSS may write one only on an `:autofill` selector.
  - **Text fields:** no number spinners (Up and Down still step) and no native search ×; a `type="search"` text field with no
    trailing button gets Orion's clear button from text-field.js.
  - **Selected text (`::selection`) and `::target-text`:** the accent's selection tone, `secondary-container`, a step firmer (12% toward its
    own words; 0143, since the plain tone sat too close to the soft page), under words in `on-surface` (with high contrast the tone's own words):
    a light gray in Mono, the strong neutral's gray in dark. It is written on the root and on theme regions, never on `<body>`, whose scrollbar
    fade would style the whole page again on every frame (0138). It bends 0124's "neutral for what you pick" for selected text only. `check:accent` proves the words
    4.5:1 on it and the fill 1.15:1 from the page and a pane in every scheme (worst 5.98:1 and 1.30:1); the page checker fails
    an app's selection under those and warns on one that is not the theme's. [0134]
  - **The scrollbar (0134, the owner's A):** a thin round pill where you point or scroll, with no track and no arrows. Nothing
    at rest; where the pointer is (the scroller under it and every scroller it sits in) and while a scroller scrolls
    (`data-s4-scrolling`, app.js, and `--s4-motion-linger` after) the pill fades in with State (only on what
    scrolls, which app.js marks once with `data-s4-scroller`; the first time the pointer comes it is there at once, 0138) in `on-surface` at 38%, 6px in a
    10px room (`--s4-size-scrollbar`); on the pill, or dragging it, it is 62% and 8px, at once (a thumb's own state cannot
    animate: 0093's one exception for scrollbars). The room never changes. The track stops short of a rounded scroller's
    corners by `--s4-scrollbar-clear` (a public knob; Orion's rounded scrollers set half their corner). Firm whenever it shows
    in high contrast. Only with a pointer (`hover: hover`) and never in forced colors; Chromium through `::-webkit-scrollbar`
    (gated by `@supports (-webkit-app-region: drag)`), Firefox through `scrollbar-width: thin` and `scrollbar-color` (firm when
    shown). Safari keeps its own scrollbars (it cannot fade the pill, it would lose the Mac's overlay bars, and it drops the
    room when a modal locks the page). No component writes `scrollbar-color` or a `scrollbar-width` but `none` (in Chromium it
    turns the pill off; `check:motion`); rows that scroll sideways hide theirs behind an edge fade and the rail's items scroll
    without one. `data-scrollbar="system"` on a region gives the browser's own back. No script scrollbar. Page checker:
    the room, a bar hidden, the pill under 3:1 under the pointer, a room that grows, the pill in a rounded corner; its lint: a
    painted track, every scrollbar hidden, a room that grows on hover (errors), `scrollbar-color` or `scrollbar-width: thin`
    (a warning). `test:speed` measures the scrollbar's cost against `data-scrollbar="system"`. [0134]
  - **The page gutter:** an app shell (`.s4-app`, the body's child) keeps `scrollbar-gutter: stable` on the root where there
    is a pointer (`hover: hover`; app.css), so nothing shifts sideways when a view grows past the window or a modal locks
    the page. Not on a touch screen (its scrollbars overlay), not in a desktop window (`data-window`: it never scrolls as
    a whole, and Close stays in its corner), not on a website (Chrome sizes `vw` without the gutter, so the fluid site type
    reflowed 1px at the first interaction).
  - **A modal locks the page:** core.js writes `data-s4-modal` on `<html>` while a modal dialog or panel is open (`page`, or
    `window` in a desktop window) and base.css gives it `overflow: hidden`, keeping the scrollbar's room where there is a pointer
    (`scrollbar-gutter: stable`, not in a desktop window) so nothing behind the scrim shifts (a modeless panel leaves the page live; a phone
    panel's swipe down still closes it).
  - **Tooltips:** Orion's components never write `title`; a collapsed rail's items and milestones carry `data-tooltip`. A
    tooltip in a rail sits beside the rail, past its edge (the right in left-to-right, the left in right-to-left), centred on
    its item, so it never covers the item above (round 136; the production suite's `rail tooltip` unit measures it).
  - **Forms:** `.s4-form` turns the browser's bubbles off and shows Orion's field errors (0051).
  - **Installed apps:** an app shell adds `interactive-widget=resizes-content` to the viewport in Chromium (app.js; Safari
    reports the key as an error, so the meta doesn't carry it); an app added to an iPhone's Home Screen
    adds `mobile-web-app-capable`, `apple-mobile-web-app-capable` and `apple-mobile-web-app-status-bar-style: default`
    (`references/setup.md`). `core.js` keeps `theme-color` in step with the page's color.
  - **Desktop:** the Electron example shows the system's edit menu (spelling, Cut, Copy, Paste) on a field or a selection;
    `data-context-menu` owns the menu on app objects, and a data table's row menu its rows: a right-click opens it at the pointer,
    never over a link, a field or text that is selected, nor for a finger, which has the button [round 162].
  - Already owned before 0127: the select's list, the date picker, time, color and file triggers, checkboxes, radios,
    switches and sliders, the focus ring, placeholders, `::backdrop`, popovers, progress and meters as Orion parts, print,
    `color-scheme`, horizontal rows that hide their scrollbar behind an edge fade (0104, 0105).
- **Native on purpose** (don't "fix" these): the overlay scroll indicators of iOS and macOS, and Safari's own scrollbars (0134); a touch screen's scrollbars; scroll momentum, rubber-band and
  pull-to-refresh on the window (0101); the browser's context menu outside `data-context-menu` and a table's row menu; the OS file chooser and the
  camera sheet; the iOS keyboard and its accessory bar (`inputmode` and `enterkeyhint` are the levers); the spelling and
  grammar underline; iOS text selection handles and the long-press callout outside direct manipulation; the drag ghost in
  content; the native `<select>` and date input underneath Orion's menus and calendars (forms, screen readers); the iOS date
  wheel as the no-script fallback.
- **Proven:** the page checker's 1280 light pass and the production suite's Chromium 1280 light pass run with the classic
  scrollbars a Windows or Linux desktop draws (`launchOptions(name, { scrollbars: true })`); `native.mjs` (§17).

## 14. Sites

- A site is a document (`body.s4-site`, no app shell). [0057]
- Fluid site type only on sites; section rhythm tokens; toned bands are inset rounded blocks; one accent a page;
  start-aligned; bento spans add to 12. [0057]
- Header solid, then glass once scrolled, with a floating glass phone panel; it never opens with a nav item selected.
  [0057, 0066]
- The phone menu is made from the header's links and actions but never repeats a kept action (`data-keep`): that one stays
  in the header above the menu, so with the menu open one filled action shows (the landing page showed three Pre-Order, the
  docs two Download). The page checker opens the menu at 390 and fails more than one (`bad-site-menu-fills.html`). [0070,
  round 132]
- Pictures are real components in frames, never gray boxes or gradients. [0057]
- Sites load the site bundle: `orion.site.min.css`, `orion.site.min.js`, `inter-site.woff2`, `icons-site.js` (defer; any
  other icon name fetches `icons-solar.js` once), never the app bundle unless they need a part it leaves out (`npm run
  check` fails a site template that uses one). [0066, 0068]
- A page that needs a part the site bundle leaves out links the full bundle instead (what `packs.mjs` says, round 138), or
  the lean core, the `sitekit` pack and that part's pack (lighter; the checker accepts both); never a pack beside the site
  bundle (round 139, the skill's `sites.md`), with one exception: the scene pack, which is written against it. [0148]
- A site's post is a site page (text hero with the one `h1`, `.s4-prose` in a reading-width column of the page's own);
  `article.html` is an app's reading page. The newsletter signup is `novalidate` with Orion's field error, never the
  browser's bubble (round 139). [0057, 0127]
- **Plain Orion is the default.** A character is an opt-in for a brand look the person asked for or the site plainly needs (a restaurant, an event), never for a tool. [0148]
- **The scene pack** (`orion.scene.min.css`, `.js`) beside the site bundle: `.s4-cover` (a screen, a picture beside the words, or a photo under them), `.s4-bleed`, `.s4-edge-pair`,
  `data-edge="full"`, `.s4-story`, `[data-arrive]`, `[data-drift]` and a soft change from page to page. Words and icons on a cover are measured at every width the checker uses; the shade
  is one even tone (`data-shade`). A title fills its column and never breaks a word. In an edge pair on a phone the words come first, then their picture. A screen on the cover is in the other mode than the page. A picture with small words brings a phone-size one for each step, whole, which goes with its words. The bar's `data-keep` button waits until the cover's own has gone up past it, so it comes once. The words and the
  button of a cover are on the first screen (390 by 664 included), and a photo on a shorter phone is cut at the side away from them. A photo is not mirrored right to left: its words keep to its calm side. On paper the
  picture stands above the words and nothing is laid out for the scroll. With no script the bar has its ground, name and button. The pack writes no words and sends no event; its marks stand in the markup, so a copy a library keeps works again; from modules it brings the website kit (`orion/packs/scene`). In
  scripts with marks above and below, or with characters of one width, a cover's title has a line of 1.5 and no letter spacing. [0148, 0150, 0151]
- **Characters** (`<html data-character>`, `components/characters/*.json`): title typeface, colors in light and dark, corners. `scripts/characters.mjs` proves every pair before it writes the file. [0148]
- `data-density="roomy"` is for sites only (§5). [0056]
- On a phone [0121]: the header carries the top safe area (an announcement above it takes it instead); the side padding
  includes the side safe area; the menu and the docs panel open under the header and the button that opened them
  (`--_below`), never over them, and stop short of the home indicator and the sides; everything you tap is at least 44 by
  44 (a link in running text aside: footer links a full target under 840 or on a coarse pointer, the announcement's link and headings that are links a 48px layer); fields
  have 16px text or more (Safari zooms into a smaller one). `npm run test:sitephone`; the page checker's `phone.mjs`.
- **A form with a password is `method="post"`**, also when a script takes the send over: any other puts the password in the address. The page checker fails it. [0148]
- Site templates: landing, pricing, blog, docs, site (studio) [0057]; product (a tool's site, four pages) and restaurant (three pages) with the scene pack [0148].

## 15. Bundles, packs and budgets

- **Lean app pages** link `orion.core.min.css/js` plus only the packs they use, core first: `data` (table, filter,
  month, timeline, amount), `commands` (commands, desktop, palette), `desktop` (menubar, statusbar, doc-tabs, tree; needs
  `commands`), `direct` (direct, board), `inputs` (date-picker, combobox, tag-input, upload, color-field, number-field,
  code-field, time-field, rating, password, inline-edit, jump-pill, media-overlay, fast-index, picture), `cells` (cell by cell work, dense rows and columns that fit;
  needs `data`; 0146), `workspace` (several panes in one window; needs `desktop` and `commands`; 0147), `assistant` (answers written while they are read; 0149), `sitekit` (site), `copy`
  (copy boxes, a field's Copy, Copy All, batches, generated text, tables that copy; 0099), `fit` (`data-wide-only`, `data-adapt`;
  0109), `words` (`S4.words`, and the lines and faces other scripts need; one language a file beside it; 0150), `imagecolor` (`S4.theme.fromImage`, `.s4-image-color`; 0108), `charts` (every chart;
  0118, 0140), `spark` (`.s4-spark`; 0140), `code` (`.s4-code`; 0140), `extras` (ring, milestones, slider, accordion, toolbar, reward: the parts few apps use, out of core; 0122). The `scene` pack is for sites, beside the site bundle (§14; 0148), and in no lean page or full bundle. A pack never relies on another except through core, apart from `desktop` (needs `commands`), `workspace` (needs `desktop`) and `cells` (needs `data`); a stylesheet two packs need is shipped in both (`PACK_SHARED`: the selection bar, in `data` and `direct`; 0140). `node scripts/packs.mjs page.html` lists them; the page checker and `npm run check` fail too few or too many. [0069]
- `node scripts/packs.mjs page.html` reads the page's own local scripts with it (classes and calls the app's script writes)
  and, on a `body.s4-site` page, names the site bundle. An app made from the skill records its version with
  `upgrade.mjs --init` (which lists `inter-app.woff2` among the vendored files). [round 125]
- **Which files to copy** (round 139): one list, `FILESETS` in `scripts/build.mjs`, writes setup.md's table and every skill
  template's first comment (with the files the template links); `npm run check:skill-links` fails any file a skill template
  or reference points to that the packaged skill does not have (`tests/fixtures/skill-links/`, a known-bad skill, must fail
  it five ways). The skill ships the one-set icon files its templates load.
- **What `packs.mjs` counts** (round 138, GitHub #40): nothing inside a comment (HTML, CSS, JavaScript line or block); an
  attribute a pack scopes to one component (`packs.json` `scoped`: the table's, filter's, month's and chart's own attributes,
  `data-today` to `.s4-month`, `data-stack` to `.s4-chart`) only on a page that uses that component; an `<input type="date">`
  in a text field needs `inputs` (its date picker). `data-icons` (a week's icons, a switch's check) is not an icon set switch
  (only `S4.icon.use`/`restore` is). Packs print in the documented order (`packs.json`: data … charts, extras). On a
  `body.s4-site` page that does not link the lean core it gives `sites.md`'s answer: the site bundle, or the full bundle
  when the page uses a part the site bundle lacks (it names them, and exits 1 if the page links the site bundle anyway).
  [0131]
- **`upgrade.mjs` keeps a character** [0152]: `orion.json` has `brand.character` (name, file, the `.json` it is made from); an upgrade proves and writes the file again, and lists it when the `.json` is gone.
- **`upgrade.mjs` knows what code it ships** [0152, 0075]: files that are not those of the release they name (its SHA-1 list) are unreleased code. An app that keeps Orion's files gets that code and
  the migrations past the number, keeps the number, and `orion.json` says `unreleased` (`toward`, `code`, `steps`); each step has a name and is done once, also on the way to the release, which clears the
  record. An older release never replaces newer code; an app on addresses stays on releases. `--init` records it too. (`tests/upgrade-safe.mjs`)
- **A script the skill ships never fails in silence** [0152] (`cli.mjs`): a file that is not there, a word it doesn't know, a missing or wrong value is one line and exit 2, never a stack, never "no problems found". Started through a link to the skill it works.
  `check.mjs` reports a page it can't read as an error and goes on with the others; `brand.mjs` takes the variants `S4.theme` takes. (`test:static`)
- **`upgrade.mjs` writes all of it or nothing** [0152] (`files.mjs`): whole files moved into place, `orion.json` last, put back when a move fails; a run with nothing to do writes nothing. It never follows a link or
  leaves the app's folder, does not touch a file that is not UTF-8 (both are named), stops in one line at an `orion.json` it can't read, and says before it writes when the app's git has uncommitted work.
- **`upgrade.mjs --init` records** (round 138): the seed as written (a hex color or a named accent such as `mono`), from
  `S4.theme`/`restore` in a page or the app's own scripts it loads, else from the brand file's header; `load.bundle` per
  page kind (`lean`, `site`, `full`, or `mixed` with `load.byPage`). A workaround is `/* Orion issue #123: … */` (filed) or
  `/* Orion issue: … */` (not filed yet, in a comment); in `orion.json` `overrides[].issue` is a number, `"#123"` or Orion's
  issue URL, and anything else (missing, `null`, a note) means not filed yet: listed, never matched to an issue. [0131]
- **The skill's path** [0152]: `SKILL.md` goes from what is being made (tool, desktop app, phone app, site, change, upgrade) through the closest template, seven
  questions that make it its own, build, look and check to handing over; about 180 lines, tools first. What files weigh stands in one table of `setup.md`,
  written by the build, which fails a weight in any other hand-written reference. `test:static` runs `characters.mjs` and `brand.mjs` from a copy of the skill alone.
- **The markup sheet** [0152]: every component README ends with `<!-- sheet … -->`: the one smallest correct markup, a line `~` with its opt-in attributes, a line `>` with its S4 calls and events by name. The build
  fails a README without one, a class, attribute, icon, call or event in it that Orion does not have, an element left open and an id that is not there; it writes what a call takes and an event says from
  `signatures.json`, the pack from `packs.json`, and `references/markup.md`, 45 KB at most. `test:regress` opens each entry as it is written there, and the app shell with a page and a split's detail open at 390 and 700.
- **A form in a floating panel** [0152, 0051, 0054]: the form is the panel's content (`form.s4-form.s4-sheet-content`), its submit button stands in `.s4-sheet-actions` with `form="…"` and no `data-close`, `s4-submit` closes the panel, `s4-close` resets
  the form. A panel with a form or a required field whose saving button has `data-close` is warned about (`bad-panel-form.html`).
- **A row opens or acts; one that does both is static** with two controls side by side, neither inside the other, the opener a plain button or link without a look of its own. A FAB is the screen's one filled action only in `data-color="primary"`. [0152, 0070]
- **A color a thing has of its own** (paint, a product, a team) is app data: a `--_name` custom property in the app's stylesheet, for both modes, a 1px `outline` hairline round the shape, its name in words. The checker accepts it there and nowhere else. [0152, 0104]
- **A page with no server behind it never says that something was booked, sent or subscribed** [0152]: its form writes an email the person sends, and the page says so (`restaurant-visit.html`).
- **Pictures on a site are honest** [0152]: photographs of the person's, real screens, a drawing, a render or type alone; no made-up review, customer, logo, number or place.
- **Templates differ by what the job needs** (what comes first, layout, density, type), not by color, and none sets `data-gray`: the build fails one that does. [0152, 0043]
- **Test builds** (round 125, GitHub #26; built again by five fresh sessions in round 141, GitHub #40): five apps made from
  the packaged skill alone (a habit tracker to install, a booking flow, a content site, a desktop settings tool, a chat) are
  evals in `skill/orion/evals/builds/` (the app's own files and its builder's `LOG.md`, no copied Orion files), each with its
  eval case beside the older three; `npm run test:builds` puts each beside today's skill assets and the page checker must pass
  every page of it in both themes at 390 and 1280 (as built, and in a copy held on the other theme through `data-theme`), so a
  change to Orion that breaks an app made the documented way fails CI. `evals/builds/view.html?app=<name>` shows one on the
  published site.
- `orion.css`/`orion.js` and `orion.min.*` load everything: prototypes and the Showcase. `orion.css`/`orion.js` are the readable source, with comments; a page shown to people loads the same code as `orion.min.css`/`orion.min.js` (the Showcase and the brand trial do, round 115: 196 KB of Orion transferred instead of 344). [0069]
- **Framework apps** with no `orion.js` link `orion.tokens.min.css` (tokens, modes, dials and base only; core replaces it
  once components arrive) and `orion.input.min.js` (sets `data-s4-input` / `data-s4-focus`). The base layer leaves an app's
  own markup alone. [0069; GitHub #5, #6, #11, #12]
- Icons: a lean app page loads `icons-app.js` (any other name fetches `icons-solar.js` once); `icons.js` only if the app
  switches icon sets. Sites: `icons-site.js`. [0068, 0081] The 26 writing-tool icons (a text editor's toolbar: `bold`,
  `italic`, `heading`, the lists, `indent`, the alignments, `text-color`, `table`, `redo`, `comment`, `mention`, `emoji` and
  the rest) are in all three sets but not in `icons-app.js`: the first one a page draws fetches `icons-solar.js` once.
  Those that point along the text mirror in right-to-left; alignment is named by text direction (`align-start`,
  `align-end`), never left or right. [0094]
- **Budgets** live in `scripts/budgets.mjs` (KB, gzip level 9) and are never raised to fit; within 5% of one, win room
  back first. A raise needs a decision. [0081] **A new pack is the only reason the full bundle's budget may grow**, and then
  by that pack's own size; core, each pack, lean pages and the site budgets are never raised to fit. [0099] Room is won in
  the code first, or in the minifier (round 108, 0107: `true`/`false` as `!0`/`!1`, one quote style, `{ a: a }` as
  `{ a }`, no spaces round `*` and `/` in CSS values or `+` between selectors, a plain-name attribute value unquoted; the
  build compiles every script it writes). Round 156: `inline-size` and `block-size` are written `width` and `height`, and `-block-start` and
  `-block-end` as top and bottom (one property each in horizontal writing, all that Orion draws); blocks and rules with one head that stand apart are
  one when no line between them could meet theirs, which the build proves by reading both again; the color and type tokens of a rule stand by
  value; a pack's banner names no credits, since it holds no face, icon or color engine. The sources keep the logical names. In the scripts a function
  without a name is an arrow (not where it reads `this` or `arguments`, is made with `new` or called on the spot), short names go in the order things are declared, and named
  functions keep their names. The private marks scripts leave on elements (`_s4…`) have short names there too; nothing outside Orion may read one, and a name put together from pieces stops the build. A selector loses quotes and spaces only where
  it is handed to `querySelector`, `matches`, `closest`, `S4.util.all` or `S4.register`. A rule with `:dir()` is joined only to another with it. [0138, 0150]

  | Bundle | Budget |
  |---|---|
  | Site | css 44, js 30, font 70, icons 12, total 150 |
  | App core | css 44, js 40 (in use 41.0 and 36.6 since the extras pack took six components out, 0122; was 44.0 and 39.9) |
  | Packs | data 36 (34.1; 41.6 while it drew charts and code, 0140), commands 12, desktop 13, direct 10, inputs 35, sitekit 10, copy 8 [0099], fit 1 [0109], imagecolor 3.5 [0108], charts 19.5 (18.5: the one drawer, and the forms 0140 lists), spark 1.5, code 5 [0140], extras 9.4 [0122], cells 13.2 [0146], workspace 13.6 [0147], assistant 15 [0149], words 1.2 [0150] |
  | Scene pack | css 3, js 0.6, on a site that links it; a character 6, its typeface 40 [0148] |
  | One language | 12 (7.8 to 9.7 for the first six), in no bundle [0150] |
  | Lean template | 170; app icons 28; app font 118 |
  | Tokens-only / input script | css 17 / 0.5 |
  | Full bundle | css 71.4, js 168.9 (168.5 until the words pack, 0150; 157.6 until the assistant, 0149; 70.6/147.5 until the workspace, 0147; 69.3/136.9 until cells, 0146; 68/130 until the charts pack, 0118; 67/127 until the fit and imagecolor packs, 0108, 0109; 66/124 until the copy pack, 0099); a full page transfers at most 355 KB (345 until the charts pack, 340 until fit and imagecolor) |

- **One fetch per file**: the build stamps the `@font-face` URL with the font's `?v=`; `npm run test:network` fails a file
  fetched twice, a failed request, or a transfer over budget. [0081]

### Speed [0116, 0126, 0138]

- **A loop never lays out the page.** An animation that runs on its own (a loading bar, a spinner, a sheen) moves transform,
  opacity or a clip, never a position, size or edge: the indeterminate linear progress clips its bars (it laid the page out
  60 times a second). A flex or grid item is never a layout boundary, so containment does not stand in for this.
- **Read everything, then write.** A script that measures several things (boxes, computed styles, visibility) reads them all
  before it writes any; one that changes many elements at once reads first and passes what it read
  (`S4.transition.roll(el, value, shown)`, `S4.transition.swap(el, text, from, shown)`: `shown` is whether el is on
  screen). Inside an app (a size container) every computed style read lays the page out first; motion tokens are read once
  a task.
- **Work once per change**: a table keeps each row's searchable text until a value changes; a change is drawn once.
- **A slide never lays out.** A fill, an ink or a highlight that slides changes size as a moving window (transform alone,
  §7). [0126]
- **A tap restyles what it changed, not the page.** A selector with `:has()` names its subject and its last part (a tag, a
  class, an attribute or a state), never `*` or a bare `:not()` (`x:has(...) > *`, `:has(> .y)`): in Chromium every `:has()`
  shares one set of what to restyle, so one part that names nothing makes any change under any `:has()` subject restyle whole
  subtrees (three recalculations of about 600 elements a tap in the Showcase before round 130). `check:motion` fails it
  (`tests/fixtures/bad-has-nameless.html`). Where a script already knows the state, it sets an attribute and the rule uses that
  (`data-loaded` on a picture, `data-s4-copy-host`). Layout a page needs with no script never waits on one: the app shell's
  bottom inset (`--s4-app-inset-bottom`, the nav bar's height for what floats) comes from `.s4-app:has(> .s4-nav-bar)` (its subject
  names the shell) setting the bar's height on the shell, which every part of the shell adds while the bar shows (the window
  class's container query), not from a mark nav-bar.js set (round 130 to 135); `tests/regress.mjs` measures it with JavaScript off (round 136). A script never writes a custom
  property on `:root` or `body` during an interaction; what changes on `<html>` on purpose is the input mode
  (`data-s4-input`, `data-s4-focus`), once when the person moves between keys and taps, never per tap, and `data-s4-modal`
  while a modal is open [0127]; no rule styles `<html>` or `<body>` itself by a `:has()` over the page (it puts every element
  under every `:has()` change; `check:motion` fails one, `tests/fixtures/bad-has-root.html`). [0126]
- **A `:has()` is the last part of its rule**, on any container: once an app writes one `:has()` of its own on the shell,
  Chromium styles again, at any change, every element any `x:has(…) y` rule ends in. The container sets a property and the part inside reads it; what one part needs alone is `initial` on the
  others, never a registered property that does not inherit (Safari keeps the old value). A control's box reads its
  input as a sibling (`input:checked ~ .s4-checkbox-box`), so the input comes first in the markup. Parts a page holds few of may
  stay. `check:motion` refuses the rest (`tests/fixtures/bad-has-container.html`, `bad-has-part.html`). Nothing animates a property on `<html>` or `<body>`. [0138]
- **The shell names the view that shows**, `.s4-app[data-current="…"]` (`app.js`; also while a page is open over it, with
  `data-sub`), for an app's rules by view; the page checker warns about `.s4-app:has(.s4-view…) .thing`. [0138]
- **Putting a view in does not lay it out once for each part:** read every size first, then write. The page checker puts a page's content in again and
  fails more than 12 forced layouts from one line of the page's own script (`bad-mount-cost.html`). [0144]
- **Table changes made together are drawn once**, at the end of the task; `t.now()` draws at once. What measures goes through
  `S4.util.measure`, so every reading of a frame comes before every write. [0138]
- **The focus is marked once a task** (`data-s4-focused`, the ring's fade), on the focused element and what it is in, up to three deep,
  and no `:has()` reads the mark; the palette moves the focus once. [0138]
- **A large app is held by `npm run test:desktop`** (CI job `speed (grown app)`): elements styled again, style passes and forced layouts for 15
  everyday actions in a made-up app of 8,300 elements (`tests/fixtures/bench-desktop.html`), as counts, never times. The app has
  `:has()` rules of its own, as real ones do; with `?bad` it must go over. [0138]
- **What a page wrote stays its own.** Orion never moves, wraps, replaces or empties an element or a text the page or its framework
  wrote, and never writes over words an app set meanwhile. What it needs around something is in the markup (`.s4-table-wrap`,
  `.s4-tab-label`, `.s4-slider-head`, `.s4-tag-input-row`; `skill/orion/scripts/wraps.mjs` writes them); what it adds is marked
  `data-s4-own` and drawn afresh in a copy; no "already set up" mark stands in the page. [0138]
- **What leaves the page is let go**: listeners elsewhere, observers, layers, the scroll lock and the focus of an open dialog.
  `S4.register(name, selector, init)` runs once for each element, `S4.util.live(el, fn(signal))` holds what reaches outside it,
  `S4.destroy(el)` lets go by hand. A screen put in and out 50 times leaves nothing. [0138]
- **Controls follow the value a script sets** (`.value`, `.checked`, a select's options, `form.reset()`, `data-icon`,
  `data-tooltip`), with no event needed. [0138]
- **A framework that takes over a server's page starts Orion itself**: `<html data-s4-start="manual">`, then `S4.start()`. A part
  it takes over later (lazy, streamed) carries `data-s4-skip` until then: Orion sets a part up when that attribute goes [0151]. All of
  this is held by `npm run test:lifecycle`, with a real React app, in three engines. [0138]
- **A strict Content-Security-Policy is enough:** Orion works with no `unsafe-inline` and no `unsafe-eval`; it needs `img-src data:` for the
  marks in its stylesheet. So a script never writes `style="…"` in markup (it sets `el.style` after), never makes a `<style>` element (colors are
  constructed stylesheets, `S4ColorKit.sheet`), and what it fetches carries the page's nonce. Trusted Types are not supported. [0151]
- **Every control says `s4-change`** on its own element, once for each thing a person does, with what it holds in `event.detail.value`; a value
  set by a script says nothing. A field that writes what was typed in its own form (1200 as 1,200, 9am as 9:00 AM) does it in the input's own
  `change`, before the event, and never says a value twice. `s4-select` is for what is chosen and gone, `s4-toggle` for what opens and closes. Older names come beside the
  new until 4.0. A new event or public name gets its types in `components/signatures.json`, or `check:api` fails. [0151]
- **Two token prefixes:** `--md-*` for the roles of color, type and shape, `--s4-*` for the rest and for every new one. [0151]
- **A module touches nothing until it is asked:** importing one is safe on a server (an icon module fills `window.S4_ICONS`); the first use of `S4` runs the scripts, `S4.start()` sets
  the page up. A script must not read `document.currentScript` anywhere but at its top, or the module can't answer for it. [0151]
- **A button whose menu or dialog is not in the page says so** in the console, when it is pressed. [0151]
- All of this is held by `npm run test:frameworks` (CI job `frameworks`, three engines) and `npm run test:modules`. [0151]
- **Held by `npm run test:speed`** (CI jobs `speed (phone)` and `speed (desktop)`, which `pages` and `browsers` wait on): per interaction, input to next paint
  and long tasks at 390 with a 6x slower CPU, in yardsticks of the machine's own speed, and style recalculations, elements
  restyled, forced layouts and layouts at rest at 390 with 4x, each at 1.75 times what it measured in round 130 (`MEASURED` in
  `tests/speed.mjs`), so a twofold regression fails; the known-bad `tests/fixtures/bad-speed-thrash.html` must fail them, on
  input to next paint too. [0116, 0126]
- **What is measured is words, not a frame:** `npm run test:words` (CI job `speed (words)`) counts the frames from a release until the
  new words can be read, with and without motion; a page with the old waits must fail it. [0145]
- **A switch changes its box in its first frame, and only its box.** The page checker leaves that box out of its snap check while the switch runs, and
  what stands under it where that moved by exactly the box's change of height. A bar, a title, the rail or the rest of the page that changes at once is a
  snap, and so is anything in a menu, panel or question. In the box it checks that the old words are gone, that the frame without them has the new ones, and that those are half visible 100 ms in, start
  within Switch's travel, only come closer and never re-wrap (`bad-switch-bar`, `-late`, `-empty`, `-wrap`, `-far.html`). [0145]
- **A part put in a page asks for no layout of its own.** It looks with every other part, once a frame: `S4.util.measure`, `placed`, and
  `tracks(box, place, attrs, more)` for a highlight that follows what is picked. `npm run test:mount` counts them.
  Going to a view or a page lays it out once, for the scroll position: every write comes before what asks for the layout. [0138, 0145]

- The scene pack has its own budget (`SCENE_BUDGET`), and so have a character's file and its typeface. The site bundle's limits did not change. [0148]

## 16. Versions and upgrades [0075, 0136]

- `package.json` is the one version: the build writes `S4.version`, banners and every template's `<meta name="orion">`;
  never edit them by hand.
- Every public rename or removal has an entry in `migrations/<version>.json` (renames, removals, judgment items with their
  decision, `fixed` issues, `fixed_github` numbers). A minor may remove or move a public name when `upgrade.mjs` migrates
  apps over automatically (a rename, a move to a pack, a removed token with its `"value"`), proven by `test:upgrade`; a
  removal it cannot migrate waits for a major, the old name an alias for at least one minor version first (`"alias": true`).
  [0136] `npm run check:api` fails a public name gone without an entry and any change under `releases/`.
- `releases/<version>/` is immutable, cut with `node scripts/release.mjs` once the CHANGELOG entry is dated; then build
  and re-package the skill.
- Apps keep `orion.json` and upgrade with `skill/orion/scripts/upgrade.mjs` (`docs/upgrading.md`); `npm run test:upgrade`
  proves it.
- The product is **Orion**; the `s4` prefix (classes, tokens, `data-s4-*`, `S4.*`, `s4-` storage keys) is a technical
  namespace that never changes. Repo `4RK0S4H4/Orion`, Pages `https://4rk0s4h4.github.io/Orion/`. [0071]

## 17. Checks: what is proven

### `npm run check` (no browser)
`check:tokens` (validation and WCAG pairs), `check:gray` (generated grays; no hue in dark roles), `check:icons`,
`check:glass` (97 schemes a mode, dense glass, items on glass, FAB labels over 192 seeded schemes, the vibrant toolbar),
`check:accent` (216 accent schemes, syntax colors on 282 tinted schemes, the neutral Ink Track label, Mono's where-you-are gray [0130]), `check:charts` (chart
series on 568 palettes: 3:1 on every surface, apart under normal, protan, deutan and tritan vision; a naive hue wheel and the
category colors fail) and `check:series` (the quiet palette in `series.css` is the kit's) [0118], `check:scopes`
(scoped dials), `check:characters` (every pair of the four characters, light and dark, standard and high contrast; its files are what the build writes) [0148], `check:motion` (pattern tokens and `S4.transition.*` only; Emerge for glass; no flat Bend; energy bounds; Ink moves by transform alone; a `:has()` names its subject and last part),
`check:words` (banned old-look phrases, the old product name outside records, and "Are you sure?" or an OK, Yes or No
answer in a question's markup [0120]), `check:font` (every character a
template or runtime uses is in its Inter cut) [0094], `check:language` (every word a component writes is asked for, every language file complete) and
`check:logical` (no side named left or right) [0150], `check:clipboard`, `check:bundle` (stale
generated output, budgets, packs per page, site templates on the site bundle), `check:api` (public names against the last
release; the snapshot records every `S4.*` name the docs list, including members of object literals such as
`S4.util = { copy: … }` and everything under a documented `S4.x.*`).

### The page checker (`node skill/orion/scripts/check.mjs page.html`)
(0131, round 138: the checks that read the page's files run first, for every page, and are always reported: the app CSS lint,
invented tokens, fonts, the lean packs and icon file, the direct clipboard call, and, when no browser pass runs, unknown
`s4-` classes and icon names read from the markup (`markup.mjs`) and, where the source leaves no doubt, from what the page's own scripts write (`written.mjs`, `bad-static-script.html`; round 159). `--static` runs only those. With no Playwright or no
Chromium it prints them, then one line naming the browser checks it skipped and what they need (`--chromium=<path>`,
`S4_CHROMIUM`; nothing is downloaded). Exit 0 clean, 1 errors, 2 usage, 3 the static half clean but the browser checks
did not run. `--desktop` (round 162, GitHub #60, `bad-desktop.html`) adds four sizes of a window on a desk, over every view: what does not fit, a control no scrolling reaches, a main action
below the first screen, and a picture of each. Proven with no browser by `npm run test:static` (CI: the `tokens` job, no Playwright; the
`checker-no-browser` job, Playwright with no Chromium); fixtures `bad-static`, `bad-lean-date`, `bad-site-gap`,
`ok-lean-reading`, `ok-lean-packs`.)
(0127: the 1280 light pass runs with the classic scrollbars of a Windows or Linux desktop. `native.mjs` **fails** a link in the
browser's own link color, a tap highlight at 390, a field that loses its fill when the browser fills it (the page's own
`:autofill` rules applied to it), the page behind a modal scrolling on the wheel, and (check.mjs) a view switch that shifts the
page sideways with scrollbars showing; `rows` **fails** a disabled pick on glass whose words are under 1.5:1 on it; **warns** on
`title` on an Orion control in an app, a plain form that leaves its messages to the browser, and a raw progress, meter, date,
time or range input; fixtures `bad-link-unstyled`, `bad-tap-flash`, `bad-autofill-box`, `bad-modal-scroll`,
`bad-scroll-shift`, `bad-glass-pick-disabled`, `loud-title-tooltip`, `loud-native-bubble`, `loud-native-controls`.)
(0118: `charts.mjs` **fails** a drawn chart with no table of its numbers (a bare `data-no-table`; `data-no-table="#id"` must name a table on the page) and a chart drawn by hand in SVG (three marks or more, two numbers or more) whose marks have fixed colors; fixtures `bad-chart-no-table`, `bad-chart-hand`. `npm run test:charts` measures the pack in CI.)
(0107: `pieces.mjs` **fails** a `.s4-section-head` that does not start with a heading, a week that wraps or whose days are
under 48, and a `data-fallback` frame with no tile, and **warns** on a heading row with more than one action or a loud one and a
picture that failed outside a fallback frame; fixtures `bad-pieces`, `loud-pieces`. The contrast pass reads a month day's disc.)
(0106: `sections.mjs` **fails** a list whose filled rows are under 1.03:1 from their surface and text under 8px above a filled surface, and warns on a heading no stronger than the list it heads, one no nearer its list than what is above, and a bare list in a pane or card; fixtures `bad-flat-rows`, `bad-tight-text`, `loud-sections`.)
(0104: **fails** a `var(--s4-*)`/`var(--md-sys-*)` Orion does not define, with or without a fallback, a declaration of a new `--s4-` name in app CSS, and any `box-shadow`/`text-shadow`/`drop-shadow` in app CSS; **warns** on a hand-made button with its own hover or focus look, a `font:` shorthand built from the type tokens with no tracking, a `custom` face that still names Inter or loads from a remote host, and a linked pack nothing uses; a pack is "used" when the markup, the page's own scripts or the live page after it renders use it; `tests/fixtures/bad-app-tokens.html`, `loud-app-craft.html`, `loud-lean-packs.html`)
(0102: `figures.mjs` fails small glass off its three heights or not a full pill, and an amount whose decimals are smaller or quieter than its whole part; 0100: `switch.mjs` presses each switch and holds the knob at the on size and color until it arrives, never glass; 0097: `floating.mjs` fails a selection bar docked in a top bar and a floating surface that is not glass.)
Each page at 390 dark and 1280 light. **Fails:** console errors, failed requests, unknown icons, sideways scroll, text below
AA as rendered (on glass against the worst backdrop), nameless icon-only controls; a button group that swaps panels and
tabs without panels [0059]; a dialog with one answer or a form [0064]; a dialog or inline confirm that asks "Are you sure?"
or answers OK, Yes or No [0120]; app CSS with hex/rgb colors or any CSS named color (transparent, currentColor and system
colors pass; `bad-named-color.html`) [0135], `!important`,
hand-written durations or easings, glass on content, bare element selectors; an unknown `s4-` class, a split word or a box
one glyph wide, a part outside its component, a status drawn as a fill [0065]; a word cut at the edge of a box that clips
(overflow hidden or clip; an ellipsis, a line clamp, words wholly outside and a scroller's content are not counted;
`bad-clipped-words.html`, `ok-clipped-words.html`) [0135]; a bad dial value [0067]; window controls that
are not full cells or whose layers are not inset evenly [0072, 0077]; a split word or sideways scroll mid-motion, glass
that does not Emerge, grows from the wrong side, scales its words or animates its size [0072, 0091]; an unanchored or
centred question [0090]; a cursor put in a field by anything but the person [0049, 0087]; a round nav-bar highlight
[round 0061]; a nav tab hover layer that is not the highlight's box [0073]; a control whose content sticks out [0073]; a
row ring missing a side [0083]; a glass line that is a rim, glow, partial, too wide, too faint or on solid glass [0088]; a
round or sharp checkbox [0092]; a square state-layer corner; a control with 0px corners, a selected row tinted with the accent, too faint or dim, or changing with no State, a current nav destination whose ring is painted under its highlight or whose icon is gray on it [0124]; in Mono, a current destination, step or page painted the black of a pick or the filled button [0130]; a multi-select collection without the model [0078]; any direct
`clipboard.writeText` [0073]; too few or too many packs [0069]; an extended FAB's label that re-wraps as it unfolds, a view
painted outside its box while Switch runs, a select's list off its field [round 0070]; an extended FAB's label on two
lines at rest that fits on one, a ring inside a popup a tap opened, a word that leaves apart from its glass [round
0072]. **Warns:** a second filled action or accent selection on the first screen, an
accent button beside the main action, labels that look sentence case [0070, 0082, 0085].
When it finds anything, its summary names the skill's `references/checker.md`, which says what it cannot see and which
reference holds each rule [0117].

### `npm test`
- `test:suite`: every page in Chromium (and WebKit and Firefox in CI's blocking `browsers` job): openers and Escape,
  focus never on `<body>`, `qa2Audit`, `selectAudit`, `dialAudit` and the dial presets, concentric corners (`nestAudit`),
  skip link and F6, the clipboard refusing.
- The page checker looks closely at 390 and 1280, and at 320, 768, 1024, 1440 and 1920 for words, figures and sideways scroll; words over a
  picture are measured on its pixels (`bad-picture-words.html`, `ok-picture-words.html`, `bad-wide-figure.html`). [0144]
- `test:table` (`tests/working-table.mjs`): cells, refusals, undo, paste, fill, the opt-ins with everything the table already did, 5,000 rows by a count of nodes and layouts, the palette's
  sources, the filling view, dense and fitting columns. [0146]
- `test:use` (`tests/use.mjs`, round 162): six templates used in rounds of the same steps at 390 and 1280; after each the focus, one chosen tab a bar, nothing out of its box, nothing still moving,
  a quiet console; after the rounds as many elements and listeners as before.
- `test:workspace` (`tests/workspace.mjs`): folding at 38 widths, every command and where the focus is after it, what a pane holds, drags, dividers by a count of layouts, arrangements that are
  not what they should be, F6, a phone, right-to-left, forced colors, zoom, paper. [0147]
- `test:assistant` (`tests/assistant.mjs`): 1,500 words arriving, following and letting go, the formatter cut at every letter, hostile text, Stop and errors, approval, what is said, a page, a pane and
  a panel, 500 messages by a count of nodes and layouts, a plain chat unchanged. [0149]
- `test:minify` (`tests/minify.mjs`): the .min files write a rule's declarations in one order, and none can win that did not before: known-bad swaps, every rule read again, each family of
  properties against what the browser says it sets. The build itself stops on a rule that breaks it. [0149]
- `test:language` (`tests/language.mjs`, in all three engines): German, Arabic, Bengali, Japanese and words half as long again on 57 pages at 390
  and with text at 200% (no cut glyph, no sideways scroll, no words outside their control, icons that point mirrored), what is read from left
  to right, faces and spacing, `lang` changed on a page in use, and the dashboard's own switch between its three languages. [0150]
- `test:region` (`tests/region.mjs`): words, figures, dates, a chart, key names, a calendar, a tip and the panes of a workspace follow the nearest `lang` on a live page, and an app's word stays in its part; what a field holds, how numbers are read and sorted, how little is written again, and the digits of every script. [0150]
- `test:reach`: `rtl`, `print`, `zoom`, `reflow`, `reflowz`, `longtext`, `long320`, `dirflip`, `forced`, `motion`, `keys`,
  `contrast` (`prefers-contrast: more`).
- `test:pages` (the page checker over templates, the Showcase, the hub, the gallery and the two examples, brand trial and installed web app, and every component's reference page), `test:layout`, `test:checker`
  (every rule fails its known-bad page in `tests/fixtures`), `test:back` (Back restores scroll and focus; Back with a layer
  open), `test:regress`, `test:lean` (a lean page equals the full bundle), `test:upgrade`, `test:network`, `test:follow`
  (open layers stay on their anchor while the page and a scroller scroll, and close when it leaves the screen), `test:fit` (pieces fit a 280, 480 and 800 box, everything shown at 390, the shell keeps its window; color from a picture: suggestions, a tap themes, `cors` and `load` failures; 0108, 0109).
- Tests wait on the page, not on the clock [0119]: after an action a test waits until the page holds still (`quiet()` in
  `skill/orion/scripts/quiet.mjs`: no animation on its way, no page timer of a second or less still to fire, no clipboard
  write pending, two frames in a row; 5s is a ceiling), a state check waits on the state (`until()`), a timing promise is
  timed from the page's own events, and motion is looked at on a held clock. Only a gesture (a press held) keeps a fixed
  time. Every known-bad page still fails. The list of every former sleep: `docs/history/round-0120/ci-audit.md`.
- CI (`.github/workflows/check.yml`): `pages` (Chromium) and `browsers` (WebKit and Firefox, plus the dial presets in WebKit
  at 390 dark) are both blocking. Mid-motion pictures hold every motion from its start (`transitionrun`) and take the end
  picture before the page hears the end; the page's own timers wait with the end events. [rounds 0066, 0067; issues 143,
  146]
- A push to `main` runs everything unless the same commit already passed all the browser suites on its branch; then only the
  quick path runs. After a freeze the mid-motion check draws each animation a hair to the side before it puts it at the time
  asked, so the picture shows what the page reports. [0137]
- Device-only checks are the owner's `docs/device-check.md`.

## 18. Writing Orion's own code

- CSS: tokens only (no hex/rgb, raw ms, `cubic-bezier`); everything in `@layer s4.*`; mode blocks wrapped in `:where()`.
- Generated files are never edited by hand: `tokens/tokens.*`, `components/orion.*`, `components/base/gray.css`,
  `components/assets/icons*.js`, `components/assets/m3color.js` (from `components/core/m3color.vendor.js` and
  `color-kit.js`; the color engine loads only when a page sets a seed, round 0071), `components/assets/inter-app.woff2`
  and `inter-site.woff2` (`scripts/font-subset.mjs`), `components/api.json`, `skill/orion/assets/*`,
  `skill/orion/references/*` except the hand-written `patterns.md`, `setup.md`, `dials.md`, `app-rules.md`, `sites.md`,
  `characters.md`, `languages.md`, `checker.md` and `working.md` (and in `setup.md` the tables between its markers); `npm run build`
  stamps every local asset's `?v=`.
- A new clickable component reads `--s4-shape-control` and joins `dialAudit`. [0058]
- Before naming a class or attribute, grep for it.
- Icons: Solar (Bold Duotone; Linear arrows, chevrons and search; window controls Line Duotone) behind semantic names in
  `components/icons/names.json`. [0007, 0079] At 24px and under an icon whose half tone is a piece of its one shape is drawn whole
  (`scripts/icon-tones.mjs` finds them, the build marks their half tones `data-w`, `base.css` draws them whole); the large places
  (`[data-size="l"]`, `"xl"`: a large button, icon button, FAB or avatar; a site's feature icons) keep both tones, and so do a
  backdrop icon and a line icon. By place, never a container query per icon (it cost style recalculations, `test:speed`). [0128]
- Counts stated in the hub, `SKILL.md` and `framework.md` (components, templates, motion patterns) are written by the build from
  the source (the component groups in `scripts/build.mjs`, the templates, the patterns table in `docs/foundations/motion.md`),
  so a stale number fails `check:bundle`. [round 132, GitHub #38]

---

## Appendix A: in review

Built and merged, but waiting for the owner's pick; not a rule until picked. **None:** decision 0093 part 1 (the glass
slider thumb) was accepted on 2026-12-11 and scaled back by 0095 on 2026-12-12 (section 7).

---

## Appendix B: discrepancies

Places where CLAUDE.md, a decision record or its index, the skill, the foundations docs and the code disagree. **None open.**
The 17 found while writing this page (2026-12-11) were fixed at their source in round 0076: the medium-contrast tint and the
FAB tints in `glass.md`; `scripts/api.mjs` now records names defined in object literals and under a documented `S4.x.*`,
and `docs/framework.md` lists the `S4.util`, `S4.theme`, `S4.icon` and `S4.desktop` names decisions require, so
`components/api.json` holds them (`check:api` guards them from the 1.3.0 release on); the sixth truncation place (a doc
tab's label, 0062) in 0058 and `accessibility.md`; the reasons `check-words.mjs` prints; Emerge wording in `SKILL.md` and
`philosophy.md`; CLAUDE.md's rules section replaced by a short list that points here; later amendments noted in the
decisions index's status column; and the two hairline tokens described apart. Add a new item here when one turns up.
