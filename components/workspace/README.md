# Workspace

Several panes in one window, in rows and columns, for work that keeps all of them in view: a control room, a dispatch or trading desk,
an editor, monitoring. The person splits, moves, resizes and closes them and saves arrangements by name. What no longer fits becomes a tab
of its neighbour, never a sliver, and comes back when there is room. A pack of its own (`orion.workspace.min.css` and `.js`, after the
`commands` and `desktop` packs). The template is [`workspace.html`](../../templates/workspace.html).

```html
<main class="s4-content" data-width="full">
  <div class="s4-workspace" id="desk" data-workspace-key="desk"
       data-arrange='{ "column": [{ "row": ["plan", "frame", { "column": ["sky", "notes"], "size": 320 }] }, "console"] }'>
    <section class="s4-workspace-pane" data-pane="plan" aria-label="Plan" data-priority="2" data-min="240 200" data-size="300">…</section>
    <section class="s4-workspace-pane" data-pane="frame" aria-label="Last Frame" data-priority="1" data-min="360 280" data-closable="false">…</section>
    <section class="s4-workspace-pane" data-pane="sky" aria-label="Sky" data-priority="4" data-min="220 160">…</section>
    <section class="s4-workspace-pane" data-pane="notes" aria-label="Notes" data-priority="3" data-min="240 160">…</section>
    <section class="s4-workspace-pane" data-pane="console" aria-label="Console" data-priority="5" data-min="280 96" data-place="bottom" data-size="176">…</section>
  </div>
</main>
```
```js
S4.commands.menu('app', [{ label: 'File', items: […] }, { label: 'Panes', items: S4.workspace.menu }]);
```

**When to use:** three or more things people look at together and arrange to their own taste, in a window they have open all day.
**When not to:** a list and its detail, or a main thing and one beside it: that is a [split](../layout/). Fixed views of one thing are
[tabs](../tabs/); things opened and closed in one place are [document tabs](../doc-tabs/). A dashboard of cards is a page that scrolls.

| On `.s4-workspace` | What |
|---|---|
| `data-arrange` | how it starts: `{ "row": […] }` and `{ "column": […] }`, one in the other, of pane names or `{ "tabs": ["sky", "notes"] }`; `"size"` (px) or `"share"` on any of them. Without it the panes stand in a row |
| `data-workspace-key` | the browser keeps what the person arranged and saved, under this name |

| On `.s4-workspace-pane` (its direct children) | What |
|---|---|
| `data-pane` | its name in arrangements and commands. Needed |
| `aria-label` | its title: on its tab, in the menus and the palette. Needed |
| `data-min="width height"` | the smallest size it is still useful at (280 160). It grows with the text size |
| `data-priority="1"` to `"5"` | how early it gives way (3): 5 first, 1 last. The most important should be 1 |
| `data-size` | what it takes along its row or column, in px; without it, a share of what is left |
| `data-place="bottom"` | a log or a console: under everything, at the full width, and what the Bottom Pane command shows and hides |
| `data-closable="false"` | it cannot be closed |
| `data-can-split` | Split makes a second one of it, from `options.split` |
| `data-tab-icon` | an icon on its tab |

A pane is a sheet in the window's frame (0143) and scrolls by itself; `--s4-workspace-pad` is its padding (16). A row that is open in another
pane takes `data-split-open`, as in a split: it is inverted from 840.

**What it does by itself**

- **Folding.** While the panes do not fit, the one that gives way first becomes a tab in its neighbour. The pane someone works in is the one on top.
  What was arranged does not change, so with the room back everything stands where it was. Under 600 wide it is one pane and its tabs.
- **Nothing a pane holds is lost** when it moves, folds, closes or comes back: its scroll, its selection, half-typed text. It is never rebuilt, and
  closing puts it out of sight, not off the page (`w.remove()` does that).
- **The current pane** is the one last used; its tab is inverted while the keyboard is in it. F6 walks the panes in reading order and never lands in a field.

**Commands** (`S4.commands`, group Panes), for the current pane. `S4.workspace.menu` is their list for one of the menu bar's menus and stays up to date;
each pane has the same actions at the end of its tabs and on a right-click. Moving panes is not a step in `S4.undo`: Reset and the arrangements take it back.

