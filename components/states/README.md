# States

Every list, table and pane has a designed **loading, empty, error and offline** state, so an app never shows a blank
box. One container holds a part per state; the script shows the right one.

```html
<div class="s4-states" data-state="loading">
  <div data-when="loading" data-rows="4"></div>
  <div data-when="offline" class="s4-banner" role="status" hidden>…You’re offline…</div>
  <ul data-when="ready offline" class="s4-list" hidden>…</ul>
  <div data-when="empty" class="s4-empty" hidden>…All Caught Up…</div>
  <div data-when="error" class="s4-empty" hidden>…Couldn’t Load… <button class="s4-button" data-variant="tonal" data-retry>Try Again</button></div>
</div>
```

The parts that do not show first are written `hidden`, so nothing flashes and nothing moves before the script runs (decision 0144).

| Attribute | On | What |
|---|---|---|
| `data-state` | `.s4-states` | `loading`, `ready`, `empty`, `error`, `offline` (or any name of your own) |
| `data-when="a b"` | a direct child | the state or states this part belongs to |
| `data-rows="4"` | the loading part, left empty | draws that many skeleton rows |
| `data-retry` | a button | fires `s4-retry` on the container |
| `data-offline="auto"` | `.s4-states` | shows the offline parts while the device is offline |

Script: `S4.states.set(el, 'ready')`, `S4.states.get(el)`, and `S4.states.load(el, promise)`: loading while the
promise runs, then `ready`, `empty` when it resolves to `[]` or `{ empty: true }`, `error` when it rejects.
Event: `s4-state { state, previous }`.

**Drawing what loaded:** pass the promise that ends with the data (`fetch(url).then((r) => r.json())`, not the bare
response), so the part that shows matches it (an empty array shows the empty part). Draw either inside that promise
(`S4.states.load(list, getRows().then((rows) => { draw(rows); return rows; }))`) or in a `.then()` on what `load` returns:
`load` switches parts the moment your promise settles, and a `.then()` chained on it runs in the same task, before the
ready part's first frame, so the part never fades in empty (decision 0133). The promise `load` returns resolves with the
same value and **passes a failure on**: after the error part shows, it rejects with the same error, so a `.catch` of
yours still gets it; a failure you never catch is not an unhandled rejection, because the error part already answers it
(0133). A `.then()` chained on it without a `.catch` is your own chain, and its failure is reported as usual.

**Read out:** the container is a polite live region (`aria-live="polite"`, set by the script unless the page wrote its
own `aria-live`), so a part that arrives is announced. Content that changes on its own or is re-drawn often (a running
job's figures, a clock, a thread or a list whose counts change) would be read out every time: write `aria-live="off"` on
that `.s4-states` (the script keeps it) and say what matters with `S4.util.say('1 new message from Ana')`. Add a new
item (a message, a row) by appending it to the list, not by re-drawing the whole list with `innerHTML`, so the reader's
place and focus stay where they were.

**When to use what**
- **Loading:** skeleton rows shaped like the content (never a spinner on an empty page). Under about 300ms show nothing.
- **Empty:** say what will appear here and offer the action that fills it.
- **Error:** say what failed in plain words and offer Try Again. Never a dialog for an error you can retry.
- **Offline:** keep showing what was loaded, with a banner that says changes are kept and sent later.

**Do** keep the container the same size across states where you can, so the page does not jump.
**Don't** blank the content while refreshing something already shown: keep it and show a small progress bar.

**Accessibility:** `aria-busy` while loading; the container is a polite live region, so the new state is announced.
**Motion:** State (the arriving part fades in). **Tokens:** skeleton, empty state and banner tokens; `--s4-space-*`.

<!-- sheet
<div class="s4-states" data-state="loading">
  <div data-when="loading" data-rows="4"></div>
  <ul data-when="ready" class="s4-list" hidden></ul>
  <div data-when="empty" class="s4-empty" hidden>…</div>
  <div data-when="error" class="s4-empty" hidden>… <button class="s4-button" data-variant="tonal" type="button" data-retry>Try Again</button></div>
</div>
~ `data-offline="auto"` with a part for `offline`
> S4.states.set S4.states.load s4-retry
-->
