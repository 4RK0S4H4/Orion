# Checkbox

Picks any number of options, or confirms one thing before submitting. Built on a native input.

```html
<label class="s4-checkbox"><input type="checkbox" checked><span class="s4-checkbox-box"></span>Remind Me</label>
<label class="s4-checkbox" data-indeterminate><input type="checkbox"><span class="s4-checkbox-box"></span>All Categories</label>
<label class="s4-checkbox" data-error><input type="checkbox" aria-invalid="true"><span class="s4-checkbox-box"></span>I approve this payment</label>
<!-- bare, in a table cell -->
<label class="s4-checkbox"><input type="checkbox" aria-label="Select Electric Co."><span class="s4-checkbox-box"></span></label>
```

| Attribute | Meaning |
|---|---|
| `checked`, `disabled` on the input | state |
| `input.indeterminate = true`, or `data-indeterminate` on the label | dash mark (checkbox.js sets the property; the first click clears it) |
| `data-error` on the label, or `aria-invalid="true"` on the input | error color |

A 20dp filled rounded square, no outline (decisions 0023, 0025; GitHub #8): only a radio is round, so a set of independent ticks never reads as a one-of choice. Its corner follows the corner dial (`--s4-shape-control`) and stops well short of a circle: 28% of the box on round, a third of the control's corner on soft and firm, never sharp (the page checker and the dial pass fail a round or sharp box). Empty it is a pale patch (`on-surface` at 14%,
decision 0143; firm, 3:1 or more, for high contrast: `data-contrast="high"`, the system setting, forced colors), so its words must say
what it is; checked or indeterminate it is the primary fill with a thin on-primary mark that settles in on the ink
spring. No state-layer halo: on hover the box grows a touch, on press it dips (decision 0043); 48dp touch target. In a
table's check column it looks the same (0143; it was a dot at rest).

**Do:** use for multi-select lists, table row selection, and "I agree" confirmations; give bare checkboxes an `aria-label`.
**Don't:** use a checkbox for an instant setting (use a [switch](../switch/)) or for one-of-many (use a [radio](../radio/)).

**Event:** `s4-change { value }` on `.s4-checkbox` (`true`: ticked) when a person changes it, beside the input's own `change`. A table's check column says `s4-change` with `type: 'select'` on the table instead.

**Order:** the input comes before `.s4-checkbox-box`; the box reads the input's state as its sibling (decision 0138).

**Accessibility:** native checkbox (Space toggles, `mixed` announced for indeterminate). The invisible input covers the
box's 40dp control and takes a click on the box itself (an app's end-to-end test can click the input); the label still
takes a click on the words and widens the touch target to 48 (GitHub #18); the radio is built the same way. Focus ring around the box;
forced-colors mode uses system colors.

**Tokens:** `--md-sys-color-primary`, `on-primary`, `on-surface-variant`, `error`, `on-error`,
`--md-sys-shape-corner-extra-small`, `--md-sys-motion-spring-fast-spatial`, `--md-sys-state-*`.

<!-- sheet
<label class="s4-checkbox"><input type="checkbox" name="remind"><span class="s4-checkbox-box"></span>Remind Me</label>
~ `data-indeterminate` · `data-error`
> s4-change
-->
