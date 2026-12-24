# Visual review of Orion 2.3.0 (main 0f17a50f)

Chromium only. All 20 templates, the Showcase's five views, the hub, the 90 component pages (light, 1280), Mono plus red
#e11d2e, pink #ce0057, yellow #ffd400, navy #0b1f4b, teal #00b8a9, lime #c6f000, ten dial settings, overlays, states, slowed
motion. Not covered: component pages in dark (only about ten of them), templates at 1600, Firefox, Safari, real devices. Template
brand faces (Didot, Futura, Gill Sans) are not installed here, so I did not judge those faces.
Pictures named below are in this folder (`*.png`; originals in `s/`).

## Verdict

**The templates and sites are good enough to win; the base is not.** With no customization Orion is tidy: well spaced, legible,
consistent, and gray. The Showcase in Mono (`b1.png`, `b2.png`) looks close to a wireframe. A design-literate person would keep
the Sprig, Hollis & Vane, Tidewater, Spool, checkout and dough-calculator templates. They would not pick the default over the
best product design they use daily. The cause is a handful of tone choices, not the structure: `k1.png` and `k2.png`
show the same Showcase with five CSS overrides, and it already looks like a finished product.

What is already right, leave it: the type (Inter, tracking, big tabular figures), glass over real content, the two-tone sliding
pill, the site kit's section rhythm, charts (one accent series, quiet grid), copy in empty and error states, black for
picks in button groups and chips, corners at each dial setting.

## Scores

| | /10 | Why |
|---|---|---|
| Base look, phone | 5.5 | The main action is washed gray next to a gray nav block; the filled cards are the heaviest thing on the page |
| Base look, desktop | 6 | Good proportions and density; stacked action and nav bars, gray rows, mixed icons |
| Websites | 8 | Distinct, confident, well paced; only the gray secondary fills are ordinary |
| Dark mode | 6 | Clean and readable, but accents all go pastel and card layers barely separate |
| Color and accents | 5 | A seed rarely looks like itself; up to three versions of it sit side by side |
| Typography | 7.5 | The best base ingredient; section headings are too weak, and a lot of text is 11 or 12px |
| Motion | 8 | Purposeful and precise; a short blank between views and in menus |
| Consistency | 6.5 | Components agree in shape and spacing; selection, icons and empty controls do not |

## The three changes that would most raise the look

1. **Make the accent the accent** (findings 1, 2). Navigation uses the seed's own primary tone, not a grayed dark one; the
   rail's action goes neutral beside it; the phone's FAB is solid.
2. **White cards on a soft page as the default, and retire the #e2e2e2 card** (3, 7), with heavier section headings.
3. **One icon voice and empty-looking empty controls** (4, 5).

## Findings, ranked

### 1. A seed does not look like itself, and one screen shows two or three versions of it (major, fault)
Experience: choose red and the phone shows a salmon FAB, a maroon-brown nav block and pink buttons, no red. Yellow gives a
yellow FAB beside an olive-brown nav. Navy in dark gives lavender. `a1.png`, `a2.png`, pixels sampled (C is OKLCH chroma):

| Seed | Phone FAB, light | Nav, light | Rail action, light | Nav, dark |
|---|---|---|---|---|
| #e11d2e C .223 | #fe8e8a | **#6f3633 C .081** | #af242a C .175 | #ffb3ae |
| #ce0057 C .218 | #fe8aa5 | **#6d3541 C .080** | #af1e4e C .180 | #ffb2bf |
| #ffd400 C .181 | #fcdd3e | **#554502 C .080** | #786200 | #dcc578 |
| #c6f000 C .216 | #d8f56c | **#404c15 C .079** | #586c00 | #bfcd88 |

