# App Shell

The page frame: navigation, top app bar and content, adapting to the window size class (canonical layouts).

```html
<div class="s4-app">
  <nav class="s4-nav-rail" aria-label="Main">…</nav>
  <div class="s4-app-body">
    <header class="s4-top-app-bar">…</header>
    <main class="s4-content">
      <section class="s4-view" data-view="home" data-title="Home">…</section>
      <section class="s4-view" data-view="bills" data-title="Bills" hidden>…</section>
    </main>
  </div>
  <nav class="s4-nav-bar" aria-label="Main">…</nav>
</div>
```

| Part / attribute | Purpose |
|---|---|
| `.s4-app` | Size container named `s4-app`; a grid of rail + body, nav bar underneath. At least the full viewport height. |
| `.s4-nav-rail` | Optional. Shown from 840 (expanded), sticky at the left, full height. |
| `.s4-app-body` | Column holding the top app bar and the content. |
| `.s4-content` | Margins 16 (< 600) / 24 (≥ 600), width capped at `--s4-layout-content-max`, safe-area insets. |
| `.s4-nav-bar` | Optional. Shown under 840, sticky at the bottom. |
| `.s4-view[data-view][data-title]` | Optional sibling destinations. A nav item with the same `data-view` switches to it (shared axis) and sets the top app bar title to `data-title`. |
| `data-current` on `.s4-app` | The `data-view` that shows, set by `app.js` at the start and at every change; it stays while a page is open over the view (`data-sub`). For the app's own rules by view: `.s4-app[data-current="bills"] .thing`, or `.s4-app[data-current="bills"]:not([data-sub]) .thing` when it must not hold while a page is open. Never `.s4-app:has(.s4-view[data-view="bills"]:not([hidden])) .thing`: it slows every click in the app (decision 0138). Write it in the markup too if a rule must hold before the script runs. |
| `--s4-content-max` | Set on `.s4-app` to change the content cap (e.g. `none` for a full-width table). |
| `--s4-app-inset-bottom` | Read-only: how much of the bottom is covered (nav bar + home indicator). Use it to float a FAB or toolbar above the bar. |
| a line of text in a view (`p`, `h1`-`h6`, a direct child of `.s4-view` or `.s4-content`) | The next block under it starts 16 below (`--s4-space-4`), so text never touches a pane, card or list under it (decision 0106). Not in a `.s4-stack` (its own gap) and never over a margin the app writes. |
| `.s4-page-header`, `.s4-section`, `.s4-section-title` | Page helpers: a title + actions row, a section with vertical rhythm, a section heading (18, bold, `on-surface`: over the rows and cards under it, decision 0143). |

| Window | Width | Navigation | Margins |
|---|---|---|---|
| Compact | < 600 | Nav bar at the bottom | 16 |
| Medium | 600–839 | Nav bar, items horizontal | 24 |
| Expanded+ | ≥ 840 | Nav rail at the left | 24 |

**Scrolling:** the window scrolls, not an inner box. On phones this keeps the browser's collapsing toolbars, pull to
refresh and scroll-to-top on status bar tap. The top app bar is sticky at the top, the rail sticky at the side, the nav
bar sticky at the bottom. Sticky keeps the nav bar in the page flow, so it never covers the last content and nothing
needs bottom padding. Size classes are container queries on `.s4-app`, so the shell also works inside a frame.

**Behaviour (`app.js`):** the nav bar and rail of one app stay in sync (same index). With views, a destination change
runs Switch: the new view takes the old one's place at once and slides in from the side you're heading (decision 0145; on a
touch screen the pressed item is drawn first and the view comes in the frame after). It scrolls to the top and fires
`s4-change { value, view, previous }` (`value` and `view` are the same id) on `.s4-app` just before the view shows, so what your handler fills in is drawn with it. Every other component's `s4-change` (a button group, a list, a tag input)
bubbles up to the same `.s4-app`, so a listener there reads only events that carry a view:
`app.addEventListener('s4-change', (e) => { if (e.target === app && e.detail.view) show(e.detail.view); })`. `S4.app.go(app, 'bills')` switches from code and moves focus to the new view (a region named by its `data-title`, never a field); the last call wins (decision 0141), also with `S4.pages.open` right after it, so a shortcut such as mod+comma lands you there. It returns a promise: `true` once the view can be used, `false` when it will not come (a later call took over, a handler refused, no such view): `if (await S4.app.go(app, 'bills')) flash(row)` (decision 0145). A switch from the navigation keeps focus on the navigation item (decision 0065).

**Do**
- Use the same destinations, in the same order, in the nav bar and the rail.
- Put a FAB or floating toolbar at `bottom: calc(var(--s4-app-inset-bottom) + var(--s4-space-4))`.
- Use window scroll; if you need an inner scroller (a split pane), give that pane its own top app bar.

**Don't**
- Don't use `position: fixed` bars inside `.s4-app`; the shell already places them.
- Don't wrap `.s4-app` in another full-height scroll container: the bars are sticky to the window.

**Accessibility:** `main`, `nav` and `header` landmarks; give each `nav` an `aria-label`. Views that aren't shown are
`hidden`, so they leave the accessibility tree. Content and bars respect the notch and home indicator (`viewport-fit=cover`).

**Tokens:** `--s4-layout-margin-compact`, `--s4-layout-margin`, `--s4-layout-content-max`, `--s4-size-nav-bar`,
`--s4-z-navigation`, `--s4-motion-pattern-shared-axis-distance`, `--md-sys-motion-spring-spatial`, `--md-sys-motion-spring-effects`.

## A heading with an action (decision 0107)

`.s4-section-head`: the heading first, then one quiet text button at its end.

```html
<div class="s4-section-head"><h2 class="s4-section-title" id="n-h">Recent Notes</h2><button class="s4-button" data-variant="text" data-color="neutral" type="button">See All</button></div>
```

The button is neutral so the screen's one accent stays free (decisions 0070, 0085); it stays inside the box (so its focus ring is never cut),
and on a narrow box it moves under the heading. One action a heading; more go in a menu. The page checker fails a head
that does not start with a heading and warns on a second or loud action.

<!-- sheet
<div class="s4-app">
  <nav class="s4-nav-rail" aria-label="Main">…</nav>
  <div class="s4-app-body">
    <header class="s4-top-app-bar"><div class="s4-app-bar-title-group"><h1 class="s4-app-bar-title">Bills</h1></div></header>
    <main class="s4-content"><section class="s4-view" data-view="bills" data-title="Bills">…</section></main>
  </div>
  <nav class="s4-nav-bar" aria-label="Main">…</nav>
</div>
~ rail and bar are both optional, and a tool with one screen has neither · in a view: `.s4-page-header`, `.s4-section`, `.s4-section-title` · `.s4-app` says `data-current` by itself
> S4.app.go s4-change
-->
