# Characters

A character is a complete look for a brand: a typeface for its titles, its colors in light and in dark, its corners, its
title spacing (decision 0148). It is one file and one attribute. **Plain Orion is the default.** Use a character only when the
person asks for a brand look or the site plainly calls for one, such as a restaurant or an event. Never on an app, a tool or a dashboard.

```html
<html data-character="ember">
<link rel="stylesheet" href="orion.site.min.css">
<link rel="stylesheet" href="orion.scene.min.css">
<link rel="stylesheet" href="characters/ember.css">
```

The typeface is loaded by the character's file, so only the site that picks it pays for it. The files here are cut to the letters a site needs, and
their ascent and descent are set to their letters, so every browser puts a title's line in the same place.

| Name | What it is | Suits |
|---|---|---|
| `ember` | Warm and dark, with a sharp broken-letter face; firm corners | A restaurant, a bar, a cellar |
| `poster` | One flat color with two more beside it, very wide letters, round corners | A festival, a show, a launch |
| `workshop` | A soft paper ground, a sturdy face, round corners | A maker, a shop, a market |
| `field` | Black and white with very large titles in Inter; no typeface of its own | Research, an archive, an exhibition |

`data-ground="second"` and `"third"` on a section use the character's other flat colors, where it has them (`poster`).

Each one is a `.json` file here. `scripts/characters.mjs` writes the stylesheet from it, and refuses to when words, icons or
buttons do not reach their contrast on every surface in light and in dark, when the dark side has no color of its own, or
when the corners are sharp. To make another: the skill's `references/characters.md`.

## Accessibility

The colors are proven when the file is written, not by eye. A character changes no size of a control, no focus ring rule and
no motion.

<!-- sheet
<html lang="en" data-character="ember">
<link rel="stylesheet" href="orion.site.min.css"><link rel="stylesheet" href="orion.scene.min.css"><link rel="stylesheet" href="characters/ember.css">
~ a website with a brand look of its own; written by `characters.mjs` (`characters.md`)
-->
