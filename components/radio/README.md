# Radio Button

Picks exactly one option from a short visible list. radio button on a native input.

```html
<fieldset>
  <legend>Pay With</legend>
  <label class="s4-radio"><input type="radio" name="pay" value="checking" checked><span class="s4-radio-ring"></span>Checking •••• 4021</label>
  <label class="s4-radio"><input type="radio" name="pay" value="card"><span class="s4-radio-ring"></span>Card •••• 8830</label>
</fieldset>
```

| Attribute | Meaning |
|---|---|
| `name`, `value`, `checked`, `disabled` on the input | native radio group |
| `data-error` on the label, or `aria-invalid="true"` | error color for an unanswered required group |

20dp disc, no outline: empty it is a pale patch (`on-surface` at 14%), chosen it fills with primary ink with a dot in the
middle (decision 0143, amending 0042): the ink grows in with its dot on the ink spring and drains out calmly. For high
contrast (`data-contrast="high"`, the system setting) the empty disc is firm, 3:1 or more; forced colors draw a ring. 40dp circular state layer; 48dp hit area. No script of its own.

**Do:** group with `<fieldset>` + `<legend>` (or `role="radiogroup"` + `aria-label`); keep 2–7 options.
A `<fieldset>` of radios or checkboxes is drawn by the component (issue 61): the legend is a label above, like a field's, and the options sit in one filled box with a comfortable row each, inset from every corner. Don't restyle the fieldset or the legend on the page (no padding or class overrides).
**Don't:** use radios for a single on/off choice, or for long lists (use a select in a [text field](../text-field/)).

**Event:** `s4-change { value }` on the `.s4-radio` a person chose (the input's `value`), beside the input's own `change`.

**Order:** the input comes before `.s4-radio-ring`; the ring reads the input's state as its sibling (decision 0138).

**Accessibility:** native radios: Tab into the group, arrow keys move and select; focus ring around the ring;
forced-colors mode uses system colors.

**Tokens:** `--md-sys-color-primary`, `on-surface-variant`, `on-surface`, `error`, `--s4-space-5`,
`--md-sys-motion-spring-fast-spatial`, `--md-sys-state-*`.

<!-- sheet
<fieldset><legend>Pay With</legend><label class="s4-radio"><input type="radio" name="pay" value="card" checked><span class="s4-radio-ring"></span>Card</label></fieldset>
> s4-change
-->
