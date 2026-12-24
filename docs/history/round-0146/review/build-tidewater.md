# Tidewater: build log

Three pages (`index.html`, `firing-212.html`, `winter-glazes.html`) built with only the packaged Orion skill (2.3.0).

**The idea.** A copper glaze comes out green if the kiln gets air and red if it doesn't. So the site's light and dark
are the kiln's damper: With Air is light and green, Without is dark and red, and nearly every picture is drawn twice and changes
with the page. The switch sits beside the pot, where it is an explanation, not a setting.

**What I drew.** 31 pictures, all from my own shaders (pots, tiles, kiln ports, estuary), baked to WebP; two of them also run
live (`tw-gl.js`): the estuary with its tide on a slider, and the view through the kiln's spyhole. SVG for the tide curve,
the kiln section and the mark. Sources in `_work/`.

## How much of the skill I read

About 200 KB: SKILL.md (21 KB), sites, dials, typography, color, motion, spacing, shape, elevation, checker, and parts of
setup, writing, patterns and components; then `brand.mjs`, the `site` and `blog` templates, and pieces of `orion.css` and `orion.js`
where the references stopped. I should not have needed the last three, but did (items 2, 3, 6).

## Where a rule or a file stopped something good

1. **One seed, both modes.** There is no way to give dark a different accent from light. The whole idea of this site
   depends on it. I ran `brand.mjs` twice (green, red) and wrote a merge script that takes the light blocks from one file
   and the dark from the other and joins the `light-dark()` pairs. The result works beautifully, including inside
   `data-theme` regions, but it means editing files headed "do not edit", and the next upgrade will not know about it.
   A `--dark-seed` flag on `brand.mjs` would be a few lines.
2. **No way to run a picture edge to edge.** `sites.md` keeps sections, bands and pictures inside the page width. A pot in an estuary
   needs the water to leave the screen. I used `margin-inline: calc((100cqi - 100vi) / 2)` in my own CSS plus
   `overflow-x: clip` on main (classic scrollbars make `100vi` too wide). Every picture-led site will invent this again.
3. **The biggest heading tops out at 57px** (`--s4-site-hero-size`), whatever the heading face. That is a product page's size. The story
   title runs at 1.95 times it, through `calc()` on the token. The dials have no "bigger".
4. **"No gradients" and pictures.** I needed the water to dissolve into the page. The fade is baked into each picture's alpha so the CSS
   has no gradient. The rule is right for buttons and wrong for pictures; it cost a bake for every crop.
5. **"No motion for decoration."** The water and the flame are still. I would have let the flame move slowly behind the spyhole; instead it moves
   when you drag the night. That turned out to be a better idea, so this one is a rule that helped by annoying me.
6. **State is 90 ms, and it is what a mode change gets.** The change from green to red is the site's best moment and it is
   over before you see it. No named pattern covers "the whole picture changes". I stayed inside the rule. This is the one place
   where the design is plainly worse.
7. **Artwork "does not change ground with the mode".** Bent on purpose: here the picture changing is the content.
8. **One accent band, one filled action, toned bands inset and rounded.** All held. They stopped me from tinting the shop's six spreads with each
   glaze's own colour. On reflection the tiles do that by themselves and the page is better quiet.
9. **The night in the story is an inset rounded slab,** because toned bands are never full width. I wanted dusk to take the whole
   screen. On a phone it reads as a card, which is the only place in the story that still feels like an interface.

## Unclear, wrong, missing or contradictory

- **`sites.md` assumes software.** "Show real Orion components in a phone or browser frame" is its first advice on pictures.
  Nothing for a site whose pictures are the point, for a shop (product, size, basket, reserve), or for a long story with figures, a pull quote and notes in the margin.
- **The checker warns about a colour that is right.** On two pages: "selected text in li … is rgb(172, 240, 218), not the
  theme's selection tone (secondary-container, #acf0da here)". Those are the same colour. I ran the comparison by hand in Chromium and both came
  back identical. False warning, still open.
