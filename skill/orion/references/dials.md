# Orion brand dials: making an app its own

Hand-written (not generated). Open it when an app needs a character of its own:
a brand color, corners, a heading face, density, energy, a themed region, or app-wide defaults. The values a dial takes
are fixed (`S4.theme.dials`); token values are in `tokens.md`, the color reasoning in `color.md`.

## The dials

Orion looks finished with no settings. When an app has a character of its own, give it one with the brand dials, in
one call before first paint, and never by restyling components (decision 0055):

```js
S4.theme.restore('my-app-theme', { seed: '#a33a12', corners: 'soft', display: 'serif' });
```

| Dial | Values | Reach for it when |
|---|---|---|
| `seed` (+ `variant`) | any color, or a named accent; variant `auto` (default) keeps a muted or deep seed's own color | the app has a brand color |
| `surfaces` | `neutral` (default), `tinted` | the app should be colored all over. Leave `variant` out with it: `fidelity` of a muted color gives surfaces that look gray. One painted panel in a neutral app is a region instead: `data-accent` with `data-surfaces="tinted"` on it |
| `gray` | `pure` (default), `warm`, `cool` | only when the person asks for a warmer or cooler gray: never pick it yourself, whatever the kind of app. Light and dark are neutral by default apart from the accent; warm and cool tint light mode only (dark stays neutral) |
| `page` | `soft` (an app's default), `plain` (a website's) | never write the default. `plain` in an app: one long text or a form with no cards; `soft` on a website: many cards |
| `corners` | `round` (default), `soft`, `firm` | soft: friendly but less playful. firm: dense professional tools. Never sharper |
| `display` | `inter` (default), `serif`, `rounded`, `mono`, `system`, `geometric`, `humanist`, or a font-family | headings and big numbers carry the brand |
| `displayWeight` | `semibold` (default), `medium`, `regular` | a display face drawn lighter than Inter (Didone, book serif, geometric) |
| `text` | the same | only when the brand truly has a text face; otherwise keep Inter |
| `scale` | `compact`, `large` | type and spacing step together: compact for dense tools read at a desk, large for reading-first or older audiences. Never to fix one component |
| `headings` | `tight`, `editorial` | tight: bold, tracked in (product, tool); editorial: regular weight, open leading (magazine, studio). Use it instead of weight or tracking on headings; pair editorial with a serif display, tight with Inter |
| `density` | `comfortable` (default), `compact`, `auto`, `roomy` | auto or compact: desktop tools; roomy: content sites only |

**One call, two shapes** (decision 0060): `S4.theme.restore(key, defaults)` restores and saves the whole theme, for an app
whose people pick their own accent or dials (`settings.html`, `onboarding.html`). A fixed brand the person never changes
adds a third argument, `S4.theme.restore(key, brand, { only: ['mode'] })`: only light or dark is saved and the brand
always comes from the call, so a brand you change later reaches people who saved a mode. Every template with a fixed brand
uses the second shape.

A value that is not in this table is a mistake, not a variation (decision 0067): `S4.theme({ scale: 'roomy' })` logs a warning naming the allowed values and writes nothing, and the page checker fails `data-scale="roomy"` in markup. The same goes for a seed that is no color (`'#zzz'`) and a key `S4.theme` does not know (`accent`, `icons`): a warning, nothing written (issue 108). `S4.theme.keys` lists every key and the attribute it writes. `density: 'roomy'` is refused the same way on an app (only `body.s4-site` takes it), and `save` takes a storage key, `true` or `false`.

Choose the dials as one character, not one at a time: an app that turns every dial stops looking designed. Of your own
choosing, about three of the brand dials above (`surfaces`, `page`, `corners`, `display` with `displayWeight`, `text`,
`scale`, `headings`) usually make it. `density`, `energy` and the app defaults below are not part of that count: they
follow from what the app is (a desktop tool is `auto` density and calm), so a dense tool may well write six attributes. A template already carries a worked-out character
and may set five to seven attributes: keep its set whole (dropping one that clashes with your brand) or replace it with
your own few, but never add dials on top of it.
The attributes a template writes on `<html>` and the `S4.theme.restore` call at the end of its body name the same values:
the attributes paint the first frame, the call saves and restores the person's own choices; keep both and keep them equal.
Pair them with intent:
editorial = serif display + soft + `headings: 'editorial'`; pro tool = firm + compact (+ mono display for numbers); friendly
consumer = tinted + rounded display + round. Every pairing is on pure gray: `gray` is never part of a pairing, and no template
sets it, so an app keeps pure gray unless the person asks for a warmer or cooler one. A danger zone is the last pane of settings, neutral, with `<button class="s4-button" data-variant="tonal" data-color="error" data-dialog="confirm">`: never `data-color="error"` on the pane, never a filled red button. What an app can never change: filled (no outlines), no shadows, glass only
on floating chrome, the motion patterns, the behaviours. Elements only this app has are drawn from Orion's rules in the
app's own stylesheet (decision 0053). A custom corner is `--s4-shape-control` on `:root`, 10px or more.

## No novelty shapes; precise controls by the finger (decision 0101)

Shapes are circles and rounded rectangles; never clip an element to a polygon or path or morph between shapes. Anything that picks a value or a place (slider, reorder landing, a committing swipe action) goes only by where the finger is when it lets go, never a fast throw (it settles smoothly); swiping a dialog or panel down to close may flick. While a list is reordered every row is fully rounded.

## More dials (decision 0056)

- **Energy:** `S4.theme({ energy: 'calm' | 'standard' | 'lively' })` (`data-energy`). Calm for tools and dense data,
  lively for playful consumer apps. Same eight motion patterns; never per component.
- **Themes on any container:** every dial also works on any element and nests: `data-theme="dark"` on a sidebar of a
  light app, `data-accent="#0b6e4f"` (+ `data-surfaces="tinted"`) on a branded band, `data-corners`, `data-gray`,
  `data-type-display` on a region. At runtime `S4.theme(options, element)` (nothing saved; `null` follows the page).
  For regions only, never to restyle one component. Contrast and reduced motion stay page-wide. Put the scope on the
  rounded block itself (it paints its own surface); `setAttribute('data-accent', …)` later recolors the region.
- **Drawn things** (decision 0060): artwork of real objects on the fixed roles (`secondary-fixed`…, the same in both
  modes); kinds of things in `--s4-category-1…6`, named in words; the app's own headings take a typescale font token
  or a type class, or the display face misses them. More in `patterns.md`, "From the product templates".
- **App defaults**, once on `<html>`, only when the app's character calls for it: `data-buttons="tonal"` (calm tools;
  still write `data-variant="filled"` on the one main action), `data-cards="filled"`, `data-lists="segmented"`
  (settings-like apps), `data-rail="expanded|collapsed|auto"` (a rail's own `data-expand` still wins).
- **Scrollbars** (decision 0134): Orion draws a thin pill where you point or scroll. Leave them to it: never write
  `scrollbar-color` or `scrollbar-width: thin` (in Chromium that brings the browser's own bar back) or hide a pane's
  scrollbar. `data-scrollbar="system"` on a region gives the browser's own on purpose; a rounded scroller of the app's own
  sets `--s4-scrollbar-clear: calc(<its corner> / 2)` so the pill stays out of the curve.
- **Roomy density:** `data-density="roomy"` for content sites (articles, docs, landing pages), never app screens.
