# Orion websites

Hand-written (not generated). Open it for any website: a tool's own site, a product, a shop, a story, a studio, plans, a blog or
docs. Component markup is in `markup.md` (site, scene), the whole story in `components.md#site` and `components.md#scene`; fluid type and section rhythm in `typography.md` and `spacing.md`.

## Contents

- Which site is it
- Art direction, before any markup
- Pictures: where they come from, honestly
- What makes a page generic, and what to do instead
- A tool's own site · A shop · A long story · A place, a thing or a person
- One big picture (the scene pack) · A dark mode with its own accent · A form with no server behind it, and dates
- The rules of a site page · Files
- A post · A site page with an app part

## Which site is it

**Plain Orion is the default** (decision 0148): Inter, neutral surfaces, one seed. A **character** (a brand's own title face and
colors) is an extra for a site whose person asked for a brand look, or that plainly calls for one, like a restaurant or a festival.
Never because a page looks plain: a real screen or a good picture answers that.

**"It should not look like every other website"** asks for an idea, not for a character. Answer it with "Art direction" below, on plain Orion: a first screen no other site could have, and one
piece drawn from what is true here. Make a character as well only when they describe a look (a color, a mood, a time, a sign, "like an old poster"), when they have a
brand that has one, or when the place itself sets a mood that the page has to share (a bar, a festival, a night under the stars). In doubt stay plain, and say in the hand-over that a character is possible.

| The site | Start from | What carries it |
|---|---|---|
| a tool or an app with screens worth showing | `product.html` and its three pages | the app's own screens |
| a product told in short sections, many small facts | `landing.html` | a drawing or a photo of the thing, then proof you really have |
| plans, documentation, an index of posts | `pricing.html`, `docs.html`, `blog.html` | the words and the figures; no big picture |
| a studio, a portfolio, a person | `site.html` | the work itself |
| a place, a thing or a person with a real photograph | `restaurant.html` and its two pages | the photograph |
| a shop | `site.html` or `product.html` for its frame, then "A shop" below | the products, all shown the same way |
| a long story, a report, a case study | `blog.html` for its frame, then "A long story" below | the text, with pictures where it turns |

A site is `body.s4-site`: no app shell, no nav bar or rail, and the window scrolls. A page behind the sign-in is an app: start it from an app template.

## Art direction, before any markup

Write these down in a few lines. They take ten minutes and decide more than the CSS does.

1. **What is true here and nowhere else?** The fact, the material, the place, the way they work. "The glaze is green with air and red without." The site is about that.
2. **What does the first screen show?** One picture or one sentence, not both at full voice. Say what a visitor knows after three seconds.
3. **What are the pictures** and who makes them (next section)? Choose this before the layout: the layout serves them.
4. **What is the pace?** List the sections with loud or quiet beside each. At most one cover, one story and two edges on a page, with quiet between: a page where everything is big has nothing big on it.
5. **What does it sound like?** Write the first headline in their voice. If a competitor could use it unchanged, write another.
6. **What is left out?** Name the sections you will not have. A site with four true sections beats one with nine filled ones.

Then lay out by that list. A template's order is a good default for its own kind of site, not a form to fill in.

## Pictures: where they come from, honestly

Take the first that is possible:

1. **The person's own photographs.** Ask for them early, and say which ones (the place at work, the thing in a hand, a face that agreed). Two of each cover: a tall one and a wide one, both with a calm part where the words go.
2. **Real screens**, for anything that is software. Run the app (or a page built from Orion's components with believable data) and take them with a browser at the size they will be read, in light and dark, and a phone-size one for phones. Never a whole desktop screen on a phone: its words are too small to read. A live component inside a `.s4-frame` (`inert`, `role="img"`, an `aria-label`) does the same without a file.
3. **A drawing of the thing itself** in SVG, filled with color roles (the fixed ones, `primary-fixed` and its family, when it must look the same in light and dark): the product, its section, the map, the curve. A diagram that explains beats a scene that decorates.
4. **Something you render**, when you have a tool for it: write the script, bake the result to WebP, keep the source beside the site.
5. **Type alone.** A strong sentence on a quiet page is better than a weak picture. Covers set in type on a tone work for a list of posts or books.

**Never made up:** reviews, ratings, customer names, logos of companies, press quotes, awards, numbers of users, team portraits, a
photograph of a place that isn't it. Leave the section out, or fill it with something true (how it is made, a price, a policy, a
drawing). A made-up name on a sample order inside a drawn screen is fine. When a page must show what will stand there, mark it in the
words ("Sample") and say so when you hand over.

