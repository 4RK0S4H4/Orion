# 0108: Color from a picture (2026-12-15)

**Status:** the owner's answer to the Color From a Picture lab (`explore/review-color-fit.html`, question 1: A, Three
Suggestions to Pick From). Refines 0045 and 0060. Built in round 107.

An app can take its accent from a picture. Orion reads the picture on the device and suggests up to three colors from it;
the person picks one; the app themes itself with `S4.theme({ seed })`.

## What changed
1. **`S4.theme.fromImage(source, { count, swatches, done, fail })`** (the `imagecolor` pack): an `<img>`, canvas,
   `ImageBitmap`, `ImageData`, `File`/`Blob` or URL, drawn to a canvas at most 128 pixels a side, quantized and scored by the
   color engine already in `m3color.js` (`seedsFromPixels`, loaded on demand by the pack itself, from where core looks for it, waiting on a request core already started).
   It resolves to up to three suggestions with distinct hues, most fitting first: `{ seed: '#rrggbb', name, variant }`, the
   name in words (`Deep Teal`, `Muted Pink`, `Olive`, `Brown`) and `variant` the one `auto` picks. Near-grays (chroma under 8)
   are dropped; a picture with no color (fewer than 1 pixel in 100 with real color) suggests Mono.
2. **Never applied by itself.** Every suggestion goes through the normal seed path, so contrast is what every accent has.
   `npm run check:accent` runs the pack's own suggestion code on nine test pictures (sunset, forest, reef, neon, pastel,
   night, desert, gray, one color) and puts each suggestion through the accent checks in light and dark, in its own variant
   and in vibrant (78 schemes), and proves a gray picture suggests Mono.
3. **It never rejects.** A picture that cannot be read resolves to `[]` and calls `fail(reason, sentence)`: `load`, `cors`
   (another site's picture that does not allow reading its pixels, by URL or as a tainted `<img>`), `empty`.
4. **The pattern** `.s4-image-color` (no script): a button that opens a file input (`data-image-pick`), the picture, a
   `.s4-swatches[data-theme-seed][data-show-name]` group it fills, a note. `opts.swatches` fills any swatch group.
5. **Private:** only pixels read in the tab, nothing sent.

## Where it bends a rule
- A new pack (`imagecolor`, 2.8 KB): the full bundle's budget grows by its size (decision 0099), css 67 -> 68 and js 127 -> 129
  together with the fit pack (0109). Core is unchanged (its js is at its 40 KB budget; the pack loads the engine itself).
- Pack detection reads one level of name below `S4` (`S4.theme.fromImage`), so a page that only calls it is known to need the pack.