Cause: `components/core/color-kit.js`, `nav()`: `sel(dark ? 80 : 30)`, where `sel` caps chroma at the calm palette (0063) at tone
30. Every seed lands near C .08, the zone of brown, maroon and olive. The FAB is `primary-container` at a 75 to 82% tint.
Fix: the nav highlight takes `primary` with `on-primary`. White on it measures 6.76 (red), 6.73 (pink), 6.49 (teal), 6.75
(blue), 5.92 (yellow), 5.90 (lime), and it stands 5.1:1 or more from the bar. That misses 0113's 7:1 label rule. Relax the rule
to 4.5:1, or darken `primary` one or two tones for the nav while keeping its chroma. For yellow and lime in light, consider the
seed itself as a fill with dark text, as the FAB does. Drop the chroma cap for navigation.
Touches 0113, 0114, 0063. **I think the 7:1 rule plus the cap is the wrong trade: it buys label contrast with the brand.**

### 2. The rail stacks two near-identical blocks; "one accent job" is broken by default (major, fault)
Experience: New Note over Home, New Script over Scripts, Accession over Records, Book a Boat over Calendar: two full-width bars,
same shape, almost the same color; neither leads. `d1.png`, `d2.png`, `a2.png`. Contrast between the two: 1.38 red, 1.39 pink,
1.44 teal, 1.58 yellow, 2.10 navy in light; in dark **1.00 for navy** (#b4c5fb and #b5c5f9), 1.31 red and pink, 1.36 yellow.
Mono is better (2.73, 2.43). The Relay and Parley templates already use a neutral action there and look clearly better.
Fix: with a seed, the rail's action is the neutral elevated fill at rest, always, not only while the view shows a filled button.
Add a check that the rail action and the nav highlight differ by 2:1, or that only one of them carries the accent.
Mock: `k2.png`, right column. Touches 0070, 0085, 0130 (its 1.5:1 rule covers Mono only).

### 3. The filled card is the heaviest thing on a page and the same gray as everything else (major, fault in the default's use)
Experience: the first thing you see on Home is two #e2e2e2 slabs with an "Open" button that nearly vanishes into them. The same
#e2e2e2 paints chips, fields and the segmented track, so nothing says "content" versus "control".
`b1.png`, `b2.png`. Five of five Showcase cards are `data-variant="filled"` (`demo/index.html`). The `page: soft` dial
turns panes and list rows white but leaves filled cards dark (`dl.png`, d-page).
Fix: `filled` stops meaning "darkest surface": on a plain page use surface-container-low; on a soft page use white. Ship
`page: soft` as the default (0055 and 0045 chose the white page; the dashboard template shows soft is better for apps; leave
sites plain). Then re-cut the Showcase. Mock: `k1.png`, `k2.png`.

### 4. Empty checkboxes and radios look filled (major, fault)
Experience: an unchecked box is a solid mid-gray square and an unselected radio a solid gray disc; the chosen radio is a solid
black disc. In Mono, on and off differ only by how dark the dot is. A 5,000-row table has a column of gray squares that read as
"partly selected" or disabled (`x1.png`, `x2.png`, `d1.png`).
Cause: "nothing outlined" (0023) plus 3:1 for an empty control (0044) forces a solid #858585.
Fix: allow the one exception every reader knows: an empty box or radio is a well in the surface color with a ring in
`--s4-color-control`; a chosen radio gets an inner dot. 0023 and 0044 should be amended here; **the decision is wrong for this
control.** If the line is refused, use a pale well at rest and show table row boxes on hover, focus or once one row is picked
(always on touch).

### 5. Three icon voices in one row (major, part fault, part taste)
Experience: the top bar has a thin linear magnifier, a solid bell and three dots; the data table's filter row has a solid
funnel, a half-gray sort, half-gray columns and a gray bookmark; the nav mixes a gray house, gray board, solid black
squares and a solid black pencil, so unselected items look unequally active (`p1.png`, `b1.png`, `x3.png`). Small duotone glyphs
in gray lose their drawing: the add icon is a tiny plus in a gray disc inside a black pill, and an avatar-sized
gray disc in a FAB.
Cause: `components/icons/names.json` maps to whichever Solar glyph exists (bold duotone, with linear search and arrows), and
duotone's second tone is gray in Mono by definition.
Fix: one style per role. Linear for controls, bars, fields and unselected navigation; bold duotone only for the selected
destination, empty states and large tiles. Use plain `plus`, `x` and `tick` in buttons (0007 recorded that the lab recommended
plain glyphs and the owner did not answer; reopen it).
At least give every nav icon the same tone weight. Touches 0007, 0128.

### 6. The phone's one main action is a gray see-through pill (major, fault)
Experience: in Mono the FAB is #6a6a6a on a white page and the current tab is #535353 right below it; in dark, #a4a4a4 beside
#a6a6a6. The most important button looks disabled and merges with the nav (`x3.png`, bottom). On desktop the same action is black.
Cause: `--s4-glass-tint-opacity-fab` 75% over a `primary-container` of #3b3b3b.
Fix: a FAB is an action, and the spec already says "primary actions on glass stay solid". Paint it solid: Mono black or white;
with a seed, the inverted neutral beside an accent nav, or primary if the nav goes neutral. Retire FAB glass as a default
(0025, 0028, 0032, 0060). **The decision is wrong; it also costs per-seed tint code.** While there: the 80px FAB is a rounded
square and the 56 and 96 are circles (`x1.png`; `fab.css:84` skips the control shape), a plain bug.

### 7. Selected rows in light read as switched off: issue #42, confirmed (major)
#a5a5a5-like slab, dark words, and the row's own red "Late 20m" status turns to mud (`d1.png`, bottom left). Four selected looks
on the desktop template: accent nav, gray language, gray file and row, white tab.
Fix: the open row beside its detail takes the inverted neutral, as on glass (0125) and in chips (0111). `j1.png` shows it in both
modes: it is at once the clearest row and still quiet next to the accent. Status inside it needs an inverse version. For many
picked rows (tables, multi-select, trees in a rail) use a light wash plus the checkbox, not the slab. Tabs can keep a softer
gray. Amends 0124.

### 8. A red or pink accent collides with "error" everywhere, not only in fields: issue #47, confirmed (major)
Field: `text-field.css:21` mixes `_quiet` from primary at 45%; the ring is pink in light and dark (`x2.png`). Same root elsewhere:
in "Delete all notes?" Cancel is #e6d2d3 and Delete #ffdad6 with a red seed, two pink buttons (`o1.png`, far right);
with blue Cancel is #cdd9ea.
Fix: the pointer line on fields, inline edit, tag input and code field mixes from `on-surface`. In a question, the safe answer
is always neutral, and a destructive answer is the filled error color, not a wash. No accent on any "cancel".
Touches 0024, 0085.

### 9. Section headings are weaker than the content they head (major on phone, cheap to fix)
"This Week" is 16px/500 in a muted tone; the row under it 16px/400 in full black (`b1.png`). App bar titles are 22/600 and repeat the
page's own title at the same size in Relay ("Relay", "My Queue", both 22/600); Calendar, Stock and Scripts stack three title
lines at the top. 35 to 43% of the visible characters on the dashboard, board and calendar templates at 1280 are 12px or smaller,
and 50% on checkout at 390.
Fix: a section heading role, 18/600 `on-surface`; one rule: when the page has its own title the bar carries only the product or
nothing until scrolled; 13px as the floor for anything that is a sentence.

### 10. The command palette's shortcut disappears on the picked row: issue #44, confirmed, and worse in dark (major, small fix)
Light #171717 on #2e2e2e (about 1.3:1); **dark #ededed on #ededed, 1.00:1, invisible**, which the issue does not mention (`x3.png`).
Cause: `desktop.css` sets `.s4-kbd` to `on-surface-variant`; glass sets `--_pick-on` but the key does not read it.
Fix: inside a picked row `.s4-kbd` takes `currentColor` with a transparent fill, as it already does in buttons; extend
the page checker's picked-row test to every child with text.
Also: the palette shows only about four results, one header per item, 64px rows and a 3px ring that never goes away; its
built-in placeholder "Search Or Run A Command" breaks Orion's own Title Case rule (`palette.js:27`).

### 11. Desktop content meets the chrome with square corners: issue #41, confirmed (minor)
Clearest in dark (`d4.png`). Fix: the window is one chrome surface and the body a rounded sheet on it (20, on the corners dial),
inset 8 at its end edge, from 840. `j1.png` shows it working with the status bar. With document tabs the sheet must
start below the tab strip, since the strip is inside `.s4-app-body`; mine only rounds the bottom there. Make it the default
for `data-window`.

### 12. Smaller faults
- **#46 confirmed:** 30 labels at 1300px: "November 1" and "November 3" overlap by 6px. `charts.js` spaces labels by width + 12, but
  the first is start-anchored and so needs 1.5 widths. Drop the second label when it touches (same for an end-anchored last one).
- **#48 confirmed:** hover fill 38 x 32 in the plain bar, **38 x 44 in the unified bar** (`w1.png`), and the maximize glyph is a
  broken square at 100% scale. Cap the drawn layer at the plain bar's height, keep the full-height hit area, and use a plain 10px
  square snapped to pixels at 1x. (The 0079 line duotone cannot stay sharp at that size.)
- Switching views leaves the page almost blank for about 70ms (old view under 10% at 70ms, new one visible from about 140ms; 3
  runs, 33ms sampling), title included (`m1.png`). Overlap the two fades. Keep the title still when only its words change (use swap).
- A menu shows empty glass for about 100ms and its third item is full at about 275ms (3 runs). For menus, drop the stagger and
  start the words at 40ms.
- Elevated, disabled and tonal buttons in Mono: #dfdfdf, #dadada, #d6d6d6 on a pane. Tonal and elevated are one button; drop one or
  separate them.
- Status tones in Mono: Active, In Review and Draft are nearly the same gray chip (`v1.png`). Give in-progress and done the fixed status
  tints by default; Mono should not mean color-blind.
- Two chart looks: the older chart uses blue and orange in Mono, the pack a quiet brown and teal (`c_L_aa.png`). Use the quiet one.
- Stale words on component pages: Chip and List say a selected item uses "secondary container".
- The component gallery and reference pages, a stranger's first look, are small samples on wide gray pads.

## Dark mode
Text is excellent, black is deep, glass works. Two weaknesses: accents all turn to pastel (tone 80: burgundy becomes salmon, brown
becomes peach), which is the look every generated palette has; and page #0e0e0e, pane #181818 and row are so close that structure
rests on the filled #333333 cards. Use a mid tone (60 to 70) with full chroma and dark or white text for fills, keep tone 80 for
text and icons, and lift panes to about #1c1c1c.

## Dials
Soft, firm, compact, large and warm all hold together. `corners: soft` and `firm` look alike on a real screen. `page: soft` is the
one that improves the base. `buttons: tonal` changes nothing on the Showcase's first screen. Tinted turns vivid red
into dusty rose and yellow into khaki: pleasant, but no longer the brand.

## Open questions in NEXT.md that are about looks
- **3, standalone toggles in Mono:** neither. A toggle is a pick, so it takes the inverted neutral like chips, in every variant; mid
  gray stays only for "where you are". Today one row shows several pressed looks (`c_L_ac.png`, Icon Button).
- **4, rail section-title padding:** keep.
- **5, two filled Pre-Order buttons:** make the header's tonal until the hero's button scrolls away, then filled. Two identical
  greens at 1280 weaken the hero.
- **6, "about three dials", 7, bundle route, 9, states in the site bundle:** not looks; no visual objection to the recommendations.
- **8, third pane below 1600:** opt-in is right, but not under about 1360 with an expanded rail; collapse the rail first.
- **10, drive, battery and network icons:** wait until finding 5 is settled, or they add to the mix.
- **11, picked day in the inverted neutral:** yes for the pick. The trouble is today: two dark discs side by side in Mono (#535353 and
  the pick; `x4.png`). Make today quiet, a pale disc or a bold number with a dot, and leave the only solid disc to the pick.

## Faults and taste
Faults: 1, 2, 4, 6, 7, 8, 9, 10, 11 and 12's numbered issues. Mostly taste, but I would argue for them: 3 (soft page as
default), 5 (linear for controls), the dark accent tones, and the menu's stagger.
