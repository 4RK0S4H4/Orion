# Commands

One list of what an app can do, written once, and every way of doing it drawn from that list: the
[menu bar](../menubar/), menus and right-click menus, keyboard shortcuts, the [command palette](../palette/), buttons,
and a desktop shell's native menu. A command knows its label, icon, shortcut, whether it can run now and whether it is
on, so every place shows the same words, the same shortcut and the same state.

```js
S4.commands.add([
  { id: 'file.save', label: 'Save', group: 'File', icon: 'save', shortcut: 'mod+s',
    enabled: function () { return doc.dirty; }, run: function (ctx) { save(); } },
  { id: 'view.wrap', label: 'Word Wrap', group: 'View', type: 'check', shortcut: 'alt+z',
    checked: function () { return wrap; }, run: function () { wrap = !wrap; } },
  { id: 'zoom.100', label: '100%', type: 'radio', radio: 'zoom', palette: false,
    checked: function () { return zoom === 100; }, run: function () { zoom = 100; } }
]);
S4.commands.menu('app', [                                   // the menu bar: a list of menus
  { label: 'File', items: ['file.new', 'file.open', { label: 'Open Recent', items: ['recent.1'] }, '-', 'file.save'] },
  { label: 'View', items: ['view.wrap', '-', { heading: 'Zoom' }, 'zoom.90', 'zoom.100'] }
]);
S4.commands.menu('row-menu', ['edit.copy', 'edit.rename', '-', 'edit.delete']);   // a right-click menu
```

```html
<div class="s4-menubar" aria-label="Application" data-menus="app"></div>
<li data-context-menu="row-menu">…</li>                     <!-- the menu is made for you -->
<button class="s4-button" type="button" data-cmd="file.save">Save<kbd class="s4-kbd"></kbd></button>
```

| Command field | What |
|---|---|
| `id` | A stable name (`file.save`). Made up if missing. |
| `label`, `icon`, `group`, `keywords` | Title Case label, icon name, palette group, extra words people type |
| `shortcut` | `mod+s`, `mod+shift+t`, `alt+z`, `f2`. Runs from anywhere (not while typing unless it uses mod); shown the platform's way in menus, buttons and the palette |
| `run(ctx)` | What it does. `ctx.source` is the element, `'keyboard'` or `'palette'`; `ctx.target` is what a right-click menu was opened on |
| `enabled()` | False greys it out everywhere and stops its shortcut |
| `type: 'check' \| 'radio'`, `checked()`, `radio` | A check item, or one of a radio group (`radio` names the group) |
| `palette: false` | Keep it out of the palette (radio items, recent files) |
| `paletteLabel` | A check or radio command's words in the palette, where its state does not show (a string, or a function that returns one): `Word Wrap` in the menu, `paletteLabel: () => wrap ? 'Turn Word Wrap Off' : 'Turn Word Wrap On'` in the palette |

| Menu item form | What |
|---|---|
| `'file.save'` | A command |
| `'-'` | A divider |
| `{ heading: 'Zoom' }` | A group label |
| `{ label, icon, items: [...] }` | A submenu |
| `{ id, label }` | The same command under another label in this menu |

| Script | |
|---|---|
| `S4.commands.add(list)`, `.remove(id)`, `.get(id)`, `.list()` | The list |
| `S4.commands.run(id, ctx)` | Run one (if enabled) |
| `S4.commands.enabled(id)`, `.checked(id)` | Ask its state |
| `S4.commands.menu(name, items)` / `.menu(name)` | Define or read a named menu: renders into `.s4-menubar[data-menus=name]`, else into `<div class="s4-menu" id=name>` |
| `S4.commands.refresh()` | Ask every `enabled()` and `checked()` again (after your app's state changes; menus also refresh as they open) |
| `S4.commands.native(name)` | The menu as plain data (`{ label, submenu }`, `{ id, label, accelerator, enabled, type, checked }`, `{ type: 'separator' }`) with Electron-style accelerators (`CmdOrCtrl+S`), for a shell's native menu (see the Orion repo's `examples/`, not in the skill) |
| `S4.commands.accelerator('mod+s')` | `CmdOrCtrl+S` |
| `[data-cmd="id"]` | Clicking runs it; label, disabled, `aria-pressed` (check commands) and an empty `<kbd class="s4-kbd">` follow the command |
| `[data-cmd][data-cmd-plain]` | Runs a check or radio command without showing its state. A button with `data-cmd` naming a check or radio command becomes a pressed toggle (`aria-pressed` follows `checked()`), which is right for a toolbar's Bold and wrong for a button that only goes somewhere: a panel's own Close button (it runs `view.inspector`), or a status bar button that runs a radio command such as `go.inbox`. Give those `data-cmd-plain` |
| Events on `document` | `s4-command { command, context }` after one runs; `s4-commands` when the list or a state changed |

