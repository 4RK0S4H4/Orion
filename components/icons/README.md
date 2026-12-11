# Icons

One vocabulary of semantic names (`components/icons/names.json`), three sets that draw it: **Solar Bold Duotone** (the
default; arrows and chevrons Linear), Phosphor Duotone and Phosphor Bold Duotone. A page draws one with
`<span class="s4-icon" data-icon="bold"></span>`; the reference page lists every name: [icons.html](icons.html).

| File | What |
|---|---|
| `names.json` | name -> icon id, per set. Every name exists in every set (the build fails on a gap). |
| `solar.json` | the whole Solar set, vendored. |
| `solar-text.json` | glyphs Solar lacks for text editing (left, centre and right alignment, justify, bullets, indent, outdent, text colour), drawn in Solar's own linear duotone style (1.5 stroke, round caps, a half-opacity middle) like Solar's `menu`. Merged into the Solar set by `build-icons.mjs` (`"extra"` in `names.json`). |
| `phosphor-*.json` | the two Phosphor sets, only the ids the vocabulary uses. |

**Adding a name:** `npm pack @phosphor-icons/core@2.1.1`, untar it, then
`node scripts/add-icons.mjs <package dir> name=solarId:phosphorId ...` (the Solar id comes from `solar.json` or `solar-text.json`),
`npm run build`, and the name appears in `skill/orion/references/icons.md` and on the reference page.

## Writing tools (decision 0099)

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
edge in Arabic. Any other icon that points a way takes `data-mirror`; `data-mirror="off"` keeps one as drawn.

## Where they load from

The app icon pack (`icons-app.js`, budget 28 KB gzip, 25.9 KB today) holds only the icons the app templates and the lean
runtime draw, and the budget is never raised to fit, so **the writing tools are not in it**: the first time a page draws one,
`core.js` fetches `icons-solar.js` beside the pack once (the whole Solar set, 37 KB gzip) and every other name works from then
on. A page that draws an editor toolbar and wants it on the first paint can preload `icons-solar.js` and load it instead of
the pack (one icon file, never both), or add the names it draws to its own script with `S4.icon.add`. The build derives the
pack from the names the templates and runtime quote, so a template that draws these names puts them in the pack; a quoted word
that is not an icon (`'heading'` in the slider, `'table'` in the table, `'comment'` in the code view) is listed in `NOT_ICONS` in
`scripts/build.mjs`.
