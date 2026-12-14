# 0099: Copy boxes, and tables that copy (2026-12-13)

**Status:** accepted (owner, 2026-12-13, from the answers to [`explore/review-copy-boxes.html`](../../explore/review-copy-boxes.html)).
**Amended:** rounded range and flash (owner, 2026-12-14, round 0090): see "Tables that copy look like Orion" below.
Amends [0073](0073-qa-pass-1-rules-from-the-bug-hunt.md) (the one clipboard helper also writes a ClipboardItem) and the "rows, never cell ranges" line
of [0078](0078-selecting-several-the-desktop-way.md) for tables that opt in. Builds the copy pack (`components/copy/`).

## What the owner said
The owner asked for copy boxes for helper apps where batches of data go from one app into another, and picked:

| Question | Pick |
|---|---|
| The plain copy box | **B, the whole box copies**: the box is one button; tap, click, Enter or Space anywhere copies |
| After copying | **B, a flash and a check**: the box flashes once and its icon cross-fades to a check, then back |
| Fields you type in | **B, Copy once there is text**: a Copy button in the field's trailing slot, there once the field has text |
| Copy All Fields | **A, values one per line**, as the default. "I like the concept of D [a menu: values per line, Label: Value, one spreadsheet row] as well, maybe depending on the app. For most apps we pick one copy format the end user most likely wants, but in other cases we may let the user pick the format (should be rare). I like this concept for exports as well like CSV or Excel." |
| Tables | **D, tap any cell**: "click any cell in a table to instantly copy its plaintext value except headers. I don't want to mess with what we have for tables so far, just have this as an option to add. Headers shouldn't really be changed. Also make tables powerful to where I can copy a whole row if selected, or any range I select of cells and it pastes perfectly as a table in Excel." |
| Batch helper | **A, a list with Copy per item and Copy All** (one per line) |
| Keyboard (desktop) | **A, focus a box, then Ctrl/⌘ C** |
| Generated text | **A, New beside the box** (neutral); the new value cross-fades in |

Long unbroken values (links, IDs) wrap rather than truncate: the lab's choice, which the owner did not object to.

## The rules
1. **A copy box is one button** (`button.s4-copy`: `.s4-copy-label`, `.s4-copy-value`, the copy icon at its end). Solid content
   in the neutral fill (`surface-container-high`), corner large, never glass, never a second Copy beside it, never a control
   inside it. Its name is "Copy", the label and the value. The page checker fails a `.s4-copy` that is not a `<button>`, has
   no value or no name (`tests/fixtures/bad-copy-box.html`).
2. **After a copy:** the box flashes once (a layer in and out on State: opacity only) and its icon cross-fades to a check for
   about two seconds, then back (`S4.icon.set`); a labelled button's words cross-fade to "Copied" (`S4.transition.swap`). A
   polite live region says what went, or that the browser refused. Reduced motion: instant.
3. **A field you type in** (`.s4-text-field[data-copy]`) gets a Copy icon button in its trailing slot once it has text. Its place
   is kept while the field is empty (out of the Tab order and hidden from screen readers), so the text never shifts or
   re-wraps when it shows; it fades in on State (opacity only: the change follows a keystroke, so nothing moves).
4. **Copy All has one format by default:** the values, one per line. An app may choose another single format
   (`data-copy-format="labels"` for `Label: value` lines, `"row"` for one spreadsheet row). A menu of formats
   (`data-copy-formats`) is a **rare opt-in**, for an app whose people paste into different places. **The same rule holds for
   every export Orion grows (CSV, Excel and the rest): one format by default, the one the app's people most likely want; a
   format menu only as a rare opt-in.** No export is built now.
5. **A batch** is copy boxes in a list (`.s4-copy-list`) with a Copy All (one per line).
6. **Keyboard:** a focused copy box copies with Enter, Space or Ctrl/⌘ C. Ctrl/⌘ C is taken only while nothing is selected
   on the page and focus is not in a field, so copying selected text is never hijacked.
7. **Generated text:** a standard (neutral) New icon button beside the box (`.s4-copy-gen`, `[data-copy-new]`); the new value
   cross-fades in. Built-in generators `data-generate="password|id|code"`, or the app's own (`S4.copy.generate`).
8. **Tables copy only when they opt in.** A table without `data-copy-cells`, `data-copy-range` or `data-copy-rows` behaves exactly
   as before (proven by `tests/copy.mjs` on the table reference page); headers never change and never copy.
   - `data-copy-cells`: a tap or click on a value cell copies its plain text and flashes it; that click does not select or open
     the row (rows open by their link, Enter or a double-click; they are selected with the checkbox, Space, the selection keys,
     Ctrl/⌘+click). A click that ends a text selection, a click on a control in the cell and a click with Ctrl, ⌘ or Alt never
     copy. Right from a row enters its cells (arrows move, Enter copies, Escape returns); a cell that edits keeps Enter.
   - `data-copy-range`: a rectangle of cells by Shift+click from the anchor, a mouse drag across cells (a drag inside one cell
     still selects its text) or Shift with the arrows; never drag-only. Ctrl/⌘ C copies it. For these tables this replaces
     "rows, never cell ranges" (0078); Shift+click selects rows only by their checkboxes there.
   - Ctrl/⌘ C (no text selected) copies the range, else the selected rows, else the focused cell; a `[data-copy-selection]`
     action copies the selected rows (in the selection bar, or beside the table, shown only while rows are picked).
   - **Rows and ranges go as TSV and as an HTML table**: text/plain with tabs between cells and a line per row (a cell holding a
     tab, a line break or a quote is quoted, its quotes doubled, as Excel writes it) and text/html `<table>`, so they paste as a
     table in Excel, Google Sheets and Numbers. A data table (`S4.table`) copies from its data (`Data.plain`), so rows that are
     not drawn copy too.
