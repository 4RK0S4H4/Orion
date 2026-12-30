# Text Field

Lets people enter and edit text. A filled box with medium corners (decisions 0009, 0023, 0024): no outline, surface-container-highest fill and the label
above the box, always visible. Icons, prefix / suffix, supporting text, counter, error state, select and auto-growing
textarea. 48dp tall (`--s4-size-touch-target`; `--s4-size-text-field`, 56, is the search field), tabular figures. There is one look: `data-variant` is ignored.

```html
<div class="s4-text-field">
  <span class="s4-text-field-affix" data-prefix>$</span>
  <input id="amount" inputmode="decimal" value="1,240.00">
  <label for="amount">Amount</label>
  <span class="s4-text-field-affix" data-suffix>USD</span>
  <div class="s4-text-field-supporting">Includes tax.</div>
</div>

<div class="s4-text-field">
  <span class="s4-icon" data-icon="search"></span>
  <input id="q" type="search">
  <label for="q">Search Bills</label>
  <button class="s4-icon-button" type="button" aria-label="Clear Search"><span class="s4-icon" data-icon="close"></span></button>
</div>

<div class="s4-text-field" data-error="Enter an amount above $0.00."> … </div>
<div class="s4-text-field"><select id="cat"><option value=""></option><option>Utilities</option></select><label for="cat">Category</label></div>
<div class="s4-text-field" data-counter><textarea id="notes" rows="1" maxlength="120"></textarea><label for="notes">Notes</label></div>
```

| Part / attribute | Meaning |
|---|---|
| `<input id>` / `<select>` / `<textarea>` + `<label for>` | the control and its label (label medium, above the box) |
| `.s4-icon` / `.s4-icon-button` before the control | leading icon (12dp from the edge) |
| `.s4-icon` / `.s4-icon-button` after the control | trailing icon or action |
| `.s4-text-field-affix[data-prefix]` / `[data-suffix]` | "$", "kg": always shown |
| `.s4-text-field-supporting` | helper text, sentence case |
| `data-counter` | "length / maxlength" at the end of the supporting line |
| `data-error="Message"` (or `aria-invalid="true"` on the control) | error color; the message replaces the helper text |
| `disabled` on the control | disabled: 4% container, 38% content |
| `type="search"` with no trailing button | text-field.js adds Orion's clear button (shown while there is text; the browser's own × is hidden, decision 0127) |

**The browser's own parts** (decision 0127): no number spinners (Up and Down still step; the [number field](../number-field/)
has + and -), no native search ×, and a field the browser autofills keeps its own fill and words (an inset box-shadow over the
browser's paint).

**Behaviour** (`text-field.js`): adds `placeholder=" "` to text controls; adds a chevron to selects and opens the picker
when the field is clicked (anywhere in it: the whole field is the hit area); grows textareas; links supporting text with `aria-describedby`; keeps `aria-invalid` and the
error message in sync with `data-error`. **Without the script** (an app that links only the CSS, GitHub #22) a click on the
box's padding or the empty part of the label's row still focuses the control: the label spreads a layer under the field's
parts and a click there is a click on the label. That needs the label's `for` (or the control inside the label), as it
always does; a field with no label, a select's list and the other behaviours above need `text-field.js`. A select's glass picker follows the select: change its options (add, remove,
disable) or set `select.value` / `selectedIndex` from script and the button and the list redraw; no `change` event needed.

**Event:** `s4-change { value }` on `.s4-text-field`, for a field, a text area and a select, when a person is done with a change (as the control's own `change`, which comes too).

**Do**
- Title Case labels ("Due Date"), sentence-case helper and error text that says how to fix it.
- Use `inputmode="decimal"` and a `$` prefix for amounts; the field already uses tabular figures.

**Don't**
- Don't use the placeholder as the label.
- Don't put helper text and an error in two places; `data-error` replaces the helper text.

**Accessibility:** native controls with real `<label for>`; supporting text is `aria-describedby`; errors set
`aria-invalid`; focus (issues 62, 64): from the keyboard the focus ring (3dp, focus ring color, outside the box); after
a tap or click a quiet accent hairline inside the box (core.js sets `data-s4-focus="pointer|key"` on `<html>`; `data-s4-input="key"` or `data-s4-input="pointer"` there is what the person last used), never
both; the whole container is a click target;
forced-colors mode draws real borders.

**Tokens:** `--s4-size-text-field`, `--s4-shape-text-field`, `--md-sys-color-surface-container-highest`,
`--md-sys-typescale-body-large/body-small-*`, `--s4-motion-spring-fast-spatial-calm` (label), `--md-sys-state-*`.

<!-- sheet
<div class="s4-text-field"><input id="amount" name="amount" inputmode="decimal"><label for="amount">Amount</label></div>
~ the control may be a `select` or a `textarea` · `<span class="s4-text-field-affix" data-prefix>$</span>` (or `data-suffix`) before the input · `.s4-text-field-supporting` · `data-counter` · `data-error="…"`. A select or a date set from your script draws itself again
> s4-change
-->
