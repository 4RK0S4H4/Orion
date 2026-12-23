<!-- GENERATED copy of docs/foundations/glass.md (scripts/build.mjs). Edit the original. -->
# Glass

**Tokens:** `--s4-glass-*` · **CSS:** [`components/glass/glass.css`](https://github.com/4RK0S4H4/Orion/blob/main/components/glass/glass.css) · decided in the
[Glass Lab](https://4rk0s4h4.github.io/Orion/explore/glass.html) ([decision 0004](https://github.com/4RK0S4H4/Orion/blob/main/docs/decisions/0004-glass.md))

Orion's glass is very clear and Liquid Glass-inspired, on the things that float above content. Content itself is always solid.

## The rules

1. **Only on floating chrome and overlays.** The top app bar *once content scrolls under it*, the nav bar, a modal nav rail,
   toolbars, menus, dialogs, bottom and side sheets, rich tooltips. Never cards, panes, lists, fields, tables, body text or
   anything people read for long. If it scrolls with the page, it isn't glass.
2. **Two layers at most.** A menu over an app bar is fine; a menu inside a sheet over an app bar is not. CSS makes a third
   nested glass surface solid; for overlays that stack visually but not in the DOM, design so it doesn't happen.
3. **Text on glass is `on-surface`.** Glass surfaces redefine `on-surface-variant` as `on-surface`. Don't put colored or
   faded text on glass; icons and labels use the normal content colors.
4. **The contrast floor is guaranteed, don't undo it.** The 75% tint keeps text ≥ 4.5:1 over any backdrop and any seed.
   Don't lower `--s4-glass-tint-opacity-float`; `npm run check`
   fails if the guarantee breaks.
5. **What lies over content is floating, so it is glass (decision 0097).** A caption, counter or play strip over a photo, the
   selection bar, a jump pill, the fast-scroll bubble, a chart readout and controls over a map are glass chips, a glass
   strip and glass buttons at fixed sizes, never dark scrims. Glass never grows. The small pieces (tooltip, slider value chip,
   letter bubble, jump pill, chart readout) are one family (decision 0102): one pill, the one hairline, three heights from
   tokens (28 tooltip, 36 chip and bubble, 44 pill and readout), one type style a size, one Emerge in and the same way back,
   so never give one a height, shape or motion of its own. The switch knob is never glass: it speaks in
   color (decision 0100).
6. **Glass is a surface, not a state.** Selected, active and filled controls on glass stay solid (the nav indicator, a filled
   button, a selected chip).

## How it's built

```css
background-color: color-mix(in srgb, var(--s4-glass-tint-float) 75%, transparent);   /* surface-container */
backdrop-filter: blur(8px) saturate(1.5);                                            /* no backdrop dimming needed at 75% */
--s4-glass-edge-line: color-mix(in srgb, currentColor 20%, transparent);   /* the glass's own text color: 20%, 17% on dark glass */
--_hair: 1px;   /* one device pixel: .5px at 2x, 1px / 3 at 3x */
box-shadow: inset 0 0 0 var(--s4-size-hairline) var(--s4-glass-edge-line);   /* floating glass: one device-pixel line all round */
/* docked glass draws the same line only on the edge that faces the content, e.g. the nav bar:
   box-shadow: inset 0 var(--s4-size-hairline) 0 0 var(--s4-glass-edge-line);   no rim, no glow, no shade, no shadow */
```

Components don't write this: `glass.css` applies it to the listed components in its own cascade layer. To make something
else glass (a custom floating panel), add `class="s4-glass"`. To keep one element solid, add `data-glass="off"`.
`.s4-glass` also turns the roles inside into tints on glass (fields, chips, wells; decision 0043). For an app's own
floating chrome whose contents keep their own roles, add `data-glass-scope="self"`: the surface alone is glass (tint, blur,
the edge line, the solid fallbacks and the two-layer limit), nothing inside is remapped, and the page checker counts it as
glass on floating chrome like any `.s4-glass` (GitHub #15). Text on it is still `on-surface`.

The line's width is public: `--s4-size-hairline` is one device pixel (1px, .5px at 2x, a third of a pixel at 3x), so an
app's own glass draws `box-shadow: inset 0 0 0 var(--s4-size-hairline) var(--s4-glass-edge-line)` and matches Orion's
exactly (GitHub #7). `--_hair` is its old private name.

## Accessibility and fallbacks

| Situation | Glass becomes |
|---|---|
| `prefers-contrast: more` or contrast level high | Solid (`surface-container`), no blur, no edge line |
| `prefers-reduced-transparency: reduce` or `data-glass="off"` on `<html>` | Solid |
| Browser without `backdrop-filter` | Solid |
| Contrast level medium | 86% tint (`--s4-glass-tint-opacity-medium-contrast`) |
| Forced colors | Solid with a real border |
| `prefers-reduced-motion` | Unchanged (glass doesn't move); transitions into it follow the motion rules |

## Edge and depth
Glass has **no shadow**: the transparency itself says what is in front. Every glass surface ends in **one even line**
(decision 0088, flat glass, replacing the lit rim and glow of 0034, 0036, 0037 and 0080): `--s4-glass-edge-line`, one
device pixel wide (1px, half a pixel at 2x, a third at 3x), in the glass's own text color at 20% on light glass and 17% on
dark glass (by the line color's own lightness), which reads as the 20% ink and 16% white the first build drew. The color comes
from the surface the line sits on, not from the page's mode (amended 2026-12-04, issue 141): on-surface on surface glass, so
dark glass gets a light line and light glass a dark one, and the FAB's own on-color on a FAB, so a light FAB in dark mode gets
a dark line, where a fixed white line could not show. It is never the accent. Issue 141 also made the line 1 CSS pixel at
24%, after a report that turned out to be the Claude app's in-app browser, not Safari; that read as too prominent and was
undone on 2026-12-05 (issue 144). Nothing else is drawn at the edge: no rim, no glow, no shade, no lit top or bottom, and no
lightness flip. Where glass is solid the line is gone.

**Floating** glass (menus, tooltips, snackbars, FABs, the floating toolbar, floating panels, dialogs, the palette, an app's own
`.s4-glass`) draws the line all the way round. It is an inset ring, so it follows the corners and stays put when a menu or
dialog scrolls. A FAB's line follows the same rule: its own on-color, 20% on a light FAB and 17% on a dark one, whatever its color.

**Docked** glass (decisions 0064, 0088) is a bar that sits against the screen edge: the top app bar once content scrolls under
it, the site header, the nav bar (the tab bar), a docked toolbar, an overlay rail. It runs off the screen on three sides, so it
draws the same line, the same color and weight, only on the edge that faces the content. The tab bar stays docked (0038) and is
the reference every glass surface matches: one token and one rule for both, so a later change to the line changes them all.
Over plain white content in light mode the glass can look flat; that is accepted.

The page checker and the suite (`edgeAudit`, [`tests/fixtures/bad-edge.html`](https://github.com/4RK0S4H4/Orion/blob/main/tests/fixtures/bad-edge.html)) fail floating glass that draws a rim, a glow,
a shade or a line on only some sides, a line wider than one CSS pixel, and a docked bar with more than its one line; they also fail
floating glass whose line, laid over its own glass, is less than 1.2:1 from it ([`tests/fixtures/bad-edge-color.html`](https://github.com/4RK0S4H4/Orion/blob/main/tests/fixtures/bad-edge-color.html): a fixed
white line on a light FAB and on light glass, about 1.1:1; Orion's own line reads 1.27 to 1.64:1, the same at 1x and 3x).

**Modal** glass (decision 0064): a dialog or a modal floating panel sits over a scrim that already sets it apart, so the page showing through it is only noise behind its question or form. It is tinted `--s4-glass-tint-opacity-modal` (90%) instead of 75%. A tool panel (`data-modeless`, decision 0054) leaves the page live and keeps the float tint. The scrim is `--s4-scrim-opacity`: 16% in light mode (half of the 32%: a gray page was the loudest thing about a dialog), 32% in dark mode and in high contrast.

**Dense** glass (GitHub #10): glass that carries sentences over a busy page takes the modal tint without being modal: `--s4-glass-tint-opacity-dense` (90%, 96% on a phone under 600 wide). It is opt-in only: nothing turns dense by itself, and every other glass keeps 75%. Mark `data-glass="dense"` on a menu or popup whose items are sentences, over busy text (a list of rows or tinted tiles, where the text behind reads through its own lines at 75%); a menu with short two-line items stays at 75%. `check-glass` proves text and items on it as at the float tint. Medium contrast keeps the firmer of the two; high contrast, reduced transparency and `data-glass="off"` stay solid.

## Items on glass
**A row you pick on glass is solid** (decision 0125): a checked menu item, a selected combobox option and a selected list, tree or table row inside glass wear the inverted neutral, `inverse-surface` with `inverse-on-surface` words, icons and ring, while the rows around stay glass. A see-through fill there could carry at most `--s4-glass-fill-selected-opacity` (14% light, 7% dark) and stood only 1.2 to 1.3:1 from the glass; the solid pick stands 5:1 or more over any backdrop and its words 7:1 (`check-glass`). It is the one opaque patch on glass beside the navigation's highlight.

Floating action buttons are glass too (decisions 0025, 0028): tinted with their own color. The default FAB is `--s4-glass-tint-opacity-fab` (75%); a FAB in any other color reads its per-color tint token, `--s4-glass-tint-opacity-fab-color` (90%; decision 0032, `tertiary-container` 0.99 in light, decision 0063); and with a seed `core.js` raises a FAB's tint only as far as its label needs (decision 0060). The default monochrome FAB keeps 3:1 or better over any backdrop ([`scripts/check-glass.mjs`](https://github.com/4RK0S4H4/Orion/blob/main/scripts/check-glass.mjs) proves every color and prints the seeded worst case).

Controls inside a glass surface (a dialog's fields, a menu's chips) stay your UI: they keep their own color at full fill (`--s4-glass-item-fill: 1`; lower it to let the blurred backdrop tint them), so the glass supplies the depth and the items stay clean (decisions 0015, 0023, 0043).
- Nothing on glass is outlined, as nowhere in Orion: fields, chips and buttons are filled; the containers inside glass are tints, and the one solid patch is a row you pick, the inverted neutral (decision 0125; `check-glass` proves both). The focus ring is the only line.
- Error keeps the field's normal fill and says so in words; disabled fades as everywhere else.
- Solid wherever the glass is solid: all of this switches off with high contrast, reduced transparency, no `backdrop-filter` and `data-glass="off"`.

## Do / don't
- **Do** let content scroll under the top app bar and nav bar; that's what the glass is for.
- **Do** keep chrome light: a title, a few icon buttons, navigation.
- **Don't** put glass on cards to make a page feel "glassy". It hurts legibility and performance.
- **Don't** stack a sheet on a dialog on an app bar.
- **Don't** add a rim, a glow, a shade or a shadow to any glass, or color its line; one even line is all it needs (decision 0088).
- **Don't** add blooms or gradients behind the page to give glass "something to show". The backdrop is flat (decision 0004).
