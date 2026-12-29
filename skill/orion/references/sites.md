# Orion websites

Hand-written (not generated). Moved here from SKILL.md in round 118. Open it when the job is a marketing page, product
home, portfolio, pricing, blog or docs: a **site**, not an app. Component markup for the site kit is in
`components.md#site`; fluid type and section rhythm in `typography.md` and `spacing.md`.

**Plain Orion is the default for every app, dashboard, tool and ordinary site** (decision 0148): Inter, neutral surfaces, one
seed. A character (a brand's own typeface and colors) is an extra you add only when the person asks for a brand look or the site plainly calls for one, such as a restaurant
or an event. Never for a tool, and never because a page looks plain: a real screen or a good picture answers that.

A marketing page, product home, portfolio, pricing, blog or docs is a **site**, not an app (decision 0057): start
from `landing.html`, `site.html`, `pricing.html`, `blog.html` or `docs.html` and read `components.md#site`. A post
(each page a blog links to) is the site page below, not `article.html`, which is an app's own reading page. `body.s4-site`, no app shell, no nav bar or rail; the window scrolls.

- **Order for a product home:** split hero with the real product, logos, how it works (two or three feature rows),
  bento for the rest, one quote and numbers, FAQ beside its heading, one accent call-to-action band, footer.
- **Type:** one `h1` (`.s4-hero-title`), section titles `.s4-site-title` (h2), `.s4-site-lead` under them; site type
  is fluid, app type is not. Start-aligned; center only short blocks (a short hero, the pricing heading, a closing band).
- **One accent a page:** the featured plan, the call-to-action band, one bento cell or a cover. Toned bands are inset
  rounded blocks, unless the page uses the scene pack (below), where a band may reach both edges. Bento spans add up to 12 per row; equal grids use `data-columns`.
- **One accent job per screen (decision 0070):** one filled action and one accent selection (the navigation's) at rest; other selections neutral, other actions `elevated`, `tonal` or `text` (`data-color="neutral"` beside the main action, 0085); no pressed chip at rest; a connected button group's selection is neutral by itself (0082). The checker warns on a second filled action or accent selection, and on an accent tonal, elevated or text button in the filled main action's row or bar. A site header's action does not count (it is the hero's, kept in reach as the page scrolls). A second navigation (a
  docs sidebar) is quieter. A site header never opens with a nav item selected: the home page marks none; a page that is one of the header's destinations (pricing, the blog, docs) marks its own link `aria-current="page"`, as the templates do.
- **Pictures:** no network fetches, no gray boxes, no gradients. Show real Orion components in a phone or browser frame
  (`inert`, `role="img"`, an `aria-label`), covers set in type on a tone, or the media empty state. Real images get
  `width`, `height`, `loading="lazy"` below the first screen, inside a `.s4-media-box` with a ratio.
- **Glass** only on the site header (once content scrolls under it) and the phone menu panel. No shadows or outlines.
- **On a phone (decision 0121):** keep `viewport-fit=cover` (the templates have it): the header, the menu and the docs
  panel clear the status bar, the home indicator and the notch on their own. Everything you tap is 44 by 44 or more (a link
  inside a sentence aside); a page's own link list gets `min-block-size: var(--s4-size-touch-target)`. Fields keep 16px
  text (no compact density on a site's forms), or Safari zooms in when one is focused. The checker fails both.
- **Files (decision 0066):** link `inter-site.woff2` (preload), `orion.site.min.css`, the brand file, then
  `icons-site.js` and `orion.site.min.js` (both `defer`; copy `icons-solar.js` beside them for an icon the templates do not use): about 141 KB gzip in all, each file fetched once (`npm run test:network`). It has the site kit and what a site
  normally shows (buttons, groups, tabs, cards, lists, accordion, static table, stat, ring, meter, prose, code, field
  basics, chips, slider, menu, snackbar, tooltip, glass). A site that needs an app part (dialog, sheet, data table,
  filter, chart, board, rich inputs) follows "A site page with an app part" below. Text outside Latin: use
  `inter-variable.woff2` with its own `@font-face` (same family name) after the stylesheet. Every page has the skip link, landmarks, a meta description, Open Graph tags and `theme-color`
  for light and dark. `data-density="roomy"` widens margins, gaps and section rhythm for content-heavy sites.

## A site with one big picture (the scene pack, decision 0148)

`orion.scene.min.css` and `orion.scene.min.js` beside the site bundle add a cover, pictures and color from edge to edge, a picture that
holds while the words pass, and a soft change from page to page. Markup: `components.md#scene`. It works on plain Orion.

| The site | Start from | Use |
|---|---|---|
| a tool or an app with screens worth showing | `product.html` and its three pages | the cover with a screen, a story that walks through one screen, `.s4-edge-pair` for each feature. Plain Orion with the app's own seed |
| many small facts: plans, comparisons, logos, a long feature list | `landing.html`, `pricing.html` | the site kit as it is; no scene |
| a place, a thing or a person with a real photograph | `restaurant.html` and its two pages | the cover with a photo, a held picture, one or two edges |
| a brand that must not look like anyone else | the same, plus a character | `components.md#characters`; a new one: `characters.md` |

- **Screens as pictures:** take them of the real app at the size they will be read, in light and dark, with a phone-size one for phones. On the cover the screen is in the
  other mode than the page, so it stands clearly off it. Never a whole desktop screen on a phone: its words are too small.
- **Photos:** two of each cover, a tall one and a wide one with its subject at the end side, both with a calm part where the words go. The
  checker measures words and icons on them at eight widths, and names the least `data-shade` that passes.
- **At most one cover, one story and two edges a page**, with quiet sections between. A page where everything is big has nothing big on it.
- **Not in English:** set `lang`, link the words pack and the language's file as `languages.md` says, and measure `--s4-fit` again for the new title. A character's typeface has Latin letters only, so
  for a site in Arabic, Bengali or Japanese stay with plain Orion or bring a typeface that has the script.
- **What never bends:** proven contrast, one accent job a screen, no shadows and no outlines, glass only on what floats, never sharp, no
  gradient as a shade, nothing that takes the scroll, and a page that is whole with less motion.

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
  says this. Simplest, and the heaviest (about 200 KB gzip against the site bundle's 141).
- **Lean (lighter):** `orion.core.min.css` and `.js`, the `sitekit` pack (the website kit for a page on core) and the
  part's own pack. On a page that links core, `packs.mjs` prints the exact packs, and the page checker's lean-bundle check
  proves the list. Keep `icons-site.js` (with `icons-solar.js` beside it) and preload `inter-app.woff2`, which core's
  stylesheet names. Where several pages of a site need app parts, put them all on core and `sitekit`, so the site shares
  one stylesheet and one font file.

Never link a pack beside the site bundle, and never mix bundles on one page.