9. **The clipboard stays one helper.** `S4.util.copy(text, opts)` takes `opts.items` (a ClipboardItem list) and writes it in
   place of the text; `S4.copy.write(text, { html, rows })` builds one with text/plain and text/html where the browser has
   ClipboardItem, the text alone elsewhere. It still never rejects. `check:clipboard` and the page checker now also fail a
   direct `clipboard.write` (`tests/fixtures/bad-clipboard-write.html`).

## Where it ships, and the budgets
The **copy pack** (`orion.copy.min.css` and `.js`, budget 8 KB: 7.5 KB when built, plus 10%), and the full bundle. Not core:
core was full (js 39.99 of 40 KB), and an app without copy boxes should not carry them; not the data pack, because copy boxes
and fields have nothing to do with tables, and the table opt-in reads only the table's own markup and, when present, its
`S4.table` data (guarded, so a page without the data pack loses nothing). `scripts/packs.mjs` names the pack for a page that
uses any `data-copy-*` attribute or copy class. Core changed by 0.01 KB: the helper's `items` (room won back inside the
function, so the core budget holds).

**Budgets raised, explicitly (owner to confirm):** the full bundle holds every component, so a new one must grow it:
`FULL_BUDGET` css 66 -> 67 and js 124 -> 127 KB (it was 65.97 / 121.07 KB; with the copy pack 66.39 / 126.44 KB). The core,
site, data, inputs and other pack budgets are unchanged. The Showcase's network budget (`NETWORK_BUDGET.full.bundle`) moves
with the full bundle: 325 -> 340 KB (the Showcase and the brand trial transfer 334.3 KB with the copy pack).

## Tables that copy look like Orion (amendment, owner, 2026-12-14, round 0090)
"Make sure when copying from a table that it looks nice, rounded corners, etc." Nothing a table that copies draws is square:
- **A range is one rounded shape** over the rectangle of its cells (`.s4-copy-shape`, measured by `copy.js` from the cells'
  boxes and placed by `translate` from where it rests, so it holds in right-to-left and as the wrap scrolls; measured again
  when the table resizes and through `S4.util.onLayoutChange`). Its fill sits inside the grid lines by `space-1`, on the list
  segment's corner (`--s4-shape-list-segment`), in the neutral selection (`on-surface` at `--s4-selection-neutral-opacity`,
  translucent over the text, so the text keeps its contrast in every scheme and accent); the row lines between its rows
  step aside, so it reads as one shape. One cell selected is the same shape at one cell. No per-cell fill.
- **One cell's hover and flash** are the cell's own rounded layer (its `::after`, same inset and corner); the hover at the
  hover opacity, the flash at the dragged opacity on State.
- **The keyboard's ring on a cell** is the focus ring's line inside that same rounded layer (`:focus-visible` only), so it
  is concentric with a range's corner; the cell's square outline is gone.
- **A copied range or copied rows flash as rounded shapes**: one shape per run of touching rows (two separate rows get two),
  over the whole row for rows, without changing the selected rows' own look.
- Motion: State only (a fill colour fade); the shapes never move under motion and the text never moves or re-wraps. Reduced
  motion: the flash (here and on the copy box) is instant.
- Forced colors: a range or flash is a Highlight outline on the same rounded shape; the ring is the system focus colour.
- A table without `data-copy-*` draws none of this (`tests/copy.mjs` proves no shape and no cell layer on the table page).

## Budgets: what may grow the full bundle
The full bundle budget grew by the copy pack's own size and nothing else (the Showcase transfer: 324.5 KB before, 334.1 KB
with the copy pack, of which the pack's css and js are 9.3 KB and its hooks in `core.js` and `table.js` 0.4 KB). **A new pack
is the only reason the full budget may grow**; core, each pack, lean pages and the site budgets are never raised to fit.
The rounded shapes (round 0090) fit inside the copy pack's 8 KB (7.99 KB) with core untouched.

## Proof
`npm run test:copy` (`tests/copy.mjs`): TSV and HTML escaping; the range is one rounded shape over exactly its cells (no row
line across it), a cell's flash and ring are rounded, a copied range and copied rows flash as rounded shapes, and the table
page draws no shape; a box, a field, Copy All in each format and the menu, a cell, a
drag range, a keyboard range and selected rows reach the clipboard (rows and ranges as TSV and an HTML table); the table
reference page is untouched (no cell takes focus, a row click still selects, nothing is copied). `npm run test:checker`:
`bad-copy-box.html`, `bad-clipboard-write.html`.
