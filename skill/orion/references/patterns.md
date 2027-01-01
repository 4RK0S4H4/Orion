# Orion screen patterns

How the components combine into screens. Each pattern names the components and why; markup details for each
component are in `markup.md` (the whole story in `components.md`). Live demo app: https://4rk0s4h4.github.io/Orion/demo/

## Contents

- Layout helpers
- Dashboard
- List and detail · A table beside its detail
- Settings
- Dialogs and panels
- Forms
- Empty, loading and error states
- One accent job per screen
- Making it the app's own (from the brand trial)
- Theme controls
- Selecting several
- Over a map or a picture (decision 0097) · Pieces an app makes
- A drawing of your own: things with a color of their own, a ramp from light to dark, a picker over a drawing
- Saving data
- Theming API
- From the product templates

## Layout helpers

| Class | What it does |
|---|---|
| `.s4-page-header` | Title on the left, actions on the right, wraps on phones. Put the screen's headline and its filled/tonal buttons here. |
| `.s4-section` + `.s4-section-title` | A vertical group with its own heading (18, bold, `on-surface`): never a muted or regular-weight heading over rows. A plain h2 or h3 in a `.s4-section-head` looks the same (with a text class like `s4-title-medium` it keeps that); inside a pane it is `.s4-pane-title`. |
| `.s4-stack` | Column with the layout gap. `--s4-gap` changes it (a `--s4-space-*` token). |
| `.s4-row` | Wrapping row, 8 apart, centered. For button rows and chip-like groups. |
| `.s4-grid` | Responsive grid of equal columns, at least `--s4-min` (280px) wide. For cards and dashboard panes. |

Two-pane screens use the canonical layouts (`.s4-split`, below). Page width: `data-width="reading"` (720) on
`.s4-content` or a view for text, forms and settings; `wide` (1600) for tables and editors; the default (1200) for
dashboards. For anything else, write a small grid in the app's CSS with `--s4-space-*` gaps and a container query on
`.s4-app` at 840:

```css
.ledger-split { display: grid; gap: var(--s4-layout-gap); }
@container s4-app (width >= 840px) { .ledger-split { grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); } }
```

## Dashboard

```
page header: "Overview" + period button group (connected, single)
grid of panes: KPI panes (label, emphasized number, delta status) · a chart pane · a short list pane ("Due This Week")
```

- Key numbers are **stats** (`.s4-stat`) in one pane with an `.s4-stat-row` (two per row on phones, four on desktop):
  label, a display-small emphasized number, the change as a `.s4-status`. Template: `templates/dashboard.html`.
- Period or scope switch: a **connected button group** with `data-select="single"` in the page header, not tabs.
  Tabs are for sibling content inside one screen.
- Charts: `<figure class="s4-chart" data-type="line|area|column|bar|donut|scatter|histogram|heat" data-labels data-values>` with the
  charts pack (`orion.charts.min.*`; decisions 0118, 0140): paired bars are a `column` with two series, parts of each total
  `data-stack`, a budget or a limit `data-refs`. Write dates as `2026-11-02` (they stand at their true distance and are written in
  the page's language) and a value you don't have as `null`, never 0. Series wear `--s4-series-1…6` (the accent, then colors found
  from the seed, 3:1 on every surface and color-blind safe), and every chart has its table, a description and the arrow keys. A
  small line beside a stat is `.s4-spark` (spark pack); one reading against a limit is `.s4-meter`. Draw a chart by hand only for a
  shape Orion does not have (candles, networks, maps): role
  colors read at run time (`S4.util.css('--md-sys-color-primary')`), redrawn on the `s4-theme` event, gridlines
  `outline-variant`, with a table of its numbers (the page checker fails a hand-drawn chart in fixed colors or with no table).
- A dashboard has no FAB unless one action clearly dominates the app.

## List and detail

Use the canonical layout (`references/components.md`, Layout), not a hand-made grid:

```html
<div class="s4-split">
  <section class="s4-split-pane" aria-label="Bills"><ul class="s4-list" role="listbox" aria-label="Bills">…rows with data-split-open…</ul></section>
  <section class="s4-split-pane" data-sticky aria-label="Bill">
    <div class="s4-row"><button class="s4-button" data-variant="text" type="button" data-split-back><span class="s4-icon" data-icon="back"></span>Bills</button></div>
    …detail: title, status, an .s4-dl of fields, one filled action…
  </section>
</div>
```

- **Phone and medium (< 840):** one pane at a time. A row with `data-split-open` shows the detail (shared axis), the
  phone's Back gesture or the `data-split-back` button returns to the list. Template: `templates/list-detail.html`.
- **Expanded (≥ 840):** list and detail side by side; the detail pane is sticky. Select the first item on load so
  the detail is never empty. Changing the selection just re-renders the detail; nothing slides between panes. The open
  row is marked neutral by itself (decision 0070): the detail's heading names it, the navigation keeps the accent.
- **Messages beside their conversations** (a chat or support inbox): the list of conversations is the start pane, the
  open thread (`.s4-thread`, then the `.s4-composer`) is the detail pane with `data-sticky="fill"` (as tall as the window, so a short conversation keeps its composer at the foot, decision 0133). On a phone the thread is the
  pane that opens, with Back, the window scrolls and the composer sticks above the nav bar. From 840 a sticky pane
  scrolls inside itself (the one place a thread has its own scroll box, never one you make): the composer sticks to the
  pane's bottom, and opening a conversation scrolls that pane to its end (`pane.scrollTop = pane.scrollHeight`; on a
  phone `window.scrollTo({ top: document.body.scrollHeight })`). The composer's Send is the one filled control, so a New Message
  action is an icon button in the top app bar, not a FAB. An unread count in a row is a `.s4-badge` in its trailing slot.
