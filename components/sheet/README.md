# Floating Panels

A short task without leaving the screen (decision 0043; these replace bottom and side sheets and keep their class
names). A panel is a glass surface that floats inside the window: inset from every edge, all four corners round, and it
emerges out of what opened it (the FAB, a button) or up from the bottom edge (Emerge, decision 0091). Nothing slides up the screen and nothing docks to an edge. **On a phone (under 600) every panel
sits in the bottom of the screen** within reach of the thumb (decision 0064): its bottom corners run parallel to the
screen's own corners, its actions fill the width (two side by side, three or more stacked with the first at the
bottom), and a tap outside, a **swipe down**, Escape or Back puts it away. A modal panel is firmer glass (90%) over a
light scrim; a tool panel keeps the float tint.

```html
<button class="s4-button" data-sheet="add-expense">Add Expense</button>
<dialog class="s4-bottom-sheet" id="add-expense" aria-labelledby="ae-h">
  <h2 class="s4-sheet-title" id="ae-h">Add Expense</h2>
  <div class="s4-sheet-content">…what it holds; a form: below…</div>
  <div class="s4-sheet-actions"><button class="s4-button" data-variant="text" data-close="cancel">Cancel</button><button class="s4-button" data-close="save">Save</button></div>
</dialog>
<dialog class="s4-side-sheet" id="filters">
  <div class="s4-sheet-header"><h2 class="s4-sheet-title">Filters</h2><button class="s4-icon-button" data-close aria-label="Close"><span class="s4-icon" data-icon="close"></span></button></div>
  …
</dialog>
```

| Class / attribute | What |
|---|---|
| `.s4-bottom-sheet` | Floats at the bottom center (on a phone: the full width minus the inset, above the home indicator). |
| `.s4-side-sheet` | From 600 wide: floats at the end side, as tall as the window minus the inset. On a phone: same as the bottom panel. |
| `data-placement="center"` | Centers the panel like a dialog from 600 wide (on a phone it stays in the bottom). |
| `data-persistent` | A click outside or a swipe down doesn't close it. |
| `data-modeless` | A **tool panel** (decision 0054): from 600 wide it opens with no scrim and the page behind stays live. Closes with Close, Escape (focus inside), or a second tap on its opener. On a phone it is modal as usual. |

Opening, closing, `[data-close]`, focus and events work exactly like the [dialog](../dialog/) (`S4.sheet.open/close`
are the same functions). A panel closes by sinking back to the edge it came from, words and glass as one (decision 0153). Opening never focuses a text field (decision 0049); `data-autofocus` on a button picks that button.
`.s4-sheet-handle` in older markup draws nothing. On a phone a swipe down puts a panel away (it follows the finger, and
leaves past a quarter of its height or after a flick); it never starts on a field, a slider or scrolled content, and it is
never the only way out.

**A form in a panel** closes when it is right, never before. `data-close` closes at once, so the button that saves has
none: it submits the form it names, the form shows what is wrong, and `s4-submit` comes only when nothing is.

```html
<dialog class="s4-bottom-sheet" id="add-bill" aria-labelledby="ab-h">
  <h2 class="s4-sheet-title" id="ab-h">Add Bill</h2>
  <form class="s4-form s4-sheet-content" id="add-bill-form" method="post">
    <div class="s4-text-field"><input id="ab-vendor" name="vendor" required data-msg-required="Enter who the bill is from."><label for="ab-vendor">Vendor</label></div>
  </form>
  <div class="s4-sheet-actions"><button class="s4-button" data-variant="text" data-close="cancel" type="button">Cancel</button><button class="s4-button" type="submit" form="add-bill-form">Save Bill</button></div>
</dialog>
```
```js
const form = document.getElementById('add-bill-form'), panel = document.getElementById('add-bill');
form.addEventListener('s4-submit', (e) => {
  e.preventDefault();                       // the browser sends nothing
  save(e.detail.values);                    // by the fields' names: { vendor: '…' }
  S4.sheet.close(panel, 'save');
});
panel.addEventListener('s4-close', () => form.reset());   // empty, and with no messages, for the next one
```

A server that may refuse: wait for its answer before closing, and put a refusal on its field
(`field.setAttribute('data-error', '…')`). The page checker warns about a panel that closes before its form is checked.

**Modal or tool panel?** A panel that is a short task you finish or cancel (Add Expense) is modal: the default. A
panel that is a tool for the page behind it (filters, an inspector, formatting) is `data-modeless`: its controls act at
once, there is no Apply button, and you keep working in the page while it is open. Dialogs are always modal.

**Do:** use a bottom panel for a quick add or a short task with no place in the page; a side panel for a tool beside the
content on wide screens. Always give it a Cancel or Close. **Don't:** put a panel on a dialog, or a second panel on a
panel; open a panel for something that fits in place (`.s4-expand`) or for a long task (a page).

**Accessibility:** a native modal `<dialog>`: focus is trapped, Escape closes, focus returns to the opener. Give it
`aria-labelledby`.

**Rows you pick on a panel** (list, tree, table) are solid, the inverted neutral (`inverse-surface`, words
`inverse-on-surface`, decision 0125): the panel is glass.

**Tokens:** `--s4-shape-sheet`, `--s4-shape-screen` (phone bottom corners), `--s4-space-4` (inset), `--s4-scrim-opacity`,
`--s4-glass-tint-opacity-modal`, glass tokens.

<!-- sheet
<button class="s4-button" type="button" data-sheet="add">Add Bill</button>
<dialog class="s4-bottom-sheet" id="add" aria-labelledby="add-h">
  <h2 class="s4-sheet-title" id="add-h">Add Bill</h2>
  <form class="s4-form s4-sheet-content" id="add-form" method="post">… fields …</form>
  <div class="s4-sheet-actions"><button class="s4-button" data-variant="text" data-close="cancel" type="button">Cancel</button><button class="s4-button" type="submit" form="add-form">Save Bill</button></div>
</dialog>
<script type="module">const f = document.getElementById('add-form'); f.addEventListener('s4-submit', (e) => { e.preventDefault(); save(e.detail.values); S4.sheet.close('add', 'save'); });</script>
~ `.s4-side-sheet` · a tool beside the page: `data-modeless` · `data-placement="center"` · `data-persistent` · no form: `.s4-sheet-content` is a `div`, its buttons have `data-close="value"`
> S4.sheet.open S4.sheet.close dialog:s4-open dialog:s4-close
-->
