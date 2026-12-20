# Orion setup: files, page shape and layout

Hand-written (not generated). Moved here from SKILL.md in round 118. Open it when you copy Orion's files into an app,
pick a bundle, write a page's shell, or lay a screen out for phone and desktop at once.

## Get the files

Everything ships in this skill's `assets/` folder: `orion.css` (tokens, every component, glass, motion), `orion.js`
(runtime), `icons.js` (icon registry), `m3color.js` (seed → roles, loaded on demand), `inter-variable.woff2`.

- **App or repo:** copy the five files next to the page (or into the project's static folder) and link them as in "Page shape" below.
- **Lean app (decision 0069, prefer it for a finished app):** instead of `orion.css` and `orion.js`, link
  `orion.core.min.css` / `orion.core.min.js` and one pair per pack the page uses (`data`, `commands`, `desktop`, `direct`,
  `inputs`, `sitekit`, `copy`, `fit`, `imagecolor`, `charts`, `extras`), core first, packs after it. `node <skill>/scripts/packs.mjs page.html` lists exactly which and
  prints the tags; the page checker fails a lean page that links too few. Core is about 80 KB gzip, everything 180 KB.
  Icons: a lean page loads `icons-app.js` (25 KB, the icons the templates draw; copy `icons-solar.js` beside it, fetched
  once for any other name), never `icons.js` (every set, 60 KB) unless it switches sets with `S4.icon.use` (decision 0081).
  A text editor's toolbar names (`bold`, `italic`, `underline`, `strikethrough`, `heading`, `quote`, `code`, `code-block`, `link`,
  `unlink`, `list-bulleted`, `list-numbered`, `checklist`, `indent`, `outdent`, `align-start|center|end|justify`, `text-color`,
  `highlight`, `clear-formatting`, `image`, `table`, `horizontal-rule`, `undo`, `redo`, `comment`, `mention`, `emoji`, `attach`) load
  from `icons-solar.js` the first time a page draws one; the directional ones mirror in right-to-left by themselves (decision 0094).
  Font: a lean page preloads `inter-app.woff2` (Inter's Latin and Latin Extended subset, 109 KB against 161 KB, tabular and lining
  figures and small caps kept); an app that needs a character it lacks follows `typography.md` ("Inter for apps") and loads `inter-variable.woff2`.
  Most templates already use it (see their header comment). Prototypes and one-file pages keep the full bundle: `orion.css`/`orion.js`
  are its readable source; a page people load links `orion.min.css`/`orion.min.js`, the same code without comments (about 196 KB gzip against 344).
