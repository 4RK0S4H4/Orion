# Stepper

Progress through a fixed sequence of steps, such as a checkout or setup. Dots joined by a filled track.

```html
<ol class="s4-stepper" aria-label="Setup Progress">
  <li data-state="done"><span class="s4-step-dot"><span class="s4-icon" data-icon="tick"></span></span><span class="s4-step-label">Account</span></li>
  <li data-state="current" aria-current="step"><span class="s4-step-dot">2</span><span class="s4-step-label">Payment</span></li>
  <li><span class="s4-step-dot">3</span><span class="s4-step-label">Review</span></li>
</ol>
```

| Attribute | Values | Default |
|---|---|---|
| `data-state` | `done`, `current` (upcoming has none) | upcoming |
| `aria-current="step"` | on the current step | — |
| a dot holding `<span>2</span>` and the `tick` icon (a plain check; `check` is a check in a circle) | the dot shows the number until the step is done, then the check; they cross-fade (round 125) | — |

**Moving between steps** (a flow that changes step in place): write every dot as its number in a span plus a check icon,
`<span class="s4-step-dot"><span>2</span><span class="s4-icon" data-icon="tick"></span></span>`, and change only
`data-state` and `aria-current`. Everything the change touches moves on State: the dots' fill and color, the track, the
labels' color, the label that shows on a phone (the others fade out where they are, and are still read out), and the
number that turns into a check (decision 0093: nothing just changes). Never rewrite a dot's content: a dot rewritten
from a number to an icon changes at once, and the page checker fails it mid-motion. The step script is the recipe in
`patterns.md` ("One step at a time").

**When to use what:** Use for two to six steps that happen in order. For loose sections use tabs or an accordion.

**Do**
- Name every step; on phones only the current label shows.

**Don't**
- Don't use for more than six steps.
- Don't let the color be the only difference: done steps show a check.

**Accessibility:** An ordered list; the current step has `aria-current="step"`. The labels carry the meaning.

**Tokens:** the current dot `primary` with `on-primary`, in Mono (no accent) the where-you-are gray `--s4-color-current` with `--s4-color-on-current`, so it stands apart from the black done dots and picks (decision 0130); surface-container roles, `on-surface`, `on-surface-variant`, shape `full` and `large`, spacing `--s4-space-*`, spring tokens. No outlines (decision 0023).

<!-- sheet
<ol class="s4-stepper" aria-label="Setup Progress">
  <li data-state="done"><span class="s4-step-dot"><span class="s4-icon" data-icon="tick"></span></span><span class="s4-step-label">Account</span></li>
  <li data-state="current" aria-current="step"><span class="s4-step-dot">2</span><span class="s4-step-label">Payment</span></li>
</ol>
-->
