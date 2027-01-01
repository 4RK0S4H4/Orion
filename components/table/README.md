# Table

An Orion addition. Compares rows across columns: bills, payments, invoices. Sorting,
row selection, clickable rows, a sticky header, and a stacked layout on phones so nothing scrolls sideways. Tables are
solid content surfaces, never glass.

```html
<div class="s4-table-wrap" data-sticky>
  <table class="s4-table">
    <caption>October Bills</caption>
    <thead><tr>
      <th scope="col" data-check><label class="s4-checkbox"><input type="checkbox" aria-label="Select All Bills"><span class="s4-checkbox-box"></span></label></th>
      <th scope="col" data-primary aria-sort="none"><button type="button" class="s4-table-sort">Vendor<span class="s4-icon" data-icon="chevron-down"></span></button></th>
      <th scope="col">Status</th>
      <th scope="col" class="s4-num" aria-sort="none"><button type="button" class="s4-table-sort">Amount<span class="s4-icon" data-icon="chevron-down"></span></button></th>
    </tr></thead>
    <tbody>
      <tr tabindex="0">
        <td data-check><label class="s4-checkbox"><input type="checkbox" aria-label="Select Iron Mountain INV-10482"><span class="s4-checkbox-box"></span></label></td>
        <td><a href="/bills/10482">Iron Mountain</a></td>
        <td><span class="s4-status" data-tone="tertiary">Due</span></td>
        <td class="s4-num" data-value="1240">$1,240.00</td>
      </tr>
    </tbody>
    <tfoot><tr><th scope="row" colspan="3">Total</th><td class="s4-num">$1,240.00</td></tr></tfoot>
  </table>
</div>
```

| Attribute / part | Values | Default |
|---|---|---|
| `.s4-table-wrap` | surface-container-low, large corners, scrolls sideways if it must; the container the compact layout measures | — |
| `data-sticky` (wrap or table) | header stays at the top while rows scroll inside the wrap; height from `--s4-table-max-height` | header + 8 rows |
| `th`, `td` | header 56 (title-small, on-surface-variant), rows 52 (body-medium), 16 side padding, tabular figures | — |
| `.s4-num` on `th` / `td` | figures: tabular and right-aligned (table.js copies it from the header to the column's cells, and a column whose every cell is `.s4-num` right-aligns its header). `.num` is the older name and still works | start |
| `data-wrap` on `th` / `td` | let a long column wrap (min 192) | no wrap |
| `th[aria-sort]` + `button.s4-table-sort` | click cycles `ascending` → `descending` → `none` (original order); sorts each tbody by `data-value` or text; `s4-change { type: 'sort', column, label, direction }` | — |
| `data-value` on `td` | the sort key: a number for amounts, an ISO date for dates | the text |
| `th[data-check]`, `td[data-check]` | checkbox column; header box selects all (indeterminate for some); checked rows get the strong neutral of a selected tab (`on-surface` at 34% light, 24.5% dark with white words), words `on-surface` (decision 0124), solid so a pinned cell matches (inside glass the inverted neutral, decision 0125); `s4-change { type: 'select', rows }` | — |
| `tr[tabindex="0"]` | clickable row: state layer, click or Enter fires `s4-select { row }` and follows the row's first link | — |
| `th[data-primary]` | in the stacked layout, that column's cell is the block's headline | — |
| `data-label` on `td` | column name shown in the stacked layout; table.js copies it from the header; `data-label=""` hides it | header text |
| `tfoot` | totals, title-small | — |

**Compact (the wrap under 600):** each row becomes a block: the primary cell as a headline, then one line per cell with
its column name on the left and the value on the right. The header row becomes a toolbar with select-all and the sort
buttons; plain column names are hidden (each cell carries its own). A selectable row's checkbox sits at the block's top
start.

## At scale (round 0056)

Everything below is opt-in; markup without these attributes behaves exactly as above.

### Columns (any table, markup or data)

| Attribute | What |
|---|---|
| `data-resizable` on the table | a grip at the end of each header: drag it (mouse or finger), or Tab to it and use Left / Right (Shift for bigger steps), Home for the narrowest; double-click or Enter fits the column to its content. In a data table the header is one Tab stop: arrows move along it and a grip resizes with Shift+Left / Right, or Enter then the arrows (see Keyboard below); its column menu's Fit to Content fits. The grip is a `role="separator"` with `aria-valuenow`. |
| `th[data-pin]`, `th[data-pin="end"]` | the column stays while the table scrolls sideways. Pinned cells are solid (the table's surface, the row's selection or state mixed in) with a tonal edge only while something is under them; never a shadow, never glass. The checkbox and details columns travel with the start pins. |
| `data-key="name"` on the table | widths, order, hidden and pinned columns are kept in this browser under that name |
| `th[data-fill]` | the column that takes the spare width when the columns are narrower than the table (default: the `data-primary` one) |
| `data-column-menu` on a data table | a menu on every column header: Sort Ascending, Sort Descending, Group by (with `th[data-groupable]`), Pin, Fit to Content, Move Left, Move Right, Hide. Never drag-only. With a pointer the button shows on hover or focus; on touch it is always there. |
| `.s4-menu[data-table-columns="#table-id"]` | a Columns menu for that table: a check item per column to show or hide it; Alt and Up / Down move the focused column |
| `th[data-priority="1"…"5"]` on a data table | **column priority** (decision 0083): when the window is too narrow for every column, columns fold away, the highest number first, until the rest fit. A column without a priority, a pinned one and the checkbox, details and actions columns never fold. A folded column is listed unticked in the Columns menu with "Folded to Fit" and its value is shown in each row's details (`.s4-table-folded`, under the app's own `detail`); ticking it keeps it on screen (the table then scrolls), saved with `data-key`. On a phone (stacked rows) nothing folds. Give the column a person scans (a status) no priority, and the least needed the highest. |

