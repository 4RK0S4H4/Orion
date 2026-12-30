# Button

Starts an action. Five variants, five sizes, round or square, with a shape morph on press.

```html
<button class="s4-button" type="button"><span class="s4-icon" data-icon="add"></span>Add Bill</button>
<button class="s4-button" data-variant="tonal" type="button">Export</button>
<button class="s4-button" data-variant="elevated" data-size="xs" type="button">Filter</button>
<button class="s4-button" data-toggle aria-pressed="false" type="button">Autopay</button>
<button class="s4-button" data-variant="tonal" data-color="error" type="button">Delete All Data</button>
```

| Attribute | Values | Default |
|---|---|---|
| `data-variant` | `filled`, `tonal`, `elevated`, `text` (the old `outlined` still works as an alias and draws a filled button; nothing is outlined, decision 0023) | `filled` |
| `data-size` | `xs` (32), `s` (40), `m` (56), `l` (96), `xl` (136) | `s` |
| `data-shape` | `round`, `square` (rests square-ish: 12, 16 at `m`, 28 at `l` and `xl`; never sharp) | `round` |
| `data-color` | `error` (destructive), `neutral` (decision 0085: a secondary action that leaves the accent to the screen's one accent job: text in `on-surface-variant`, elevated and tonal in `on-surface`) | — |
| `data-toggle` + `aria-pressed` | toggle button; `data-label-on/off`, `data-icon-on/off` swap label and icon. Pressed, an accent toggle takes the full color (tonal: `secondary`); a `data-color="neutral"` toggle stays neutral, filled or tonal: the inverted neutral pill a selected chip and a button group's option are (decisions 0085, 0105, 0111; GitHub #21). In Mono every pressed toggle does, whatever its variant (0141). Selected, it keeps its shape (decision 0023: round stays round, `data-shape="square"` stays square-ish) and squares off only while held | — |

**When to use what:** one **filled** button for the most important action in an area; **tonal** for a strong secondary
action; **elevated** or **text** for the rest (decisions 0068, 0070); **elevated** when a button needs to read as raised: its fill is one step above whatever it sits on (the page, a card, a
pane, a menu), a tenth of the text color mixed into that surface, so it works in light and dark and on both a page and a card (Orion has no shadows).

**A toggle** (`data-toggle`) flips `aria-pressed` and fires `s4-change { value }` (`true`: pressed; the older `s4-toggle { pressed }` still comes until 4.0). In a
selecting [button group](../button-group/) the group speaks instead.

**Changing words (decision 0093):** a toggle's label never just changes. `data-label-on` labels and the copy button cross-fade by themselves; an app that changes a button's words calls `S4.transition.swap(label, 'New Words')`, and an icon changed with `S4.icon.set` cross-fades by itself. The page checker fails a toggle whose words change with nothing moving.

**Do**
- Use Title Case labels that say what happens: "Save Changes", "Export to Excel".
- Put the icon before the label.
- Use `data-color="error"` only for a destructive answer, written `data-variant="tonal" data-color="error"` (decisions 0064,
  0066). In a danger zone it stays pale: a filled red button is louder than the question it leads to. As a question's answer
  Orion fills it (0141).

**Don't**
- Don't put two filled buttons side by side; make one tonal.
- Don't fill a table column with toggle buttons for on and off states: that is a [checkbox](../checkbox/) column (or a
  [switch](../switch/) for a setting that applies at once); a pressed toggle is a selection and reads as one.
- Don't grey out the main action when there's nothing to do; hide it or explain why.
- Don't color every row's delete button red; a per-row delete is a plain icon button.

**Accessibility:** every size keeps a 48dp touch target; focus shows the ring; disabled buttons use the 12% / 38%
opacities; forced-colors mode draws a real border. Icon-only actions use the [icon button](../icon-button/), which needs
an `aria-label`.

**Tokens:** `--s4-shape-button`, `--s4-shape-button-pressed`, `--s4-size-button*`, `--md-sys-typescale-label-large-*`,
`--md-sys-motion-spring-fast-spatial` (shape morph), `--md-sys-state-*`.

<!-- sheet
<button class="s4-button" type="button">Save Bill</button>
~ `data-variant` filled (none given), tonal, elevated, text · `data-size` xs, s, m, l, xl · `data-color` neutral, error · `data-shape="square"` · a toggle: `data-toggle aria-pressed="false"`, `data-label-on`, `data-icon-on`. An icon goes before the words
> s4-change
-->
