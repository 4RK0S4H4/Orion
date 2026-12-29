# Icons

One vocabulary of semantic names (`components/icons/names.json`), three sets that draw it: **Solar Bold Duotone** (the
default; arrows, chevrons and search Linear), Phosphor Duotone and Phosphor Bold Duotone. A page draws one with
`<span class="s4-icon" data-icon="bold"></span>`; the reference page lists every name: [icons.html](icons.html).

| File | What |
|---|---|
| `names.json` | name -> icon id, per set. Every name exists in every set (the build fails on a gap). |
| `solar.json` | the whole Solar set, vendored. |
| `solar-text.json` | glyphs Solar lacks for text editing (left, centre and right alignment, justify, bullets, indent, outdent, text colour) and a whole stop square (Solar's is two halves with a seam), drawn in Solar's own linear duotone style (1.5 stroke, round caps, a half-opacity middle) like Solar's `menu`. Merged into the Solar set by `build-icons.mjs` (`"extra"` in `names.json`). |
| `phosphor-*.json` | the two Phosphor sets, only the ids the vocabulary uses. |

**Adding a name:** `npm pack @phosphor-icons/core@2.1.1`, untar it, then
`node scripts/add-icons.mjs <package dir> name=solarId:phosphorId ...` (the Solar id comes from `solar.json` or `solar-text.json`),
`npm run build`, and the name appears in `skill/orion/references/icons.md` and on the reference page.

## Small icons are whole (decision 0128)

At the standard and small sizes (24 and under) an icon whose half tone is a piece of its one shape (half a heart, half a play
triangle, a bell's body, a check's long arm) is drawn whole, because a half shape that small reads as another shape (a heart half filled, a play icon as a
flag). An icon whose half tone is a backdrop behind its symbol (a check in a circle, an envelope's flap) keeps both tones,
and so does a line icon. `scripts/icon-tones.mjs` decides which is which by measuring each Solar body; the build marks a split
icon's half-tone parts `data-w`, and `base.css` draws them whole except in the large places (a large or extra-large button,
icon button, FAB or avatar, `[data-size="l"]` and `"xl"`, and a site's feature icons), which keep both tones. `wholeWhenSmall.keep` in `names.json` lists names that keep both tones anyway (the
sidebar: its two panes touch). `check` is the check in a circle; `tick` is the plain check (a stepper's done dot).

## Writing tools (decision 0094)

For a text editor's toolbar. Each reads as a command; pair it with an `aria-label` in Title Case.

| Name | Solar | Mirrors in RTL |
|---|---|---|
| `bold`, `italic`, `underline`, `strikethrough` | text-bold, text-italic, text-underline, text-cross | no |
| `heading` | text | no |
| `quote` | quote | no |
| `code` (inline, existing), `code-block` | code, code-square | no |
| `link` (existing), `unlink` | link, link-broken | no |
| `list-bulleted`, `list-numbered`, `checklist` | list-bullets (drawn), list-ordered, checklist | yes (markers at the start) |
| `indent`, `outdent` | text-indent, text-outdent (drawn) | yes |
| `align-start`, `align-end` | align-start, align-end (drawn) | yes (start and end follow the text direction) |
| `align-center`, `align-justify` | align-center, align-justify (drawn) | no |
| `text-color` | text-color (drawn) | no |
| `highlight` | paint-brush | no |
| `clear-formatting` | eraser | no |
| `image` (existing), `table`, `horizontal-rule` | gallery, table, minus | no |
| `undo` (existing), `redo` | undo-left, undo-right | yes |
| `comment`, `mention`, `emoji` | chat-square-line, mention-circle, smile-circle | no |
| `attach` (existing) | paperclip | no |

**Right to left (decision 0058).** An icon that points along the reading direction mirrors under `:dir(rtl)`: the list is in
`components/base/base.css` (the `[data-icon="..."]` selector above `data-mirror`). The writing tools that point (the three lists,
`indent`, `outdent`, `align-start`, `align-end`, `redo`) are in it, so `align-start` is the left edge in English and the right
edge in Arabic. Any other icon that points a way takes `data-mirror`; `data-mirror="off"` keeps one as drawn. The figures of `list-numbered` and the checks of `checklist` are paths of their own
(`data-f`, marked by `scripts/build-icons.mjs`): they move to the other side with the icon and are turned back, never drawn backwards. A
clock, a check, `play` and skip point the same way in every language. [0150]

## Where they load from

The app icon pack (`icons-app.js`, budget 28 KB gzip, 25.9 KB today) holds only the icons the app templates and the lean
runtime draw, and the budget is never raised to fit, so **the writing tools are not in it**: the first time a page draws one,
`core.js` fetches `icons-solar.js` beside the pack once (the whole Solar set, 37 KB gzip) and every other name works from then
on. A page that draws an editor toolbar and wants it on the first paint can preload `icons-solar.js` and load it instead of
the pack (one icon file, never both), or add the names it draws to its own script with `S4.icon.add`. The build derives the
pack from the names the templates and runtime quote, so a template that draws these names puts them in the pack; a quoted word
that is not an icon (`'heading'` in the slider, `'table'` in the table, `'comment'` in the code view) is listed in `NOT_ICONS` in
`scripts/build.mjs`.
