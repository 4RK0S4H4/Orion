# 0148: Sites that can be anything (2026-12-26)

**Status:** the owner's answers to the sites lab (`explore/sites-3.html`, round 154), built in the same round. Amends 0046, 0055, 0057 and 0066.

| Question | Answer |
|---|---|
| How a site opens | A: one picture, edge to edge |
| What may touch the edge of the screen | A: edge to edge |
| What moves as you scroll | A: the picture holds |
| From page to page | A: a soft change |
| How far a brand may go | A: a whole character |

The owner on the first real page, 2026-12-26: "the main purpose of Orion is more for tools and dashboards and websites, not necessarily for
branding. Although we definitely want this to be able to be used for any type of website."

## What was decided

1. **Plain Orion stays the default** for every app, dashboard and ordinary site. A character is used only when the person asks for a brand look or
   the site plainly calls for one, and never on a tool. The skill's `sites.md` opens with this.
2. **A pack of its own, `scene`** (`orion.scene.min.css` and `.js`), linked beside the site bundle. A site that does not link it is byte for byte as before.
3. **The cover** has three forms: a screen of the app beside or under the words, any picture beside the words, or a photo with the words on it. A photo comes as two pictures,
   a tall one and a wide one; what is cropped is cropped on the far side of the words. The shade is one even tone, never a gradient.
4. **Words and icons on a picture are measured** at eight widths, and the checker names the least shade that passes.
5. **What moves follows the scroll and never steers it.** It is written in CSS inside `prefers-reduced-motion: no-preference` and `@supports`. An
   older browser gets the still page, whole. A script in its place was not built: it would run on every scroll to give the same words a small movement.
6. **A phone gets its own picture for each step** when the picture has small words in it. A whole desktop screen cannot be read there.
   It is one whole piece of the app at real size, never cut, and it goes with its words instead of holding: a picture that held above them left screens with no words on them.
7. **Four characters** (`ember`, `poster`, `workshop`, `field`), each one file and one attribute, proven when they are written: every pair a page can put
   together, in light and dark, at standard and high contrast. A fifth is made by the written way in the skill's `characters.md`, with the same proof.
8. **A title that fills its column never breaks a word.** Its size comes from the column with 3% to spare, because engines measure the same letters a little
   differently. A typeface file states a line only as tall as its letters (ascent and descent together about 1em): browsers disagree on the taller ones,
   and a title's line would lie over the words below it.
9. **A picture and its words, one above the other, are always the words and then the picture** (`.s4-edge-pair` under 840), whichever side the picture has on a wide screen.

10. **The words and the button are always on the first screen.** At first a photo cover on a phone was never shorter than 208% of its width, to keep the words on the
    calm part. Safari with its bars shows 390 by 664, so the button fell under the fold and the bar's copy of it came, went and came again. The cover is one screen
    now, the picture keeps its height and is cut at the side away from the words, and the bar's copy waits until the cover's button has gone up past it.
11. **A photo is never mirrored** for a right-to-left page: it may hold a face or lettering. Its words stay on its calm side.
12. **Paper and a browser without scripts get a whole page too:** in print the picture stands above the words, because the dark colors are for screens only and
    a photo keeps its own; with no script the bar has its ground, its name and its button from the start.
13. **A form that holds a password is `method="post"`.** The first sign-in page here was not, and put the password in the address. The page checker fails it.

## What it amends

- **0046 (motion):** the eight patterns have times of their own. What is led by the scroll has none, so it is not one of them: it may be used only by the scene
  pack, only on transform and opacity, and `check:motion` allows it in that one file, where it reads the keyframes too. The change from page to page is Switch.
- **0055 and 0057 (dials, sites):** a brand's own title typeface and colors are one proven set on the whole page, not dials. A toned band may reach both edges with
  `data-edge="full"`; without it, it is an inset rounded block as before.
- **0066 (light sites):** "never a pack beside the site bundle" has one exception, this pack, which is written against the site bundle. It has its own
  budget, and so have a character's file and its typeface. No other limit changed.

## With the words, the languages and the frameworks of 3.0 (rounds 156 and 158)

- **The pack says nothing of its own.** Its script writes no word and sends no event, so there is nothing to translate and nothing to listen to.
- **A cover's title in another script** has a line of 1.5 and no letter spacing (Arabic, Bengali, Devanagari, Thai, Japanese, Korean, Chinese): 0.92 is for letters with nothing above or below them. `--s4-fit` is measured again, as for any new title.
- **The theme of a bar that lies on a picture waits in the markup** (`data-over-theme`) while the bar is glass over the page. It stood only in the script's memory, so a page that Turbo or htmx had kept while it was scrolled came back without it.
- **What makes the bar's button wait belongs to the cover's button,** not to the bar: in an app that changes the page under a bar that stays, the bar follows the new cover, and shows its button when there is none.
- **As a module** it brings the website kit, which the core does not hold: `orion/core`, then `orion/packs/scene`. It works under a strict security policy as it is.

## Not done, and why

- Giant words with no picture, and a site's own typeface without a character: both still work with what is there, and need nothing new.
- A third branded template: the owner's note above. The second template is a site for a tool.