**The scroll-edge cue** (every table, decision 0083): while a table hides columns to one side, that side of the visible table
fades into the table's own surface over 32px, just inside any pinned columns (`.s4-table-cue`, written by `table.js`; the
wrap carries `data-scrolled-start` / `data-scrolled-end`). No shadow and no glass; forced colors and print leave it out.

### Data (`S4.table`)

```html
<div class="s4-states" data-state="loading">
  <div data-when="loading" data-table-skeleton="8"></div>
  <div class="s4-table-wrap" data-when="ready" data-sticky style="--s4-table-max-height: 70vh">
    <table class="s4-table" id="records" data-key="records" data-resizable data-column-menu
           data-row-menu="#row-menu" data-selection-bar="#bar">
      <thead><tr>
        <th scope="col" data-check><label class="s4-checkbox"><input type="checkbox" aria-label="Select All Shown Records"><span class="s4-checkbox-box"></span></label></th>
        <th scope="col" data-row-expand><span class="s4-visually-hidden">Details</span></th>
        <th scope="col" data-field="catalogue" data-pin aria-sort="none"><button type="button" class="s4-table-sort">Catalogue No.<span class="s4-icon" data-icon="chevron-down"></span></button></th>
        <th scope="col" data-field="taxon" data-primary data-edit>Taxon</th>
        <th scope="col" data-field="count" class="s4-num" data-format="integer" data-edit="number" data-total="sum">Specimens</th>
        <th scope="col" data-row-actions data-pin="end"><span class="s4-visually-hidden">Actions</span></th>
      </tr></thead>
      <tbody></tbody>
    </table>
  </div>
  <div data-when="no-results" class="s4-empty">…Clear Filters…</div>
  <div data-when="empty" class="s4-empty">…</div>
  <div data-when="error" class="s4-empty">…<button data-retry>Try Again</button></div>
</div>
```
```js
const t = S4.table(document.getElementById('records'), {
  id: 'id', noun: 'record', nouns: 'records',
  cell: { status: (v, row) => `<span class="s4-status">${v}</span>` },   // optional HTML per column
  detail: (row) => `<p>…</p>`                                            // what a row's details show
});
t.setRows(rows);                      // 10,000 rows: only what is on screen is drawn
t.sort('date', 'descending');         // drawn once, together with setRows, at the end of the task
```