- The list is a `role="listbox"` `.s4-list` when it drives a detail pane (arrow keys, `aria-selected`); fill the detail
  on its `s4-change`. Use plain links when each row navigates to its own page.
- Detail header: title, a `.s4-status`, and the item's actions as one filled button + icon buttons with a `more-vert`
  menu for the rest. Fields go in a description list (`.s4-dl`).

## A table beside its detail

The most ordinary tool: rows to look through, and the one that is open beside them. Orion's split and `S4.table`, a row that says `data-split-open`, and one listener:

```html
<div class="s4-split" id="work" style="--s4-split-list: calc(100% - 22rem)">
  <section class="s4-split-pane" aria-label="Bills"><!-- a filter bar goes here --><div class="s4-table-wrap"><table class="s4-table" id="bills" aria-label="Bills"><thead><tr>
    <th scope="col" data-field="vendor" data-primary>Vendor</th><th scope="col" data-field="due" data-format="date">Due</th><th scope="col" class="s4-num" data-field="amount" data-format="currency:USD">Amount</th>
  </tr></thead></table></div></section>
  <section class="s4-split-pane" data-sticky aria-label="Bill">
    <div class="s4-row"><button class="s4-button" data-variant="text" type="button" data-split-back><span class="s4-icon" data-icon="back"></span>Bills</button></div>
    <div class="s4-pane"><h2 class="s4-pane-title" id="bill-vendor"></h2><dl class="s4-dl"><div class="s4-dl-row"><dt>Due</dt><dd id="bill-due"></dd></div><div class="s4-dl-row"><dt>Amount</dt><dd id="bill-amount"></dd></div></dl></div>
  </section>
</div>
<script type="module">
  const work = document.getElementById('work'), table = document.getElementById('bills');
  let open;                                                            // the id of the open row
  const show = (row) => {
    open = row.id; work.dataset.detailTitle = row.vendor;              // on a phone the top bar says it
    t.plain(row).forEach((words, i) => { document.getElementById(['bill-vendor', 'bill-due', 'bill-amount'][i]).textContent = words; });   // as the cells read
  };
  const t = S4.table(table, { id: 'id', noun: 'bill', nouns: 'bills',
    row: (tr, row) => { tr.dataset.splitOpen = ''; tr.setAttribute('aria-current', row.id === open); } });   // the open row is marked
  table.addEventListener('s4-select', (e) => { show(e.detail.data); t.redraw(); });   // fill it, move the mark; Orion opens the detail
  show(rows[0]); t.setRows(rows);                                      // from 840 wide something is always open
</script>
```

- **The open row** is inverted by `aria-current="true"` beside `data-split-open`; never color it by hand. Where rows can also be picked, the picked ones stay quieter and only `aria-current` says which is open. `row:` runs for every row that is drawn, so the mark is still right after a scroll, a sort or a filter.
- **The size.** The detail is 20 to 25rem and the table takes the rest: `--s4-split-list: calc(100% - 22rem)` (without it the first pane is 360, a list's width). A table keeps its columns
  while it has 600 for itself; narrower, each row becomes a block. So beside a detail give it five columns at most, the rest in the detail, and look at 900 and 1280 wide. `data-resizable`
  lets people drag the line, but its first pane stops at 60%.
- **The phone (under 840):** the table alone, then the detail in its place, with Back in the top bar, its title from `data-detail-title`, and the focus back on the row. All of it by itself.
- **A filter bar** goes in the first pane, right above the table: it belongs to the rows, so on a phone it leaves with them. Above the split it stays over the open record, where it filters nothing anyone sees.
- **With a select column** a click with the mouse picks the row; a double-click, Enter or a tap opens it. Say so once, or give the name cell a button (`cell:`) that people can see.
- **A pane, a page, or in place?** *A pane* when people go through row after row and what they read is short: a dozen fields, one or two actions. *A page* (`data-page-open` in the name
  cell) when the thing has tabs, a table or a long form of its own, when people send its address to each other, or when the table needs the whole width. *In place* (`detail:` and `th[data-row-expand]`) for three more
  lines. *A floating panel* (`S4.sheet`) to make or edit one, over either.

## Settings

- Group settings into `.s4-pane`s, one per topic, each with a `.s4-pane-title` and an optional `.s4-pane-supporting`.
- Inside a pane, a `.s4-list` of rows: a switch as the trailing element for on/off, a trailing value + chevron for a
  choice that opens a menu (a few options) or a page (many). Never a dialog for a choice.
- Switches apply immediately (no Save button). Confirm with nothing, or a snackbar only when the effect is invisible.
- A destructive setting goes last, in a neutral pane (never `data-color="error"` on the pane, decision 0066), with a
  `data-variant="tonal" data-color="error"` button that opens a confirm dialog (serious and cannot be undone: the one
  place a dialog is right; smaller removals use the inline confirm or act at once with Undo). Its answers: Cancel `data-variant="tonal"`, then the destructive one
  `data-variant="tonal" data-color="error"` named by what it does ("Delete Account").
- Appearance settings: see **Theme controls**.
- **Many settings (a desktop tool):** the settings view is a `.s4-split` of categories (`role="listbox"` rows with
  `data-split-open`) and a pane per category, as in `desktop-app.html`. Switches and choices are segmented list rows, as
  above. A setting whose control needs more room than a row's end (a slider, swatches, a tag field, a text field, long
  help under the label) takes a two-column row instead, the label and its help on one side and the control on the other,
  one column under 600: `desktop-app.html` draws it as its own `.pl-set-row` (an app piece, decision 0053). Keep one
  form per pane: don't mix list rows and two-column rows in the same pane.
  A search above the categories finds a setting in any category: give each row a `data-words` list of the words people
  might type, and filter by hand (Orion has no settings search):

