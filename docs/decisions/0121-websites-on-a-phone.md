# 0121: Websites on a phone (2026-12-19)

**Status:** active. Built in round 122 for GitHub issue #32 ("Mobile pass on the website layouts (iPhone)"). Builds on
0057 and 0066 (the website kit and its header), 0088 (the glass edge) and the owner's answer of 2026-12-18 (apps keep the
bottom nav bar; websites keep the top bar with a menu). None of them changes.

## What was wrong
`tests/site-phone.mjs` measured every site page (the landing, blog, docs, pricing and site templates and the hub) as an
iPhone, 390 and 430 wide, with the safe areas a page drawn under the status bar gets (every site template asks for
`viewport-fit=cover`) and on its side. Before this round, in Chromium:
- **The menu covered the header and its own button** on the landing page (the announcement pushes the header down; the
  menu was fixed at 68px from the top) and on the studio page at 390 (its header is 88 tall there), so a second tap could
  not close it. The docs panel covered the Browse Docs button on every phone.
- **Under the status bar** (59px at the top) the header's logo, its kept action and the menu button sat behind the clock,
  at rest and stuck.
- **On its side** (812 wide, 50px each side) the hero, headings, plans, code blocks and the comparison table ran under the
  notch, and the menu and docs panel ran under the sides and past the home indicator.
- **Tap targets:** 10 to 17 per page under 44px: footer links (28 tall), the announcement's link (28), headings that are
  links (25 to 28) and the docs page's own edit link (16).
- Sideways scroll, text sizes (12px at the smallest, small print), fields (16px), the header's glass (solid at rest, glass
  with one line on its bottom edge once content is under it), tables at 390 and 430 and code blocks were already right.

## Decision
1. **The site header carries the top safe area** (`padding-block-start: env(safe-area-inset-top)`), so stuck it is glass
   under the status bar too. An announcement above it takes the inset on its own top instead, and runs on under the header
   by as much as the header hangs up over it, so at rest nothing doubles. Anchors scroll clear of the taller header, and
   the comparison table's sticky row sits under it.
2. **Side padding includes the side safe area:** `--_wrap` (the site's side padding) is at least
   `env(safe-area-inset-left)`. An iPhone's side insets are equal, so one value serves both sides.
3. **The menu and the docs panel open under the header and under the button that opened them, whichever is lower**:
   `site.js` sets `--_below` as one opens, so neither covers the header, its own button or an announcement. Both stop short
   of the home indicator and of the side safe areas. They are one rule now (`:is(.s4-site-menu, .s4-docs-nav)`).
4. **Everything you tap on a site page is at least 44 by 44 on a phone**, a link inside running text aside:
   - footer links are a full touch target (48 by 48 at least) under 840 wide or on a coarse pointer (a mouse on a wide
     page keeps the close list);
   - the announcement's link and a heading that is a link (a post, a project) take a 48px layer over them, as a button's
     `::after` does: no line moves and the focus ring stays on the words (padding grew the ring and cut it at the top of
     the page);
   - the docs template's edit link is `.s4-site-more`.
5. **A field on a site page has 16px text or more on a phone**, or Safari zooms the whole page in when it is focused (a
   compact density is for a desktop window).

## Proof
- `npm run test:sitephone` (CI: Chromium in `site-misc`, WebKit in the second WebKit shard) prints the table for every
  page and view and fails any of the above; the safe areas are simulated by serving each page under
  `/_inset/<top>,<right>,<bottom>,<left>/` and rewriting every `env(safe-area-inset-*)` to those pixels.
- The page checker (`skill/orion/scripts/phone.mjs`, its 390 view, site pages only) fails a target under 44 and a field
  under 16px: `tests/fixtures/bad-site-tap.html` and `bad-site-field.html`.

## Not changed
- The menu stays a floating glass panel under the header (0043: nothing slides in from an edge), not a full-screen sheet.
- Small print stays 12px (the body-small type step).
