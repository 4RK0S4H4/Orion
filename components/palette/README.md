# Command Palette

Search everything and run any action from one box. Opens with **mod+K** (⌘K or Ctrl K) anywhere, or from a button.
The desktop counterpart of the navigation bar; it works on a phone too.

The palette builds itself: there is no markup to write.

```html
<!-- a button that opens it -->
<button class="s4-icon-button" type="button" data-palette aria-label="Search and Commands"><span class="s4-icon" data-icon="search"></span></button>

<!-- any button or link becomes a command -->
<button class="s4-button" type="button" data-command="Archive Message" data-shortcut="mod+e">Archive</button>
```

```js
S4.palette.register([
  { label: 'New Message', group: 'Mail', icon: 'edit', shortcut: 'mod+n', run: function () { S4.sheet.open('compose'); } },
  { label: 'Export As CSV', group: 'Data', icon: 'export', keywords: 'download spreadsheet', run: exportCsv }
]);
```

| Where commands come from | How |
|---|---|
| The app's own | its [commands](../commands/) (`S4.commands.add`), the same list that feeds the menu bar, menus and shortcuts; `palette: false` keeps one out, disabled ones are left out. `S4.palette.register([{ label, group, icon, shortcut, keywords, run }])` adds to the same list |
| Buttons and links on the page | `data-command="Label"` (optional `data-command-group`, `data-command-keywords`); running it clicks the element; its `data-shortcut` is shown |
| The navigation | every destination appears as "Go to …" |
| The app's own things | `S4.palette.source({ id: 'orders', group: 'Orders', find: (query, signal) => list or a promise })`, below |
| Appearance | "Switch to Dark Mode" / "Light Mode" (turn off with `S4.palette.theme = false`) |

Script: `S4.palette.open()`, `S4.palette.close()`, `S4.palette.commands()`, `S4.palette.clear()`;
`S4.palette.shortcut = false` frees mod+K. `document` gets `s4-command { command }` when one runs.

**Results from the app** (decision 0146). A source finds the app's own things: orders, people, files.

```js
S4.palette.source({
  id: 'orders', group: 'Orders',
  find: (query, signal) => fetch('/orders?q=' + encodeURIComponent(query), { signal }).then((r) => r.json()),   // [{ id, label, detail, icon }]
  run: (order) => S4.page.open('order', order.id)
});
```

| Option | What | Default |
|---|---|---|
| `id`, `group` | the source's name, and the heading over its results. Both are needed | |
| `find(query, signal)` | returns `[{ id, label, detail, icon, keywords, run }]`, or a promise of it. `signal` aborts when the words change or the palette closes | |
| `run(item)` | for items without a `run` of their own | |
| `min` | letters before it is asked; 0 shows some at once (recent ones) | 1 |
| `wait` | milliseconds without typing before it is asked; 0 for a list the page already holds | 120 |
| `limit` | how many show | 8 |

Commands show at once, results under them when they come, in the order the sources were added. While an answer is on its way only what still matches stays; an answer to older
words is dropped; rows keep their element and the picked row stays picked. After half a second it says "Looking…"; a source that fails says so, with Try Again. The count is said
to a screen reader. `S4.palette.source({ id: 'orders', find: null })` takes one away.

**When to use what:** give every desktop app a palette: it is how people who know what they want skip the menus.
Put the app's ten or twenty real actions in it, named the way the buttons are. It does not replace visible
navigation or buttons; everything in it must also be reachable on screen.

**Do**
- Name commands as verbs in Title Case: "Archive Message", "Go to Settings".
- Group them (`group`) and add `keywords` for the words people actually type.
- Show the same shortcut in the palette, the menu and the tooltip.

**Don't**
- Don't put a destructive action that cannot be undone in the palette without its confirm.
- Don't open the palette by itself, and don't use mod+K for anything else.

**Accessibility:** a modal dialog with a combobox and a listbox; Arrow keys move, Enter runs, Escape closes, focus
returns to where it was. Opened with the keyboard (mod+K, decision 0067) or by the person's own click or tap on its
search button (`[data-palette]`, decision 0087), the cursor is in the box, on a phone too, so they type at once. Opened by
a script (`S4.palette.open()`) it is not (decision 0049); the first key pressed goes into the box anyway.

**Motion:** Pop. **Tokens:** the dialog's glass, list and search tokens; `--s4-space-*`.

<!-- sheet
<button class="s4-icon-button" type="button" data-palette aria-label="Search and Commands"><span class="s4-icon" data-icon="search"></span></button>
~ mod+K opens it; it lists every `S4.commands` action · one button as a command: `data-command="Archive Message"`
> S4.palette.open S4.palette.source
-->
