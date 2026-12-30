# Amount

S4 addition (decision 0102). A figure people read first: a total, a balance, a score. Big, tightly tracked Inter display
figures with tabular numerals. The currency symbol and a unit are smaller and quieter (`on-surface-variant`); **the decimals
are the same size and color as the whole part**, so a dollar value reads as one number. Beside the change figure a small
tinted up or down mark; beside the total a short-lived delta ("+$42") that fades about two seconds after the figure rolls.

```html
<span class="s4-amount" data-size="hero" data-decimals="2">
  <span class="s4-amount-cur">$</span><span class="s4-amount-whole">1,284</span><span class="s4-amount-dec">.50</span>
  <span class="s4-amount-mark s4-status" role="img" aria-label="Up" hidden><span class="s4-icon" data-icon="chevron-up"></span></span>
  <span class="s4-amount-delta s4-status" data-tone="primary" aria-hidden="true"></span>
</span>
```
```js
S4.amount.set(el, 1326.5, { delta: '+$42', change: 42, label: 'This month' });   // rolls, shows the mark and "+$42", says it
```

| Part / attribute | What | Default |
|---|---|---|
| `.s4-amount` | the figure: tabular, tight tracking, `on-surface` | takes the size of what holds it |
| `data-size="hero"` | display-large, emphasized weight, tighter tracking; one a screen | — |
| `.s4-amount-cur` | the currency symbol, half size, raised, `on-surface-variant` | — |
| `.s4-amount-whole`, `.s4-amount-dec` | whole part and decimals (with their separator): **one size, one color**; each rolls by itself | — |
| `.s4-amount-unit` | a unit (`%`, `items`), half size, `on-surface-variant` | — |
| `.s4-amount-mark` | a `.s4-status` with a chevron: `chevron-up` (tone success) or `chevron-down` (warning); never color alone: the shape and `aria-label` "Up" / "Down" | hidden |
| `.s4-amount-delta` | a `.s4-status`, `aria-hidden`; fades in with the roll and out after about two seconds | empty |
| `data-decimals` | decimals `S4.amount.set` writes (0 for none) | 2 |
| `data-currency="USD"` | Orion writes the currency's sign the way the page's language does (`$` in English and German, `US$` in Arabic), into `.s4-amount-cur` | the sign in the markup |
| `data-value="84320"` | the number as code writes it: Orion writes its figures, again when the language changes | the figures in the markup |

**In other languages** (decision 0150). Write the parts in English order; Orion puts the currency where the page's `lang` has it: `$84,320`, German `84.320 $` with a space that does not break. In a language written from right to left the
amount starts at the right, the currency stands to the left of the number, the sign stays by the digits, and the change mark comes after both. A page in English is left as it was written, wherever its currency stands. With
`data-currency` and `data-value` an app in several languages has nothing else to do:

```html
<span class="s4-amount" data-value="84320" data-currency="USD" data-decimals="0"><span class="s4-amount-cur">$</span><span class="s4-amount-whole">84,320</span></span>
```

**API.** `S4.amount.format(n, { decimals })` returns `{ whole, dec }` in the page's language. `S4.amount.set(el, value, opts)`
rolls the whole part and the decimals (`S4.transition.roll`), and with `opts.change` (a number: its sign picks the mark) shows the mark, with `opts.delta` (ready words such as `+$42`) shows the delta, and says the
new value through `S4.util.say`. Reduced motion: the figure and delta change at once; the delta still shows for the same time.

**Do**
- Use `data-size="hero"` for the one number a screen exists for; inside a `.s4-stat-value` leave the size to the stat.
- Keep the decimals in the figure's own size and color. Only the currency and the unit are quieter.
- Pass the change to `S4.amount.set` so the mark and the announcement come with the roll.

**Don't**
- Don't shrink or tint the decimals (the page checker fails it).
- Don't show the mark with color alone, or leave the delta on screen: it is a flourish, the value is the information.
- Don't use it for text; it is for numbers that are compared or tracked.

**Accessibility:** the parts read as one number ("$1,284.50"); the mark has a role and a name; the delta is hidden from
assistive tech and the new value, the direction and the delta are announced once through the shared live region.

<!-- sheet
<span class="s4-amount" data-size="hero" data-value="84320" data-currency="USD" data-decimals="0"><span class="s4-amount-cur">$</span><span class="s4-amount-whole">84,320</span></span>
~ with decimals: `.s4-amount-dec` · a unit: `.s4-amount-unit`
> S4.amount.set
-->
