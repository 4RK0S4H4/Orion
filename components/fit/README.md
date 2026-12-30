# Fit to the Box

Orion's pieces lay themselves out by the box they sit in, not by the window (decision 0109), so one page is great on a
phone and on a desktop with no extra work: the same markup is a phone layout in a narrow side pane on a desktop, and a
desktop layout in a wide main area.

**The rule: a phone has all the information; a wide box adds, never removes.** Nothing a person needs is ever left out
of the narrow layout. A wide box may show more (a longer description, a second figure, a second column), never less.

**Boxes.** Panes, split panes, cards and panels (`container-type: inline-size`), forms (`.s4-form`) and tables
(`.s4-table-wrap`) are boxes. The app itself is the box of what sits straight in its content. Box sizes: narrow (under
400), medium (400 to 599), wide (600 and up). The app shell keeps its window classes (nav bar or rail, one pane or two,
the bottom card for questions): those are about the window.

```html
<!-- a card: the picture above the words when the card is narrow, beside them from 400 wide -->
<article class="s4-card" data-adapt>
  <div class="s4-card-media"><img src="harbor.jpg" alt="Boats in a harbor at sunset"></div>
  <div class="s4-card-body">
    <h3 class="s4-card-title">Harbor at Sunset</h3>
    <p class="s4-card-supporting">Walk the old docks at golden hour.</p>
    <p class="s4-card-supporting" data-wide-only>The ferry runs every 40 minutes until 22:00.</p>
  </div>
</article>

<!-- details: one column of rows; two columns in a wide box -->
<dl class="s4-dl" data-adapt>
  <div class="s4-dl-row"><dt>Leaves</dt><dd>Friday 08:15</dd></div>
  <div class="s4-dl-row" data-wide-only><dt>Last Changed</dt><dd>2 days ago</dd></div>
</dl>
```

| Attribute | Meaning |
|---|---|
| `data-wide-only` | on any element: shown only when its box is 600 wide or more. For extra information only, never a control, a heading or anything a person needs (the page checker fails a control or heading inside one) |
| `data-adapt` on `.s4-card` | a card whose first part is `.s4-card-media`: the picture above the words under 400, beside them (40% of the card, a third from 600) from 400 |
| `data-adapt` on `.s4-dl` | two columns of rows when its box is 600 wide or more |

**Fitting their box already, with no attribute** (decision 0109): stat rows take as many columns as fit
(`.s4-stat-row`), a form's rows take two columns in a form 600 wide or more (`.s4-form-row`), a data table folds its
low-priority columns to fit its own width (`th[data-priority]`, decision 0083), a list's gaps tighten in a box under
300, a stepper shows only the current step's label in a box under 480, and a filter's views and chips become one
scrolling row in a box under 600.

**Do:** put the same markup on every screen and let the box decide; mark only extras `data-wide-only`; check a page at
390 and 1280 (and in a narrow side pane).
**Don't:** hide information on a phone; write a window media query for a piece's own layout (use `@container`); name
the app's own container in a rule meant for its piece (`@container s4-app` is for the shell).

**Your own pieces.** Write `@container (width >= 600px) { … }` in the app's stylesheet: an unnamed query measures the
nearest box. An app rule that meant the whole app (an older `@container (min-width: 1100px)` for a side column) names
it: `@container s4-app (min-width: 1100px)`, because a split pane or a card around it is now the nearest box.

**Pack:** `fit` (`orion.fit.min.css`; a page that writes `data-adapt` or `data-wide-only` links it; without it nothing is
hidden). **Tokens:** `--s4-space-8`, the card's own radius.

<!-- sheet
<article class="s4-card" data-adapt><div class="s4-card-media">…</div><div class="s4-card-body">…</div></article>
~ `data-adapt` also on `.s4-dl` · `data-wide-only` on what only a wide box shows
-->
