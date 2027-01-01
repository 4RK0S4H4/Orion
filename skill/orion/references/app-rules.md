# Orion app rules: deciding what goes on a screen

Hand-written (not generated). The full decision rules behind SKILL.md's ten.
Open it when you choose between components (list or table, tabs or a button group, a dialog or a panel), or wonder how
Orion does a behaviour (states, forms, selection, undo, motion, glass, words). Markup is in `markup.md`, all about
a part in `components.md`, screen
layouts in `patterns.md`, the reasoning behind each foundation in `color.md`, `typography.md`, `motion.md`, `glass.md`.

## Using Orion in an app (decisions 0104, 0107)

Apps tailor, Orion supplies: Orion is the base and the rules, not a cage, and an app is tailored to its purpose. In practice:

- **Use Orion for anything it has.** A choice or filter is `.s4-chip` (a row that must stay one line is `data-scroll`), an action `.s4-button`, a text style the class `.s4-<role>` (+ `.s4-emphasized`), never a hand-written `font:` shorthand or your own button with its own hover and focus (words that open something, with no look of their own, are fine: "Actions").
- **Make the app's signature pieces from Orion's rules** in the app's own stylesheet with an app prefix (`.mp-cup`): tokens only, both color modes, a named motion pattern or none, no shadows. Never invent a `--s4-` or `--md-sys-` token and never `var(--s4-x, fallback)` for one Orion lacks: declare your own (`--mp-x`), or log what is missing. The checker fails both.
- **Sections you can see (0106).** Put a group of rows in a `.s4-pane` or `.s4-card` (they step a segmented list's rows from their own tone; a box you draw yourself does not) and head it with `<h3 class="s4-group-title">` (or an `li.s4-list-subheader` inside the list): never an `h4` styled as body text. A list in a pane is `data-style="segmented"` or `data-dividers`, never bare text rows. Text at the top of a view needs no margin of its own: a `p` that is a direct child of `.s4-view` gets the gap under it, so never write `margin: 0` on the block under it; the checker fails text under 8px above a pane or card.
- **Pieces Orion has for apps (0107):** a heading with an action at its end is `.s4-section-head` (heading + one `data-variant="text" data-color="neutral"` button); a week of days is `.s4-month[data-week]` (one joined track, `data-icons` for an icon under a day); a picture that may be missing or fail is a frame with `data-fallback` holding the `img` and one quiet tile (icon, a word where there is room).
- **Pieces the app picks the look of:** a lead card, number tiles and a one-step-at-a-time screen are recipes, two or three Orion-correct ways each, in `patterns.md` ("Pieces an app makes"); pick the one that suits the app, in its stylesheet with its prefix.
- **A heading face of its own** is allowed: self-host one woff2 and set `data-type-display="custom"` plus `--md-ref-typeface-brand` (see `typography.md`); Inter stays the text face.
- **Log what is broken or missing** (the from-app issue form: SKILL.md, "Found a problem in Orion?"); a piece two apps need is promoted into Orion by the owner, not copied.
- **End each app round with a short "Orion report":** pieces used, custom pieces made (and why Orion had none), deviations from a rule, issues logged.

## The app is the app (decision 0053)

Orion is a language, not a kit of parts: design the app from what it does, then draw it in Orion.
- **Restyling or adapting an existing app:** keep its screens, their order and its own elements (its calendar, its progress road, its hero). Redraw each in Orion's style. Never drop one, and never swap one for the nearest stock component (a chart is not a calendar, a stepper is not a road). Take Orion's way only where Orion already says how a thing is done (navigation, lists, forms, the placement ladder, Undo).
- **An accent from a picture** (decision 0108): `S4.theme.fromImage(img | file | url, { swatches })` suggests up to three seeds named in words (a gray picture: Mono); show them (`.s4-image-color`, or fill a `.s4-swatches[data-theme-seed]`) and let the person pick; never apply one yourself. It never rejects: `fail('load'|'cors'|'empty', sentence)`. The imagecolor pack.
- **Values people copy** (decision 0099): a copy box is one button, `<button class="s4-copy"><span class="s4-copy-label">…</span><span class="s4-copy-value">…</span></button>` (it flashes and checks after a copy); a field with `data-copy` gets a trailing Copy once it has text; `data-copy-all` copies a form or `.s4-copy-list` one value per line (one format; a format menu only as a rare opt-in, and the same for any export); tables copy only when they opt in (`data-copy-cells`, `data-copy-range`: TSV plus an HTML table, so they paste into Excel). The copy pack; never `clipboard.write` by hand.
- **When the app needs an element Orion lacks, make it** in the app's own stylesheet from Orion's rules: tokens only, filled never outlined, round and concentric, a named motion pattern or none, the fact in text beside the picture, both color modes, 390px. Look first: `.s4-ring` (a share of a whole with the value in the middle), `.s4-milestones` (a road of steps with a "you are here" marker), `.s4-month` (a month with marks on days: today, dot, band, flag, and a key), `.s4-timeline` (bars along one span of time) were all made this way.
- An app on its own framework (React, Vue, Svelte; no orion.js) migrates in steps: see `setup.md`, "An app on its own framework".

## Color

- **Choose the accent for the app.** A brand or named color wins: `S4.theme({ seed: '#2e7d32' })`, or a ready-made one: `S4.theme({ seed: 'blue' })` (`mono`, `blue`, `indigo`, `violet`, `pink`, `red`, `orange`, `amber`, `green`, `teal`). With nothing to go on, ask, or use `mono` (the owner's own favorite). Every accent is proven against the neutral base by `check-accent`, so none needs hand-tuning.
- **Pick the variant by the seed** (decision 0060): leave it out. `auto` gives a muted or deep brand color (plum,
  terracotta, navy, espresso, forest green: HCT chroma under 60 or tone under 35) `fidelity`, which keeps it as is, and
  a vivid one (the named accents, a magenta) `vibrant`. Name `vibrant` only when the user wants a brighter version of a
  muted color (it turns terracotta coral and navy cyan); `tonal` for subtle or photo-derived colors (tinted mode's default).
- A fixed brand that the visitor never changes: `S4.theme.restore(key, brand, { only: ['mode'] })`, so only light or dark
  is saved. Never hand-write a mode-only restore. Glass FAB labels are proven for every seed: never switch a FAB to
  `data-color` to get contrast. Every FAB color and the vibrant toolbar follow one label rule; no exemptions (0063).
- A color the visitor picks (swatches): keep a save key and add the one-line cache snippet after the stylesheets
  (`color.md`, "A fixed brand paints on the first frame"), so it is back before the first paint.
- Use roles, never hex: page `surface`; cards, panes and your own tiles on the page `surface-container-low` (white in
  an app, 0143; `surface-container` is an app page's own gray, so a tile in it vanishes there); menus and nav `surface-container`;
  dialogs `surface-container-high`; a tile inside a card or pane `surface-container`; text `on-surface`, secondary text
  `on-surface-variant`; selection: the navigation's highlight is the one accent selection, what you pick is neutral (chips and
  button groups inverted, tabs and rows the strong neutral; decision 0124); the one main action `primary`; standout container (FAB)
  `primary-container`; errors `error`. If you're reaching for a hex value, there is a role for it.
- Raise contrast with `S4.theme({ contrast: 0.5 | 1 })`, never by darkening one color.

## Actions

- One **filled** button per area for the main action, and one per screen at rest (0070: the next act on the work in front of the person); **tonal** for a strong second; **text** for the rest. Nothing is ever outlined (decision 0023): fields, chips, checkboxes, radios and cards are filled; the old `outlined` variants draw filled. Small things are pills (chips, status, buttons, fields, FAB); no sharp or squared corners on them.
- A **FAB** only when one action dominates a screen (Add Bill); never two FABs. In its default color it is the standing "add" and doesn't count as the
  filled action: one filled button for the next act may stand on the same screen. In `data-color="primary"` it is the filled action, and nothing else is filled.
- **A row does one thing, or two side by side.** A row that opens *or* acts is one control: the item itself is the link, the button or the label. A row that opens
  *and* acts (open the ticket, start it) is static, with two controls in it and neither inside the other: its title is the opener, a plain `<button>` or `<a>` in a class of the app that only takes the
  browser's look off, and the one action stands at the end. `kanban.html` does it (`.kb-card-title`). A third thing goes in a row menu.
- **A piece of your own that people press** (a seat, a bike on its hook) can be a `<button class="s4-card">` with your class: it brings the state layer, the focus
  ring and the target; the ground, the padding and what is in it are yours.
- Icon-only actions are icon buttons with `aria-label` and usually a `data-tooltip`. The tooltip, slider value chip, letter bubble, jump pill and chart readout are one small-glass family (decision 0102): one pill in three token heights (28, 36, 44); never size or shape one by hand.
- **Tabs, button group or chips** (decision 0059): if it swaps what is on the screen, it is **tabs** (`.s4-tabs`, every tab with a `tabpanel`); if it changes a value or how the same thing is shown (Week / Month / Year on a chart, list or grid, units), it is a **connected button group** (`data-connected data-select="single|multi"`, 2 to 5 short options, the Ink Track, its selection the inverted neutral pill, decision 0111); if it narrows a collection and there can be many, it is **filter chips**. Never a button group with `aria-controls` panels, never tabs without panels: the page checker fails both.
- A destructive answer is `data-variant="tonal" data-color="error"` and Cancel is `tonal` in a dialog; Orion makes Cancel neutral and fills the destructive answer with the error color (decision 0141), so never color either by hand. In a form, an expand or a floating panel, Cancel is `text` beside the filled main action, as every template writes it. Whatever opens a destructive question is tonal `error` too, never a filled red button. A per-row delete stays a plain icon button.

## Showing data

- Items people scan and open: a **list** (`data-style="segmented"` for grouped rows on a card-like surface).
- Rows people compare across columns: a **table** (it stacks into rows on phones by itself, in its `.s4-table-wrap`, which
  table.js adds when it is missing). Right-align numbers with `.s4-num` on their cells. A data table (`S4.table`) says its
  header keys itself (an `aria-description` and a hint line while the keyboard is in it: Up from the first row reaches
  the sort, options and resize controls); keep both, and never add a second explanation.
- The one number a screen exists for (a total, a balance): a **hero figure**, `.s4-amount` (decision 0102; data pack). Tight tabular display figures; the currency and a unit smaller and quieter; **decimals the same size and color as the whole part** (never shrink them); `S4.amount.set(el, value, { delta, change })` rolls it, shows a tinted up or down mark (shape and label, never color alone) and a "+$42" delta that fades after about two seconds.
- A few rich, independent things: **cards** in an `.s4-grid`. Sections of settings or a dashboard: **panes**.
- State of a thing: a **status** pill with a word ("Overdue"), never color alone. In progress is `data-tone="primary"`, done `success` (0141). A status is a tint (decision 0065): no
  tone for usual and finished states (Approved, Paid), `error` or `warning` only for the one state that needs action
  now, `info`/`success` for plain facts; never paint a status as a filled pill (the checker fails it).
- Toolbars: **one tonal tool** (the main one, e.g. Add Filter); the rest `text` or plain icon buttons.
- Numbers people check over time (KPIs): **stats** (`.s4-stat`) in one pane's `.s4-stat-row`, not a pane per number.
- An item's fields on a detail screen: a **description list** (`.s4-dl`).
- A reading against a whole, a limit or a target (storage, time left, words, runway): a **meter** (`.s4-meter`,
  `data-value`/`data-max`, `data-state="near|over"`, `data-segmented` with a legend, `data-steps`); never a hand-drawn bar.
- Things moving through stages: a **board** (`.s4-board` > `.s4-lane`, `data-limit`, `[data-lane-add]` for add in
  place, `data-reorder-group` to drag; Alt and the arrow keys move a card). Never a dialog to add a card.
- A map of real things too dense for 48px targets (seats, keys, calendar cells): `data-dense` on the map, each target
  drawn 18px or more and 24px apart, arrow keys between them. Never for ordinary controls.
- A slider whose number is what people read: `.s4-slider[data-value="heading"]` (label and value above the track; add
  an `<input inputmode="numeric">` inside for an exact value).
- Long text (articles, help, AI answers): **prose** (`.s4-prose`) on a reading-width page. Conversations: **messages**
  (`.s4-thread`, `.s4-message[data-from="me"]`) with a glass `.s4-composer`.
- Charts: `.s4-chart` and the charts pack (`orion.charts.min.*`; decisions 0118, 0140): what is missing is `null`, never 0 (a gap, No Data); dates are ISO (`2026-11-02`), placed at their true distance and written in the page's language; past six series Orion folds or says so; series in the seed's colors, proven 3:1 and color-blind safe, a table, a description and the arrow keys for every chart; `data-stack` stacks. Never draw a chart by hand in fixed colors (the checker fails it); a shape it lacks only from role colors, with a table.

## Data at scale (decision 0061; markup in `markup.md`, with a detail beside it `patterns.md`)

- Keyboard: a data table is two Tab stops (header, body); never add `tabindex` to cells or header controls yourself.
- More than about 50 rows, or rows from data: `S4.table(table, { cell, detail }).setRows(rows)` inside `.s4-states`, `data-sticky` on the wrap and a height (`--s4-table-max-height`). Pin the identifying column (`th[data-pin]`); `data-resizable` and `data-key` for tools used daily; `data-column-menu` past six columns; `data-edit` only for short values (Undo follows); `th[data-priority="1…5"]` on columns that may fold away at narrower widths (never the one a person scans, 0083). A record opens as a page, never a dialog. Phones stack rows; `data-layout="scroll"` only for numbers compared across a row.
- **People who change figures all day** (a price list, a count, hours): `data-cells` on the same table (the cells pack, decision 0146). One cell is current; typing edits, Enter and Tab save and go on, Escape puts back; a block copies, pastes from a spreadsheet and fills down (Ctrl+D). Give a column `parse: { field: (text, row) => value or { refuse: 'Needs a time, like 07:42' } }`; the words and what was typed stay on the cell. Save quietly on `s4-change` `type: 'edit'` (its `changes`) and call `t.refuse(change, words)` when the server says no. A click picks a cell there, not the row. Never build an editable grid by hand. An app's own thing on top of a table uses its documented methods and events (`components.md`, Table, "Every method, option and event").
- `data-dense-rows` for a mouse (rows 28; a finger keeps 52) and `data-fit-columns` for narrow windows (words go on to a second line, then columns fold and "2 Columns Hidden" says so), on any data table (the cells pack). Give the column that names the row `data-primary`, and the least needed `data-priority`.
- **Undo is one history:** `<html data-undo>`, and the app's own steps with `S4.undo.add({ label: 'Order archived', undo, redo })`. Tables, boards, reordering and snackbars with Undo write to it by themselves. mod+Z never takes a text field's own undo. In a menu: `run: () => S4.undo()`, `enabled: () => S4.undo.can`.
- **A view that fills the window** (a table or panes that scroll, a bar that stays): `data-fill-view` on the `.s4-view` and on the part that takes the rest (the table's wrap, a list, a `.s4-split`). In a workspace the pane is the view: `data-fill-view` on the `.s4-workspace-pane` and on the table's wrap in it, or the table stops after about 10 rows. Never `:has()` rules on the shell.
- `setRows`, `filter`, `search`, `sort` and `group` made together are drawn once, at the end of the task (decision 0138); `t.now()` draws at once, before code that reads the drawn rows from the page.
- The app's own CSS: never `.s4-app:has(…) .thing`, nor on a view, a list or a table: any change inside then styles all of it again, and Orion's own parts with it (a third of a click's style work in a real app). By the view that shows: `.s4-app[data-current="bills"] .thing` (`app.js` sets it; it stays while a page is open, so add `:not([data-sub])` when the rule must not hold there). Otherwise set a property on the container and read it in the part, or an attribute from the script. Say how deep a `:has()` looks: `:has(> .x)`, never `:has(.x)` on the shell. The page checker warns.
- A checkbox's, radio's or switch's `<input>` comes before its box, ring or track.
- Narrowing a collection: `.s4-filter` (`S4.filter`), not a hand-made bar: saved views (two to five, named after the questions people ask), search, Add Filter, an All Filters tool panel (choice facets for a few values, tags for long lists, ranges for numbers and years), filters in force as chips, a count; always a `no-results` state with Clear Filters. Never an Apply button; never drag-only column order.
- Code (the code pack): `.s4-code` with a file name (`S4.code` colors it with the fixed `--s4-syntax-*` tokens; never by hand); `.s4-code-inline` in sentences, `.s4-keys` / `.s4-kbd` for keys. Charts over time: `.s4-chart-range` above the chart; `data-legend="toggle"` with three or more series.

## Desktop windows (decision 0062; start from `desktop-app.html`; Electron and Tauri shells are in the Orion repo's [`examples/`](https://github.com/4RK0S4H4/Orion/tree/main/examples), not in this skill)

- Write every action once: `S4.commands.add([...])`; menus come from `S4.commands.menu(name, …)`, buttons take `data-cmd`; the menu bar, right-click menus, shortcuts, the palette and a shell's native menu read the same list. Never a menu's items, a key handler and a palette entry written separately.
- Use only the parts the app's jobs need: title bar, sidebar (the rail as a source list, `.s4-tree` inside) and content for a small tool; add `.s4-menubar`, `.s4-doc-tabs` (only for things opened and closed; a fixed set of views is tabs), `.s4-inspector` (solid, in the layout, for properties used all day) and `.s4-statusbar` when there are files, properties and state.
- The window is one gray frame and the content a rounded sheet in it (decision 0143): `.s4-doc-tabs` goes straight in `.s4-app`, before `.s4-app-body`; never paint the rail, bars or inspector another color, and use `surface-container-low` for a tile on the sheet.
- **A room of panes** (decision 0147; start from `workspace.html`): three or more things kept in view together and arranged by the person are a `.s4-workspace`, never splits in splits (the inner panes end up a sliver; the checker fails it). Each `<section class="s4-workspace-pane" data-pane="plan" aria-label="Plan">` says the smallest size it is useful at (`data-min="240 200"`) and how early it gives way (`data-priority`, 5 first; the main one 1 with `data-closable="false"`); a log or console is `data-place="bottom"`. Put `S4.workspace.menu` in the menu bar and give `data-workspace-key`. What does not fit becomes a tab by itself: write no breakpoints for panes. A list with a detail is still a `.s4-split`.
- Window buttons: on a Mac and in an installed web app the system draws them. Only a frameless Windows or Linux shell draws `.s4-window-controls` (Minimize, Maximize, Close as `.s4-window-control[data-window-action]`, empty buttons with an `aria-label`): full cells to the window's top and end edges so the corner hits Close (decision 0072); never restyle them smaller or pad them away from the edge.
- Settings is a view with categories, search and instant changes with Undo (mod+comma), never a dialog. Standard keys: mod+N/O/S/W/Z, mod+Shift+Z, mod+F, mod+comma, F2 (Enter on a Mac) to rename, Shift+F10 for the context menu. Put `data-density` on `<html>` so menus and panels follow it.
- **A single letter as a shortcut** (T, N) works only while the part it belongs to has the keyboard, or it can be turned off in the settings: someone who speaks their input would set it off with every word (WCAG 2.1.4). A `S4.commands` shortcut is for the whole window, so give it `mod` or `alt`.
- **Something that ticks by itself** (a clock, a feed, a position on a map) writes text into the text node that is there (`node.data = '07:42'`), only when it changed, and is no live region: it would be read out all day. A new row goes in with `t.update` or `setRows`, not by rebuilding the list.

## An assistant in a tool (decision 0149; start from `assistant.html`)

**It belongs** where people ask in their own words about data the tool already holds, or would have it do several steps of one job (find the late ones, write to each). **It does not** where one tap, a
filter or a search does it, where the answer is one number (show the number), where being nearly right is wrong and nobody can check it, or as the only way to anything: every row can be read, found and
changed without it. Never add one because tools have them; if the owner did not ask for one, offer it in a sentence and build the tool.

- **Use the pack**, `.s4-assistant` and `S4.assistant(el, { ask })` (`components.md`, "Assistant"); never write a streaming thread, a Markdown reader or a Stop button yourself, and never put a model's text
  in the page as HTML. Orion has no service in it: the page's `ask` calls the app's own server, and a key never stands in the page. With no service yet, answer from the page's own rows and say so to the owner.
- **Beside its data, not over it:** the supporting pane of a `.s4-split` (`data-sticky="fill"`; on a phone its own pane, one button away), a workspace's pane, a small `.s4-side-sheet[data-modeless]`
  for a tool where it is rare, or a page of its own when the conversation is the work.
- **Show what it rests on:** a step for what it read, a source for each fact, and a mark that shows the row itself (`s4-source`). What it does shows in the tool: the table changes, the thread says so.
- **Ask before anything that sends, pays, deletes, publishes or shares:** `answer.approve` in the thread, never a dialog, with the whole message or the consequence, who and how much, and two answers named by
  what they do ("Pay £1,354.10", "Do Not Pay"). Reading and drafting need no question. The checker fails OK, Yes, Allow and Approve.
- **Say it in words:** no sparkle, glow, gradient or second accent for it, and no name or face it does not need. Its first words say what it can see and that it asks before it acts, with two to four starting questions.
- **Leave the thread's `aria-live` alone:** the pack says whole sentences by itself.

## Color modes, corners and places

**Two color modes** (decision 0052): neutral (default: white or near-black surfaces, the seed is an accent) and tinted (`S4.theme({ seed, surfaces: 'tinted' })`: every surface takes the color). Use tinted when the user asks for a color-themed app or the app already is one; never mix. **Nested corners are concentric:** something rounded sitting tight in a rounded container's corner has radius = outer radius minus the gap (`calc(var(--s4-shape-dialog) - var(--s4-space-2))`), or is a pill. **Glass is only for what floats over content;** a toolbar in the page flow is a solid joined button group.

**Three kinds of place** (decision 0050): a **view** (`.s4-view`, a destination in the navigation); a **page** (`<section class="s4-subpage" data-page="order" hidden>`, opened with `data-page-open="order" data-page-id="42"`: going *into* one thing, with Back in the bar, its own title and URL `#view/page/id`; fill it in its `s4-open { id }` event); and acting **in place** (the ladder below). Reading or working on one item is a page, never a dialog.

## App behaviours that are part of the language (decision 0051; markup in `markup.md`)

- **States:** every list, table and pane sits in `.s4-states` with `data-when` parts for loading (skeleton rows), empty, error (Try Again) and offline. Never a blank box or a lone spinner. `S4.states.load(el, promise)`.
- **Forms:** `<form class="s4-form">`: errors appear on leaving a field, never while typing; settings use `data-autosave` and a `.s4-form-status` ("Saved"), no Save button; reversible actions just happen and offer Undo.
- **Direct manipulation:** `data-reorder` + `.s4-drag-handle` (works with a finger; always also a keyboard path), `data-swipe` rows on phones, `data-selectable` + `.s4-selection-bar` for acting on several.
- **One selection language (decision 0124):** accent for where you are (the nav bar's or rail's highlight, the one accent selection), neutral for what you pick: chips and connected button groups invert, tabs and every row you pick (a selected list, tree, menu or combobox row, a checked or picked table row) wear the strong neutral of a selected tab with `on-surface` words (on glass, a menu's or dialog's picked row is solid, the inverted neutral, decision 0125), switches, checkboxes and radios keep the accent. In Mono (no accent) where you are (the highlight, the current step, the current page) is a mid gray, `--s4-color-current`, and what you pick stays black (decision 0130); never paint either by hand. Strips slide, rows fill in place with State. Never give a selected row an accent tint of your own; the page checker fails it.
- **Selecting several (decision 0078):** one model for tables, trees, listboxes and select-several lists: click, Shift+click and Ctrl/⌘+click; Shift and Ctrl with the arrows, Home, End and Page keys; Space, Shift+Space, Ctrl/⌘+A, Escape; touch unchanged. Use those components (never your own selection code; the checker fails it) and read a table's selection with `table.selection()` or `s4-change` `type: 'select'` (patterns.md, Selecting several).
- **Command palette:** opens with mod+K or `data-palette` and lists the app's `S4.commands` (desktop apps: see Desktop windows above); `S4.palette.register([...])` adds to the same list. The app's own things (orders, people) come from `S4.palette.source({ id: 'orders', group: 'Orders', find: (query, signal) => fetch(…, { signal }).then(…), run })`; it waits, drops late answers and keeps the pick by itself (`wait: 0` for a list the page already holds).
- **Resizable panes:** `data-resizable data-resize-key="name"` on a `.s4-split`.
- **Charts:** `<figure class="s4-chart" data-type="line|area|column|bar|donut|scatter|histogram|heat" data-labels data-values>` (or `data-series`, `data-stack`; `data-refs` for a budget, a limit or an event); a small line beside a number is `.s4-spark`, one reading against a whole `.s4-meter` or `.s4-ring`; never two value scales.
- **Rewards:** `.s4-done-mark` when something is finished, `data-count-to` for a total that changed. Rare and small.

## Where new content goes: the placement ladder (decision 0047; use the first rung that fits)

1. **In place:** the thing itself changes (a switch, an inline confirm: `data-confirm="id"` + `.s4-confirm`).
2. **Expand:** a reply, comment, add form, details or options open under what was touched and push the page:
   `<button data-expand="id">` + `<div class="s4-expand" id data-variant="inset" hidden><div class="s4-expand-body">…<div class="s4-expand-actions">…</div></div></div>`.
3. **Menu:** a short list of choices from a button. 4. **Pane:** detail beside the content (`.s4-split`).
5. **Floating panel:** a longer task with no place in the page (`.s4-bottom-sheet` quick add, `.s4-side-sheet` filters, a new message). Panels are glass, inset from every edge, and never slide or dock.
6. **Dialog:** only when the app cannot go on without an answer (serious and cannot be undone). Never open a dialog for a reply, a rename, an add form or a filter.
- **A dialog** (decision 0064) only asks a question the app cannot go on without: delete for good, leave unsaved work,
  a permission. Expect one or two per app. The headline is the question in sentence case, one or two lines of content,
  then `.s4-dialog-actions` with Cancel (`data-variant="tonal"`, `data-close="cancel"`) and the answer
  (`data-variant="tonal" data-color="error"` when it destroys, filled otherwise). Never one answer, never "OK", never a
  form (the page checker fails all three); a form goes in place, in a floating panel or on a page.
- A question hangs from the button that asked it (decision 0090): open it with `data-dialog="id"` on the button, or
  `S4.dialog.open(id, { anchor })` from script; from 600 wide it sits by the button with no scrim. On a phone, and on
  every width for a question nothing on screen asked, it is the bottom card. Never centred, never positioned or sized
  by hand (the page checker fails both). Panels sit in the bottom of a phone screen with swipe-down by themselves. `data-persistent` blocks tap-outside and swipe. A filter or inspector panel
  is `data-modeless` with no Apply button.
- Confirmation after an action: **snackbar** with Undo. Naming an icon: **tooltip**.
- Confirm only what can't be undone. Prefer Undo in a snackbar. Before hiding what may hold focus, `S4.util.release(box, to)`; restore removed table rows with `table.restore` (see patterns.md, decision 0076).

**Task panel or tool panel** (decision 0054): a floating panel for a short task you save or cancel is modal (the default). A panel that is a tool for the page behind it (filters, an inspector, formatting) gets `data-modeless`: from 600 wide the page stays bright and live, its controls act at once and there is no Apply button. Phones and dialogs are always modal.

## Motion (decisions 0046, 0091: eight named patterns, State, Ink, Morph, Bend, Reveal, Emerge, Switch, Loop, nothing else; full table in `motion.md`)

- In CSS a transition names a pattern token: `transition: transform var(--s4-motion-ink), background-color var(--s4-motion-state);` State (color, opacity), Ink (a state fill moving), Morph (a control's own shape or size), Bend (an icon turning). Never a raw duration, easing, spring token or `transition: all`.
- **Words at once** (decision 0145): what a tap brings is readable in the first frames, and the motion happens around it. Never wait for an exit to finish before the new content shows, never delay content behind its surface, never stagger by more than 25 ms in all. Your own entrance takes `var(--s4-motion-lead)` as its delay. Fill a view in its `s4-change` or `s4-open` handler, not after a timer; code that needs the new screen awaits `S4.app.go(app, 'bills')`, `S4.pages.open(…)` or `S4.pages.back(app)`: true once it can be used, false when something else took over or refused.
- In script call the pattern, never `element.animate()`: `S4.transition.reveal(el, { open })` (content opening in place), `emerge(el, { open, from })` (every glass entrance: menus, dialogs, panels, snackbars, tooltips; `from` is the button or an edge; the old names `follow`, `pop`, `rise` and `tip` were removed in 2.1.0, so never call them), `sharedAxis` / `enter` (switching views), `move` (reorder). Most are built into the components.
- Without `orion.js` (React, CSS only), draw the patterns from their tokens: `--s4-motion-emerge|-calm|-content|-delay`, `--s4-motion-switch|-switch-fade`, `--s4-travel-*` (energy-aware, no movement under reduced motion), `--s4-motion-hover-delay`; the Emerge recipe is in `motion.md`.
- Decision 0049: nothing ever puts the cursor in a text field by itself: no `autofocus`, no `.focus()` on an input when a dialog, panel, expand or page opens. The person taps the field. Two exceptions, both the person's own act: a palette or search their keyboard shortcut opens (decision 0067: mod+K, mod+comma into the palette), and a search their own click or tap on a search button opens (decision 0087: `[data-palette]`, the search icon in the bar; on a phone too, so they type at once instead of tapping twice): the cursor goes into its search field. Never for anything else that opens, never on load, never from a script's `S4.palette.open()`. Decision 0043: date fields are plain `<input type="date">` in a text field (the glass calendar is automatic; `data-range-end="id"` for a range); errors are `data-error="Message"` on the field, never a red fill; a selected chip is `aria-pressed="true"` and never gets a check icon.
- Emerge (decision 0091): glass grows out of its cause by transform, its far edge leading with ink's small overshoot; its content never scales and fades in behind; closing, words and glass leave as one (0153). Never scale text or content, never animate a size, never grow from the wrong side, never slide from a screen edge, never clone elements (the page checker fails each).

## Glass (read `glass.md` before adding any)

- Only floating chrome and overlays get glass, and the components already have it. Content is never glass.
- Text on glass is `on-surface`; at most two glass layers overlap; `data-glass="off"` keeps one element solid.
- Every glass surface ends in one device-pixel line in its own text color, `--s4-glass-edge-line` (0088, flat glass): floating glass all
  the way round, docked bars (nav bar, scrolled top bar, site header, docked toolbar) only on the content-facing edge.
  Never add a rim, glow, shade, border or shadow to glass, and never color its line.
- A custom floating panel can opt in with `class="s4-glass"`; a card can't. `data-glass-scope="self"` with it keeps the roles inside unchanged (glass for the surface alone); an app's own line is `inset 0 0 0 var(--s4-size-hairline) var(--s4-glass-edge-line)`.

## Type and writing

- `humanist`, `rounded` and `geometric` are system stacks: on Android and Linux they often fall back to plain sans. A brand whose face matters ships one file in a `custom` stack.
- Use the type scale classes (`.s4-headline-small`, `.s4-title-medium`, `.s4-body-medium`, `.s4-label-large`…) or the
  `--md-sys-typescale-*` tokens; add `.s4-emphasized` for the emphasized weight on a key number or title.
- Numbers people compare (amounts, counts, dates, IDs) get `.s4-num` (tabular figures, never split across lines; bind a unit with `&nbsp;`, and let the row wrap: decision 0141); in a table cell or header it also
  right-aligns the column (a column of `.s4-num` cells right-aligns its header by itself; `.num` is the older name).
- Editorial pages: `.s4-kicker` above a title or as a post's section (real small capitals where the face has them,
  never faked), `figure.s4-figure` for a picture with its caption, `.s4-post-byline` under a post.
- Inter is the only bundled face. A brand face is one `@font-face` file with `font-display: swap`, named first in a
  `custom` stack: `S4.theme({ display: '"Brand Display", Didot, ui-serif, serif' })`.
- **Title Case** for labels: buttons, tabs, headings, column headers, menu items, field labels, chips, nav labels.
  Sentence case for sentences: helper and error text, snackbars, dialog questions ("Delete this bill?"), empty states.
- Name actions by what happens ("Pay Bill", "Export to Excel"), and keep the same word through the flow (Archive → "Bill archived").
- The words for empty states, errors, loading, snackbars and a question's answers, and which small words stay lowercase
  in Title Case ("Continue to Payment"), are in `writing.md` (decision 0120). Every question is sentence case, a heading
  or button that asks included. A question never asks "Are you sure?" and never answers OK, Yes or No (the page checker
  fails both).

## Icons

Names, the common ones and the credit line are in `icons.md`.

## Common mistakes

| Mistake | Why it's wrong | Instead |
|---|---|---|
| Hex or rgb colors in app CSS | Breaks dark mode, seeds and contrast levels | A `--md-sys-color-*` role |
| `backdrop-filter` or `.s4-glass` on cards, lists, panes | Glass is for floating chrome; it hurts legibility and performance | Solid `surface-container-*` |
| Two filled buttons side by side | Nothing reads as the main action | One filled, one tonal or text |
| Grey text with `opacity` or alpha colors | Fails contrast unpredictably | `on-surface-variant` |
| Inventing radii, sizes or durations | Drift from the system | `--md-sys-shape-corner-*`, `--s4-size-*`, `--s4-space-*`, spring tokens |
| `position: fixed` app bars or a full-height scrolling `main` | Fights the shell's sticky bars and phone browser behavior | The `.s4-app` shell, window scroll |
| Sentence-case buttons ("Save changes") or Title Case sentences | Breaks the house writing style | "Save Changes"; "Your changes are saved." |
| Status shown only by color | Fails for color-blind users | `.s4-status` with a word |
| Tabs to pick a period or a list / grid view, or a button group that shows and hides panels | Two controls look alike and do each other's job | A value or a view of the same thing: button group; different panels: tabs (decision 0059) |
| Icon-only button without `aria-label` | Unusable with a screen reader | Add `aria-label` (and `data-tooltip`) |
| Styling bare elements (`button {}`, `h2 {}`) in app CSS | Leaks into components | Style the app's own classes |
| Editing `orion.css` / copying component CSS into the app | Forks the system | App CSS with tokens; ask to change the system |
| Tinting surfaces with the accent, or a second accent color | The base stays neutral; one accent keeps selection and actions readable | One `seed`; status tones for meaning |
| Hand-written `transition: all .3s ease` | Wrong curve, ignores reduced motion | a pattern token: `transform var(--s4-motion-ink)` |

## Worked example

Request: "Add a screen to my expenses app listing this month's bills, with a way to add one."

```html
<section class="s4-view" data-view="bills" data-title="Bills">
  <div class="s4-page-header">
    <h2 class="s4-headline-small">October</h2>
    <span class="s4-num s4-title-large s4-emphasized">$4,459.13</span>
  </div>
  <div class="s4-chip-set" data-select="single" data-clearable aria-label="Filter bills">
    <button class="s4-chip" data-type="filter" aria-pressed="false" type="button">Due</button>
    <button class="s4-chip" data-type="filter" aria-pressed="false" type="button">Overdue</button>
  </div>
  <ul class="s4-list" data-style="segmented">
    <li class="s4-list-subheader">This Week <span class="s4-list-subtotal">$1,629.95</span></li>
    <li><a class="s4-list-item" href="#bill-10482">
      <span class="s4-list-leading"><span class="s4-avatar">IM</span></span>
      <span class="s4-list-content"><span class="s4-list-headline">Iron Mountain</span><span class="s4-list-supporting">Due Oct 28</span></span>
      <span class="s4-list-trailing"><span class="s4-list-amount">$1,240.00</span><span class="s4-status" data-tone="error">Overdue</span></span>
    </a></li>
  </ul>
  <button class="s4-fab" data-fixed data-sheet="add-bill" type="button"><span class="s4-icon" data-icon="add"></span><span class="s4-fab-label">Add Bill</span></button>
</section>
<dialog class="s4-bottom-sheet" id="add-bill" aria-labelledby="add-bill-h">
  <h2 class="s4-sheet-title" id="add-bill-h">Add Bill</h2>
  <form class="s4-form s4-sheet-content" id="add-bill-form" method="post">
    <div class="s4-text-field"><input id="vendor" name="vendor" required data-msg-required="Enter who the bill is from."><label for="vendor">Vendor</label></div>
    <div class="s4-text-field"><span class="s4-text-field-affix" data-prefix>$</span><input id="amount" name="amount" inputmode="decimal" required data-msg-required="Enter the amount."><label for="amount">Amount</label></div>
  </form>
  <div class="s4-sheet-actions"><button class="s4-button" data-variant="text" data-close="cancel" type="button">Cancel</button><button class="s4-button" type="submit" form="add-bill-form">Save Bill</button></div>
</dialog>
```

Why it looks like this: a list (scan and open), grouped with a subtotal; a status word, not a red row; one FAB for the one
dominant action, inside its view so it floats above the nav bar and leaves with the screen, and it opens the sheet; Title Case labels,
sentence-case nothing here; amounts in tabular figures; no colors, sizes or motion written by hand. Save has
no `data-close`: the form answers `s4-submit` once it is right, and your script saves, calls `e.preventDefault()` and
`S4.sheet.close('add-bill', 'save')`, and confirms with `S4.snackbar({ text: 'Bill added', undo, redo })`.
