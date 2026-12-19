# Selection audit (round 123, issue 27)

Every selected state in Orion, side by side, before the owner picks one selection language in the lab
([`explore/review-selection.html`](../../explore/review-selection.html)). Nothing in Orion was changed for this.

**How it was measured.** `node tests/selection-audit.mjs` (Playwright, Chromium, run in CI; not part of `npm test`) opens
the lab's phone screen ([`explore/selection-frame.html`](../../explore/selection-frame.html): real Orion components in
their selected states, 390 wide) in light and dark, with a blue accent and with no accent (monochrome). For each state it
reads the colors the browser paints (each background laid over the ones behind it), then the contrast (WCAG ratio) of the
label on the fill, of the fill against what sits around it, and, for chips and rows, against an unselected neighbour. Then
it moves each selection with a tap and records what animates. The menu is glass: its colors are its tint laid over the page,
without the blur. Hover, focus and pressed states are not part of this audit. Safari and Firefox were not measured here
(the suite covers them for each component's own rules).

**Words.** "Label on fill" is how readable the selected words (or a switch's knob, a checkbox's mark) are on the fill: 4.5:1
is the reading minimum, 7:1 the rule for the navigation and tabs. "From around" is how far the fill stands from what is
next to it: 1:1 is invisible, 3:1 is easy to see. 0113 accepted 2:1 for the tab indicator.

## What we found

1. **Four looks for one idea.** Chips and button groups invert (dark fill in light mode, light in dark). Tabs get a strong
   neutral (the text color at about a third). The navigation gets a strong accent. Rows (segmented and plain lists, the tree,
   a menu's radio item, a checked table row) get a soft accent tint, the secondary container. Switches, checkboxes and radios
   are filled with the accent.
2. **Rows are the weak point.** Their fill stands only 1.1 to 2.0:1 from the rows around it (1.2 to 1.4:1 in light mode, 1.1:1
   for the menu in dark mode with an accent), the same problem 0105 and 0111 fixed for chips and button groups. Their words
   read well (8.2 to 13.3:1).
3. **With an accent, rows carry its hue** (a pale blue row in light mode, a blue-gray one in dark), so a screen shows two accent
   selections, the navigation's and the row's, where 0070 allows one.
4. **Chips and button groups are the strongest**: 10.5 to 16.5:1 from what is around them, words 11.6 to 12.1:1, the same with
   or without an accent (they are neutral).
5. **Tabs** stand 2.0 to 2.2:1 from the page, words 8.1 to 8.3:1, neutral in every scheme.
6. **The navigation** stands 8.5 to 11.7:1 from the bar; its words are 7.3 to 7.7:1 with an accent (with the accent's hue, 0114)
   and 11.2 to 14.2:1 without.
7. **Switches and checkboxes** with a blue accent: the knob or mark 6.1:1 on the fill, the fill 6.2:1 (light) and 8.0:1 (dark)
   from the pane. Without an accent they are black or white, 16 to 19:1. A checked radio's dot stands 5.2 to 16.2:1 from the pane.
8. **Motion is split three ways.** The tab indicator and the navigation pill slide to the new choice (Ink, 250ms), and the
   switch knob travels. Chips, list rows, tree rows, checked table rows, checkboxes and radios fill in place with the State fade
   (90ms). A menu's radio item changes at once: only its press layer fades.
9. **A bug: the button group's first move jumps.** Its ink slides only once it has slid before. After it was placed without
   motion (the page opening, a resize), the next tap moves the pill with no slide: `button-group.js` measures the options after
   writing the new place and before marking the ink to animate, so the browser applies the place at once (see "The button
   group's ink, step by step" below: no transition runs). `npm run test:group` does not see it because it always moves the pill
   once before it freezes a slide. Not fixed here (step 3 builds the owner's answers); the lab's phones work around it.
10. **Labels.** Only the button group and the navigation carry copies of their labels inside the moving fill, so a word changes
   exactly where the fill covers it (0112, 0114). Tabs need none: the selected word is the text color on a light fill, and it
   steps up in weight. Chips and rows change their words with the fill, in place.

## Each state today

| State | Fill | Words on it | Motion when it moves |
|---|---|---|---|
| Filter chip, input chip | `inverse-surface` | `inverse-on-surface` | fills in place (State); an input chip is selected from code, a tap does not select it |
| Connected button group | `inverse-surface` ink | copies in `inverse-on-surface`, changing under the ink | the ink slides (calm Ink and Ink), except its first move after the page opens or a resize, which jumps (finding 9) |
| Tabs | `on-surface` at 34% (light) or 25% (dark) | `on-surface`, heavier | the indicator slides (Ink); the word turns with State |
| Navigation bar and rail | `--s4-color-nav-selected` (accent tone 30 light, 80 dark; mono `primary-container`) | copies in `--s4-color-on-nav-selected` | the pill slides (Ink), words change under it |
| Segmented list, list, tree row | `secondary-container` | `on-secondary-container` | fills in place (State) |
| Menu radio item | `secondary-container` | `on-secondary-container` | changes at once |
| Checked table row | `secondary-container` | `on-secondary-container` | fills in place (State) |
| Switch (on) | `primary` track | `on-primary` knob | the knob travels (Ink), colors fade (State) |
| Checkbox (checked) | `primary` box | `on-primary` mark | fills in place (State), the mark settles (Ink) |
| Radio (checked) | `primary` dot | (none) | the dot grows in (Ink) |

## Measured

The tables below are the script's own output, copied from the CI log. Each cell: the painted fill, the words' color, then the contrasts.

### Today: colors and contrast

| State | Light, no seed | Light, blue seed | Dark, no seed | Dark, blue seed |
|---|---|---|---|---|
| Filter chip | #2e2e2e label #f2f2f2: label **12.1**, from around **13.6**, from unselected **10.5** | #2e2e2e label #f2f2f2: label **12.1**, from around **13.6**, from unselected **10.5** | #ededed label #2e2e2e: label **11.6**, from around **16.5**, from unselected **10.8** | #ededed label #2e2e2e: label **11.6**, from around **16.5**, from unselected **10.8** |
| Input chip | #2e2e2e label #f2f2f2: label **12.1**, from around **12.5**, from unselected **10.5** | #2e2e2e label #f2f2f2: label **12.1**, from around **12.5**, from unselected **10.5** | #ededed label #2e2e2e: label **11.6**, from around **15.2**, from unselected **10.8** | #ededed label #2e2e2e: label **11.6**, from around **15.2**, from unselected **10.8** |
| Connected button group | #2e2e2e label #f2f2f2: label **12.1**, from around **10.5** | #2e2e2e label #f2f2f2: label **12.1**, from around **10.5** | #ededed label #2e2e2e: label **11.6**, from around **10.8** | #ededed label #2e2e2e: label **11.6**, from around **10.8** |
| Tabs | #b0b0b0 label #171717: label **8.3**, from around **2.2** | #b0b0b0 label #171717: label **8.3**, from around **2.2** | #464646 label #ededed: label **8.1**, from around **2.0** | #464646 label #ededed: label **8.1**, from around **2.0** |
| Navigation bar | #3b3b3b label #ffffff: label **11.2**, from around **10.1** | #344571 label #dae2ff: label **7.3**, from around **8.5** | #d4d4d4 label #000000: label **14.2**, from around **11.7** | #b4c5f9 label #002b72: label **7.7**, from around **10.2** |
| Switch (on) | #000000 label #e2e2e2: label **16.2**, from around **19.3** | #0053cc label #f1f2ff: label **6.1**, from around **6.2** | #ffffff label #1b1b1b: label **17.2**, from around **17.8** | #8dacff label #002a6e: label **6.1**, from around **8.0** |
| Checkbox (checked) | #000000 label #e2e2e2: label **16.2**, from around **19.3** | #0053cc label #f1f2ff: label **6.1**, from around **6.2** | #ffffff label #1b1b1b: label **17.2**, from around **17.8** | #8dacff label #002a6e: label **6.1**, from around **8.0** |
| Radio (checked) | #000000 label n/a: label **n/a**, from around **16.2** | #0053cc label n/a: label **n/a**, from around **5.2** | #ffffff label n/a: label **n/a**, from around **12.6** | #8dacff label n/a: label **n/a**, from around **5.7** |
| Segmented list row | #d6d6d6 label #171717: label **12.3**, from around **1.4**, from unselected **1.3** | #dae2ff label #041943: label **13.3**, from around **1.3**, from unselected **1.2** | #454545 label #ededed: label **8.2**, from around **2.0**, from unselected **1.9** | #353b4d label #dae2ff: label **8.7**, from around **1.7**, from unselected **1.6** |
| List row (in a pane) | #d6d6d6 label #171717: label **12.3**, from around **1.3**, from unselected **1.3** | #dae2ff label #041943: label **13.3**, from around **1.2**, from unselected **1.2** | #454545 label #ededed: label **8.2**, from around **1.9**, from unselected **1.9** | #353b4d label #dae2ff: label **8.7**, from around **1.6**, from unselected **1.6** |
| Tree row | #d6d6d6 label #171717: label **12.3**, from around **1.3**, from unselected **1.3** | #dae2ff label #041943: label **13.3**, from around **1.2**, from unselected **1.2** | #454545 label #ededed: label **8.2**, from around **1.9**, from unselected **1.9** | #353b4d label #dae2ff: label **8.7**, from around **1.6**, from unselected **1.6** |
| Menu item (radio) | #d1d1d1 label #171717: label **11.7**, from around **1.4**, from unselected **1.4** | #d1ddee label #171717: label **13.0**, from around **1.2**, from unselected **1.2** | #2a2a2a label #ededed: label **12.3**, from around **1.2**, from unselected **1.2** | #22242a label #ededed: label **13.2**, from around **1.1**, from unselected **1.1** |
| Table row (checked) | #d6d6d6 label #171717: label **12.3**, from around **1.3**, from unselected **1.3** | #dae2ff label #041943: label **13.3**, from around **1.2**, from unselected **1.2** | #454545 label #ededed: label **8.2**, from around **1.9**, from unselected **1.9** | #353b4d label #dae2ff: label **8.7**, from around **1.6**, from unselected **1.6** |


### Today: motion (light, blue seed; one tap that moves or adds a selection)

`::before` is the press layer, not the selection. The button group reads "in place" because of finding 9: its ink is marked to animate (`data-animate`) but no transition runs. The bracket shows the moving fill 60ms after the tap.

| State | Slides? | What animates (element: property, duration) |
|---|---|---|
| Filter chip | in place | s4-chip: background-color, 90ms; s4-chip: color, 90ms; s4-chip::before: opacity, 90ms |
| Input chip | in place | s4-chip: background-color, 90ms; s4-chip: color, 90ms (a tap does not select it; selected from code) |
| Connected button group | in place | s4-button::before: opacity, 90ms [at 60ms: s4-button-group-ink data-animate=true running=0 --_left: 4px; --_top: 4px; --_width: 116.65625px; --_height: 40px;] |
| Tabs | slides | s4-tab: color, 90ms; s4-tab::before: opacity, 90ms; s4-tabs-indicator: transform, 250ms; s4-tabs-indicator: width, 250ms [at 60ms: s4-tabs-indicator data-animate=true running=2 --_x: 64.703125px; --_y: 4px; --_w: 63.609375px; --_h: 40px;] |
| Navigation bar | slides | s4-nav-pill: transform, 250ms; span: transform, 250ms; s4-nav-item::before: opacity, 90ms [at 60ms: s4-nav-pill data-animate=true running=2 --_x: 4px; --_y: 6px; --_w: 89.5px; --_h: 68px;] |
| Switch (on) | slides | s4-switch-track: background-color, 90ms; s4-switch-handle: background-color, 90ms; s4-switch-handle: translate, 250ms |
| Checkbox (checked) | in place | s4-checkbox-box: transform, 250ms; s4-checkbox-box: background-color, 90ms; s4-checkbox-box::after: opacity, 90ms; s4-checkbox-box::after: transform, 250ms |
| Radio (checked) | in place | s4-radio-ring::after: background-color, 90ms; s4-radio-ring::after: transform, 200ms; s4-radio-ring: transform, 250ms; s4-radio-ring::after: transform, 250ms |
| Segmented list row | in place | s4-list-item: background-color, 90ms; s4-list-item: color, 90ms; s4-list-item::before: transform, 250ms; s4-list-item::before: opacity, 90ms |
| List row (in a pane) | in place | s4-list-item: background-color, 90ms; s4-list-item: color, 90ms; s4-list-item::before: transform, 250ms; s4-list-item::before: opacity, 90ms |
| Tree row | in place | s4-tree-row: background-color, 90ms; s4-tree-row: color, 90ms; s4-tree-row::before: transform, 250ms; s4-tree-row::before: opacity, 90ms |
| Menu item (radio) | in place | s4-menu-item::before: opacity, 90ms |
| Table row (checked) | in place | tr: background-color, 90ms; tr: color, 90ms; td: background-color, 90ms; s4-checkbox-box: background-color, 90ms; s4-checkbox-box::after: opacity, 90ms; s4-checkbox-box::after: transform, 250ms; num: background-color, 90ms |


### The button group's ink, step by step

The first tap after the page opened, in the lab's phone and on the component's own page, by a real mouse tap and by `element.click()`. In every case the place is written (`style`), the ink is marked to animate one millisecond later, and 20ms after the tap the pill is already at its new place with nothing running.

- a real mouse tap: before: style=--_left:120.65625px;--_top:4px;--_width: transform=matrix(1, 0, 0, 1, 120.656, 4) transition=all pressed=Week; 1ms resize seen; 67ms pointerdown day; 70ms pointerup day; 70ms click day; 71ms style=--_left:4px;--_top:4px;--_width:116.6562; 72ms data-animate=; 20ms after: transform=matrix(1, 0, 0, 1, 4, 4) transition=transform 0.25s linear(0 0%, 0.019 2.5%, 0.067 5%, 0.134 7.5%, 0.213 10%, 0.298  running=0
- element.click(): before: style=--_left:120.65625px;--_top:4px;--_width: transform=matrix(1, 0, 0, 1, 120.656, 4) transition=all pressed=Week; 1ms resize seen; 39ms click day; 41ms style=--_left:4px;--_top:4px;--_width:116.6562; 41ms data-animate=; 20ms after: transform=matrix(1, 0, 0, 1, 4, 4) transition=transform 0.25s linear(0 0%, 0.019 2.5%, 0.067 5%, 0.134 7.5%, 0.213 10%, 0.298  running=0
- components/button-group/button-group.html, a real mouse tap: before: style=--_left:73.890625px;--_top:4px;--_width: transform=matrix(1, 0, 0, 1, 73.8906, 4) transition=all pressed=Month; 1ms resize seen; 53ms pointerdown week; 70ms pointerup week; 70ms click week; 72ms style=--_left:4px;--_top:4px;--_width:69.89062; 72ms data-animate=; 20ms after: transform=matrix(1, 0, 0, 1, 4, 4) transition=transform 0.25s linear(0 0%, 0.019 2.5%, 0.067 5%, 0.134 7.5%, 0.213 10%, 0.298  running=0
- components/button-group/button-group.html, element.click(): before: style=--_left:73.890625px;--_top:4px;--_width: transform=matrix(1, 0, 0, 1, 73.8906, 4) transition=all pressed=Month; 1ms resize seen; 39ms click week; 41ms style=--_left:4px;--_top:4px;--_width:69.89062; 41ms data-animate=; 20ms after: transform=matrix(1, 0, 0, 1, 4, 4) transition=transform 0.25s linear(0 0%, 0.019 2.5%, 0.067 5%, 0.134 7.5%, 0.213 10%, 0.298  running=0


## The lab's drafts

The same measurements for each draft in the lab (only the rows that differ from today). `fam` is question 1 (A recommended, B inverse for everything else, C one accent family), `rows` question 2 (A the tabs' strong neutral, B inverse, C a quiet fill and a dot), `move=B` question 3's sliding fill for rows.

### Draft fam=A

| State | Light, no seed | Light, blue seed | Dark, no seed | Dark, blue seed |
|---|---|---|---|---|
| Segmented list row | #b0b0b0 label #171717: label **8.3**, from around **2.2**, from unselected **2.0** | #b0b0b0 label #171717: label **8.3**, from around **2.2**, from unselected **2.0** | #464646 label #ededed: label **8.1**, from around **2.0**, from unselected **1.9** | #464646 label #ededed: label **8.1**, from around **2.0**, from unselected **1.9** |
| List row (in a pane) | #aaaaaa label #171717: label **7.7**, from around **2.1**, from unselected **2.1** | #aaaaaa label #171717: label **7.7**, from around **2.1**, from unselected **2.1** | #4d4d4d label #ededed: label **7.2**, from around **2.1**, from unselected **2.1** | #4d4d4d label #ededed: label **7.2**, from around **2.1**, from unselected **2.1** |
| Tree row | #aaaaaa label #171717: label **7.7**, from around **2.1**, from unselected **2.1** | #aaaaaa label #171717: label **7.7**, from around **2.1**, from unselected **2.1** | #4d4d4d label #ededed: label **7.2**, from around **2.1**, from unselected **2.1** | #4d4d4d label #ededed: label **7.2**, from around **2.1**, from unselected **2.1** |
| Menu item (radio) | #a8a8a8 label #171717: label **7.6**, from around **2.1**, from unselected **2.1** | #a8a8a8 label #171717: label **7.6**, from around **2.1**, from unselected **2.1** | #4f4f4f label #ededed: label **7.0**, from around **2.1**, from unselected **2.1** | #4f4f4f label #ededed: label **7.0**, from around **2.1**, from unselected **2.1** |
| Table row (checked) | #aaaaaa label #171717: label **7.7**, from around **2.1**, from unselected **2.1** | #aaaaaa label #171717: label **7.7**, from around **2.1**, from unselected **2.1** | #4d4d4d label #ededed: label **7.2**, from around **2.1**, from unselected **2.1** | #4d4d4d label #ededed: label **7.2**, from around **2.1**, from unselected **2.1** |


### Draft fam=B

| State | Light, no seed | Light, blue seed | Dark, no seed | Dark, blue seed |
|---|---|---|---|---|
| Tabs | #2e2e2e label #f2f2f2: label **12.1**, from around **13.6** | #2e2e2e label #f2f2f2: label **12.1**, from around **13.6** | #ededed label #2e2e2e: label **11.6**, from around **16.5** | #ededed label #2e2e2e: label **11.6**, from around **16.5** |
| Switch (on) | #2e2e2e label #f2f2f2: label **12.1**, from around **12.5** | #2e2e2e label #f2f2f2: label **12.1**, from around **12.5** | #ededed label #2e2e2e: label **11.6**, from around **15.2** | #ededed label #2e2e2e: label **11.6**, from around **15.2** |
| Checkbox (checked) | #2e2e2e label #f2f2f2: label **12.1**, from around **12.5** | #2e2e2e label #f2f2f2: label **12.1**, from around **12.5** | #ededed label #2e2e2e: label **11.6**, from around **15.2** | #ededed label #2e2e2e: label **11.6**, from around **15.2** |
| Radio (checked) | #2e2e2e label n/a: label **n/a**, from around **10.5** | #2e2e2e label n/a: label **n/a**, from around **10.5** | #ededed label n/a: label **n/a**, from around **10.8** | #ededed label n/a: label **n/a**, from around **10.8** |
| Segmented list row | #2e2e2e label #f2f2f2: label **12.1**, from around **13.6**, from unselected **12.5** | #2e2e2e label #f2f2f2: label **12.1**, from around **13.6**, from unselected **12.5** | #ededed label #2e2e2e: label **11.6**, from around **16.5**, from unselected **15.2** | #ededed label #2e2e2e: label **11.6**, from around **16.5**, from unselected **15.2** |
| List row (in a pane) | #2e2e2e label #f2f2f2: label **12.1**, from around **12.5**, from unselected **12.5** | #2e2e2e label #f2f2f2: label **12.1**, from around **12.5**, from unselected **12.5** | #ededed label #2e2e2e: label **11.6**, from around **15.2**, from unselected **15.2** | #ededed label #2e2e2e: label **11.6**, from around **15.2**, from unselected **15.2** |
| Tree row | #2e2e2e label #f2f2f2: label **12.1**, from around **12.5**, from unselected **12.5** | #2e2e2e label #f2f2f2: label **12.1**, from around **12.5**, from unselected **12.5** | #ededed label #2e2e2e: label **11.6**, from around **15.2**, from unselected **15.2** | #ededed label #2e2e2e: label **11.6**, from around **15.2**, from unselected **15.2** |
| Menu item (radio) | #2e2e2e label #f2f2f2: label **12.1**, from around **12.2**, from unselected **12.2** | #2e2e2e label #f2f2f2: label **12.1**, from around **12.2**, from unselected **12.2** | #ededed label #2e2e2e: label **11.6**, from around **14.9**, from unselected **14.9** | #ededed label #2e2e2e: label **11.6**, from around **14.9**, from unselected **14.9** |
| Table row (checked) | #2e2e2e label #f2f2f2: label **12.1**, from around **12.5**, from unselected **12.5** | #2e2e2e label #f2f2f2: label **12.1**, from around **12.5**, from unselected **12.5** | #ededed label #2e2e2e: label **11.6**, from around **15.2**, from unselected **15.2** | #ededed label #2e2e2e: label **11.6**, from around **15.2**, from unselected **15.2** |


### Draft fam=C

| State | Light, no seed | Light, blue seed | Dark, no seed | Dark, blue seed |
|---|---|---|---|---|
| Filter chip | #d6d6d6 label #171717: label **12.3**, from around **1.4**, from unselected **1.1** | #dae2ff label #041943: label **13.3**, from around **1.3**, from unselected **1.0** | #454545 label #ededed: label **8.2**, from around **2.0**, from unselected **1.3** | #353b4d label #dae2ff: label **8.7**, from around **1.7**, from unselected **1.1** |
| Input chip | #d6d6d6 label #171717: label **12.3**, from around **1.3**, from unselected **1.1** | #dae2ff label #041943: label **13.3**, from around **1.2**, from unselected **1.0** | #454545 label #ededed: label **8.2**, from around **1.9**, from unselected **1.3** | #353b4d label #dae2ff: label **8.7**, from around **1.6**, from unselected **1.1** |
| Connected button group | #d6d6d6 label #171717: label **12.3**, from around **1.1** | #dae2ff label #041943: label **13.3**, from around **1.0** | #454545 label #ededed: label **8.2**, from around **1.3** | #353b4d label #dae2ff: label **8.7**, from around **1.1** |
| Tabs | #d6d6d6 label #171717: label **12.3**, from around **1.4** | #dae2ff label #041943: label **13.3**, from around **1.3** | #454545 label #ededed: label **8.2**, from around **2.0** | #353b4d label #dae2ff: label **8.7**, from around **1.7** |


### Draft rows=A

| State | Light, no seed | Light, blue seed | Dark, no seed | Dark, blue seed |
|---|---|---|---|---|
| Segmented list row | #b0b0b0 label #171717: label **8.3**, from around **2.2**, from unselected **2.0** | #b0b0b0 label #171717: label **8.3**, from around **2.2**, from unselected **2.0** | #464646 label #ededed: label **8.1**, from around **2.0**, from unselected **1.9** | #464646 label #ededed: label **8.1**, from around **2.0**, from unselected **1.9** |
| List row (in a pane) | #aaaaaa label #171717: label **7.7**, from around **2.1**, from unselected **2.1** | #aaaaaa label #171717: label **7.7**, from around **2.1**, from unselected **2.1** | #4d4d4d label #ededed: label **7.2**, from around **2.1**, from unselected **2.1** | #4d4d4d label #ededed: label **7.2**, from around **2.1**, from unselected **2.1** |
| Tree row | #aaaaaa label #171717: label **7.7**, from around **2.1**, from unselected **2.1** | #aaaaaa label #171717: label **7.7**, from around **2.1**, from unselected **2.1** | #4d4d4d label #ededed: label **7.2**, from around **2.1**, from unselected **2.1** | #4d4d4d label #ededed: label **7.2**, from around **2.1**, from unselected **2.1** |
| Menu item (radio) | #a8a8a8 label #171717: label **7.6**, from around **2.1**, from unselected **2.1** | #a8a8a8 label #171717: label **7.6**, from around **2.1**, from unselected **2.1** | #4f4f4f label #ededed: label **7.0**, from around **2.1**, from unselected **2.1** | #4f4f4f label #ededed: label **7.0**, from around **2.1**, from unselected **2.1** |
| Table row (checked) | #aaaaaa label #171717: label **7.7**, from around **2.1**, from unselected **2.1** | #aaaaaa label #171717: label **7.7**, from around **2.1**, from unselected **2.1** | #4d4d4d label #ededed: label **7.2**, from around **2.1**, from unselected **2.1** | #4d4d4d label #ededed: label **7.2**, from around **2.1**, from unselected **2.1** |


### Draft rows=B

| State | Light, no seed | Light, blue seed | Dark, no seed | Dark, blue seed |
|---|---|---|---|---|
| Segmented list row | #2e2e2e label #f2f2f2: label **12.1**, from around **13.6**, from unselected **12.5** | #2e2e2e label #f2f2f2: label **12.1**, from around **13.6**, from unselected **12.5** | #ededed label #2e2e2e: label **11.6**, from around **16.5**, from unselected **15.2** | #ededed label #2e2e2e: label **11.6**, from around **16.5**, from unselected **15.2** |
| List row (in a pane) | #2e2e2e label #f2f2f2: label **12.1**, from around **12.5**, from unselected **12.5** | #2e2e2e label #f2f2f2: label **12.1**, from around **12.5**, from unselected **12.5** | #ededed label #2e2e2e: label **11.6**, from around **15.2**, from unselected **15.2** | #ededed label #2e2e2e: label **11.6**, from around **15.2**, from unselected **15.2** |
| Tree row | #2e2e2e label #f2f2f2: label **12.1**, from around **12.5**, from unselected **12.5** | #2e2e2e label #f2f2f2: label **12.1**, from around **12.5**, from unselected **12.5** | #ededed label #2e2e2e: label **11.6**, from around **15.2**, from unselected **15.2** | #ededed label #2e2e2e: label **11.6**, from around **15.2**, from unselected **15.2** |
| Menu item (radio) | #2e2e2e label #f2f2f2: label **12.1**, from around **12.2**, from unselected **12.2** | #2e2e2e label #f2f2f2: label **12.1**, from around **12.2**, from unselected **12.2** | #ededed label #2e2e2e: label **11.6**, from around **14.9**, from unselected **14.9** | #ededed label #2e2e2e: label **11.6**, from around **14.9**, from unselected **14.9** |
| Table row (checked) | #2e2e2e label #f2f2f2: label **12.1**, from around **12.5**, from unselected **12.5** | #2e2e2e label #f2f2f2: label **12.1**, from around **12.5**, from unselected **12.5** | #ededed label #2e2e2e: label **11.6**, from around **15.2**, from unselected **15.2** | #ededed label #2e2e2e: label **11.6**, from around **15.2**, from unselected **15.2** |


### Draft rows=C

| State | Light, no seed | Light, blue seed | Dark, no seed | Dark, blue seed |
|---|---|---|---|---|
| Segmented list row | #e2e2e2 label #171717: label **13.8**, from around **1.3**, from unselected **1.2** | #e2e2e2 label #171717: label **13.8**, from around **1.3**, from unselected **1.2** | #333333 label #ededed: label **10.8**, from around **1.5**, from unselected **1.4** | #333333 label #ededed: label **10.8**, from around **1.5**, from unselected **1.4** |
| List row (in a pane) | #e2e2e2 label #171717: label **13.8**, from around **1.2**, from unselected **1.2** | #e2e2e2 label #171717: label **13.8**, from around **1.2**, from unselected **1.2** | #333333 label #ededed: label **10.8**, from around **1.4**, from unselected **1.4** | #333333 label #ededed: label **10.8**, from around **1.4**, from unselected **1.4** |
| Tree row | #e2e2e2 label #171717: label **13.8**, from around **1.2**, from unselected **1.2** | #e2e2e2 label #171717: label **13.8**, from around **1.2**, from unselected **1.2** | #333333 label #ededed: label **10.8**, from around **1.4**, from unselected **1.4** | #333333 label #ededed: label **10.8**, from around **1.4**, from unselected **1.4** |
| Menu item (radio) | #e2e2e2 label #171717: label **13.8**, from around **1.2**, from unselected **1.2** | #e2e2e2 label #171717: label **13.8**, from around **1.2**, from unselected **1.2** | #333333 label #ededed: label **10.8**, from around **1.4**, from unselected **1.4** | #333333 label #ededed: label **10.8**, from around **1.4**, from unselected **1.4** |
| Table row (checked) | #e2e2e2 label #171717: label **13.8**, from around **1.2**, from unselected **1.2** | #e2e2e2 label #171717: label **13.8**, from around **1.2**, from unselected **1.2** | #333333 label #ededed: label **10.8**, from around **1.4**, from unselected **1.4** | #333333 label #ededed: label **10.8**, from around **1.4**, from unselected **1.4** |


### Draft move=B: motion

| State | Slides? | What animates (element: property, duration) |
|---|---|---|
| Segmented list row | slides | s4-list-item::before: transform, 250ms; s4-list-item::before: opacity, 90ms; sl-glide: transform, 250ms; sl-glide-copies: transform, 250ms [at 60ms: sl-glide data-animate=true running=2 --_x: 0px; --_y: 74px; --_w: 358px; --_h: 72px; --_r: 20px;] |
| List row (in a pane) | slides | s4-list-item::before: transform, 250ms; s4-list-item::before: opacity, 90ms; sl-glide: transform, 250ms; sl-glide-copies: transform, 250ms [at 60ms: sl-glide data-animate=true running=2 --_x: 8px; --_y: 8px; --_w: 310px; --_h: 56px; --_r: 16px;] |
| Tree row | slides | s4-tree-row::before: transform, 250ms; s4-tree-row::before: opacity, 90ms; sl-glide: transform, 250ms; sl-glide-copies: transform, 250ms [at 60ms: sl-glide data-animate=true running=2 --_x: 0px; --_y: 97px; --_w: 326px; --_h: 48px; --_r: 24px;] |
| Menu item (radio) | slides | s4-menu-item::before: opacity, 90ms; sl-glide: transform, 250ms; sl-glide-copies: transform, 250ms [at 60ms: sl-glide data-animate=true running=2 --_x: 8px; --_y: 88px; --_w: 198.796875px; --_h: 48px; --_r: 9999px;] |