## Undo for the whole app (decision 0146)

One history, `S4.undo`, in the core pack: the app and Orion's own parts write to it, and mod+Z, mod+Shift+Z and Ctrl+Y work.

```html
<html lang="en" data-undo>
```
```js
S4.undo.add({ label: 'Order archived', undo: () => restore(order), redo: () => archive(order) });
```

| API | What |
|---|---|
| `<html data-undo>` | Turns it on. A table with `data-cells` and the first `S4.undo.add()` do so too; a page with none of these is as it was |
| `S4.undo.add({ label, undo, redo, el })` | One step. `label` says what was done. `undo` and `redo` may return a promise. `el` is where: a step made in a dialog is taken back only while that dialog is in front |
| `S4.undo()`, `S4.undo.redo()` | Take the last step back, do it again. `S4.undo(step)` takes that one back |
| `S4.undo.can`, `S4.undo.canRedo` | The words of the step each would act on, or `''` |
| `S4.undo.clear()` | Forgets everything: another file was opened |
| Event on `document` | `s4-undo { type, step }`: `add`, `undo`, `redo` or `clear` |

These write to it by themselves: a table's edits, pastes and fills, boards, lists put in another order, inline edits, and every snackbar whose action is Undo.

- **In a menu:** `{ id: 'edit.undo', label: 'Undo', shortcut: 'mod+z', enabled: () => !!S4.undo.can, run: () => S4.undo() }`.
- **In a text field mod+Z is the field's own**, also when it is a command's shortcut. A field whose undo is the app's (an editor with its own history) says
  `data-undo="app"`, on itself or around it.
- A step whose `undo` fails stays, and a snackbar says so.

**When to use:** every app with more than a handful of actions, and every desktop app. Write the app's actions once
here, then decide where each appears. `S4.palette.register` still works and adds to this list.

**Do**
- Name commands as verbs in Title Case ("Archive Message", "Close Others"); keep one shortcut per command.
- Use the standard shortcuts of the platform's apps: mod+N new, mod+O open, mod+S save, mod+W close, mod+Z undo,
  mod+shift+Z redo, mod+F find, mod+comma settings, F2 rename.
- Make every command reachable on screen too (a button, a menu): shortcuts and the palette are for people who know.

**Don't**
- Don't put the same action in two commands with two labels.
- Don't hide a command (remove it) because it can't run now: disable it, so people learn where it lives.

**Accessibility:** commands render as real menu items (`menuitem`, `menuitemcheckbox`, `menuitemradio`) and buttons;
disabled items keep their place and say so (`aria-disabled`).

**Tokens:** none of its own; menus, the menu bar and the palette draw it.

<!-- sheet
S4.commands.add([{ id: 'file.save', label: 'Save', icon: 'save', shortcut: 'mod+s', enabled: () => dirty, run: save }]);
S4.commands.menu('row-menu', ['edit.copy', '-', 'edit.delete']);   // fills <div class="s4-menu" id="row-menu">
~ a button runs one with `data-cmd="file.save"` · `type: 'check'` with `checked` · undo for the page: `<html data-undo>`
> S4.commands.run S4.commands.refresh S4.undo.add S4.undo S4.undo.redo
-->