```js
search.addEventListener('input', function () {
  var words = this.value.toLowerCase().split(/\s+/).filter(Boolean), any = 0;
  pane.querySelectorAll('[data-cat]').forEach(function (sec) {
    var n = 0;
    sec.querySelectorAll('[data-words]').forEach(function (row) {
      var hit = words.every(function (w) { return (row.textContent + ' ' + row.dataset.words).toLowerCase().indexOf(w) >= 0; });
      (row.closest('li') || row).hidden = !hit; if (hit) n++;
    });
    sec.hidden = words.length ? !n : sec.dataset.cat !== current;   // with no words, only the picked category shows
    any += n;
  });
  none.hidden = !words.length || !!any;                              // "No setting matches that. Try another word."
});
```

  Every change applies at once and its snackbar offers Undo that puts the control back the way it was: a switch's
  `checked`, a field's or slider's `value` (then dispatch `input` so its label follows), a button group with
  `S4.buttonGroup.set(group, value)`.

## Dialogs and panels (decision 0064)

- Walk the placement ladder first (decision 0047): in place, an expand, a menu, a pane, a page, a floating panel. A
  dialog only for a question the app cannot go on without: deleting something for good, leaving with unsaved work, a
  permission. A reversible action just happens and offers Undo in a snackbar. Expect one or two dialogs in a whole app.
- A dialog asks: a headline that is the question in sentence case ("Delete this bill?"), one or two lines of what
  happens, and two answers that say what they do. Cancel first and `data-variant="tonal"`; the answer last
  (`data-variant="tonal" data-color="error"` when it destroys, which Orion fills in a question; filled otherwise). Never a single OK (something to read is
  a page, a notice is a snackbar) and never a form (the page checker fails both).
- On a phone, dialogs and floating panels sit in the bottom of the screen within reach of the thumb, the answers fill
  its width (two side by side, three or more stacked with Cancel at the bottom), and a tap outside, a swipe down,
  Escape or Back puts it away. This is automatic; do not position them yourself. `data-persistent` keeps a tap outside
  or a swipe from dismissing one (Escape and Cancel still do).
- A tool for the page behind it (filters, an inspector) is a `data-modeless` floating panel whose controls act at once:
  no Apply button (decision 0054).

## Forms

- One column, fields at full width up to about 560px (`max-width: 35rem` on the form). Group long forms into sections.
- Text fields are one look: filled, medium-rounded (12; never a pill, never squared, decision 0024), label above, no
  outline. An error keeps the field's normal fill and adds the message (decision 0043).
- Labels in Title Case, helper text and errors as sentences. `<form class="s4-form">` validates on leaving a field and on
  submit, never while typing; set `data-error="Enter an amount above $0.00."`. Never move the cursor into a field, not
  even the first invalid one after a submit (decision 0049): the error is shown on the field and named in the form's
  status; the person taps the field.
- Actions at the end, end-aligned: Cancel (`data-variant="text"`) then the main action (filled), named by what it does ("Save Bill"). Only a dialog's Cancel is tonal (its answers are equals, decision 0064). The
  screen's one filled action rule applies (below): a form inside a page that already has a filled action uses tonal.
- In a floating panel the same rules apply, and the panel stays open until the form is right: the form is the panel's content,
  Save is a submit button in `.s4-sheet-actions` with `form="…"` and no `data-close`, and `s4-submit` closes the panel (the whole
  recipe: `components.md`, Floating Panels). A form never goes in a dialog (decision 0064; the page checker fails it): a short one opens
  in place (`.s4-expand`), a task with no place in the page is a floating panel, a long one is a page.
- Required fields: mark the optional ones "(Optional)" instead when most fields are required.

## Empty, loading and error states

Every list, table and pane sits in `.s4-states` (decision 0051; `components.md`, States) with a part per state:

```html
<div class="s4-states" data-state="loading" data-offline="auto">
  <div data-when="loading" data-rows="5"></div>
  <ul class="s4-list" data-when="ready offline">…</ul>
  <div data-when="empty" class="s4-empty">
    <span class="s4-empty-icon"><span class="s4-icon" data-icon="bills"></span></span>
    <h2 class="s4-empty-title">No Bills Yet</h2>
    <p class="s4-empty-text">Bills you add or forward to your inbox show up here.</p>
    <button class="s4-button" data-variant="tonal" type="button">Add Bill</button>
  </div>
  <div data-when="error" class="s4-empty">…<button class="s4-button" data-variant="tonal" type="button" data-retry>Try Again</button></div>
</div>
```

