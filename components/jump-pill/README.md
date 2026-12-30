# Jump Pill

"New Items" or "Back to Top" over a scrolling list: a glass pill at one fixed size that emerges out of the edge it lives at
(decision 0097). Glass because it floats over content; the rows blur as they pass under it.

```html
<button class="s4-jump-pill" type="button" data-jump="top" hidden><span class="s4-icon" data-icon="chevron-up"></span>Back to Top</button>
<button class="s4-jump-pill" type="button" data-place="top" hidden id="new"><span class="s4-icon" data-icon="chevron-up"></span>3 New Items</button>
```

| Attribute / call | Meaning |
|---|---|
| `data-jump="top"` | scrolls the window to its start on click and shows itself once the person is a screen down |
| `data-jump-in="#list"` | the scroller to watch and to scroll, when it is not the window |
| `data-place="top"` | lives under the top app bar and emerges from the top (default: bottom, above the nav bar) |
| `data-contained` | positioned inside its frame instead of the window |
| `S4.jumpPill(el, true or false)` | shows or hides any pill, emerging; hiding gives focus back first |

Large small glass (decision 0102): a 44 pill (`--s4-size-glass-large`, with a 48 touch target), at least that tall and as wide as its words; a changing count keeps the same pill. Text and icon are `on-surface`. Solid where
glass is solid (high contrast, reduced transparency, no `backdrop-filter`). Pack `inputs`.

**Do:** one pill at a time, a short verb or count ("3 New Items"); hide it once what it points to is in view.
**Don't:** use it for a primary action (that is the FAB), or let it carry an accent fill.

**Accessibility:** a real button, so Enter and Space work; focus never lands on `<body>` when it hides.
**Tokens:** glass tokens, `--s4-size-glass-large`, `--s4-size-touch-target`, `--s4-z-fab`, `--s4-app-inset-bottom`.

<!-- sheet
<button class="s4-jump-pill" type="button" data-jump="top" hidden><span class="s4-icon" data-icon="chevron-up"></span>Back to Top</button>
~ `data-jump-in="#list"` · `data-place="top"`
> S4.jumpPill
-->