- **The Title Case check flags units.** "250 g", "1 kg" and "5 kg" are warned about; "250 G" would be wrong. Needs a units
  exception. Still open, on purpose.
- **Budgets disagree.** `sites.md` says the site bundle is "about 141 KB"; `components.md` says 147 KB.
- **`.s4-prose` ignores a font set on it.** Setting `--md-ref-typeface-plain` on a region does nothing, because the type
  scale is resolved at `:root`. Nothing says so. I set the family and size on each paragraph with a class.
- **Name collision.** The `blog` template's sample brand is called Tidewater and uses a `tw-` prefix, exactly what I would have
  chosen from the brief. Same name, same prefix, different CSS: easy to paste one over the other.
- **How to reach the current mode is not in the references I read.** `S4.theme` has the setting (`system`), not the result. I read a
  custom property of my own (`--tw-shut`) to know which way the page actually is.
- **Opening the pages from disk prints font errors** for the preloads the template asks for (`crossorigin`). Harmless; the fonts still load.

## What I had to invent

The merged brand file; edge-to-edge pictures; stacked pictures that follow the mode, including inside a `data-theme` region; the tide table and road
status (two cosines, real enough to agree with itself on all three pages); the crate (localStorage, undo, reserve); a time, heat and tide stamp for the
story's margin; the hanging rail; the kiln diagram's numbered key; and a poster behind each live canvas for when there is no WebGL.

## What fought me

- `text-wrap` and Orion's own word binding sometimes leave a ragged line with one or two short words at the end of a paragraph. Fine in an app, noticeable in a story.
- Reading typography, dials and sites together to find out which of three places decides a heading's face, weight and size.
- Default `figure` margins are not reset, so a figure of my own was 40px narrower than it should have been on a phone until I looked.

## What was a pleasure

- **`data-theme="dark"` on a region just works,** accent, controls and all. The story's night, and the green pots inside the red kiln drawing, cost one attribute each.
- **The connected button group, slider, snackbar with Undo, `S4.transition.roll` and `S4.util.release`.** The shop's behaviour is about sixty lines and
  feels finished: prices roll, removing a line returns focus, reserve can be undone.
- **Phone and desktop from one page.** No sideways scroll from 320 to 1600 at any point.
- **Contrast.** Two accents, two modes, high contrast included, and I never chose a text colour.
- **The dials.** Firm corners, editorial headings, my own display face at regular weight and calm energy got the site most of the way out of looking like an app before I wrote a line of CSS.
- **The checker** is fast, names the rule and the decision, and found nothing I'd argue with except the two false warnings above.

## Checks

- Page checker, all three pages: **0 errors**. Warnings: 1 on `index`, 1 on `firing-212` (the false selection colour), 3 on `winter-glazes` (units).
- Looked at in light and dark at 390, 1280 and 1600; in light only at 320 and 820; and with scripts off (the story reads whole; the tide
  curve, the map's drawing and the lazy pictures need scripts or scrolling). Not tested in Safari, Firefox or on a real phone.
- Adding, removing, undo, reserve, an empty email, the damper and both sliders were driven in Chromium.
- The live drawings ran on software rendering only, so I can't say how smooth the sliders are on a phone.
- `S4.snackbar` "reserves" nothing: there is no server behind the crate, and the mail addresses use `.example`.

## Verdict

**Yes, I'd choose Orion for this, but for the half of the job you don't see.** Starting from nothing I'd have reached the same pictures, the same words and
the same layouts, probably with a slower, better change from green to red. I would not have reached the focus handling, contrast in both modes and both accents,
the phone menu, the undo, the field errors or the reflow in anything like the same time, and I'd have shipped without some of them.

What makes this site itself (the two weathers, the drawings, the big type, the water leaving the screen) came from outside Orion, and three of those four had to go around
it. Nothing in the skill encouraged them. A session that followed `sites.md` to the letter would have made a tidy product page about pots. Orion now
gets out of the way well enough; for work like this it doesn't yet help you want more.