**Empty:** what will appear here and the one action that fills it. No search results: say what was searched and offer
to clear filters; no illustration.

**Loading:** skeleton rows shaped like the content (`data-rows`), never a lone spinner; under about 300ms show nothing.
Refreshing something already shown keeps it and shows a linear `.s4-progress` at the top of the area.

**Error:** inline where the content would be, as a sentence plus Try Again ("Couldn't load bills. Nothing was lost.").
A failed background action: snackbar with Retry. Never a dialog for a recoverable error.

## One accent job per screen

Decision 0070 (refines 0068). Look at the whole window, not one pane: at rest it shows **one filled action** and **one
accent selection**.

- **One filled action:** the action the person takes next on the work in front of them (Approve the open line, Reply
  to the open ticket, Mark Taken for the next dose). Every other action on the screen is `elevated`, `tonal` or `text`.
  The rail's main action is neutral by itself on every view (0143): the accent in the rail is where you are. A second place for the same action (a Book button in a day pane when the rail says Book a
  Boat) is `elevated`.
- **One accent selection, and it belongs to the navigation** (the rail's or nav bar's current place). Everything else
  that is selected is neutral: the open row of a list beside its detail is inverted, dark in light mode and light in the dark
  (automatic for `data-split-open` rows, 0143; never color it by hand), rows only picked the quieter neutral, the picked day beside its day pane, a tree's open file in the rail (0068).
- **No pressed chip at rest:** a filter set that narrows a collection has no "All" chip. Use
  `.s4-chip-set[data-select="single"][data-clearable]` (none pressed is everything; pressing the pressed chip clears it).
- **Not counted:** the accent as text, icons, meters, chart marks and a sent message; values in a field (tag chips);
  a site header's action, which is the hero's action kept in reach. Chart columns are 16 wide at most, so a wide pane
  spaces them instead of fattening them.
- The page checker warns when the first screen shows more than one filled accent action (`check.mjs`).

## Making it the app's own (from the brand trial)

Lessons from building an app from this skill alone with a brand handed over (round 0060: a medicines app, cobalt, a
humanist display face, soft corners, the large scale). The dials gave it the brand's color, corners and size, and every
page passed the checker, but the first pass looked like Orion in blue. What made it the product's own:

- **Draw the one element the product is about**, from Orion's parts or rules (decision 0053): the day's doses as a
  `.s4-milestones` road under the next dose, each medicine's own tile on `--s4-category-1…6` named in words. Look for it
  before laying out panes: the thing people would sketch on a napkin.
- **Then leave the rest alone.** The one element is what people remember because the panes around it are quiet. A tool that is open all day may need none: its
  own thing is that the right row is on top.
- **Lead with the hero:** the number or moment the screen exists for as `.s4-stat[data-size="hero"]` with the one filled
  action beside it, then the lists. A screen that starts with a list reads as stock.
- **The display face is a system stack.** `humanist`, `rounded` and `geometric` resolve to faces the device has
  (Seravek, Calibri, Ubuntu…); where it has none they fall back to a near face, and on Android and Linux that is often
  plain sans. A brand whose face matters ships it: one `@font-face` file named first in a `custom` stack.
- **An icon the set lacks** (a pill, a leaf, a dumbbell) is drawn in the set's style (24 grid, a duotone half at
  `opacity=".5"`, `fill="currentColor"`) and added once with `S4.icon.add({ name: '<svg body>' })`.
- **Wide windows:** a long single list stretched to 1200 reads empty; give it a supporting column (what runs out next,
  the day so far) or cap the view at `data-width="reading"`.

## Theme controls

An app that offers appearance settings uses exactly these, so every app feels the same (the options of a button group are always `.s4-button`). They need no script:
`data-theme-mode`, `data-theme-contrast` and `data-theme-seed` call `S4.theme` themselves and follow the restored theme.

```html
<section class="s4-pane" aria-labelledby="appearance">
  <h2 class="s4-pane-title" id="appearance">Appearance</h2>
  <div class="s4-button-group" data-connected data-select="single" data-theme-mode aria-label="Theme">
    <button class="s4-button" data-variant="tonal" type="button" value="light"><span class="s4-icon" data-icon="light-mode"></span>Light</button>
    <button class="s4-button" data-variant="tonal" type="button" value="system">System</button>
    <button class="s4-button" data-variant="tonal" type="button" value="dark"><span class="s4-icon" data-icon="dark-mode"></span>Dark</button>
  </div>
  <div class="s4-button-group" data-connected data-select="single" data-theme-contrast aria-label="Contrast">
    <button class="s4-button" data-variant="tonal" type="button" value="0">Standard</button>
    <button class="s4-button" data-variant="tonal" type="button" value="0.5">Medium</button>
    <button class="s4-button" data-variant="tonal" type="button" value="1">High</button>
  </div>
  <div class="s4-swatches" data-theme-seed aria-label="Theme Color">
    <button class="s4-swatch" type="button" data-seed="#000000" aria-label="Mono"></button>
    <button class="s4-swatch" type="button" data-seed="#4f46e5" aria-label="Indigo"></button>
    <button class="s4-swatch" type="button" data-seed="#00796b" aria-label="Teal"></button>
  </div>
</section>
```

