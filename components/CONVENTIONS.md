# Component conventions

Every Orion component follows these rules, so components look and behave like one system. The [button](button/) is
the reference implementation: copy its structure.

## Files
Each component lives in `components/<name>/`:

| File | Contents |
|---|---|
| `<name>.css` | All rules inside `@layer s4.components { … }`. |
| `<name>.js` | Only if it needs behaviour: `S4.register('<name>', '.s4-<name>', function (el) { … })`: the init runs once for each element, whenever it comes. See "Coming and going" below. No globals besides `S4`. |
| `<name>.html` | The reference page: every variant and state, real content, using `../index.css`, `../_example/example.css`, and the scripts `../assets/icons.js`, `../core/core.js`, the component's own JS, `../button-group/button-group.js`, `../_example/example.js` (in that order). |
| `README.md` | Markup, attributes table, when to use what, Do / Don't, accessibility, tokens used (see button/README.md). It ends with `<!-- sheet … -->`: the one smallest correct markup, a line `~` with the opt-in attributes, a line `>` with the S4 calls and events by name. The build checks every name in it and writes `references/markup.md` of the skill from it (round 159). |

## Markup
- Class per part, prefixed `s4-`: `.s4-card`, `.s4-card-media`, `.s4-card-actions`.
- Options are data attributes: `data-variant`, `data-size` (`xs|s|m|l|xl`), `data-shape`, `data-color`. Defaults need no attribute.
- State is ARIA: `aria-pressed`, `aria-selected`, `aria-current`, `aria-expanded`, `aria-checked`, `aria-disabled`, `aria-invalid`. Never `.is-active` classes.
- Native elements underneath every custom control (real `<button>`, `<input type="checkbox">`, `<dialog>`, `<a>`).
- Icons: `<span class="s4-icon" data-icon="search"></span>` with names from `icons/names.json`. Icon-only controls need `aria-label`.
- Labels in Title Case; sentences (helper text, messages) in sentence case.
- Sides are named by the direction of the text (`margin-inline-start`, never `margin-left`), in every language (`npm run check:logical`).

## CSS
- **Tokens only.** Colors are `--md-sys-color-*` roles; sizes `--s4-size-*`, spacing `--s4-space-*`, corners `--s4-shape-*` / `--md-sys-shape-corner-*`, type `--md-sys-typescale-*`, elevation `--md-sys-elevation-*`, motion `--md-sys-motion-spring-*` (and `-duration`), state `--md-sys-state-*`. No hex, rgb, raw ms or cubic-bezier. Raw px only for 0, 1px hairlines and 2px/3px indicator strokes specifies; if you need another dimension, compute it from tokens with `calc()` or ask for a token.
- **"Fully round" on an element whose corners change (press, toggle, connected groups) is half its height (`calc(var(--_h) / 2)`), never `--md-sys-shape-corner-full`.** 9999px makes the browser scale all the element's corners down together and makes radius transitions look delayed then abrupt. `corner-full` is fine on shapes that never mix or morph (badges, switches, pills).
- Internals use `--_name` custom properties set on the component and overridden by variants (see button.css). Public knobs, if any, are `--s4-<component>-*`.
- **State layers come from base.css.** If your component is interactive, it must be in the shared list in `base/base.css` (`.s4-chip`, `.s4-tab`, `a.s4-list-item`, …); don't write your own hover overlay. Tint it with `--_state-color` if uses a non-content color.
- Decision 0023: nothing is outlined. Resting controls are filled (`surface-container-highest`), selected ones are inverse or tonal fills; small things (chips, status, buttons, fields, FAB, avatars of text) are pills. A focus ring is the only line allowed. A ring a component draws on a part (its box, track, handle or cells, not the focused element) also takes `animation: s4-focus-in var(--_fi)` so it fades in like every ring (decision 0110; the page checker fails one that does not).
- Selected/active states use color roles (usually `secondary-container` / `on-secondary-container`), never an outline in an accent color.
- Disabled: container `on-surface` at `--md-sys-state-disabled-container-opacity`, content at `--md-sys-state-disabled-content-opacity` via `color-mix`.
- Touch targets ≥ `--s4-size-touch-target` (48): use a `::after` hit area like the button when the visual is smaller.
- Motion: transitions use spring tokens (spatial for movement and size, effects for color and opacity). Reduced motion is handled by the tokens; don't add your own media query.
- Forced colors: anything drawn only with `box-shadow` or background must get a real `border` or `outline` in `@media (forced-colors: active)`.
- No `!important` (except `[hidden]` in base). Don't style bare elements (`h2`, `p`, `button`) outside your component's class.
- **Glass is not your job.** Chrome and overlay components (top app bar, nav bar, nav rail, toolbar, search, menus, sheets, dialogs, tooltips) get a **solid** surface role here; `glass/glass.css` adds glass on top in its own layer.
- Responsive by the box (decision 0109): a component's own layout uses an unnamed `@container` query (the nearest pane, split pane, card, panel, form or table); `@container s4-app` and viewport media queries only for the shell (nav bar or rail, one pane or two, where a dialog sits). Box sizes: narrow < 400, medium 400–599, wide ≥ 600; window classes: compact < 600, medium 600–839, expanded ≥ 840. A narrow box shows everything; a wide one may add (`data-wide-only`), never remove.

## Coming and going (decision 0138, `npm run test:lifecycle`)
A page's markup belongs to the page, or to the framework that wrote it. An init:
- **never moves, wraps, replaces or empties what the page wrote.** What it needs around something is in the markup (`.s4-table-wrap`, `.s4-tab-label`); what it adds beside it is marked with `S4.util.own(node)`, so a copy of the markup is drawn afresh.
- **puts whatever reaches outside its element in `S4.util.live(el, function (signal) { … })`**: a listener on `document`, `window` or another element, an observer of something else, a layer it opened. It ends when the element leaves and starts again when it is back. An init with two arguments, `(el, signal)`, runs that way as a whole.
- **leaves no "already set up" mark in the page**: `S4.util.once(el, key)` remembers beside it.
- **follows the value**: `S4.util.follow(input, fn)` hears `.value`, `.checked` and `form.reset()`, which send no event.
- **asks for sizes in `S4.util.measure` or `S4.util.placed(el, look)`**, so a hundred parts cost one layout.

## Behaviour (JS)
- **Ask for every word** a person sees, hears or hovers: `var W = S4.util.words(el)`, then `W('Remove {name}', { name: x })`, `W(['{n} Row', '{n} Rows'], { n: 3 })` or `W.to(node, 'aria-label', 'Close')`; a part that draws
  itself does it in `S4.util.words(el, function (W) { … })`, which runs again when the language changes. A whole sentence each time, never pieces. Dates, numbers, lists and sorting go through
  `S4.util.intl(el, …)`, never `toLocaleString()`. All of it: [words/README.md](words/README.md), "For component authors" (decision 0150, `npm run check:language`).
- Use `S4.motion.animate(el, keyframes, 'spatial')` for animations and `S4.motion.spring(name)` for timings: never hard-code durations.
- Fire bubbling `CustomEvent`s with `S4.util.emit(el, 's4-change', detail)`: `s4-change`, `s4-select`, `s4-toggle`, `s4-open`, `s4-close`.
- Keyboard: follow the WAI-ARIA Authoring Practices pattern for the component (tabs: arrows + Home/End; radio-like groups: arrows; menus: arrows, Escape).
