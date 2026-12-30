# Log: Moondown (observatory site), built from the Orion skill alone

Read: about 180 KB of the skill. SKILL.md 16, sites.md 18, components.md about 48 (site, scene, characters, forms, text field, description list), tokens.md about 30, checker.md 11, setup.md 12, patterns.md 9, motion/color/type 11, dials 7, characters 6, writing 4, three templates about 30. On top of that I grepped the minified CSS four times.

## What cost me, most expensive first

1. **No way to look.** Step 5 says "look before you check", and the static half checks CSS lint, class names, icons and files. Nothing about layout, contrast, fit or overflow is known for this site. The skill has no plan for a session with no browser: no "do this by hand instead" list, no text-width helper for `--s4-fit` (I measured it with PIL and the woff2), no contrast script for a pair of roles. I wrote a stub DOM, a polygon previewer and an SVG previewer to see my own drawings. That was the largest single block of work that wasn't the site.
2. **"Should not look like every other website": is that a brand look or not?** sites.md says plain Orion is the default and a character only when "the person asked for a brand look", "never because a page looks plain". characters.md says the same. This request is the most common way a person says it, and neither file rules on it. I made a character (red accent in both modes, `field`'s titles). A sentence deciding this case is needed.
3. **The cover title only documented inside a cover.** `.s4-cover-title` needs an ancestor with `container-type: inline-size` (its size is in `cqi`). `.s4-cover-head` gives that; the docs never say so. A site whose first screen is a drawn piece and not a `<picture>` has no recipe: `.s4-cover` wants a picture, and the big title is the best tool Orion has. I read the minified scene CSS to find it and made my own container.
4. **A picker over a drawing has no guidance.** The year of nights is a slider on a drawing. The rules around it are in four places (patterns.md "Over a map" and "Pieces an app makes", dials.md "precise controls by the finger", motion.md) and none says what a custom slider owes: role, keys, value text, `touch-action`, focus ring token. The focus ring tokens are in tokens.md (line 376); I stopped reading at line 330 and wrote a needless fallback, my own fault.
5. **Tone for artwork in both modes.** "Fill with color roles" is easy for a floor plan. For a drawing with seven steps from day to night no set of roles runs light to dark in both modes, so I mapped roles by hand with `light-dark()`. The skill never mentions `light-dark()`, neither for nor against. The checker accepts it.
6. **A dark band on a page with a character loses the accent.** The character's file writes its roles on `:root` only; a region with `data-theme="dark"` takes Orion's plain dark roles. sites.md recommends exactly such a band. characters.md doesn't warn. I kept every accent out of that band.
7. **A site with no booking server.** The booking template (`restaurant-visit.html`) swallows the form and shows "Booked for tonight". That is a lie the skill teaches. There is no pattern for "this page writes a letter you send yourself", which is what a small place without a server needs.
8. **Dates.** "Rich inputs" and `<input type="date">` aren't in the site bundle, and sites.md's way out (switch the whole site to core plus packs) is heavy for one field. I left the field out and used previous/next with a link to the year.

## Smaller things

- SKILL.md says "read the row's files before you write anything" and gives a website only `sites.md`; that is not enough to build one. I also needed `components.md#site`, `#scene`, `#characters`, `#form`, `#text-field`, `dials.md`, `characters.md`, `setup.md` and `tokens.md`. sites.md names some of them in passing.
- The `workshop` character contradicts itself: its JSON says corners `round`, the table in components.md says "soft corners".
- characters.md points to "the four characters" for a look; the JSON files hold the best description of each and nothing says to open them.
- `characters.md` shows "two accents and nothing else" and a full character with a typeface, but not the case between them (titles set like `field`, own accents, no typeface). It works; I found out by trying.
- `sites.md`: "the page's CSS has no gradients" is in the middle of a paragraph about images. Easy to miss; the linter didn't get a chance to tell me because I removed mine first.
- `upgrade.mjs --init` records no character: `orion.json` says brand seed null, file null. The next upgrade won't know that `characters/moondown.css` has to be written again.
- `packs.mjs` tells a page with a character to link "the brand file" and never mentions the scene pack the page uses.
- Icons a site may use without the big file are not listed anywhere in reading distance; I read them out of `icons-site.js`.
- `.s4-visually-hidden` appears only inside two table examples in components.md; I guessed the name and confirmed it in the CSS.
- The header's action on the page it leads to: the templates drop it there, no rule says so.
- `m3color.js` is "copy beside them" for a site bundle and not in the scene-pack row of the same table. I copied it. Probably dead weight here.

## What helped most

- `sites.md`, "Art direction, before any markup" and "What makes a page generic". The question "what is true here and nowhere else" is where the year of nights and the title came from. The best page in the skill.
- "Never made up", with its list, and the order of honest picture sources. It settled the pictures in a minute.
- `characters.mjs`: a proven red in both modes and high contrast in one command.
- `restaurant-visit.html` as a skeleton for head, header, footer and form.
- The static checker reads linked stylesheets (I planted three faults, it named each) and answers in a second. It missed a wrong Title Case label I planted, which it says is a browser check.
- `s4-form`, the connected button group, `S4.util.copy`: used as written.

## Bent on purpose

- `role="slider"` on my own drawing and not `.s4-slider`: the drawing is the control.
- Artwork in `moondown.css` maps roles by mode with `light-dark()`.
- `.s4-cover-title` outside `.s4-cover`.
