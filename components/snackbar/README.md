# Snackbar

A short message after an action, often with Undo. **Emerges up out of the bottom edge** (Emerge, decision 0091: its glass grows from the bottom, its words fade in behind; it never slides in from the screen's edge), above a nav bar, docked toolbar or FAB.
Glass (decision 0042): a notification is a raised object. Text and the action are `on-surface` (the action in the
emphasized weight), which the glass guarantee keeps at AA. Leaves as one, words and glass, 8px back down (decision 0153).

```js
S4.snackbar({ text: 'Bill archived', undo: () => restore(bill), redo: () => archive(bill) });   // the Undo button, and mod+Z and mod+Shift+Z where the page has data-undo
S4.snackbar('Staples marked as paid');
S4.snackbar({ text: 'Couldn’t sync 3 bills. Check your connection.', action: 'Retry', multiline: true, closable: true });
```

| Option | Default |
|---|---|
| `text` | required; sentence case, past tense for confirmations ("Bill archived") |
| `undo`, `redo` | two functions. `undo` writes the Undo button in the page's language and takes the change back; on a page that keeps a history (`<html data-undo>`) the same step answers mod+Z, and `redo` puts it back on mod+Shift+Z (without `redo` that key has nothing to do) |
| `action`, `onAction` | one short action of another kind: Retry, Open, View. `action: 'Undo'` still works and has no redo |
| `el` | the element whose language the Undo button is written in, on a page in several |
| `closable` | adds a close icon button |
| `multiline` | text on its own line, action below |
| `duration` | 4000ms, or 6000ms with an action; `0` keeps it until dismissed |

Returns `{ element, dismiss() }`. One at a time: a new snackbar replaces the current one. It pauses while hovered or focused,
and is announced politely to screen readers.

**Do:** confirm actions that already happened, offer Undo instead of a confirm dialog. **Don't:** use it for errors that need
a decision (use a dialog) or for messages that must stay (use a banner or inline text).

<!-- sheet
S4.snackbar({ text: 'Bill archived', undo: () => restore(bill), redo: () => archive(bill) });
~ `S4.snackbar('Saved')` · another action: `action: 'Retry', onAction: fn` · `closable`, `multiline`, `duration` (0: stays)
> S4.snackbar
-->
