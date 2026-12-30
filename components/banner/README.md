# Banner

A message that stays on the page until it is handled or dismissed. Not a toast; that is the snackbar.

```html
<div class="s4-banner" role="status" data-tone="error">
  <span class="s4-icon" data-icon="warning"></span>
  <p class="s4-banner-text">One payment failed.</p>
  <div class="s4-banner-actions"><button class="s4-button" data-variant="text" type="button">Update Card</button></div>
  <button class="s4-icon-button" type="button" data-dismiss aria-label="Dismiss"><span class="s4-icon" data-icon="close"></span></button>
</div>
```

| Attribute | Values | Default |
|---|---|---|
| `data-tone` | `error`, `warning`, `info`, `success` (the status tones: an error or a warning that needs action, a plain fact, something done), or `primary`, `secondary`, `tertiary` (the accent's containers, for a banner about the product itself) | neutral |
| `data-dismiss` | on a button inside: fades the banner out and fires `s4-close` | — |

**Showing one:** a banner that comes in while the page is open opens in place and pushes what is below it (Reveal):
`banner.hidden = false; S4.transition.reveal(banner, { open: true });`. Never just unhide it, which makes the page jump
(decision 0093). A banner that is there when the page loads needs nothing. To take one away from script, close it the
same way and hide it when the motion is done: `S4.transition.reveal(banner, { open: false }).then((done) => { if (done) { banner.hidden = true; S4.transition.restore(banner); } })`.

**When to use what:** Use a banner for something that affects the whole page or account and stays true until acted on. Use a snackbar for the result of an action.

**Do**
- Say what happened and what to do, with one text button for the fix.

**Don't**
- Don't stack more than one banner.
- Don't use `role="alert"` unless it is an error that needs attention now.

**Accessibility:** `role="status"` is announced politely; `role="alert"` interrupts. The dismiss button needs an `aria-label`.

**Tokens:** surface-container roles, `on-surface`, `on-surface-variant`, shape `full` and `large`, spacing `--s4-space-*`, spring tokens. No outlines (decision 0023).

<!-- sheet
<div class="s4-banner" role="status" data-tone="error"><span class="s4-icon" data-icon="warning"></span><p class="s4-banner-text">One payment failed.</p><div class="s4-banner-actions"><button class="s4-button" data-variant="text" type="button">Update Card</button></div></div>
~ `data-tone` · closable: an icon button with `data-dismiss`
-->