No files from another address, no gray boxes, no stock pictures of people at laptops. Images have `width`, `height` and
`alt`, and `loading="lazy"` below the first screen, inside a `.s4-media-box` with a ratio or a `figure`. A picture that should melt into the page has
its own soft edge in the file (alpha in the WebP): the page's CSS has no gradients.

## What makes a page generic, and what to do instead

| You see | It says | Instead |
|---|---|---|
| "Streamline Your Workflow", "Built for Modern Teams" | nothing; it fits everybody | the fact from question 1, in plain words |
| three equal cards, each an icon, two words and a sentence | a list that nobody ranked | the one that matters large, with its picture; the others as a sentence or a list |
| a row of logos, stars and a round number of users | made up, or the same as next door | one real voice with its name, or none |
| the same section shape five times (words left, picture right) | a kit | change what carries each section: a figure, a sentence alone, a table, a picture edge to edge |
| a hero with a badge, a title, a lead, two buttons and a trust line | a template | a title, one sentence, one button; the rest where it is needed |
| an icon beside every heading | decoration | icons only where they are pressed or tell things apart |
| tinted bands and big numbers all the way down | shouting | white space, and one band |
| a brand color on every surface | the brand doesn't trust its content | gray and white, the color once a screen |

**The test:** cover the logo and the name. If the page could belong to another company in the same trade, go back to question 1.

## A tool's own site

What a buyer wants is to see it work. `product.html` does this with no character and the app's own seed: the cover with the real
screen in the other mode than the page (a dark screen on the light page stands off it without a line or a shadow), a story that walks down one screen and says what
each part is for, `.s4-edge-pair` for a feature, then the price in words. One screen explained well beats six in a grid.

- Say what it does in the headline, in the user's words ("Know What You Can Spend"), and to whom in the lead.
- The screens show believable data that agrees with itself on every page: the same customer, the same total.
- Show the dull good things too: how to get your data in and out, what it costs, who can see it.
- **Sign In** goes to the app; its form is `method="post"` (`product-sign-in.html`).

## A shop

There is no shop template; the pieces are all in the site bundle. A shop is quiet so that the products aren't.

- **The shelf:** `.s4-grid` of `figure`s or cards, every product shot the same way, on the same ground, at the same size. Name, price (`.s4-num`), and one fact that helps to choose. A tone per product fights the products.
- **A product page:** the pictures first and large, then name, price, the choices, one filled button, then what people ask before they buy (size, material, delivery, returns) as plain `.s4-dl` rows, not tabs that hide it.
- **Choices** are values: a connected button group for two to five sizes, radio rows when each has its own price or a sentence. A price that follows them rolls: `S4.transition.roll(el, '$27.00')`. Sold out stays visible, disabled, and says when it is back.
- **Adding** happens in place: the button's words change, the count in the header follows, and a snackbar offers Undo. Nothing slides over the page. Before you remove a line, `S4.util.release(line)` so the focus isn't lost.
- **The bag** is a page of its own with quantities and the total with delivery in it. Keep it in `localStorage` (`patterns.md`, "Saving data"). Paying is a task in steps: `checkout.html`, a page of its own on the app's files.
- Don't invent scarcity ("3 people are looking at this"), reviews or a crossed-out price. If there is no server behind it, say so when you hand over.

## A long story

- **The column** is `.s4-prose` at reading width ("A post" below). The title is the page's `h1`, a kicker above it, the date and the name under it. The text starts on the first screen of a desktop.
- **Pictures stand where the text turns,** not every three paragraphs. In the column: `figure.s4-figure` with a caption that adds something. For the one or two that deserve it, close the prose, put a `figure.s4-bleed` from edge to edge (scene pack) and open a new prose block. The words that belong to a picture stand right after it.
- **A change of scene** (night, another place, another voice) is a section with `data-theme="dark"`, `data-tone="low"` and `data-edge="full"`: the whole width goes dark, and every color in it still reads.
- **A quote** stands alone in the display face at title size, with who said it. One or two in the whole piece.
- **Notes in the margin** are the story's own piece: beside the paragraph from 1000 in a container query, right under it on a phone, never only on hover.
- **A held picture** (`.s4-story`) is for one thing explained in steps. If the steps don't refer to the picture, it is just slower reading.
- A face for the text changes on a region with `data-type-text` (`serif`, or `custom` with `--md-ref-typeface-plain` on the same element): setting the variable alone does nothing, because the type roles are worked out at the attribute.

## A place, a thing or a person

