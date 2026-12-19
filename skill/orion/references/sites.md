# Orion websites

Hand-written (not generated). Moved here from SKILL.md in round 118. Open it when the job is a marketing page, product
home, portfolio, pricing, blog or docs: a **site**, not an app. Component markup for the site kit is in
`components.md#site`; fluid type and section rhythm in `typography.md` and `spacing.md`.

A marketing page, product home, portfolio, pricing, blog or docs is a **site**, not an app (decision 0057): start
from `landing.html`, `site.html`, `pricing.html`, `blog.html` (+ `article.html` per post) or `docs.html` and read
`components.md#site`. `body.s4-site`, no app shell, no nav bar or rail; the window scrolls.

- **Order for a product home:** split hero with the real product, logos, how it works (two or three feature rows),
  bento for the rest, one quote and numbers, FAQ beside its heading, one accent call-to-action band, footer.
- **Type:** one `h1` (`.s4-hero-title`), section titles `.s4-site-title` (h2), `.s4-site-lead` under them; site type
  is fluid, app type is not. Start-aligned; center only short blocks (a short hero, the pricing heading, a closing band).
- **One accent a page:** the featured plan, the call-to-action band, one bento cell or a cover. Toned bands are inset
  rounded blocks, never full-bleed stripes. Bento spans add up to 12 per row; equal grids use `data-columns`.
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
  filter, chart, board, rich inputs) loads `orion.min.css` and `orion.min.js` instead. Text outside Latin: use
  `inter-variable.woff2` with its own `@font-face` (same family name) after the stylesheet. Every page has the skip link, landmarks, a meta description, Open Graph tags and `theme-color`
  for light and dark. `data-density="roomy"` widens margins, gaps and section rhythm for content-heavy sites.