- Mono is always the first swatch. Offer 3–6 seeds; the app's own seed (if it has one) is second.
- `S4.theme.restore(key, defaults)` at start-up (see the page shape in `setup.md`) makes every change save under that key.
  Use the same key in the head script that sets `data-theme` before first paint.
- Present the theme controls as the app's own Appearance section (ideally beside a small preview drawn in color roles);
  every control is declarative: `data-theme-mode`, `data-theme-contrast`, `.s4-swatches[data-theme-seed]` (40dp with
  `data-size="s"` inside a pane), `data-brand-dial="surfaces|gray|page|corners|display|text|energy|displayWeight"`.
- Template: `templates/settings.html`.

## Copying text (decision 0073)

- `S4.util.copy(text, { done: 'Copied', fail: '…' })` is the only way to write to the clipboard: it returns a promise of true or false
  that never rejects and shows the snackbar. Never call `navigator.clipboard.writeText` yourself; the page checker fails it.
- Code that measures layout once (a custom sliding highlight) calls `S4.util.onLayoutChange(fn)` to measure again when `dir`, `lang` or a type dial changes.

## Focus, Undo and numbers (decision 0076)

- **Focus never falls to `<body>`.** Before your code hides or removes something that may hold focus (a bar, a button that becomes a progress
  bar, a row), call `S4.util.release(box, to)`: focus moves to `to` (an element, or nothing for main). After an edit commits, a cancel, an Undo or
  a command, the keyboard must still be somewhere: the suite and the checker fail `<body>`.
- **Undo.** `S4.snackbar({ text, undo, redo })` (two functions; `redo` serves mod+Shift+Z on a page with `data-undo`): several in a row each stay undoable (newest first) and focus goes back to what had it.
  Removing table rows: `var gone = table.remove(ids)` then `table.restore(gone)` in Undo (the rows return where they were; `rows.concat(gone)` does not).
- **Numbers.** A table column `data-edit="number"` refuses garbage out loud; add `data-required`, `data-min`, `data-max` and `data-format="integer"` as the data needs.
- **Pages from an id.** In `s4-open`, if the id is not in your data call `event.preventDefault()`: the page does not open and the URL keeps the view's address.
- **Swipe rows** need their actions in the row's markup (they take Tab); starting a selection by keyboard is Shift+Space.

## Selecting several (decision 0078)

- Every collection that selects several uses Orion's one selection model (`core/select.js`): `S4.table` or a `.s4-table` with a
  select column, a `.s4-list[role="listbox"][aria-multiselectable="true"]`, a `.s4-tree[aria-multiselectable="true"]`, or
  `data-selectable` (select several). Never hand-roll selection: the page checker fails a multi-select collection the model
  does not drive.
- What people get, everywhere: click selects one (in a select-several list, a click opens until something is selected),
  Shift+click a range from the anchor, Ctrl/⌘+click one more, Ctrl+Shift+click another range, a row's checkbox one more;
  Shift with the arrows, Home, End, Page Up and Page Down extend, Ctrl with the arrows moves without selecting, Space and
  Shift+Space, Ctrl/⌘+A every item shown (rows not drawn too), Escape clears. Touch is unchanged (hold, then tap). Each change
  is said ("12 selected"). Single-select collections ignore the range keys.
- In a data table read the selection from data, never the DOM: `table.selection()` (ids), `table.selectedRows()`,
  `table.select(ids, { add })`, `table.clear()`, and `s4-change` with `type: 'select'` (`ids`, `count`, `hidden`, `added`,
  `removed`, `why`). Selected rows a filter hides stay selected and the bar says "N Not Shown"; act on what the bar counts.
- A data table with a select column: a mouse click on a row selects it; the row opens by its own link, Enter or a
  double-click. Give every row a link or `data-page-open` in its name cell so a single click can still open it.

## Over a map or a picture (decision 0097)

- Anything laid over content is floating, so it is glass at a fixed size: the selection bar (a child of `.s4-app-body` after
  the content, never in the top app bar), a jump pill (`.s4-jump-pill`), a caption, counter and play strip over a photo or
  video (`.s4-media-overlay` with `.s4-media-chip` and `.s4-media-bar`), the fast-scroll bubble (`.s4-index`), a chart readout.
