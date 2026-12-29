<!-- GENERATED copy of docs/foundations/frameworks.md (scripts/build.mjs). Edit the original. -->
# Frameworks, modules and strict security

Orion in React, Vue or Svelte, in a page another server or library swaps parts of, as JavaScript modules, in TypeScript, and under a
strict Content-Security-Policy ([decision 0151](https://github.com/4RK0S4H4/Orion/blob/main/docs/decisions/0151-frameworks.md)). A plain page that links `orion.js` needs none of this.

The working example is [`examples/react/`](https://github.com/4RK0S4H4/Orion/tree/main/examples/react): a form, a table, a dialog, a chart and a theme switch in React, with no build step.

## The one rule

**The framework owns the markup and the state; Orion owns the look, the behaviour and what it draws.** Write Orion's markup in your
components, as `components.md` shows it, and nothing wires it: an element that mounts is set up in the same frame, one that leaves lets go
of everything it held (decision 0138). So:

- No `S4.init()` after a render, no `key` that forces a remount, no wrapper that keeps the framework out.
- A value goes in the framework's own way (`value`, `checked`, `aria-pressed`, `data-icon`, `data-tooltip`, a select's options) and what is
  shown follows, with no event needed.
- A value comes out as one event, `s4-change`, with `event.detail.value` (below). The input's own `input` and `change` still come, so a
  framework's controlled field works as it always does.
- Write the wrappers Orion's markup has (`.s4-table-wrap`, `.s4-tab-label`, `.s4-slider-head`, `.s4-tag-input-row`). Orion adds no parent.
- What Orion draws from data goes into an element whose children the framework never changes: a chart's figure, a tree, a month, or a table
  with `S4.table(el).setRows()`. Draw it in an effect. A table whose rows the framework writes is the framework's; never both.
- `data-s4-skip` on an element: Orion leaves it and everything in it alone. Take the attribute off, and Orion sets it up.

## Importing Orion

| Import | What |
|---|---|
| `orion/core`, then `orion/packs/data`, `orion/packs/charts`… | the lean core and the packs the app uses; a pack brings what it stands on |
| `orion/packs/scene` | what a site's cover, held picture and edges need, with the website kit; it is in no bundle, `orion` included |
| `orion` | everything |
| `orion/auto` | everything, set up as the page loads: what the plain script does |
| `orion/icons/app` | an icon set; also `site`, and the icon packs |
| `orion/words/de` | a language |
| `orion/css/core`, `orion/css/data`…, `orion/css` | the stylesheets, for a bundler that takes CSS |

```js
import { S4 } from 'orion/core';
import 'orion/packs/data';
import 'orion/icons/app';
```

**Importing touches nothing in the page.** No listener, no attribute, no error on a server. (An icon module fills `window.S4_ICONS`, the list the icons are drawn
from, and nothing else.) The first use of `S4` in a page runs the scripts, and
`S4.start()` sets the page up. Every module gives out the same `S4`, which is also `window.S4`, so a page that has the script files too
gets one Orion. `S4` used while a server renders throws and says so: use it in an effect or an event handler.

**Getting the modules.** Orion is not on a package registry. An app installs its folder or its repository (`npm install ../orion`), and
`package.json` names the modules and the types. An app that copied the script files makes the modules next to them, with one command from the skill:

```sh
node <skill>/scripts/modules.mjs <the folder with orion.core.min.js>
```

It writes `orion.core.mjs`, a module for each pack, language and icon file beside it, and the types: `orion.d.ts` and a `.d.mts` for each module, so
`import { S4 } from './orion.core.mjs'` is typed. Import them by path, and run it again after an upgrade: it writes all of them again. The color engine (`m3color.js`) and the full icon set are fetched when they are needed, from beside the module. A bundler that understands
`new URL('…', import.meta.url)` moves them along; with another one, keep the two files beside the script it writes.

**Types.** `orion.d.ts` types every public name, every event and its detail, on an element, `document` and `window`. `S4Change<'slider'>` is the event of one
component, and `(e: S4Change<'slider'>) => …` can be handed to `addEventListener`. In a handler for any control `e.detail` has the names any of them says, and no
other, so a mistyped one fails. A name that goes with 4.0 is marked deprecated.

## React

Four small helpers are all a React app needs. Copy them from [`examples/react/orion.js`](https://github.com/4RK0S4H4/Orion/blob/main/examples/react/orion.js):

```js
import { useCallback, useEffect, useRef, useState } from 'react';
import { S4 } from 'orion/core';

/* in the component at the top: Orion starts once React has the page */
export function useOrion() { useEffect(() => { S4.start(); }, []); }

/* const ref = useS4('s4-change', (detail) => setSize(detail.value)); the element may be drawn only sometimes */
export function useS4(event, handler) {
  const latest = useRef(handler), off = useRef(null);
  useEffect(() => { latest.current = handler; });
  return useCallback((el) => {
    off.current?.(); off.current = null;
    if (!el) return;
    const hear = (e) => { if (e.target === el) latest.current(e.detail, e); };
    el.addEventListener(event, hear); off.current = () => el.removeEventListener(event, hear);
  }, [event]);
}

/* const ref = useDraw((el) => S4.chart(el, data), [data]) */
export function useDraw(draw, deps) {
  const [el, ref] = useState(null);
  useEffect(() => { if (el) draw(el); }, [el, ...deps]);
  return ref;
}

/* <section {...later}>: the outermost element of what stands inside <Suspense> */
export const later = { 'data-s4-skip': '', ref: (el) => { el?.removeAttribute('data-s4-skip'); } };
```

- **Anything inside `<Suspense>`** (a lazy import, a part the server streams, a route that loads) is React's only after the rest of the page, so after Orion has
  started. Put `{...later}` on the outermost element of each such part. Without it Orion sets the part up first, React finds markup it didn't write, says that
  hydration failed and draws the part again. An element that needs a ref of its own calls `later.ref(el)` in it.
- **A dialog** may be in the page all along and be opened with `S4.dialog.open(el)`, or be drawn only while it is asked for: open it as it
  mounts, take it away on its `s4-close`. If the button that asked is gone by then (its row was removed), call `S4.util.land()`, which puts
  the focus on the page's main part instead of nowhere.
- **The theme** is Orion's state, on `<html>`: call `S4.theme({ mode })` in the handler, and don't write those attributes from React.
- Strict Mode mounts everything twice; nothing is set up twice.

Vue and Svelte listen in the template (`@s4-change="size = $event.detail.value"`, `ons4-change={…}`); the rest is the same, with `S4.start()`
in `onMounted` and `onMount`.

## A page the server wrote

A framework that takes over a server's page compares it with its own, so nothing may be written before that. A module waits for `S4.start()`,
so an app that imports Orion has nothing more to do: call it in the first effect. With the script file, hold it back:

```html
<html lang="en" data-s4-start="manual">
```

and call `S4.start()` once the framework has mounted. `S4.ready` resolves after it. Until then the page has its styles and no behaviour.

A part the framework takes over later than that (lazy, streamed, an island) carries `data-s4-skip` in the server's markup, and the framework takes the attribute
off as it mounts the part: `later` above in React, `onMounted(() => el.value.removeAttribute('data-s4-skip'))` in Vue. Orion sets it up then.

## Markup that is swapped or copied: htmx, Turbo, templates

Works with nothing to do: a part that arrives is set up, a copy of a part is a part of its own, and a page kept by the library and put back
works again without anything drawn twice. Close what is open before a library keeps the page (`turbo:before-cache`, `htmx:beforeHistorySave`):
`S4.dialog.close(el)` and `S4.menu.close(el, false)`, or the visitor comes Back to an open question.

## A strict Content-Security-Policy

Orion needs no `unsafe-inline` and no `unsafe-eval`:

```
script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:
```

- `img-src data:` is for the check marks and a few other marks that the stylesheet carries. Add `blob:` when people pick pictures (the
  upload zone's previews, a color from a picture).
- **With a nonce** (`script-src 'nonce-…'`), put it on Orion's script tags. What Orion fetches later (the color engine, the full icon set)
  carries the same one. `style-src` needs none: colors go into the page as a constructed stylesheet, sizes and places through the script.
- The small script in `<head>` that puts a picked color back before the first paint is inline, so it needs the nonce or a file of its own, and
  under such a policy it writes a stylesheet object, not a `<style>` element:

```js
(function (k) { try { var c = localStorage.getItem(k + ':color'), s = new CSSStyleSheet(); if (c) { s.replaceSync(c); document.adoptedStyleSheets = [window.S4_PAINTED = s]; } } catch (e) {} })('app-key');
```

- `style="…"` in the app's own markup is refused by such a policy. Use classes, or `el.style` in a script.
- **Trusted Types** (`require-trusted-types-for 'script'`) are not supported: Orion writes its own icons and lists as markup.

## Web components

Styles, tokens and themes reach into a shadow root only when its own `<link>` brings the stylesheet; behaviour is not set up in one. Put
Orion's markup in the page itself, or in a component without a shadow root.

## One event

Every control says `s4-change` once for each thing a person does, on its own element, and `event.detail.value` is what it holds now. It bubbles, so
a listener on something that holds other controls hears them too; ask who spoke: `if (e.target !== e.currentTarget) return;`.
A value set by a script says nothing. Names marked "until 4.0" say the same as `value` or as the newer event, and the upgrade script moves the listeners
it can be sure of and lists the others.

<!-- EVENTS: generated by scripts/build.mjs from components/signatures.json; edit it there -->
| Event | On | `event.detail` |
|---|---|---|
| `s4-change` | `.s4-app` | `{ value: string; view: string; previous: string \| null }` |
| `s4-change` | `.s4-checkbox, .s4-switch`, `.s4-button[data-toggle]`, `.s4-icon-button[data-toggle]` | `{ value: boolean }` |
| `s4-change` | `.s4-radio`, `.s4-text-field`, `.s4-color-field`, `.s4-copy` | `{ value: string }` |
| `s4-change` | .s4-text-field with a multiple select | `{ value: string[] }` |
| `s4-change` | `.s4-button-group[data-select]` | `{ value: string \| string[]; values: string[]; button: HTMLElement }` |
| `s4-change` | `.s4-chip[data-type="filter"]` | `{ value: boolean; pressed: boolean }`; `pressed` says the same as `value`, until 4.0 |
| `s4-change` | `.s4-tabs`, `.s4-doc-tabs` | `{ value: string \| null; tab: HTMLElement; index: number; panel: HTMLElement \| null }` |
| `s4-change` | `.s4-nav-bar, .s4-nav-rail` | `{ value: string \| null; item: HTMLElement; index: number }` |
| `s4-change` | `[role="listbox"]` | `{ value: string \| string[] \| null; added?: HTMLElement[]; removed?: HTMLElement[]; why?: SelectionWhy }` |
| `s4-change` | `.s4-tree` | `{ value: Array<string \| null>; items: HTMLElement[]; item: HTMLElement; added: HTMLElement[]; removed: HTMLElement[]; why: SelectionWhy }` |
| `s4-change` | `.s4-menu` | `{ value: string; checked: boolean; item: HTMLElement }` |
| `s4-change` | `.s4-slider`, `.s4-rating` | `{ value: number }` |
| `s4-change` | `.s4-search` | `{ value: string; matches: number \| null }` |
| `s4-change` | `.s4-number-field` | `{ value: number \| null }` |
| `s4-change` | `.s4-time-field` | `{ value: string; minutes: number \| null }` |
| `s4-change` | .s4-text-field with a date | `{ value: string; start?: string; end?: string }` |
| `s4-change` | `.s4-combobox` | `{ value: string; label: string; item: Option \| null }` |
| `s4-change` | `.s4-tag-input` | `{ value: string[]; values: string[] }` |
| `s4-change` | `.s4-swatches` | `{ value: string; seed: string; swatch: HTMLElement }`; `seed` says the same as `value`, until 4.0 |
| `s4-change` | `.s4-inline-edit` | `{ value: string; previous: string; undo?: boolean }` |
| `s4-change` | `.s4-upload` | `{ value: UploadFile[]; files: UploadFile[] }`; `files` says the same as `value`, until 4.0 |
| `s4-change` | `.s4-month` | `{ value: string \| null; marks: string[] }` |
| `s4-change` | `.s4-image-color` | `{ value: PictureColor[]; suggestions: PictureColor[] }` |
| `s4-change` | `.s4-code` | `{ value: boolean; wrap: boolean }`; `wrap` says the same as `value`, until 4.0 |
| `s4-change` | `.s4-chart` | `{ type: 'series'; name: string; value: boolean; shown: boolean }`; `shown` says the same as `value`, until 4.0 |
| `s4-change` | `.s4-filter` | `{ value: FilterState; state: FilterState; count: number \| null; total: number \| null; view: string \| null }` |
| `s4-change` | `.s4-table` | `TableChangeDetail` |
| `s4-select` | `.s4-menu` | `{ value: string; item: HTMLElement }` |
| `s4-select` | `[role="option"]` | `{ item: HTMLElement; value: string; selected: boolean }` |
| `s4-select` | `.s4-tree` | `{ item: HTMLElement }` |
| `s4-select` | `.s4-table tr` | `{ row: HTMLTableRowElement; data?: TableRow }` |
| `s4-toggle` | `.s4-accordion details`, `.s4-split`, `.s4-inspector` | `{ open: boolean }` |
| `s4-toggle` | `.s4-nav-rail` | `{ expanded?: boolean; group?: HTMLElement; open?: boolean }` |
| `s4-toggle` | `.s4-tree` | `{ item: HTMLElement; open: boolean }` |
| `s4-toggle` | `.s4-table` | `{ id: string; open: boolean; row: TableRow }` |
| `s4-open` | `.s4-dialog, .s4-bottom-sheet, .s4-side-sheet`, `.s4-expand` | `{ from: Element \| null }` |
| `s4-open` | `.s4-subpage` | `{ id: string \| null; from: Element \| null }`; `preventDefault()` stops it |
| `s4-open` | `.s4-menu`, `.s4-combobox`, the calendar |  |
| `s4-close` | `.s4-dialog, .s4-bottom-sheet, .s4-side-sheet`, `.s4-expand` | `{ value: string }` |
| `s4-close` | `.s4-subpage` | `{ id: string \| null }` |
| `s4-close` | `.s4-doc-tabs` | `{ tab: HTMLElement; panel: HTMLElement \| null; modified: boolean }`; `preventDefault()` stops it |
| `s4-close` | `.s4-menu`, `.s4-combobox`, the calendar, `.s4-banner` |  |
| `s4-theme` | document, or the element whose theme changed | `ThemeState` |
| `s4-context` | `.s4-menu` | `{ target: Element; x: number; y: number }` |
| `s4-window` | document | `{ action: string; maximized: boolean }` |
| `s4-command` | document | `{ command: Command \| PaletteItem; context?: CommandContext }` |
| `s4-commands` | document |  |
| `s4-reorder` | the list | `{ item: HTMLElement; from: number; to: number; fromList: HTMLElement; toList: HTMLElement; undo: boolean }` |
| `s4-resize` | `.s4-split`, `.s4-nav-rail` | `{ size: number; collapsed: boolean }` |
| `s4-rename` | `.s4-tree` | `{ item: HTMLElement; value: string; old: string }`; `preventDefault()` stops it |
| `s4-move` | `.s4-tree` | `{ items: HTMLElement[]; target: HTMLElement }`; `preventDefault()` stops it |
| `s4-copy` | what was copied, `.s4-table` | `{ text: string; ok: boolean; kind: string }` |
| `s4-copy` | `.s4-code` | `{ text: string; ok: boolean }` |
| `s4-undo` | document | `{ type: 'add' \| 'undo' \| 'redo' \| 'clear'; step?: UndoStep }` |
| `s4-arrange` | `.s4-workspace` | `{ why: string; arrangement: Arrangement }` |
| `s4-ask` | `.s4-assistant` | `{ question: string; answer: AssistantAnswer }` |
| `s4-answer` | `.s4-assistant` | `{ state: 'done' \| 'stopped' \| 'failed'; answer: AssistantAnswer }` |
| `s4-decide` | `.s4-assistant` | `{ allowed: boolean; title: string }` |
| `s4-source` | `.s4-assistant` | `{ source: AssistantSource; n: number }` |
| `s4-submit` | `.s4-form` | `{ values: Record<string, any> }`; `preventDefault()` stops it |
| `s4-save` | `.s4-form` | `{ values: Record<string, any>; done(ok?: boolean): void; wait(): void }` |
| `s4-invalid` | `.s4-form` | `{ fields: Element[] }` |
| `s4-remove` | `.s4-chip` | `{ chip: HTMLElement }`; `preventDefault()` stops it |
| `s4-remove` | `.s4-tag-input` | `{ chip: HTMLElement; value: string }`; `preventDefault()` stops it |
| `s4-remove` | `.s4-upload` | `{ id: string; file: File }`; `preventDefault()` stops it |
| `s4-upload` | `.s4-upload` | `{ id: string; file: File }` |
| `s4-retry` | `.s4-upload` | `{ id: string; file: File }` |
| `s4-retry` | `.s4-states` |  |
| `s4-reject` | `.s4-upload` | `{ file: File; reason: string }` |
| `s4-state` | `.s4-states` | `{ state: string; previous: string \| null }` |
| `s4-complete` | `.s4-code-field` | `{ value: string }` |
| `s4-month` | `.s4-month` | `{ month: string; week: string \| null }` |
| `s4-range` | `.s4-chart-range` | `ChartRange` |
| `s4-row-action` | `.s4-table` | `{ action: string; row: TableRow; id: string }` |
| `s4-lane-add` | `.s4-lane` | `{ value: string; lane: HTMLElement; list: HTMLElement }` |
| `s4-selection` | `[data-selectable]` | `{ items: HTMLElement[]; count: number }` |
| `s4-icon-set` | document | `{ set: string }` |
| `s4-anchor-out` | a menu or a tip |  |
| `s4-toggle` | `.s4-button[data-toggle], .s4-icon-button[data-toggle]` | the older name, until 4.0: `{ pressed }` is `s4-change`'s `value` |
| `s4-select` | `.s4-month` | the older name, until 4.0: `{ date }` is `s4-change`'s `value` |
<!-- /EVENTS -->
