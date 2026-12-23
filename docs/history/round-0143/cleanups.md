# Round 143: cleanups from the fresh builds (decision 0135)

Branch `round143/cleanups`. The rest of the still-open list from the five fresh builds (round 141,
[`fresh-builds.md`](../round-0141/fresh-builds.md)), plus `NEXT.md` brought up to date for rounds 130 to 143. Round 142
(the scrollbar and `::selection`, decision 0134) ran beside it; nothing here touches either.

## 1. The bookshop's covers, and the checker gap

**Seen:** on the published page at 500 wide (dark), the home hero's middle cover cut "Lighthouse" at its edge. **Cause:**
the cover is a grid with one implicit `auto` column; an `auto` column grows to its longest word's min-content
(`overflow-wrap: break-word` does not lower min-content), so the title ran past the 2:3 cover and `overflow: hidden` cut
it. The build leaned on `hyphens: auto`, which needs a hyphenation dictionary Chromium on Linux does not have.
**Fix (the app's CSS, `skill/orion/evals/builds/site/bookshop.css`):** the cover's one column is `minmax(0, 1fr)`, the cover
is the box its type is set to (`container-type: inline-size`), and the title is `min(title-large, 16cqi)` (the author
`min(label-medium, 13cqi)`; the large book-page cover `min(headline-large, 16cqi)`): the longest word is about five of its
own em wide, so it fits whole. Under 600 the hero's stack and its covers take less padding. `hyphens: auto` is gone. **Seen once published:** the first
version shrank the hero's covers to slivers: the hero's frame centres what it holds (`justify-items: center`), and a cover
that is its own type box gives the stack no width of its own, so the stack shrank to its padding. The stack now fills its
frame (`inline-size: 100%`). Nothing failed in CI: the covers are `aria-hidden` decoration, which the one-glyph check skips,
and their text had shrunk with them, so nothing was cut. A screenshot caught it.

**Why the checker missed it:** nothing scrolled sideways and the cover kept its size, so the overflow check saw nothing; the
split-word check skips `hyphens: auto` text and anything `aria-hidden` (the hero's covers are decoration). **New check**
(`silent.mjs`, `clipped`; reported as "words cut by a box that clips"): a word a box with `overflow: hidden` or `clip` cuts
at its edge, part shown and part gone (more than 1.5px sideways, more than 40% of its height top or bottom), per line box of
the word. Not counted: words wholly outside the box (a folded part, a rolling number's other digits), an ellipsis or a line
clamp between the words and the box, the five truncation places of 0058, a box 2px or smaller (a visually hidden name),
the moving highlights' copies of their labels (`.s4-win`, the button group's ink, the tab and nav pills), collapsed parts,
anything a scroller holds (the walk stops at the first `auto`/`scroll` ancestor), and `html`/`body`. It reads `aria-hidden`
decoration, since the check is about what shows.
**Proof:** `tests/fixtures/bad-clipped-words.html` (three covers whose column grows to "Lighthouse", and a note of fixed
height whose fifth line is cut at the bottom) fails with both messages; `ok-clipped-words.html` (an ellipsis, a two-line
clamp, a 1px visually hidden name, a paragraph folded wholly away, covers set with container units) passes. `test:pages`
(every template, the Showcase, the hubs, the gallery and the examples) and `test:builds` (every eval build page in both
themes at both widths) stay clean with the check on: no false alarms.

## 2. Coffer's "Ctrl+Shift+P" on a phone

A shortcut hint on a control speaks to a keyboard, so the component hides it where the main pointer is a finger and nothing
hovers: `@media (hover: none) and (pointer: coarse)` hides `.s4-kbd` straight inside a button, icon button, FAB, chip, menu
item or any `data-cmd`/`data-shortcut` element (`components/desktop/desktop.css`). Keys in running text (`.s4-keys`) still
show. A tablet with a keyboard and no trackpad loses the hint too; the shortcut still works. The page checker's Title Case
reader also leaves `.s4-kbd` out of a label. **Proof:** `tests/regress.mjs` (round 143, 3): with a mouse the hint shows; at 390
with touch (Chromium) it does not, and keys in text do.

## 3. Stale docs

- `docs/foundations/glass.md` (and its skill copy): "items on glass are tints, never solid patches" now says the containers
  inside glass are tints and the one solid patch is a row you pick (0125); `spec.md`'s bullet says the same.
- `components/chip/chip.css`: the comment no longer says `data-elevated` swaps an outline for a level-1 shadow (it is a
  stronger fill; nothing has a shadow).
- The brand file: `brand.mjs` already wrote "right after Orion's stylesheet (orion.css, orion.min.css, orion.core.min.css or
  orion.site.min.css)"; only the two eval builds' old brand files still said "right after orion.css". They are regenerated
  with today's `brand.mjs` (same seeds and variants; today's file also writes Mono's where-you-are gray as `initial`, 0130,
  which the old file lacked), and `brand.mjs`'s own header names every bundle.
