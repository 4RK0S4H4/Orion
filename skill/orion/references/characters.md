# A character for a brand site

Hand-written (not generated). Open it when a site needs a brand's own look and none of the four characters fits
(`components.md#characters`). First ask whether it needs one at all: plain Orion with a seed is right for every app, tool, dashboard
and ordinary site.

**Two accents and nothing else?** A site whose light and dark are two different colors needs no typeface and no flat ground, only this:

```json
{
  "name": "kiln",
  "says": "One glaze, green with air and red without.",
  "corners": "soft",
  "light": { "seed": "#2f6b4f", "accent": "fidelity" },
  "dark": { "seed": "#a3382a", "accent": "fidelity" }
}
```

Between the two, with no typeface: add `"titles": { "weight": 600, "tracking": "-0.045em", "line": 0.86 }` for `field`'s very large, tight titles in Inter.

It keeps Orion's own neutral surfaces and Inter. Write it and link it as below; the page takes no brand file and no `seed` in `S4.theme` beside it. A
page that isn't on the scene pack can use it too.

## When to make one

Only when the person asks for a brand look, or the site plainly calls for one (a restaurant, a festival, a shop with a
face of its own), and `ember`, `poster`, `workshop` and `field` are all wrong for it. Never two on one site, and never one for an app.

## How

0. Look at the four that exist first (`components.md#characters`; what each is for stands in the `says` of its file, `assets/characters/<name>.json`): changing one's pictures and words usually goes further than a fifth set.
1. **Say it in one sentence**, about the brand and not the design: "a night market that has run since 1971". Every choice
   below must follow from it. If a choice would suit any brand, it is the wrong one.
2. **Pick one typeface** for the titles, open licensed (SIL OFL), as one `.woff2` with its license file, or none. Text stays Inter. It should come from the brand's world (a sign, a label, a machine), not from what looks striking. Look
   at the brand's real name in it at 390 wide before anything else.
3. **Write `my-brand.json`:**

```json
{
  "name": "night-market",
  "says": "Hand-painted signs under strings of bulbs.",
  "typeface": { "family": "Bowlby One", "file": "night-market.woff2", "license": "night-market-OFL.txt", "weights": "400", "fallback": "Impact, sans-serif" },
  "titles": { "weight": 400, "tracking": "-0.01em", "line": 0.95, "tail": 0.1 },
  "corners": "firm",
  "light": { "ground": "#ffe3b0", "ink": "#2a1206", "accent": "#a3260b" },
  "dark": { "ground": "#1d0d06", "ink": "#ffe9cf", "accent": "#ffb03a" }
}
```

| Key | What it takes |
|---|---|
| `titles.line`, `tail` | the line height of a title, and the room under it for g, p and y, in em. Too little and a tail touches the line below. Set the file's own ascent and descent to its letters first (about 0.8 and 0.24em, the same in `hhea`, `OS/2` typo and win; fontTools does it): browsers disagree on taller ones |
| `typeface.stretch`, `titles.stretch` | the widths a variable file has (`75% 100%`), and the one the cover's title is drawn at (`75%`) |
| `corners` | `round`, `soft` or `firm`. Never sharp |
| `light`, `dark` | either a flat page (`ground`, `ink`, and an `accent`), or Orion's own surfaces from a seed (`seed`, `accent`, `page`). The dark side always names its own color; it is never the light one turned down |
| `grounds` | up to two more flat colors, `second` and `third`, each in light and dark, for `data-ground` on a section |

4. **Prove it and write it:** `node <skill>/scripts/characters.mjs my-brand.json --out .` It works out every role from those few colors, checks every pair a page
   can put together, in light and dark, at standard and high contrast, and writes `night-market.css`. When a pair fails it says which and
   writes nothing. Move the color it names; never edit the stylesheet it writes.
5. **Link it** after `orion.site.min.css` and `orion.scene.min.css`, write `<html data-character="night-market">`, and preload the typeface. Keep the `.json` beside the `.css`: `upgrade.mjs --init` records both in `orion.json`, and the next upgrade writes the stylesheet again from it.
   A band with `data-theme="dark"` on a light page takes the character's dark side by itself, accent and all.
6. **Run the page checker.** It measures the title's room, the words and icons on pictures, and that the character is really loaded.
   Then look at the page in light and dark at 390 and 1280.

## What makes one good

- **It says one thing.** A face, a ground and an accent that all come from the same sentence. When you add a second idea, take the first out.
- **The dark side is its own room,** not the light one turned down: another ground, another accent.
- **The title does the talking.** Text, buttons, fields and lists stay as quiet as in plain Orion, so people can still use the page.
- **Pictures decide.** If the photographs are strong, choose the calmer face. If there are none, `poster` or `field` stand on type alone.

## What a character never changes

Proven contrast, one accent job on a screen, no shadows and no outlines, glass only on what floats, never sharp corners, the size of
what you tap, the focus ring, and how Orion moves.
