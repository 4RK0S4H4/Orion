# Color from a Picture

An app can take its accent from a picture (decision 0108): `S4.theme.fromImage` reads the picture on the device and
suggests three colors from it; the person picks one, and the app themes itself with it through the normal seed path, so
contrast is the same as for any accent. A suggestion is never applied by itself.

```js
const picks = await S4.theme.fromImage(fileOrImgOrUrl);
// [{ seed: '#c4607a', name: 'Muted Pink', variant: 'fidelity' }, { seed: '#2b3a6b', name: 'Deep Blue', … }, …]
// show them, and when the person picks one:
S4.theme({ seed: picks[0].seed, save: 'my-app' });
```

| Call | Meaning |
|---|---|
| `S4.theme.fromImage(source, opts)` | `source`: an `<img>`, a canvas, an `ImageBitmap`, `ImageData`, a `File` or `Blob`, or a URL. Resolves to up to three suggestions (`opts.count`), the most fitting first, with distinct hues: `{ seed, name, variant }`, `variant` being what `auto` picks for that seed. A picture with no color suggests Mono (`#000000`). |
| `opts.swatches` | a `.s4-swatches` group to fill with one swatch per suggestion, named in words (with `data-theme-seed` a tap themes the page) |
| `opts.done(list)` / `opts.fail(reason, message)` | It never rejects. A picture that cannot be read resolves to `[]` and calls `fail` with `load` (it did not load), `cors` (another site's picture that does not allow reading its pixels) or `empty`, and a sentence to show. |

**The pattern** (no script): a button that picks a picture, the picture, and its colors as swatches. Picking a swatch
themes the page (`data-theme-seed`); `data-show-name` says the color's name.

```html
<div class="s4-image-color">
  <input type="file" accept="image/*" hidden>
  <button class="s4-button" data-variant="tonal" type="button" data-image-pick><span class="s4-icon" data-icon="image"></span>Pick a Picture</button>
  <img class="s4-image-color-picture" alt="" hidden>
  <div class="s4-swatches" data-theme-seed data-show-name aria-label="Colors From the Picture"></div>
  <output class="s4-image-color-note"></output>
</div>
```

The swatches fill with the picture's suggestions (each named in words, its `aria-label`); the note says what was found,
or why the picture could not be read. `s4-change { value }` (the suggested colors, also as `suggestions`) fires on `.s4-image-color`.

**Private by design:** the picture is drawn to a canvas in the tab at most 128 pixels a side and only its colors are
kept; nothing is sent anywhere. Another site's picture is read only if that site allows it (CORS); otherwise `fail('cors')`
asks the person to save it and pick the file.

**Do:** show the three and let the person choose; keep Mono reachable (the theme picker the app already has).
**Don't:** apply a suggestion without the person picking it; recolor a picture's own UI from it (the accent is the only
thing a seed colors).

**Proof:** `npm run check:accent` runs the suggestions of a set of test pictures through the same scheme checks as every
accent (text on accent fills 4.5:1, the accent on neutral surfaces 3:1, light and dark).

**Pack:** `imagecolor` (`orion.imagecolor.min.css` and `.js`; a page that calls `S4.theme.fromImage` or uses
`.s4-image-color` links it). The color engine (`m3color.js`) loads on the first call, as for any seed.
**Tokens:** `--s4-size-touch-target`, `--md-sys-shape-corner-medium`, `surface-container-highest`, `on-surface-variant`, body small.

<!-- sheet
const picks = await S4.theme.fromImage(file);   // [{ seed, name, variant }, …]
> S4.theme.fromImage
-->
