# 0094: Writing-tool icons and a lighter Inter for apps (2026-12-11)

**Status:** accepted (owner, "item 3", round 0075). Extends [0058](0058-reach-and-proven-dials.md) (mirroring) and [0081](0081-real-requests-headroom-and-an-app-icon-pack.md)
(icon packs, budgets) and mirrors [0066](0066-light-sites-wide-showcase-new-dials.md) (a font subset for sites).

## Icons for writing tools
1. **Twenty-six new names** for a text editor's toolbar: `bold`, `italic`, `underline`, `strikethrough`, `heading`, `quote`,
   `code-block`, `unlink`, `list-bulleted`, `list-numbered`, `checklist`, `indent`, `outdent`, `align-start`, `align-center`,
   `align-end`, `align-justify`, `text-color`, `highlight`, `clear-formatting`, `table`, `horizontal-rule`, `redo`, `comment`,
   `mention`, `emoji`. `code`, `link`, `image`, `undo` and `attach` already existed. Each is in all three sets.
2. Where Solar has no glyph (text alignment, bullets, indent and outdent, text colour) Orion draws it in Solar's linear duotone
   style in `components/icons/solar-text.json`; nothing else in Solar is redrawn.
3. **They mirror in right-to-left when they point along the text**: the three lists, `indent`, `outdent`, `align-start`,
   `align-end` and `redo` (`undo` already did). Alignment is named by text direction, never left or right.
4. **They load on demand.** `icons-app.js` stays at the icons the templates and runtime draw (budget 28 KB, never raised); the
   first writing tool a page draws fetches `icons-solar.js` once. Names that are quoted words in scripts are listed in `NOT_ICONS`.

## A lighter Inter for apps
1. `inter-app.woff2` (109 KB; the full font is 161 KB) is the lean bundle's face: `orion.core.min.css` points at it. Latin and
   Latin Extended, punctuation and symbols, weights 400 to 900, the features Orion's CSS uses plus `case`, `zero` and `frac`.
   Cut by the same pure-Node subsetter as `inter-site.woff2` (`scripts/font-subset.mjs`, `APP_RANGES`).
2. `orion.css`, `orion.min.css` and `orion.tokens.min.css` keep the full font. An app that needs a character the subset lacks
   (or a weight under 400) loads `inter-variable.woff2` with its own `@font-face` after Orion's (typography.md, "Inter for apps").
3. **Proof.** `npm run check:font` fails a template or a runtime script that uses a character the full Inter has and the subset
   does not, a subset file that does not match its ranges, a lost feature, and passes only while `tests/fixtures/bad-glyph.html`
   fails. The lean font budget is 118 KB (`APP_BUDGET.font`); the network test holds a lean page's font to it (was 170).