- **Controls over a map or canvas** use glass buttons and a glass pill: zoom and locate are `.s4-icon-button`s on `.s4-glass`
  (`data-glass-scope="self"`), "Search This Area" is a `.s4-jump-pill` (`data-place="top"`, `data-contained`). Orion has no map
  component: your map library draws the map; the recipe is the live [map overlay page](https://4rk0s4h4.github.io/Orion/components/map-overlay/map-overlay.html) (markup in `components.md`, map-overlay).
- Never a dark scrim chip over a photo; never more than two layers of glass.

## Pieces an app makes (decision 0107)

Apps tailor, Orion supplies. Orion has a heading with an action (`.s4-section-head`), a week (`.s4-month[data-week]`) and a
picture with a quiet tile (`data-fallback`); use them. The pieces below are the app's own: pick one way that suits the app and
write it in the app's stylesheet with its prefix (`.ap-`), tokens only, both color modes, no shadows. Each way is
Orion-correct; none is the default for every app.

**A lead card** (the one thing the screen is about today), one of:
- *A filled block with its reading:* a `.s4-card` (or `.s4-pane`) whose first row is the figure that matters (`.s4-ring` or an
  `.s4-amount`), the title and one line under it, and the screen's one filled action at its end.
- *A picture lead:* a `.s4-card` with `.s4-card-media[data-fallback]` at the top (the photo or its quiet tile), the title and
  one fact under it; the action is in the card's actions.
- *Type alone:* no box: a `.s4-kicker`-style line (label-large, `on-surface-variant`), a headline-small title and a body line
  directly in the view; the action under it. Quiet, for apps whose content is words.

```css
.ap-lead { display: grid; gap: var(--s4-space-3); padding: var(--s4-space-5); border-radius: var(--s4-shape-pane);
  background: var(--md-sys-color-surface-container-low); color: var(--md-sys-color-on-surface); }
```

**Number tiles**, one of:
- *Three tiles:* a grid `repeat(auto-fit, minmax(min(100%, 96px), 1fr))`, each tile `surface-container-low` with corner
  `--s4-shape-pane` and padding 12 to 16, the figure in `.s4-amount` (title-large size,
  tabular) with its label under it (`label-medium`, `on-surface-variant`). A fourth wraps; never shrink the figure.
- *One pane, many numbers:* `.s4-pane` with an `.s4-stat-row` (what Orion has): quietest, two across on a phone.
- *A lead tile and two:* the one number that matters wide in `secondary-container` (a reading, not a selection), two
  neutral tiles under it.

**One step at a time**, one of:
- *The step is the screen:* each step a `.s4-subpage` (Back in the bar, a URL per step), `.s4-stepper` or "Step 2 of 4" at the
  top, one question and one filled Next at the end; nothing else on the screen.
- *Steps in place:* a `.s4-form` whose finished steps fold into one line (`.s4-expand`), the open step under them.
- *A guided list:* the steps as rows (`.s4-milestones`), the current one opens in place; for steps done over days.

Whichever: the step's action is the one filled button; Back never loses what was typed; a step never opens a dialog.

*Moving between steps* (the script every stepped flow needs; `checkout.html` has it in full). Each step is an element with
`data-step`, the `.s4-stepper` above them, every dot written as its number and a check
(`<span class="s4-step-dot"><span>2</span><span class="s4-icon" data-icon="tick"></span></span>`); the next step comes in
with Switch (shared axis), and the dots follow by their state alone (the stepper moves their colors and cross-fades the
number into the check; never rewrite a dot's content, which changes at once and fails the checker):

```js
var steps = [].slice.call(document.querySelectorAll('[data-step]')), dots = [].slice.call(document.querySelectorAll('.s4-stepper li')), at = 0, axis = {};
function go(to) {
  if (to === at) return;
  S4.transition.sharedAxis(steps[at], steps[to], to > at ? 1 : -1, axis, function () { window.scrollTo({ top: 0, behavior: 'instant' }); });
  dots.forEach(function (d, i) {
    if (i < to) d.dataset.state = 'done'; else if (i === to) d.dataset.state = 'current'; else delete d.dataset.state;
    if (i === to) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current');
  });
  at = to;
}
form.addEventListener('s4-submit', function (e) { e.preventDefault(); go(at + 1); });   // each step's form; Back: go(at - 1)
```

Give a step's Next `data-s4-moves` only when pressing it on the page as it loads goes to the next step: the page checker
presses the first one shown and checks the frames of the switch. A Next that first needs a choice (`checkout.html`'s
Continue wants a seat) shows its error instead, which is no motion to check, so it goes without. A price that
changes as options are picked rolls (`S4.transition.roll(el, '$27.00')`: the formatted text, digits roll, the rest
cross-fades); a button whose words hold the price ("Pay $27.00") swaps (`S4.transition.swap`). An option with a price in a
radio or checkbox row: the label's words, then the price at the end in `on-surface-variant` with tabular figures (one
flex row in the app's stylesheet, `justify-content: space-between`, wrapping).

## A drawing of your own

A floor plan, a week of tides, the bikes on their hooks: SVG in the markup or written by a script, with its colors in the app's stylesheet.

**Which colors.** What stands for a part of the screen takes roles: `surface-container-high` for ground, `outline` for a line, `on-surface` for ink, `primary` for the one thing
that is picked. Kinds of things take `--s4-category-1…6` (blue, orange, green, amber, pink, deep green), always with a word beside them.

**Things that have a color of their own** (paint, yarn, a product, a team) take neither: a black bike in `on-surface` turns white in dark mode, and there is no red, white
or silver among the categories. They are the app's data, so the app names them once in its own stylesheet, as `--_` names (its private values: the page
checker leaves those alone, and fails a color written anywhere else), each for both modes, nearly the same in both, because the thing is the same thing:

```css
:root {
  --_ap-red: light-dark(#b3261e, #d9483b);    --_ap-black: light-dark(#1d1d1f, #2b2b2e);
  --_ap-white: light-dark(#ffffff, #f2f2f0);  --_ap-silver: light-dark(#b4b8bd, #a3a8ad);
}
.ap-paint { fill: var(--_ap-paint); stroke: var(--md-sys-color-outline); stroke-width: 1; vector-effect: non-scaling-stroke; }
.ap-paint[data-paint="red"] { --_ap-paint: var(--_ap-red); }
.ap-paint[data-paint="white"] { --_ap-paint: var(--_ap-white); }
```

- **The hairline** in `outline` is for every shape, not only the white one: white on a white card and black on a dark page vanish without it. It is the edge of a drawn thing, not an outline round a control.
- **Say the color in words too** ("Red"), next to the drawing or in its label. Nobody should have to match it.
- They are never a button's, a status's or the accent's color, and no words lie on them; a word that must takes a surface of its own.

**A ramp from light to dark** (depth, height, dusk to night). No row of roles runs one way in both modes: `surface` to `on-surface` goes light to dark in the one and dark to
light in the other. That is right for "less to more" (more ink is more), and it is one line a step:
`color-mix(in oklab, var(--md-sys-color-on-surface) 36%, var(--md-sys-color-surface))`. Where dark must stay dark (a night sky), name the two ends with `light-dark()` and mix between them:

```css
.ap-sky {
  --ap-day: light-dark(var(--md-sys-color-surface), var(--md-sys-color-outline-variant));     /* in dark mode the light end stays low, or it glares */
  --ap-night: light-dark(var(--md-sys-color-on-surface), var(--md-sys-color-surface-container-lowest));
}
.ap-dusk { fill: color-mix(in oklab, var(--ap-night) 50%, var(--ap-day)); }
```

`light-dark()` follows the mode of the place it is read in, a `data-theme` region too, so one rule serves both. Steps next to each other are told apart from about 12% of the mix; five are
plenty. What a step means stands in words or in a key.

**A picker over a drawing** (a night in the year, a point on a route). First ask whether an `.s4-slider` under the drawing does it: it brings everything below. When the drawing itself is
the control, an HTML element round the SVG is the slider, and it owes this:

```html
<div class="ap-year" role="slider" tabindex="0" aria-label="Night" aria-valuemin="0" aria-valuemax="364" aria-valuenow="312" aria-valuetext="Sunday, November 8, 11 hours dark">
  <svg viewBox="0 0 365 100" preserveAspectRatio="none" aria-hidden="true">…<line class="ap-at" …/></svg>
</div>
```
```css
.ap-year { min-block-size: var(--s4-size-touch-target); touch-action: pan-y; cursor: pointer; }   /* sideways is the picker's, up and down still scrolls the page */
```
```js
const box = document.querySelector('.ap-year'), last = 364, value = () => +box.getAttribute('aria-valuenow');
function set(n) {
  n = Math.max(0, Math.min(last, Math.round(n))); if (n === value()) return;
  box.setAttribute('aria-valuenow', n); box.setAttribute('aria-valuetext', words(n));   // what a person would say, never "312"
  draw(n);                                                                              // the mark goes where the finger is, at once: no transition
  S4.util.emit(box, 's4-change', { value: n });
}
const at = (e) => { const r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width; set((S4.util.rtl(box) ? 1 - x : x) * last); };
box.addEventListener('pointerdown', (e) => { if (e.button) return; box.setPointerCapture(e.pointerId); at(e); });
box.addEventListener('pointermove', (e) => { if (box.hasPointerCapture(e.pointerId)) at(e); });
box.addEventListener('keydown', (e) => {
  const now = value(), way = S4.util.rtl(box) ? -1 : 1;
  const to = { ArrowRight: now + way, ArrowLeft: now - way, ArrowUp: now + 1, ArrowDown: now - 1, PageUp: now + 30, PageDown: now - 30, Home: 0, End: last }[e.key];
  if (to !== undefined) { e.preventDefault(); set(to); }
});
```

- **The value also stands in words** beside the drawing, large enough to read past the finger, and Previous and Next buttons go one step: 365 nights on a phone are a pixel each.
- **The focus ring** comes from Orion by itself on the element that has `tabindex`; don't write one. Never put the role on an SVG `<g>`: rings and names are unreliable there.
- **A drag in a panel** that can be swiped away: `data-s4-noswipe` on the picker.
- **Picking one of a few shapes** (a table on a floor plan, a seat) is no slider: each is a real `<button>` laid over the drawing by percent, 44 wide or more, `aria-pressed` on
  the picked one, or the same choice as a list beside it.

## Saving data

- Small apps: `localStorage` under one key per app (`'<app-name>-data'`), JSON, written after each change. Wrap reads in
  try/catch and fall back to defaults; storage can be blocked.
- Use the same app-name prefix for the theme key, so an app's settings are easy to find and clear.
- Anything bigger, shared or sensitive belongs on a server; say so rather than storing it in the browser.
- After a destructive change, keep the removed item in memory until the Undo snackbar times out.
- A failed save, two tabs, imports, backups: `working.md`, "An app that keeps data".

## Theming API

```js
S4.theme()                                     // → { seed, variant, mode, contrast, … }
S4.theme({ seed: '#2e7d32' })                  // every accent role from a seed; variant 'auto': fidelity for a muted or deep seed, vibrant for a vivid one
S4.theme({ seed: '#e4002b', variant: 'fidelity' })   // or name it: 'fidelity' | 'tonal' | 'vibrant' | 'expressive' | 'auto'
S4.theme.variantFor('#6e2a5e')                 // → 'fidelity': what auto picks for a seed; null until the color engine is there (a page with a seed loads it: ask on s4-theme)
S4.theme({ seed: null })                       // back to monochrome
S4.theme({ mode: 'system' | 'light' | 'dark' })
S4.theme({ contrast: 0 | 0.5 | 1 })            // standard, medium, high
(document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))
                                               // the mode on screen now: S4.theme().mode is the choice, which may be 'system'
S4.theme.restore('app-theme', { mode: 'system' })   // apply the saved theme or defaults, keep saving under the key
S4.theme.restore('app-theme', { mode: 'system', seed: '#a3482a', display: 'serif' }, { only: ['mode'] })
                                               // a fixed brand: only the visitor's light/dark choice is read and saved
document.addEventListener('s4-theme', (e) => redrawCharts(e.detail))   // after any change
S4.util.css('--md-sys-color-primary')          // read a token's current value (for canvas, charts)
```

A region can carry its own theme (decision 0056): any dial works on any element and nests.

```html
<nav class="s4-nav-rail" data-theme="dark">…</nav>                       <!-- a dark rail in a light app -->
<section class="s4-site-section" data-accent="#0b6e4f" data-surfaces="tinted">…</section>   <!-- a branded band -->
```
```js
S4.theme({ mode: 'dark', corners: 'firm' }, el)    // the same at runtime on one element; nothing is saved
el.setAttribute('data-accent', '#0b6e4f')          // also works: a data-accent changed later recolors its element
S4.theme({ energy: 'calm' })                       // motion energy: calm | standard | lively
```

Set the seed once at start-up for an app with a brand color: `S4.theme.restore('app-theme', { seed: '#2e7d32', mode: 'system' })`.
If the brand is fixed (the visitor never picks a color), pass `{ only: ['mode'] }` so the brand is never saved and
never leaks into another page that shares the key. Dials written on `<html>` in markup are already the starting state.
Put `data-theme` (a scoped theme) on the rounded block itself: the element that carries it paints its own surface, so a
scope on a square wrapper shows a square patch behind a rounded child.
Color is generated with Material Color Utilities (`m3color.js`, loaded on demand from next to `orion.js`); it writes
the same zero-specificity blocks as the token file, so dark mode, high contrast and glass keep working.

## From the product templates

Lessons from building the templates as real products (decision 0060).

- **One-task screen on a desktop** (onboarding, sign-in, a calculator's input): from 960 make the step a split, the
  picture or preview on one side on a square tile, the words and controls beside it, the step dots and buttons under both.
  On a phone, the picture on top.
- **An article head** above `.s4-prose`: a kicker (`label-large`, often the date or section), the title on
  `display-small` or larger in the display face, a lead in `body-large`, the byline with avatar. The prose `h1` is a
  section heading, too small for a magazine title.
- **A structured writing format** (a screenplay, a recipe, a poem, a contract) is the app's own element on the mono or
  serif token, with its own indents and numbering, never `.s4-prose` restyled.
- **Artwork and drawings of real objects** (a product, a record sleeve, a plant pot) sit on the fixed roles
  (`primary-fixed`, `secondary-fixed`, `on-secondary-fixed`), which stay the same in light and dark. Kinds of things
  (tags, desks, revision colors) take `--s4-category-1…6`, always named in words.
- **Words over a picture:** stack them (the picture, then the words, or a grid area each); never keep them apart with
  a fixed margin, which collides at 200% text. A label centered on a point uses `inset-inline-start: 50%` plus a grid or
  a wrapper, not `translate`, so it mirrors in right-to-left.
- **A scrolling chip row** (`data-scroll`) takes the whole row; a sort or view switch beside it goes on its own row.
- **A number the screen exists for** is `.s4-stat[data-size="hero"]`, once.
- **A group that follows something else** (the line type under the caret) is set with `S4.buttonGroup.set(group, v)`;
  a select whose options change is changed in place, its picker follows.
- **In a thread:** an internal note is `.s4-message[data-kind="note"]`; a card the thread carries (an order, a report)
  is `.s4-message[data-kind="card"]` with the card inside.

## Build notes (from the Phase 6 demo)

- **Rail FAB:** in the app shell the view's FAB is `data-fixed` inside its view. On wide screens put the same action in the
  rail's FAB slot instead of a second FAB (the rail's slot is the only second place it may appear). From 840 the app
  shell hides the views' `data-fixed` FABs when the rail has one, so the pinned FAB never floats over content.
- **List and detail on wide screens:** a list with a detail pane splits side by side from 840; below that the detail is a
  page (`.s4-subpage`, decision 0050), never a dialog.
- **Search plus your own filters:** `data-filter-empty` needs an element of its own ("No bills match “zzz”"); keep the
  first-run empty state in a different element. After re-rendering a filtered list, dispatch `input` on the search field.
- **Charts in tabs or hidden views:** a canvas in a hidden panel has zero size; redraw on `s4-theme`, on tab change, or
  with a `ResizeObserver`. Take sizes and colors from tokens (`S4.util.css`); don't hard-code pixels in canvas code.
- **Status pills in panes:** a pane stacks its children, so a pill stretches; wrap it in `.s4-row` to keep it inline.
- The page checker audits every app-shell view, not only the one visible on load; pages (`.s4-subpage`) and states
  other than the first are still worth a look by hand (open them with their link, `#view/page/id`).