| Header attribute | What |
|---|---|
| `data-field` | the row property the column shows |
| `data-format` | `number`, `integer`, `currency:EUR`, `percent`, `date` (or a `cell` function) |
| `data-edit`, `data-edit="number"` | the cell is a real input that reads as text: tap it to type; with the keyboard, Right to the cell and Enter. Enter or leaving saves, Escape puts it back, a snackbar offers Undo. Never focused for you (decision 0049). `data-required` refuses an empty value. |
| `data-total="sum|avg|min|max|count"` | a sticky totals footer (over the rows that pass the filters) and a subtotal on each group's row |
| `data-groupable` | offered in the column menu as Group by |
| `th[data-row-expand]` | a details button per row: the details open in place under it (Reveal), the first rung of the placement ladder |
| `th[data-row-actions]` + `data-row-menu="#menu"` | a row menu button; choosing an item fires `s4-row-action { action, row, id }` on the table. With a mouse a right-click on the row opens the same menu at the pointer, with or without the button column (round 162); over a link, a field or selected text the browser's own stays, and so does an element with `data-context-menu` |
| `data-selection-bar="#bar"` on the table | the `.s4-selection-bar` that shows the count and bulk actions while rows are picked |

**Changes made together are drawn once** (decision 0138): `setRows`, `filter`, `search`, `sort` and `group` draw at the end of the
current task. `t.view`, `t.current` and `t.selection()` are right straight after a call. To read the drawn rows from the page itself
in the same task, call `t.now()` first.

