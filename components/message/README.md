# Messages

S4 addition. A conversation: chat, support threads, comments, an AI assistant. Bubbles are solid content; the composer
floats at the bottom over the thread, so it is glass.

```html
<ol class="s4-thread" aria-label="Conversation with Maya Chen">
  <li class="s4-thread-day">Today</li>
  <li class="s4-message"><p>Can you send the invoice?</p><span class="s4-message-meta">Maya · 9:41</span></li>
  <li class="s4-message" data-from="me"><p>Sent it a minute ago.</p><span class="s4-message-meta">9:42</span></li>
</ol>
<form class="s4-composer s4-glass">
  <button class="s4-icon-button" type="button" aria-label="Attach File"><span class="s4-icon" data-icon="attach"></span></button>
  <div class="s4-text-field"><textarea rows="1" aria-label="Message" placeholder="Message"></textarea></div>
  <button class="s4-icon-button" data-variant="filled" type="submit" aria-label="Send"><span class="s4-icon" data-icon="send"></span></button>
</form>
```

| Part / attribute | Values | Default |
|---|---|---|
| `.s4-thread` | the conversation, oldest first | — |
| `.s4-thread-day` | a day divider ("Today"), label-medium, centered | — |
| `.s4-message` | a bubble: body-large, large corners, a small corner on the speaker's side | theirs: surface-container-high, start side |
| `data-from="me"` | primary, on-primary, end side | — |
| `data-kind="note"` | an internal note in a thread others also read: warning container across the whole thread, never a bubble; say who sees it in the meta | — |
| `data-kind="card"` | rich content the thread carries (a live order, a report, a booking): no bubble, put a card or the app's own element inside, on the speaker's side | — |
| `.s4-message-meta` | sender and time, label-small | — |
| `.s4-composer` | sticks to the bottom above the nav bar; add `s4-glass` | surface-container |

**Do**
- An assistant whose answers are written while people read, that can be stopped and that asks before it acts, is the [assistant](../assistant/) around this thread.
- Keep the composer's text field label-less with an `aria-label`; the send button is the one filled control.
- The composer is the field: it carries the one focus mark (the ring from the keyboard, a quiet hairline after a tap); the text field inside shows none.

**Don't**
- Don't color bubbles per person; mine and theirs is the only distinction.
- Don't make the thread its own scroll box; the window scrolls and the composer sticks.

**Accessibility:** an ordered list with an `aria-label`; announce new messages with an `aria-live="polite"` region if
they arrive while the person reads. Sender names are text, not only avatars.

**Tokens:** `--md-sys-color-primary`, `--md-sys-color-surface-container-high`, `--md-sys-shape-corner-large`,
`--md-sys-shape-corner-small`, `--md-sys-shape-corner-extra-large`, `--s4-app-inset-bottom`, `--s4-z-sticky`.

<!-- sheet
<ol class="s4-thread" aria-label="Conversation with Maya Chen"><li class="s4-message"><p>Can you send the invoice?</p><span class="s4-message-meta">Maya · 9:41</span></li><li class="s4-message" data-from="me"><p>Sent.</p></li></ol>
<form class="s4-composer s4-glass"><div class="s4-text-field"><textarea rows="1" aria-label="Message" placeholder="Message"></textarea></div><button class="s4-icon-button" data-variant="filled" type="submit" aria-label="Send"><span class="s4-icon" data-icon="send"></span></button></form>
~ `data-kind` note, card · a day: `<li class="s4-thread-day">`
-->
