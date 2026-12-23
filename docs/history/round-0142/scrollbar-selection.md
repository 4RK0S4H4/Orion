# Round 142: Orion's own scrollbar and the selection color (GitHub #37, decision 0134)

Phase 3 of [`docs/plans/browser-parts.md`](../../plans/browser-parts.md): the owner's answers to the Browser Parts lab (GitHub
#36, `explore/native-chrome.html`, round 135), 2026-12-23: **Q1 A** (a thin pill where you point or scroll) and **Q2 A** (the
accent's selection tone). The record is [decision 0134](../../decisions/0134-the-scrollbar-and-the-selection.md).

## What was built

- `components/base/base.css`: the scrollbar (a registered paint `--_s4-bar`, the hover and scrolling rule, the
  `::-webkit-scrollbar` parts, Firefox's `scrollbar-color`, the `data-scrollbar="system"` exclusion, high contrast) and the
  selection (`::selection`, `::target-text`). Option A of the lab's `explore/native-chrome.css` was the starting point: the
  same paints (38% and 62%), room (10px), inset (2px, 1px on the pill), fade (State) and corner clearance (half the corner).
- `tokens/src/spacing.tokens.json`: `--s4-size-scrollbar` (10px). `components/motion/motion.css`: `--s4-motion-linger` (700ms,
  a delay, not a pattern; `check:motion` knows its owner, app.js).
- `components/app/app.js`: one passive, capture-phase scroll listener writes `data-s4-scrolling` on the scroller (on `<html>`
  for the page) while it scrolls and for the linger after, only where the pill is drawn. In app.js (the core pack), not core.js:
  the site runtime had 10 bytes of room. A website's pages scroll as a whole, where the pointer always is.
- `--s4-scrollbar-clear` on menus, the combobox list, dialogs, panels, panes, table wraps, code blocks and prose code: half the
  corner. The thin lines in table (two), code, desktop, board and combobox are gone.
- The dial: `data-scrollbar` (`orion`, `system`), `S4.theme({ scrollbar })`. To win its bytes back in the site runtime the brand
  dials carry their own values (`v`) and `DIALS` adds them in the same order (`scripts/api.mjs` reads both); site js
  30738 -> 30706 of 30720 bytes.

## What CI proved before the build (two throwaway probe branches; `probe.mjs` kept here)

| Case (Chromium, classic scrollbars) | Fades in and out | Firm on the pill | Notes |
|---|---|---|---|
| Universal rules, a registered paint that does not inherit, `--p: inherit` on the thumb | yes (248, 223 ... 128) | yes (0) | a scroller inside a hovered one stays clear |
| The same, the paint inheriting | yes | yes | |
| The dial's `:where(:not([data-sb=system], [data-sb=system] *))` before every part, the thumb's `:hover` too | yes | yes | the region keeps the system's 15px bar |
| `:hover::-webkit-scrollbar-thumb` on the scroller | never repaints | | why the registered paint is needed |
| A scroller with a transition of its own | instant | yes | written in 0134 |
| In a cascade layer, inside `@media (hover: hover) and (forced-colors: none)` | yes | yes | |

WebKit drew the 10px pill but never faded it (instant in and out). Firefox headless on Linux has overlay scrollbars (no room to
measure). A second probe: `-webkit-app-region` is supported in Chromium only; `scrollbar-gutter`, `scrollbar-color` and
`::-webkit-scrollbar` are supported in WebKit too; a touch context reports `hover: none` in Chromium and WebKit.

## What the first full CI run found, and what changed

1. **WebKit** (twelve failures in the suite): with the pill WebKit took a 10px room on every page, so every modal shifted the page
   10px when it locked the root (WebKit drops the room though `scrollbar-gutter` is supported), and at 200% text two words broke.
   Safari now keeps its own scrollbars (the gate `@supports (-webkit-app-region: drag)`): it cannot fade the pill, it would lose
   the Mac's overlay bars, and the lock shifts. **An owner question** (below).
2. **Speed**: every Orion page restyled about 1.2 to 1.5 times the elements per interaction at 390 (a phone, where the pill is
   not even drawn). A probe that ran the speed test four ways named the cause: a universal `::selection` whose colors read tokens
   (no selection rule, or one in a fixed color: as before; the scrollbar block: no change). Chromium hands highlights down, so the
   selection is written on the root and on themed regions there, universal elsewhere:

   | 390, 4x slower CPU, elements restyled | Before (main) | Universal `::selection` with tokens | No selection rule | On the root (built) |
   |---|---|---|---|---|
   | Showcase: nav destination | 989 to 2565 * | 3993 | 2565 | 2621 |
   | Showcase: button group | 1199 | 2039 | 1197 | 1202 |
   | Showcase: tabs | 1129 | 1989 | 1128 | 1122 |
   | Showcase: scroll table | 48 | 64 | 16 | 48 |

   (* one machine's run against another; each column of the probe is one machine, three runs.)
3. The checker's dial proof needed the new dial's default.
4. The page checker found selected text you could barely see on a soft page (`data-page="soft"`, the pricing template: 1.12:1)
   and read a card's or a band's color as the page; on a soft page the fill now steps 15% toward its words (proven in
   `check:accent`, 139 seeds were 1.10 to 1.13:1), and the checker's rule looks at the page and its panes only. Site pages
   scroll smoothly, so the checker scrolls a scroller to its top at once before it looks at the pill.

## The scrollbar's cost (`test:speed`, CI, 1280, 4x slower CPU, classic scrollbars, medians of three)

| | Orion's pill | `data-scrollbar="system"` |
|---|---|---|
| Showcase: wheel a list | 19 recalculations, 17.0 ms style | 18, 12.0 ms |
| Showcase: wheel a virtual table | 75, 209.7 ms, 8 layouts | 78, 196.7 ms, 8 layouts |
| Data table: wheel the table | 70, 500.0 ms, 8 long tasks (701 ms) | 66, 479.5 ms, 8 long tasks (663 ms) |
| List and detail: pointer across the list | 90, 36.1 ms | 89, 35.0 ms |
| Docs: keys down the page | 50, 114.3 ms | 50, 101.4 ms |

Held to 1.5 times the system's long task time, style time and count (plus 150 ms, 4 ms and 6; the virtual table's long tasks moved from 3 to 5 between two runs of the same code). The data table's long
tasks are its own (the same with the system's bar). Every budgeted interaction at 390 stays within its budget.

## Contrast (Mono, from the tokens; the lab measured the same in Chromium)

| | Light | Dark | Light glass over white / black | Dark glass over white / black |
|---|---|---|---|---|
| Pill, where you point | 2.41 | 3.21 | 2.39 / 2.11 | 2.27 / 3.22 |
| Pill, on it | 5.02 | 6.69 | 4.80 / 3.73 | 3.54 / 6.53 |
| Pill in high contrast (firm when shown) | 6.07 | 7.54 | glass is solid there | |
| Selected words on their fill | 12.34 | 8.19 | the same (an opaque pair) | the same |
| Selection fill from the page | 1.45 | 2.01 | 1.31 / 1.44 | 1.31 / 1.87 |

High contrast selection: words 9.00 and 11.05:1, the fill 8.55 and 10.43:1 from the page. Every seed (`check:accent`): words at
worst 6.04:1, the fill at worst 1.16:1 from the page or a pane (light amber tonal, tinted); with green (the lab) 1.29 and 1.72:1,
words 13.18 and 8.65:1.

## Checks

`skill/orion/scripts/native.mjs` (`scrollbarAudit`, `selectionAudit`) in the page checker's 1280 pass with scrollbars;
`check.mjs`'s lint; `check:motion` (a component's `scrollbar-color` or `scrollbar-width` but none); `check:accent` (the selection
pair); `test:speed` (the scrollbar's cost against `data-scrollbar="system"`). Fixtures: `bad-scrollbar-system`, `-hidden`,
`-track`, `-grow`, `-faint`, `-corner`, `bad-selection-faint`, `loud-scrollbar-thin`, `loud-selection-color`.

## Bends and questions for the owner

- **Safari keeps its own scrollbars** (issue #37 asked for Chromium, Electron and Safari). Recommendation: keep it so; Safari's
  overlay bars on a Mac and an iPhone are 0127's "native on purpose", and WebKit cannot fade the pill. The other way is the pill
  in Safari, instant, always taking 10px on a Mac, with a different modal lock.
- 0093: the step to the firm pill is instant (recorded in 0134, as the lab said).
- 0124: selected text takes the accent's selection tone (recorded in 0134 and in 0124's status).
- High contrast shows the firm paint whenever the pill shows (a session call).
- In Chromium a region with its own theme carries its own selection colors only when it is marked with `data-theme`,
  `data-accent`, `data-surfaces` or `data-contrast` (it always is, in Orion).
- The rail's items still scroll without a bar (0127): a 10px room would take a sixth of a collapsed rail.

## Not verified

Real devices: Windows 11 Electron, Chrome on a Mac with overlay scrollbars (the pill takes 10px there, as the lab said), Firefox
on Windows, iOS `::selection`.