- **An app that brings its own elements** (a framework app moving to Orion in steps, GitHub #6, #12): `orion.tokens.min.css`
  (tokens, modes, dials and base only, about 16 KB gzip) and `orion.input.min.js` (the keyboard-or-pointer attributes
  focus rings read, for a page without orion.js); core replaces the tokens file once components arrive (see "An app on its own framework" below).
- **One self-contained HTML file** (only when asked for a single file): build the page with the normal links, then run
  `node <skill>/scripts/inline.mjs page.html` to inline the CSS, JS, icons and font. Run it again after edits.
- **A fixed brand color** (decision 0063): write its brand file once, `node <skill>/scripts/brand.mjs --seed '#4c7a2a'
  [--variant fidelity] [--surfaces tinted] --out brand.css`, and link it right after `orion.css` (it needs the same
  `S4.theme` seed). The page then paints its brand on the first frame and loads no `m3color.js`. Regenerate it when the
  brand changes or Orion is updated. Templates with a brand carry theirs in `templates/brand/`.
- **Never edit `orion.css` for one app.** Everything sits in `@layer s4.*`, so the app's own unlayered CSS wins; override
  with tokens and documented attributes instead. The source of truth is the repo (github.com/4RK0S4H4/Orion).

## Start from a template: what goes with it

The template table is in SKILL.md (step 1).

**Every new app records its Orion version:** keep the template's `<meta name="orion" content="…">` in every page, and
once the files are in place run `node <skill>/scripts/upgrade.mjs <app-dir> --init`, which writes `orion.json` at the app's
root (version, how Orion is loaded, packs, brand and dials, and an `overrides` list for workarounds with their issue).
Commit it; it is what "update to latest Orion" reads later.

Mixed apps combine them: a dashboard app whose Clients view is the list-detail screen, with the settings screen as its
last destination. Keep one shell (`.s4-app`) per page. The shell writes its own skip link (first Tab stop, Enter focuses main) and a desktop app moves between regions with F6 (decision 0084): never write either by hand.

## An app on its own framework

**An app on its own framework (React, Vue, Svelte; no orion.js) migrates in steps:** first `orion.tokens.min.css` (tokens, modes, dials, base: about 16 KB gzip), its brand file and `orion.input.min.js` (fields ring after keyboard use only), mapping the app's own aliases to Orion's roles; then `orion.core.min.css` plus packs as it adopts components (core includes the tokens file). The base layer leaves the app's own markup alone (inline `<svg>`, word wrapping outside `s4-` elements, tabular figures only on `.s4-num` and number fields). The page checker lints only the app's CSS, a single-file build too, and takes `--chromium=<path>` for any installed Chromium.

## Page shape

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Orion Showcase</title>
<script>/* theme before first paint: no flash of the wrong mode */
(function (k) { try { var t = JSON.parse(localStorage.getItem(k) || 'null'); if (t && t.mode && t.mode !== 'system') document.documentElement.dataset.theme = t.mode; } catch (e) {} })('app-theme');
</script>
<link rel="preload" href="inter-variable.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="orion.css">
<style>/* the app's own layout, tokens only */</style>
</head>
<body>
<div class="s4-app">
  <nav class="s4-nav-rail" aria-label="Main">                                          <!-- shown from 840 -->
    <div class="s4-nav-rail-header">…menu button, then the main action (.s4-fab) here…</div>
    <div class="s4-nav-rail-items">…same items as the nav bar…</div>
  </nav>
  <div class="s4-app-body">
    <header class="s4-top-app-bar">
      <div class="s4-app-bar-title-group"><h1 class="s4-app-bar-title">Bills</h1></div>
      <div class="s4-app-bar-actions"><button class="s4-icon-button" aria-label="Search" type="button"><span class="s4-icon" data-icon="search"></span></button></div>
    </header>
    <main class="s4-content">
      <section class="s4-view" data-view="bills" data-title="Bills">…</section>
      <section class="s4-view" data-view="budget" data-title="Budget" hidden>…</section>
    </main>
  </div>
  <nav class="s4-nav-bar" aria-label="Main">                                          <!-- shown under 840 -->
    <a class="s4-nav-item" href="#bills" data-view="bills" aria-current="page"><span class="s4-nav-indicator"><span class="s4-icon" data-icon="bills"></span></span><span class="s4-nav-label">Bills</span></a>
    <a class="s4-nav-item" href="#budget" data-view="budget"><span class="s4-nav-indicator"><span class="s4-icon" data-icon="wallet"></span></span><span class="s4-nav-label">Budget</span></a>
  </nav>
</div>
<script src="icons.js"></script>
<script src="orion.js"></script>
<script>S4.theme.restore('app-theme', { mode: 'system' });   /* then the app's own script */</script>
</body>
</html>
```

## The shell

- The window scrolls; the top app bar, rail and nav bar are sticky. The top app bar turns to glass by itself when content
  scrolls under it. Don't add your own fixed bars or an inner full-height scroller.
- Window classes are container queries on `.s4-app`: compact < 600 (nav bar), medium 600–839 (nav bar), expanded ≥ 840
  (rail). A one-screen tool drops both navs and keeps the top app bar.
- Markup works without app code: `orion.js` wires every component on load and anything added later.
- **Page width:** `data-width="reading"` (720) on `.s4-content` or a view for text, forms, settings and sign-in;
  `data-width="wide"` (1600) for tables, boards and editors; the default (1200) for dashboards.
- **Two panes:** `.s4-split` (list-detail, the default) or `.s4-split[data-layout="supporting"]`: one pane at a time on
  phones, side by side from 840. Don't hand-build split grids.
- **The rail is side navigation:** rows with the label beside the icon; it shows labels by itself from 1200 and is one icon wide below that. Add a `[data-rail-toggle]` menu button (icon `menu`, a hamburger) when there are more than four destinations. Its `.s4-fab` is the app's main action as a solid button; while the open view shows a filled button of its own it steps down to elevated by itself (0070).
- **Desktop apps and desktop-first tools:** `data-window data-density="auto"` on `.s4-app` (the window never scrolls as a page, controls are pointer-sized with a mouse), a `.s4-titlebar`, `data-shortcut="mod+n"` on primary actions with `<kbd class="s4-kbd"></kbd>` in their menu items, and `data-context-menu="id"` on rows. Never restyle components to make them smaller: density does it.
- Read `patterns.md` for screen patterns (dashboard, list and detail, settings, forms, empty states, theming).

## An app people install (round 125)

A phone app added to the home screen (or a web app installed on a desktop) is the same page with three small files of its
own. Start from the template for what the app does (a tracker is `dashboard.html` or a list), not from `desktop-app.html`,
which is for apps that live in a desktop window all day.

- **`manifest.webmanifest`**, linked with `<link rel="manifest">`: `name`, `short_name`, `start_url` (the first view's
  address, `./#today`), `scope: "./"`, `display: "standalone"`, an icon (an SVG with `"sizes": "any"` is enough to start),
  and `background_color` / `theme_color` as the surface of the app's light theme (`#ffffff` on pure gray, or the brand
  file's surface). These are the only hex values the app writes, because the system reads them before any CSS.
- **The status bar color:** write one `<meta name="theme-color" content="#ffffff">` with no `media` (the light surface):
  Orion keeps that one in step with the surface role after every theme change, dark mode and a picked accent included.
  Don't add one per scheme with `media` in an app: the first that matches wins, so a person who picks Dark on a light
  phone would keep a white status bar.
- **Safe areas:** keep `viewport-fit=cover` in the viewport meta; the shell keeps the bars, FAB and panels clear of the
  notch and the home indicator. Add nothing of your own for it.
- **The keyboard:** the app shell adds `interactive-widget=resizes-content` to the viewport in Chromium, so on Android the
  keyboard makes the window shorter and a bottom panel or the nav bar stays above it instead of under it (iPhone does the
  same by itself). Don't write it in the meta: Safari reports the unknown key as an error (decision 0127).
- **On an iPhone's Home Screen:** add `<meta name="mobile-web-app-capable" content="yes">`, `<meta name="apple-mobile-web-app-capable" content="yes">`
  and `<meta name="apple-mobile-web-app-status-bar-style" content="default">`: it opens with no browser bar and the status
  bar keeps its own band, so nothing hides under the clock (`black-translucent` draws white status words over a light
  page). `examples/installed-web-app` has all three (decision 0127).
- **Offline:** a service worker is the app's own file (cache the page, the app's files and the Orion files it links, then
  the network). It is optional; data in `localStorage` already works offline. Never cache across Orion updates without
  a version in the cache name.
- On a desktop the same manifest installs it as a window; an app used there all day takes `data-window` and the desktop
  anatomy (`desktop-app.html`). `display_override: ["window-controls-overlay"]` lets it draw into the title bar.

## Phone and desktop from one page (decision 0109)

The shell follows the window; every piece follows its
**box** (panes, split panes, cards, panels, forms, tables: narrow < 400, medium 400–599, wide ≥ 600). So write one markup
and let the box decide: **a phone has all the information; a wide box adds, never removes.** Use the canonical layouts
(`.s4-split`, `.s4-grid`, `.s4-stat-row`, `.s4-form-row`, tables with `th[data-priority]`) for more columns on wide
screens; `data-wide-only` (fit pack) for extras only a wide box shows (never a control, heading or status: the checker
fails it); `.s4-card[data-adapt]` puts a card's picture beside its words from 400; `.s4-dl[data-adapt]` takes two
columns from 600. The app's own pieces use an unnamed `@container (width >= 600px)`, never a window media query; a rule
for the whole app names `@container s4-app`. Check at 390 and 1280 (and a piece in a narrow side pane).