| Command | Keys | |
|---|---|---|
| `pane.split-right`, `pane.split-down` | mod+\\, mod+Shift+\\ | out of its tabs, or a second one (`data-can-split`) |
| `pane.next`, `pane.previous` | F6, Shift+F6 | the next pane; F6 also goes to the menu bar, the rail and the status bar |
| `pane.move-left`, `-right`, `-up`, `-down` | | out of its tabs, then past its neighbour, then along the whole side |
| `pane.join` | | a tab of the next pane |
| `pane.bigger`, `pane.smaller` | | by 64 |
| `pane.only` | | alone, and back |
| `pane.bottom` | mod+J | the bottom pane, shown and hidden |
| `pane.close`, `pane.reopen` | mod+W | |
| `pane.show.<name>` | | in the palette goes to it; in a menu shows or closes it |
| `arrange.save`, `arrange.rename`, `arrange.forget`, `arrange.reset`, `arrange.load.<name>` | | Save asks for a name in place |

**Pointer:** drag a tab onto a pane's edge to stand beside it, its middle or its tabs to be a tab of it, the workspace's own edge to run along all of it;
the filled part shows where. Escape puts it back. A finger holds first. Drag a divider, or focus it: arrows 16, Shift 64, Home, End, Enter shares evenly.

```js
const w = S4.workspace(el, {
  arrangements: { 'Night Shift': { row: ['plan', 'frame'], closed: ['sky'] } },   // the app's own, beside the person's
  split: (name) => newPaneElement                                                // for a pane with data-can-split
});
```

| `S4.workspace(el)` | What |
|---|---|
| `arrangement()`, `arrange(data)`, `reset()` | as plain data, for a server or a file |
| `save(name)`, `load(name)`, `rename(from, to)`, `forget(name)`, `names()` | by name |
| `open(name, { beside, side })`, `show(name)`, `close(name)` | `show` also puts the focus there |
| `move(name, side, beside)`, `resize(name, px)`, `only(name)`, `bottom(on)` | `side`: `left`, `right`, `up`, `down`, `in` (a tab of it) |
| `add(element, { beside, side })`, `remove(name)` | panes that come and go |
| `panes()`, `current()` | `[{ id, title, element, open, shown }]`; the current pane's name |

**Event:** `s4-arrange` `{ why, arrangement }` on the workspace after each change. Save `arrangement` where you like and give it back to `arrange()`: names
that are gone or there twice are left out, a pane it never heard of goes to its own place, and data that is no arrangement at all gives the panes in a row.

**Do**
- Give every pane a `data-min` it is really useful at, and the main one `data-priority="1"` and `data-closable="false"`.
- Put `S4.workspace.menu` in the menu bar, and a few named arrangements for the jobs people do.

**Don't**
- Don't put a split, a second workspace or another set of document tabs in a pane.
- Don't use it as navigation between views: the panes are parts of one job. An app with other views keeps its rail.

**On a phone** there is one pane at a time and its tabs, 48 high, with the menu beside them listing which panes are open. Such an app needs no nav bar.

**Accessibility:** each group is a tab list and its pane a tab panel named by the tab; panes stand in the page in reading order, also after a move; dividers are
separators with a name and a value; closing, opening and moving are announced; every drag has a command. With forced colors panes have an edge. On paper they
follow each other. In a very short window (400% zoom) the page scrolls.

**Tokens:** `--md-sys-color-surface-container` (the frame), the sheet's own surfaces (0143), `--md-sys-color-inverse-surface` (the current tab), `--s4-space-*`,
`--s4-size-doc-tab`, `--s4-size-touch-target`.

<!-- sheet
<main class="s4-content" data-width="full"><div class="s4-workspace" id="desk" data-arrange='{ "row": ["plan", "log"] }'>
  <section class="s4-workspace-pane" data-pane="plan" aria-label="Plan" data-priority="1">…</section>
  <section class="s4-workspace-pane" data-pane="log" aria-label="Log" data-size="320">…</section>
</div></main>
~ `data-workspace-key` · on a pane: `data-min="240 160"`, `data-place="bottom"`, `data-closable="false"`, `data-can-split`, `data-tab-icon`
> S4.workspace
-->
