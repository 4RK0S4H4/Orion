# Scene

For a site that shows one big picture instead of a page of cards (decision 0148): a cover, pictures and color from edge to
edge, a picture that holds while the words pass, and a soft change from page to page. It is a pack of its own beside the
site bundle, works on plain Orion with any seed, and needs no character. A site that does not link it is unchanged.

```html
<link rel="stylesheet" href="orion.site.min.css">
<link rel="stylesheet" href="orion.scene.min.css">
…
<script src="orion.site.min.js" defer></script>
<script src="orion.scene.min.js" defer></script>
```

## A cover with a screen of the app

```html
<header class="s4-site-header" data-over="name">…</header>
<section class="s4-cover" data-layout="screen">
  <picture class="s4-cover-picture">
    <source media="(width >= 600px) and (prefers-color-scheme: dark)" srcset="screen-wide.webp">
    <source media="(width >= 600px)" srcset="screen-wide-dark.webp">
    <source media="(prefers-color-scheme: dark)" srcset="screen-phone.webp">
    <img src="screen-phone-dark.webp" width="780" height="1100" alt="What the screen shows">
  </picture>
  <div class="s4-cover-words">
    <div class="s4-cover-head"><h1 class="s4-hero-title">Know What You Can Spend</h1><p class="s4-site-lead">…</p></div>
    <div class="s4-cover-foot"><a class="s4-button" data-size="m" href="/start">Start Free</a></div>
  </div>
</section>
```

Take the screen in the other mode than the page: dark on the light page, light on the dark one. It stands clearly off it
without a shadow or a line.

## A cover with a photo

```html
<header class="s4-site-header" data-over>…</header>
<section class="s4-cover" data-place="end">
  <picture class="s4-cover-picture"><source media="(width >= 840px)" srcset="wide.webp"><img src="tall.webp" width="900" height="1600" alt="…"></picture>
  <div class="s4-cover-words">
    <div class="s4-cover-head"><h1 class="s4-cover-title" style="--s4-fit: 2.82">Ashpan</h1><p class="s4-site-lead">…</p></div>
    <div class="s4-cover-foot">…</div>
  </div>
</section>
```

## A picture that holds

```html
<section class="s4-story" data-shots aria-label="The Overview, Top to Bottom">
  <div class="s4-story-picture" data-long><img src="screen-long.webp" width="1360" height="5016" alt="…" loading="lazy"></div>
  <div class="s4-story-steps">
    <div class="s4-story-step">
      <picture class="s4-story-shot"><img src="step-1.webp" width="780" height="880" alt="…" loading="lazy"></picture>
      <div data-arrive><h2 class="s4-site-title">Months, Not Just Money</h2><p class="s4-site-lead">…</p></div>
    </div>
  </div>
</section>
```

## Edges

```html
<figure class="s4-bleed" data-drift><img src="embers.webp" width="1600" height="900" alt="…" loading="lazy"></figure>
<section class="s4-site-section" data-tone="strong" data-edge="full">…</section>
<div class="s4-edge-pair"><figure class="s4-bleed">…</figure><section class="s4-site-section" data-tone="low" data-edge="full">…</section></div>
```

## Parts and attributes