One photograph does the work: `restaurant.html`. The cover with the name on the calm part of the picture, then what people came
to find out (what there is, when, where, how to book) within one screen of scrolling. A quiet page around a strong picture is the look; the character, if any, is
in the title and the ground.

## One big picture (the scene pack, decision 0148)

`orion.scene.min.css` and `orion.scene.min.js` beside the site bundle add a cover, pictures and color from edge to edge, a picture that
holds while the words pass, and a soft change from page to page. Markup: `components.md#scene`. It works on plain Orion with any seed.

- **Bigger titles:** a site's `h1` stops at 57px. On a cover, `.s4-cover-title` fills its column up to 24rem; `--s4-fit` is the width of its longest line in em, and the checker says the number (with no
  browser: about 0.6 for each letter and space; too large only makes the title smaller). One a page, and short: a name, or two or three words.
- **The big title without a cover** (the first screen is a drawing, or type alone), with the scene pack linked: `<section class="s4-site-section"><div class="s4-cover-head"><h1 class="s4-cover-title" style="--s4-fit: 5.1">Moondown</h1><p class="s4-site-lead">…</p></div>…</section>`.
  `.s4-cover-head` is the box the title fills, also in a column of a grid. In a section with no such head it fills the section; in neither it has nothing to fill and takes the size of the window, which the checker fails.
- **Edge to edge** is `.s4-bleed` for a picture and `data-edge="full"` on a toned section. Never widen something by hand with viewport units: the scrollbar makes the page scroll sideways.
- **Words on a picture** are measured by the checker at eight widths, icons too. It names the least `data-shade` that passes: one even tone, never a gradient. Two pictures, a tall and a wide, so the subject is never under the words.
- **What moves follows the scroll and never steers it.** With less motion, or in an older browser, the page is still and whole.
- **The whole picture changes with the mode** only when the change is the content (day and night, before and after). Then draw it twice, and put the switch beside it with words that say what it does. Otherwise artwork stays the same in light and dark.
- **Not in English:** set `lang`, link the words as `languages.md` says, and measure `--s4-fit` again. A character's typeface has Latin letters only: for Arabic, Bengali or Japanese stay with plain Orion or bring a face that has the script.

## A dark mode with its own accent

`brand.mjs` and `S4.theme` take one seed for both modes. When light and dark are two different colors, write a small character file: it takes a color for each mode, needs no
typeface, and is proven when it is written. Never merge two brand files by hand: the next upgrade would undo it. `characters.md` has the file and an example ("Two accents and nothing else").

A part of the page with `data-theme="dark"` wears the character's own dark side, its accent included, and `data-theme="light"` its light side.

## A form with no server behind it

A small place often has only an email address. Then the page must not say "Booked", "Sent" or "Subscribed": nothing has happened yet.

- **The button says what it does:** "Write the Email", "Open in Mail". One line under it says who acts next: "It opens in your mail app for you to send. The table is yours when we answer."
- **The form writes the letter.** On `s4-submit`, `location.href = 'mailto:…?subject=' + encodeURIComponent(…) + '&body=' + encodeURIComponent(…)`, lines joined with `\r\n`. Show the words on the
  page as they are filled in, with a Copy button (`S4.util.copy`) for the many who have no mail app; a phone number beside it is the surest way in. `restaurant-visit.html` does the short form.
- **After it** a snackbar says only what is known: "Your mail app should open now."
- **With a server:** wait for the answer, then say "Booked". On an error keep what was typed and say what to do.
- No address yet? Say in the page's words that it is a sample, and in the hand-over that it needs one.

**A date** is not in the site bundle. In this order: the few dates that exist as a list or chips ("Fri, Nov 6"), which is best for anything with set evenings; a plain text field, "Which
night?", that a person will read; a real calendar only on a page put on the core, the `sitekit` and the `inputs` pack ("A site page with an app part"). A bare `<input type="date">` shows the browser's own picker, and the checker warns about it.

## The rules of a site page