Every method, option and event is in [one list](#every-method-option-and-event) below. The [filter](../filter/) component drives
`filter`, `search` and `sort` and writes them into the address.

**Rows on screen only.** The body holds the rows in view plus a few either side, between two spacer rows whose height
is the rest of the table, so the scrollbar is the real length from the start and never jumps. Each frame reads the
scroll position once, draws, then measures the new rows together (no reading inside a loop). Measured on the reference
page (10,000 rows, Chromium in this sandbox): first draw of the data 25 ms, sorting 10,000 rows 43 ms, about 20 rows in
the page at any time (under 830 elements in the table while scrolling from top to bottom), a smooth scroll at 60 frames a
second with the median frame at 16.7 ms. Every drawn row carries `aria-rowindex`; the table carries `aria-rowcount`, so a
screen reader says "row 4,812 of 5,002". The row with the focus stays drawn wherever the table is scrolled to, by itself, with a third
spacer between it and the view, so the keyboard goes on from it and a scroll after a click costs no more than one before it (round 162).

**Keyboard (data tables, the WAI-ARIA grid pattern, decision 0065):** two Tab stops, the header and the body, and Tab
leaves the table for the next control. **Header:** Left and Right move through every header control (Select All, each
column's sort button, its options button and its grip, in that order in every column), Home and End to the first and
last, Down to the body. On a grip, Shift with Left or Right resizes, or Enter (or F2) starts resizing with the plain
arrows until Enter, Tab or Escape (which puts the width back). **Body** (the current row): Up and Down move a row (Up
from the first row goes to the header), Page Up and Page Down a screen, Ctrl+Home and Ctrl+End the first and last row;
Right and Left move through the row's controls and cells that edit, Home and End to the start and end of the row; Enter opens the row (its `data-page-open` link) or edits a cell; `+` and `-` open and close details; Shift+F10 opens the row menu.
On a group row, Enter or Right and Left open and close the group.

**Selecting several (decision 0078),** in a table with a select column (`th[data-check]`), data or static: the desktop
model of Windows Explorer and the macOS Finder, the same in every Orion collection (`core/select.js`).

| Mouse | |
|---|---|
| Click a row | selects only that row and sets the anchor (a double-click, Enter or the row's own link opens it) |
| Shift+click | the range from the anchor, replacing the last range drawn from it |
| Ctrl+click (⌘ on a Mac) | adds or removes that row and moves the anchor |
| Ctrl+Shift+click | adds the range to what is selected |
| A row's checkbox | adds or removes that row, never clearing the others (Shift: the range) |
| A tap (touch) | opens the row; while rows are picked a tap picks (select several on touch, unchanged) |

| Keys (body) | |
|---|---|
| Up, Down, Page Up, Page Down | move focus; the selection stays |
| Shift with Up, Down, Page Up, Page Down, Home, End | extend the range from the anchor to where focus lands (to the first or last row with Home and End) |
| Ctrl with Up, Down, Page Up, Page Down | move focus without touching the selection (Ctrl+Home and Ctrl+End: the first and last row) |
| Space | adds or removes the focused row (Ctrl+Space too) |
| Shift+Space | selects from the anchor to the focused row (with nothing selected, starts at it) |
| Ctrl+A (⌘A) | every row the filter shows, the ones not drawn too |
| Escape | clears, when nothing else took the Escape first (a cell goes back to its row first, an edit is cancelled first, an open menu closes first) |

Key conflicts, settled: rows are what is selected, never cell ranges (except a table that opts in to `data-copy-range`, above), so Shift with Up or Down extends the rows from a
cell too (focus moves to the row); Shift with Left and Right is not a selection key (in the header it resizes a column);
plain Home and End stay the start and end of the row, so only Shift+Home and Shift+End reach the first and last row with
the selection. Space on a row selects; on a control in a cell it presses the control. The selection is the data (ids),
so it survives virtual scrolling, sorting and filtering; selected rows that a filter hides stay selected, and the bar
says so (`12 Selected, 3 Not Shown`, said once in the live region); Select All and Ctrl+A select exactly the rows shown.
Every change is said in a polite live region ("12 selected"). The table is `role="grid"` with
`aria-multiselectable="true"` and every drawn row carries `aria-selected`. Text in cells is still selectable with a plain
drag; a Shift+click never selects text. A table without a select column has no selection: a click opens the row.

### Worked in cell by cell, dense, and columns that fit (opt-in, decision 0146; the [cells](../cells/) pack)

The same table with one attribute each, on the `<table>`. Without them nothing changes, and with them everything else on this page
still works. They need `orion.cells.min.css` and `.js` (the full bundle has them).

| Attribute | What |
|---|---|
| `data-cells` | move from cell to cell, type to edit, refusals that stay on the cell, copy, paste and fill a block, one undo: the [cells README](../cells/) |
| `data-dense-rows` | rows 28 high, the header 32, 8 to each side of a cell, for a mouse. Every control still takes 24 pixels. On a touch screen the rows stay 52 |
| `data-fit-columns` | columns of words are squeezed as far as their longest word, so the text goes on to a second line and no word is split; numbers, dates and drawn cells keep their width. What still does not fit folds by `data-priority`; then the table scrolls with the `data-primary` column held in place. While a column is out of sight "2 Columns Hidden" stands under the table and opens its Columns menu (the app's own, or one made for it) |

A copied row has the columns folded to fit too, in every table; a copied block or range says how many hidden columns it leaves out.

### Every method, option and event

`npm run check:api` holds this list against the code, both ways. `t` is what `S4.table(el, options)` returns.

| Method | What |
|---|---|
| `setRows(rows)` | the rows, and the table is drawn at the end of the task |
| `now()` | draws what waits, for code that reads the page in the same task |
| `filter(fn)`, `search(text, fields)` | which rows show; `null` or `''` shows all |
| `sort(field, direction)`, `group(field)` | `'ascending'`, `'descending'` or `null`; `null` ungroups |
| `expand(id, open)` | a row's details; without `open` it flips |
| `update(id, patch)` | changes a row in the data and on screen |
| `remove(ids)`, `restore(rows)` | takes rows out and returns them; `restore` puts those back where they were, for Undo |
| `redraw()` | draws the rows on screen again, when the app changed what `cell`, `row` or `detail` would write; the focus stays where it is |
| `reveal(n)` | scrolls the nth line shown into view (from 0; a group's line counts) |
| `selection()`, `selectedRows()` | the picked ids (the shown ones in the table's order, then any the filter hides), or their rows |
| `select(ids, { add })`, `clear()` | picks rows (`'all'` is every row the filter shows), or none |
| `plain(row, whole)` | a row as its cells read, one text a column shown (`null` for a column with no value); `whole` adds the folded ones |
| `fill()` | with `data-cells`: the block's first row down over the rest, or one cell from the cell above |
| `copy(rows)` | with `data-cells`: the block, or the picked rows with `true`; a promise of whether it worked |
| `paste(text)` | with `data-cells`: a block of text at the current cell, asking first when something will not fit or is refused |
| `set(changes, label)` | with `data-cells`: the app's own change to many cells, `[{ id, field, value }]`, as one step of `S4.undo` |
| `refuse(change, words)` | with `data-cells`: a value already taken comes back, with what was typed and why (a server said no) |
| `block(from, to)` | with `data-cells`: picks a block, each end `{ id, field }`; with nothing it lets go |
| `cellNow()` | with `data-cells`: the current cell, `{ id, field, row, value }`, or `null` |

| Property | What |
|---|---|
| `.rows`, `.view` | the data, and the indices of the rows shown |
| `.selected`, `.current` | the Set of picked ids, and the number of the line that has the keyboard |
| `.refused` | with `data-cells`: the cells still refused, `[{ id, field, text, why }]` |

| Option | What |
|---|---|
| `id:` | the property that names a row (`id`) |
| `noun:`, `nouns:` | what a row is called (`row`, `rows`) |
| `cell:` | `{ field: (value, row) => html }`: a column drawn by the app |
| `detail:` | `(row) => html`: what a row's details show |
| `row:` | `(tr, row)`: called for every row drawn, to mark it |
| `group:` | the field to group by from the start |
| `rowMenu:` | the row menu's element (or `data-row-menu`) |
| `parse:` | `{ field: (text, row) => value }`: what was typed as a value, or `{ refuse: 'Needs a time, like 07:42' }` |
| `text:` | `{ field: (value, row) => text }`, with `data-cells`: the text an edit starts from |

| Event | Detail |
|---|---|
| `s4-change` `view` | `count`, `total`: other rows show |
| `s4-change` `sort` | `field` (a static table: `column`), `label`, `direction`: a header was pressed |
| `s4-change` `select` | `rows`, `ids`, `count`, `hidden` (picked but filtered out), `added`, `removed`, `why`: `click`, `toggle`, `range`, `all`, `clear`, `escape` or `api` |
| `s4-change` `edit` | `id`, `field`, `value`, `previous`, `row`, `undo` (`true` when it is taken back); with `data-cells` also `why` and `changes`, one for each cell |
| `s4-change` `update` | `id`, `row`, `patch`: `update()` was called |
| `s4-change` `resize` | `field`, `width` |
| `s4-change` `columns` | `columns`: shown, hidden, moved or pinned |
| `s4-select` | `row`, `data`: a row opens |
| `s4-toggle` | `id`, `open`, `row`: a row's details |
| `s4-row-action` | `action`, `row`, `id`: chosen in the row menu |

| Column (`S4.tableColumns(table)`) | What |
|---|---|
| `width(field, px)`, `fit(field)` | a column's width, or as wide as its widest cell |
| `hide(field, on)`, `move(field, index)`, `pin(field, side)` | `side` is `'start'`, `'end'` or `''` |

### Tables that copy (opt-in, decision 0099; the [copy](../copy/) pack)

It is the same table: `data-copy-cells`, `data-copy-range` or `data-copy-rows` on a `.s4-table` (static or `S4.table`) is a
small layer on top, with no other markup or stylesheet. With the attributes on, exactly this changes:

- **A plain click or tap on a value cell copies it** instead of selecting or opening the row (rows are selected with their
  checkbox, Space, the selection keys or Ctrl/⌘+click, and opened by their link, Enter on the row or a double-click). A
  click that ends a text selection, on a control in the cell, or with Ctrl, ⌘ or Alt never copies.
- **The cell hovers, not the row** (owner, 2026-12-14): the hovered cell shows its own rounded layer and the row draws no
  hover or press; nothing hovers while a drag selects. Ticked rows keep their selected look.
- **Cells take focus inside the row:** Right from a row enters its cells (arrows move, Enter copies, Escape returns; a cell
  that edits keeps Enter).
- **Ranges** (`data-copy-range`): a rectangle of cells by Shift+click, a mouse drag across cells or Shift with the arrows,
  drawn as one rounded shape; Ctrl/⌘+C copies it (otherwise the selected rows, else the focused cell). Here Shift+click
  selects rows only by their checkboxes.
- **A copy says it:** what went fills in a stronger neutral (no hue) for 1.5 s and a "Copied" pill (the tooltip) names it
  ("Copied 9 Cells", "Copied 2 Rows"); the live region says it too. Rows and ranges go as TSV and an HTML table, so they
  paste as a table in Excel, Sheets and Numbers. Headers never copy. Values stay on one line (`data-wrap` lets a column wrap).

Everything else is the same table: sorting, filtering, virtual rows (a range or a selection copies rows that are not
drawn, from the data), selection by checkbox, Shift and Ctrl, the selection bar, cells that edit, the row menu, density
dials, pinned and resized columns, right-to-left. `tests/copy.mjs` (part 4) turns copying on for every table on this
reference page and proves each of them. Keep a copying table in its `.s4-table-wrap` (the shapes live there). The full
gesture table is in the [copy README](../copy/).

**Header keys, said out loud (decision 0067):** the header's sort, options and resize controls have no Tab stop, so
nothing on screen shows how to reach them: the way is **Up from the first row**, then Left and Right, then Down to come
back. A data table therefore says so twice. `table.js` gives the table an `aria-description` with the same words (a
screen reader reads it with the table's name; write your own `aria-description` to replace it), and puts a one-line
`p.s4-table-hint` under the wrap that fades in while focus is visibly inside the table (keyboard focus only; its line is
reserved so nothing moves; in print never; on a touch screen it stays collapsed until the first navigation key is pressed in
the table, so a tablet with a keyboard gets it too, decision 0069). `data-hint="off"` on the table leaves the visible line
out when the page explains the keys itself (the description stays). Don't tell the person the keys in a tooltip on each
header: the hint is one place. In a table that selects several, both lead with the selection keys (decision 0078): the
line reads "Shift with the arrows or a click selects a range, Ctrl adds one, Ctrl+A selects all. Up from the first row
reaches the column headers…", and the description names Space, Shift, Ctrl, Ctrl+A and Escape. A static table with a
select column gets the same keys and a description of its own (rows: one Tab stop, Up and Down move, Right reaches a
row's controls, Escape comes back to the row).

**The wrap:** a table always sits in `.s4-table-wrap` (the scroller, and the container that stacks rows under 600);
table.js adds one around a bare `.s4-table`, unless its parent already scrolls sideways. Cells that do not stack keep
words whole: a column is at least as wide as its longest word and the wrap scrolls (decision 0065).

**Phones:** the stacked layout stays the default for data tables too (rows are measured as they are drawn): headline,
then one line per value, details under the checkbox, the row menu in the top corner, the sort buttons in one row that
scrolls sideways. Use `data-layout="scroll"` on the wrap instead when people compare numbers across a row (a price grid,
a timetable, a register of loans): the real table stays, scrolls sideways, and its pinned first column keeps every row
named.

**States:** inside a `.s4-states`, `setRows` shows `ready` (or `empty` for no rows), and a filter that leaves nothing
shows a `no-results` part when there is one (a Clear Filters button there). `data-table-skeleton="8"` on the loading part
draws skeleton rows shaped like the table's columns.

**Print:** the table takes the sheet's width, nothing is pinned, the checkbox, details and menu columns are left out.
A data table prints the rows that are drawn: print from a report view of the rows that matter.

**When to use what:** a table when people compare values across columns or sort; a [list](../list/) when each item is
read on its own. Keep tables to the columns that matter; put the rest on the detail page.

**Do**
- Right-align amounts and counts (`.s4-num`), and give them `data-value` so they sort as numbers.
- Make one column `data-primary` (usually the name) so stacked rows read well on phones.
- Show status with a [status](../status/) pill (a label and a tone).
- Label every row checkbox with what it selects ("Select Staples INV-10451").

**Don't**
- Don't make a row clickable and also fill it with buttons; one action per row, or a trailing icon button with
  `tabindex` off the row.
- Don't rely on sideways scrolling on phones; the stacked layout is there so you don't need it.
- Don't sort columns where order means nothing (descriptions).

**Selecting rows:** an empty box is the same pale patch as everywhere (decision 0143; it was a dot that grew, 0063 and
0065), the Select All box too. Cells keep wrapping
(0058); they never truncate.

**Accessibility:** a real `<table>` with `<caption>`, `scope`d headers and `aria-sort`, so screen readers announce the
column and sort order. Sorting is a native button in the header. Clickable rows are focusable with an inner focus ring and
open on Enter; the link inside stays the accessible way in. Forced-colors mode draws the wrap's border and outlines
checked rows.

**Tokens:** `--s4-size-table-header` (and with the scale additions `--s4-shape-text-field` for cells that edit, `surface-container`, `surface-container-high`, `surface-container-highest`, `outline`, `primary` for the active grip, `--s4-motion-bend`, Reveal for details), `--s4-size-table-row`, `--s4-size-touch-target`, `--md-sys-shape-corner-large`,
`--md-sys-color-surface-container-low`, `--md-sys-color-on-surface` (selected rows),
`--md-sys-color-outline-variant`, `--md-sys-typescale-title-small-*`, `-body-medium-*`, `-title-medium-*`,
`-label-large-*`, `--md-sys-state-*`, `--md-sys-motion-spring-spatial` (rows slide into their sorted place),
`--md-sys-motion-spring-fast-spatial` (sort arrow).

<!-- sheet
<div class="s4-table-wrap" data-sticky><table class="s4-table" id="bills"><caption>Bills</caption><thead><tr>
  <th scope="col" data-check><label class="s4-checkbox"><input type="checkbox" aria-label="Select All Bills"><span class="s4-checkbox-box"></span></label></th><th scope="col" data-field="vendor" data-primary>Vendor</th><th scope="col" data-field="due" data-format="date">Due</th><th scope="col" class="s4-num" data-field="amount" data-format="currency:USD">Amount</th>
</tr></thead></table></div>
<script type="module">S4.table(document.getElementById('bills'), { id: 'id', noun: 'bill', nouns: 'bills' }).setRows(rows);</script>
~ a row that opens beside the table: `patterns.md`, "A table beside its detail" · a few rows: write the `<tbody>` and call nothing · on a `th`: `data-edit` (`"number"`), `data-total="sum"`, `data-priority` 1 to 5, `data-pin`, `data-groupable`, `data-row-actions` with `data-row-menu="#menu"` · on the table: `data-key`, `data-resizable`, `data-column-menu`, `data-selection-bar="#bar"`, `data-dense-rows`, `data-fit-columns`
> S4.table s4-select s4-change s4-row-action
-->