| Part | What it does | Options |
|---|---|---|
| `.s4-site-header` | lies on the cover, then is glass once the page has moved | `data-over` (the bar's name waits for the scroll, because the cover says it), `data-over="name"` (shown from the start); a `data-keep` button waits until the cover's own button has gone |
| `.s4-cover` | the first screen | `data-layout="screen"` (a screen of an app beside or under the words), `data-layout="beside"` (any picture, the words on the page), or neither (the words on the picture); `data-place="end | start | spread"` (where the words are); `data-shade="low | medium | high"` (one even tone over the picture) |
| `.s4-cover-title` | a title that fills its column | `--s4-fit`: the width of its longest line in em; the page checker names it when it is wrong. A word is never broken; a second line is a `<br>`. It fills its `.s4-cover-head`, which also works without a `.s4-cover` around it, for a first screen that is a drawing or type alone |
| `.s4-story` | a picture that holds while the steps pass | `data-long` on the picture: a tall one that travels with the steps; `data-shots` with a `.s4-story-shot` in each step: a closer picture for each on a phone, for anything with small words in it |
| `.s4-bleed` | a picture from edge to edge | `data-drift` (it settles from slightly larger as it passes); `--s4-bleed-ratio`, `--s4-bleed-ratio-wide`, `--s4-bleed-at` |
| `.s4-edge-pair` | a picture and a color, side by side from 840; under it the words come first and then their picture, whichever comes first in the markup | |
| `.s4-site-section[data-tone]` | a band of color | `data-edge="full"` (to both edges); `data-tone="strong"` (the accent itself, once a page) |
| `[data-arrive]` | words that fade in and rise a little as they come onto the screen | |
| `<html>` | a soft change between two pages that both link this pack; the header stays still. Put `<style>@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }</style>` before the stylesheets too: a browser that has not kept the stylesheet reads it too late | `data-page-change="plain"` turns it off |

## Do and do not

- **Words on a picture are measured** by the page checker at eight widths, icons too. When they fail it names the
  least `data-shade` that passes. Use two pictures, a tall one and a wide one with its subject at the end side; one
  picture stretched over both puts the words on the subject. What is cropped is cropped on the far side of the words.
- **The words and the button are on the first screen,** also on a phone whose browser bars take a fifth of it. The picture is not squeezed with the
  screen: on a short one it is cut at the side away from the words. So keep its subject clear of that edge.
- **A photo is not turned round** on a right-to-left page (it may hold a face, a hand or lettering), so from 840 its words stay on the left,
  where its calm part is. A screen of an app does change sides: give it a screen of the right-to-left app. `--s4-cover-at` moves the
  picture inside the cover (an `object-position`, the same in both directions).
- **In another language** measure `--s4-fit` again for the new title. In Arabic, Bengali, Japanese and other scripts with tall or square characters the title's line is 1.5 by
  itself, by `lang`. A character's typeface has Latin letters only: titles in another script come in the computer's own face.
- **In a framework** nothing wires it: a cover, a bar or a story that mounts works, and lets go when it leaves. From modules, `import 'orion/packs/scene'` after `orion/core`, with the
  stylesheets `orion/css/core`, `orion/css/sitekit` and `orion/css/scene`. It writes no words and sends no events.
- **On paper** the picture stands above the words and a story is laid out without the scroll. Nothing to add.
- **Never a gradient** as a shade, and never a shadow or an outline round a screen.
- **What moves follows the scroll and never steers it.** No snapping, no wheel handlers. With less motion, or in a browser
  without scroll timelines, the page is still and every word shows; there is no script in place of it.
- **A screen with small words** needs `.s4-story-shot` pictures at phone size: one whole piece of the app each, with its round corners, never cut. On a phone they go with their words. A whole desktop screen on a phone cannot be read.
- One filled action on the first screen. The bar's copy of it takes `data-keep`.

## Accessibility

The picture's `alt` says what it shows. The words are ordinary headings and paragraphs in reading order. The bar's waiting
button can always be reached by key, and shows when it has the focus. With no script the bar has its own ground, its name and its button from the start. `npm run test:scene` holds all of this in three browsers.

<!-- sheet
<header class="s4-site-header" data-over>…</header>
<section class="s4-cover"><picture class="s4-cover-picture"><img src="tall.webp" width="900" height="1600" alt="…"></picture><div class="s4-cover-words"><div class="s4-cover-head"><h1 class="s4-cover-title" style="--s4-fit: 2.82">Ashpan</h1></div><div class="s4-cover-foot">…</div></div></section>
~ cover: `data-layout` screen, beside; `data-place` end, start, spread · `.s4-story` with `.s4-story-picture` and `.s4-story-step` · `.s4-bleed` (`data-drift`) · `.s4-edge-pair` · `data-edge="full"` on a toned section · `data-arrive`
-->
