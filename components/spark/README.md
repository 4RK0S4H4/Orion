# Spark

A small line beside a number (decision 0140): which way a stat, or a row of a table, is going. No axes and no readout: the
number beside it says the value. For anything a person reads values from, use a [chart](../chart/).

```html
<span class="s4-spark" data-values="4200,4650,,5120,6240" aria-label="Balance, last five months"></span>
```

| Part / attribute | Values | Default |
|---|---|---|
| `data-values` | comma-separated numbers; an empty place is a missing value and leaves a gap | — |
| `aria-label` | what the line is of; the script adds its first, last and highest value, and how many are missing | — |
| `--s4-spark-width`, `--s4-spark-height` | the box; the line fills it and keeps its thickness | 96, 24 |

Script: `S4.spark(el, values)` draws other values (`null` for a missing one). Nothing is measured, so a spark costs no layout:
a column of them in a long table is cheap. A cell that draws one: `cell: { trend: (v) => '<span class="s4-spark" data-values="' + v + '" aria-label="Trend"></span>' }`.

**Do** put it beside the number it ends at. **Don't** use it alone, or two in one place to compare them (that is a line chart).

**Accessibility:** an image named by its label and described in words. It takes no focus. Right-to-left mirrors it.
**Tokens:** `outline`, `primary`. **Pack:** `spark` (`orion.spark.min.css` and `.js`, under 1.5 KB; it needs no other pack; the full
bundle holds it).

<!-- sheet
<span class="s4-spark" data-values="4200,4650,,5120" aria-label="Balance, last four months"></span>
> S4.spark
-->