- `templates/chat.html` opened a new solid bubble with Emerge, which is for glass coming out of its cause (0091). A bubble is
  content opening in the thread, so it uses Reveal. (The chat eval build's own `app.js` does the same; the eval builds stay
  as their builders made them.)
- Rule 7 in `SKILL.md`: "Every collection in an app has its states … every list, table and pane an app loads" (the site
  bundle has no states script; the rule already said a site hides and shows its own `.s4-empty`).

## 4. Checker word lists and named colors

- **Title Case:** the page checker had two lists (`small`, which allowed "so" and "yet" lowercase, and `SMALL`, which matched
  `writing.md`), a particle list without "catch" ("Catch Up" warned) and read the letter in "A to Z" as the article.
  `skill/orion/scripts/titlecase.mjs` now holds the one list (`SMALL`, `PARTICLES`, `PARTICLE_VERBS`) and the one test
  (`caseProblems`); the page checker gives the page's labels to it in Node, and `check:words` imports it and fails when
  `SMALL` is not `writing.md`'s list word for word. Its self-test gained "Catch Up on Mail", "Title, A to Z", "Sort Z to A"
  (fine) and "Done so far" (a heading in sentence case). A name with a capital inside (iPhone) is no longer read as a
  lowercase word.
- **Named colors:** the CSS lint took only `white` and `black`. It now fails any of the 148 CSS named colors in a color
  property (color, background, border, fill, stroke, shadow, outline, caret, accent, column rule, text decoration and
  emphasis, scrollbar, and custom properties whose name says color), whole words, any case, outside `url()` and strings.
  `transparent`, `currentColor` and the system colors (`Canvas`, `ButtonText` …) pass. **Proof:** `bad-named-color.html`
  (red, RebeccaPurple, a custom property set to tomato; `url(red.png)`, `transparent`, `currentColor` and forced-colors
  `Canvas` beside them do not trip it). No template, example, eval build or lab page had a named color beyond the
  `white`/`black` already caught.

## 5. Messages: the speaker-change room

`.s4-message + .s4-message` from the other speaker got 8px; any app element between bubbles (a reaction row) cancelled it.
Two more selectors give the room past one element of the app's own (`:where(:not(.s4-message, .s4-thread-day))`); a day
has room of its own and gets none. Markup with bubbles side by side is unchanged. **Proof:** `tests/regress.mjs` (round 143,
1): 8px between speakers, 0 for the same speaker, 8px past a reaction row (it was 0), 0 for the same speaker past one, 0 after
a day. Core css 40958 -> 40983 bytes gzip (budget 45056).

## 6. A signup that is also a form

`.s4-site-signup` sat before `form.css` in the site bundle with the same specificity, so a `.s4-form.s4-site-signup` took
the form's column and its 16px gap. The signup's own rule is doubled (`.s4-site-signup.s4-site-signup`, `flex-flow: row
wrap`), so it wins and stays one row with its 8px gap. **Proof:** `tests/regress.mjs` (round 143, 2): a signup and a signup
that is also a `.s4-form` both lay out as one row, the button beside the field, 8px apart. Site css 43928 -> 43934 bytes gzip
(budget 45056).

## 7. Plan notes

`NEXT.md`: the plan section marks #34 to #40 done or where they stand, a new "Now" section lists rounds 130 to 143 with their
decisions, and the owner's open questions (versioning for removals, the dark Mono nav gray, standalone toggles, the rail's
section-title padding, two filled Pre-Order buttons on the landing page, "about three dials", a site page with one app part,
a third pane below 1600, states and rating in the site bundle, three icons, the picked day). 2.3.0 waits on the versioning
answer. The owner's installed skill may be older than the package ("78 components").

## Budgets (gzip, bytes)

| Bundle | Before (main c6a2fbc) | After | Budget |
|---|---|---|---|
| site css | 43928 | 43934 | 45056 |
| core css | 40958 | 40983 | 45056 |
| commands pack css | 3380 | 3421 | 12288 |
| sitekit pack css | 6642 | 6649 | 10240 |
| full css | 69141 | 69212 | 70963 |
| site js, core js | 30411, 38034 | unchanged | 30720, 40960 |