- **Type:** one `h1` (`.s4-hero-title`, or `.s4-cover-title` on a cover), section titles `.s4-site-title` (h2), `.s4-site-lead` under them. Site type is fluid, app type is not. Start-aligned; center only something short (a pricing heading, a closing band).
- **One accent a page:** the featured plan, the call to action, one bento cell or a cover. Toned bands are inset rounded blocks; with the scene pack a band may reach both edges. Bento spans add up to 12 per row; equal grids use `data-columns`.
- **One accent job per screen (decision 0070):** one filled action and one accent selection at rest; other actions `elevated`, `tonal` or `text` (`data-color="neutral"` beside the main one, 0085); no pressed chip at rest. The header's action doesn't count: it is the hero's, kept in reach. A second navigation (a docs sidebar) is quieter.
- **The header opens with nothing selected** on the home page. A page that is one of its destinations marks its own link `aria-current="page"`, as the templates do, and leaves out the header's action when that action leads to the page itself.
- **The page's CSS has no gradients** and no shadows, on pictures too: a scrim is one even tone (`data-shade`).
- **Glass** only on the site header (once content scrolls under it) and the phone menu panel. No shadows, no outlines, no sharp corners.
- **On a phone (decision 0121):** keep `viewport-fit=cover`: the header, the menu and the docs panel clear the notch and the home indicator on their own. Everything you tap is 44 by 44 or
  more (a link inside a sentence aside); a page's own link list gets `min-block-size: var(--s4-size-touch-target)`. Fields keep 16px text (no compact density on a site's forms), or Safari zooms in. The checker fails both.
- **Room:** `data-density="roomy"` widens margins, gaps and section rhythm for sites that are mostly words.

## Files

The site bundle (decision 0066; what it weighs: `setup.md`): preload `inter-site.woff2`, link `orion.site.min.css`, then the brand file, then `icons-site.js` and
`orion.site.min.js` (both `defer`; copy `icons-solar.js` beside them for an icon the templates do not use; every name in `icons.md` works, and `packs.mjs page.html` says what to link, the scene pack and a character too). It has the site kit and what a site
normally shows: buttons, groups, tabs, cards, lists, accordion, static table, stat, ring, meter, prose, code, field
basics, chips, slider, menu, snackbar, tooltip, glass. A site that needs an app part (dialog, sheet, data table,
filter, chart, board, rich inputs) follows "A site page with an app part" below. Text outside Latin: use
`inter-variable.woff2` with its own `@font-face` (same family name) after the stylesheet. Every page has the skip link, landmarks, a
meta description, Open Graph tags and `theme-color` for light and dark. Opened straight from the disk, the browser may say that the preloaded font was refused; that goes away on a server.

## A post (blog, news, a case study)

A site's post is a site page: `body.s4-site`, the site's own header and footer, the site bundle and `inter-site.woff2`,
like the blog index it belongs to. The title is the page's one `h1`, in a text hero; the words are `.s4-prose` in a
column of reading width, which the page sets on its own wrapper (the site bundle has no reading-width attribute; `docs.html`
does the same for its main column):

```html
<main id="main">
  <section class="s4-site-section">
    <div class="s4-hero" data-layout="text">
      <div class="s4-hero-text">
        <p class="s4-kicker">Field Notes · March 2027</p>
        <h1 class="s4-hero-title">Marsh Samphire, and How to Wait for It</h1>
        <p class="s4-site-lead">One sentence that says what the piece is about.</p>
        <p class="s4-post-byline">By <b>Tom Ashdown</b> · 8 min read</p>
      </div>
    </div>
  </section>
  <section class="s4-site-section" data-space="compact">
    <article class="tw-post s4-prose">…</article>
  </section>
</main>
```

```css
.tw-post { max-inline-size: var(--s4-layout-content-reading); margin-inline: auto; }   /* 720: a comfortable line */
```

The hero title is the fluid site size; never the prose `h1`, which is a section heading inside the words. A picture goes
in a `figure.s4-figure` inside the prose, or a `.s4-media` between the two sections. The post's own links back (to the
index, to the next post) are site links, never an app bar's Back.

## A site page with an app part

The site bundle is a fixed set (above) and takes no pack on top: the packs are built against the lean core. A page that
needs a part the site bundle lacks (a rating, a pane, `.s4-states`, a dialog, a chart) has two ways, and the checker
accepts both:

- **Full (the default answer):** `orion.min.css` and `orion.min.js` with `icons.js` and `inter-variable.woff2`, in place of
  the site bundle. `node <skill>/scripts/packs.mjs page.html` on a site page names the parts the site bundle lacks and
  says this. Simplest, and the heaviest (`setup.md`, "What they weigh").
- **Lean (lighter):** `orion.core.min.css` and `.js`, the `sitekit` pack (the website kit for a page on core) and the
  part's own pack. On a page that links core, `packs.mjs` prints the exact packs, and the page checker's lean-bundle check
  proves the list. Keep `icons-site.js` (with `icons-solar.js` beside it) and preload `inter-app.woff2`, which core's
  stylesheet names. Where several pages of a site need app parts, put them all on core and `sitekit`, so the site shares
  one stylesheet and one font file.

Never link a pack beside the site bundle, and never mix bundles on one page.
