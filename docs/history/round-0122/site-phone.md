# Round 122: websites on a phone (GitHub #32, decision 0121)

Branch `round122/site-phone`. The owner reviews on an iPhone; this round measures every site page (body.s4-site: the
landing, blog, docs, pricing and site templates and the hub, `index.html`) as an iPhone and fixes what the measurements
found in Orion's site parts.

## How it is measured
`npm run test:sitephone` (`tests/site-phone.mjs`). There is no browser in the builders' sandbox, so it runs in CI: Chromium
in `site-misc`, WebKit (Safari's engine) in the second WebKit shard, and prints one table to the log.

- **Devices:** 390 x 844 (dark) and 430 x 932 (light), touch, the meta viewport honoured (`isMobile`), Safari's iPhone user
  agent, 3x pixels.
- **Safe areas, simulated:** a browser outside a real iPhone has no insets and Playwright cannot set them. The test serves
  each page under `/_inset/<top>,<right>,<bottom>,<left>/` and rewrites every `env(safe-area-inset-*)` in the CSS and pages
  it serves to those pixels: the same CSS with the numbers an iPhone would give it. Three profiles: **tab** (Safari in a tab,
  upright, no inset), **home** (a Home Screen page, or any page drawn under the status bar: 59 top, 34 bottom) and **side**
  (812 x 375, on its side and still under 840 so the menu shows: 50 left and right, 21 bottom). The log says how many
  `env()` were rewritten; a profile with insets that rewrote nothing fails.
- **What:** sideways scroll; every target under 44 x 44 (a link in running text aside; a button's 48px `::after` counts);
  the smallest text; fields under 16px (Safari zooms in when one is focused); headings that split a word; the header (its
  height, solid at rest, glass with one line on its bottom edge once content is under it, its logo and buttons clear of the
  safe areas, at rest and stuck); the menu and the docs panel at the top of the page and scrolled (under the header, never
  over it or its own button, inside the safe areas, glass with its edge, every row 44, closed by a second tap, a tap outside,
  Escape with focus back on the button, and a link); tables and code blocks (fit, or scroll inside their own box); the footer
  (clear of the home indicator); on its side, words under the notch.

## Before (Chromium, commit 8c3355a)
Menu cells: "ok <panel top>/<header bottom>". 177 problems.

```

| page         | view     | sideways | taps<44 | min text | fields<16 | words | header h rest/stuck | glass rest>stuck | header clear | menu top | menu scrolled | docs panel | tables  | code         | footer pad | notch |
|--------------|----------|----------|---------|----------|-----------|-------|---------------------|------------------|--------------|----------|---------------|------------|---------|--------------|------------|-------|
| landing.html | 390 tab  | ok       | 17      | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | FAIL     | FAIL          | -          | -       | -            | 84px       | -     |
| landing.html | 390 home | ok       | 17      | 12px     | 0         | ok    | 64/64               | solid>glass      | FAIL         | FAIL     | FAIL          | -          | -       | -            | 118px      | -     |
| landing.html | 430 tab  | ok       | 17      | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | FAIL     | FAIL          | -          | -       | -            | 84px       | -     |
| landing.html | 430 home | ok       | 17      | 12px     | 0         | ok    | 64/64               | solid>glass      | FAIL         | FAIL     | FAIL          | -          | -       | -            | 118px      | -     |
| landing.html | 812 side | ok       | 17      | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | FAIL     | FAIL          | -          | -       | -            | 61px       | 8     |
| blog.html    | 390 tab  | ok       | 11      | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | FAIL     | FAIL          | -          | -       | -            | 84px       | -     |
| blog.html    | 390 home | ok       | 11      | 12px     | 0         | ok    | 64/64               | solid>glass      | FAIL         | FAIL     | FAIL          | -          | -       | -            | 118px      | -     |
| blog.html    | 430 tab  | ok       | 12      | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | FAIL     | FAIL          | -          | -       | -            | 84px       | -     |
| blog.html    | 430 home | ok       | 12      | 12px     | 0         | ok    | 64/64               | solid>glass      | FAIL         | FAIL     | FAIL          | -          | -       | -            | 118px      | -     |
| blog.html    | 812 side | ok       | 15      | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | FAIL     | FAIL          | -          | -       | -            | 61px       | 2     |
| docs.html    | 390 tab  | ok       | 10      | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | FAIL     | FAIL          | FAIL       | fits    | scrolls,fits | 84px       | -     |
| docs.html    | 390 home | ok       | 10      | 12px     | 0         | ok    | 64/64               | solid>glass      | FAIL         | FAIL     | FAIL          | FAIL       | fits    | scrolls,fits | 118px      | -     |
| docs.html    | 430 tab  | ok       | 10      | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | FAIL     | FAIL          | FAIL       | fits    | scrolls,fits | 84px       | -     |
| docs.html    | 430 home | ok       | 10      | 12px     | 0         | ok    | 64/64               | solid>glass      | FAIL         | FAIL     | FAIL          | FAIL       | fits    | scrolls,fits | 118px      | -     |
| docs.html    | 812 side | ok       | 10      | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | FAIL     | FAIL          | FAIL       | scrolls | CUT,CUT      | 61px       | 13    |
| pricing.html | 390 tab  | ok       | 16      | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | FAIL     | FAIL          | -          | fits    | -            | 84px       | -     |
| pricing.html | 390 home | ok       | 16      | 12px     | 0         | ok    | 64/64               | solid>glass      | FAIL         | FAIL     | FAIL          | -          | fits    | -            | 118px      | -     |
| pricing.html | 430 tab  | ok       | 16      | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | FAIL     | FAIL          | -          | fits    | -            | 84px       | -     |
| pricing.html | 430 home | ok       | 16      | 12px     | 0         | ok    | 64/64               | solid>glass      | FAIL         | FAIL     | FAIL          | -          | fits    | -            | 118px      | -     |
| pricing.html | 812 side | ok       | 16      | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | FAIL     | FAIL          | -          | CUT     | -            | 61px       | 10    |
| site.html    | 390 tab  | ok       | 13      | 12px     | 0         | ok    | 88/88               | solid>glass      | ok           | FAIL     | FAIL          | -          | -       | -            | 84px       | -     |
| site.html    | 390 home | ok       | 13      | 12px     | 0         | ok    | 88/88               | solid>glass      | FAIL         | FAIL     | FAIL          | -          | -       | -            | 118px      | -     |
| site.html    | 430 tab  | ok       | 13      | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | FAIL     | FAIL          | -          | -       | -            | 84px       | -     |
| site.html    | 430 home | ok       | 13      | 12px     | 0         | ok    | 64/64               | solid>glass      | FAIL         | FAIL     | FAIL          | -          | -       | -            | 118px      | -     |
| site.html    | 812 side | ok       | 13      | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | FAIL     | FAIL          | -          | -       | -            | 61px       | 9     |
| index.html   | 390 tab  | ok       | 0       | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | FAIL     | FAIL          | -          | -       | -            | 41px       | -     |
| index.html   | 390 home | ok       | 0       | 12px     | 0         | ok    | 64/64               | solid>glass      | FAIL         | FAIL     | FAIL          | -          | -       | -            | 75px       | -     |
```

What the failures were: the menu opened at a fixed 68px, so it covered the header and its own button on the landing page
(the announcement pushes the header to 180) and on the studio page at 390 (header 88 tall); the docs panel covered Browse
Docs; under the status bar the header's logo and buttons sat behind it; on its side, the hero, plans, code blocks and the
comparison table ran under the notch and the menu under the sides and past the home indicator; 10 to 17 targets a page
under 44 (footer links 28 tall, the announcement's link 28, headings that are links 25 to 28, the docs page's own edit
link 16). Sideways scroll, text sizes (12px smallest, the small print), fields, the header's glass rules, tables at 390 and
430, the hero and the footer's bottom room were already right. (Menu rows "under 44" in this run counted only the drawn
box; the test now counts a button's 48px hit area there as everywhere else.)

The first WebKit run stopped on a test bug (a tap outside followed a link); it has no before table.

## After (commit 627800c; CI run 50521887549, all jobs green)
Chromium, 0 problems (WebKit the same, 0 problems; its docs panel opens at 132 under the Browse Docs button, Chromium's at
99 to 119):

```
media: (pointer: coarse) true, (hover: none) true (what a phone reports)
menu: "ok <panel top>/<header bottom>"; header h: its height at the top of the page / stuck after a scroll; footer pad: from its last line to the bottom of the page.

| page         | view     | sideways | taps<44 | min text | fields<16 | words | header h rest/stuck | glass rest>stuck | header clear | menu top   | menu scrolled | docs panel | tables | code         | footer pad | notch |
|--------------|----------|----------|---------|----------|-----------|-------|---------------------|------------------|--------------|------------|---------------|------------|--------|--------------|------------|-------|
| landing.html | 390 tab  | ok       | 0       | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | ok 184/180 | ok 68/64      | -          | -      | -            | 84px       | -     |
| landing.html | 390 home | ok       | 0       | 12px     | 0         | ok    | 123/123             | solid>glass      | ok           | ok 302/298 | ok 127/123    | -          | -      | -            | 118px      | -     |
| landing.html | 430 tab  | ok       | 0       | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | ok 184/180 | ok 68/64      | -          | -      | -            | 84px       | -     |
| landing.html | 430 home | ok       | 0       | 12px     | 0         | ok    | 123/123             | solid>glass      | ok           | ok 302/298 | ok 127/123    | -          | -      | -            | 118px      | -     |
| landing.html | 812 side | ok       | 0       | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | ok 140/136 | ok 68/64      | -          | -      | -            | 61px       | ok    |
| blog.html    | 390 tab  | ok       | 0       | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | ok 68/64   | ok 68/64      | -          | -      | -            | 84px       | -     |
| blog.html    | 390 home | ok       | 0       | 12px     | 0         | ok    | 123/123             | solid>glass      | ok           | ok 127/123 | ok 127/123    | -          | -      | -            | 118px      | -     |
| blog.html    | 430 tab  | ok       | 0       | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | ok 68/64   | ok 68/64      | -          | -      | -            | 84px       | -     |
| blog.html    | 430 home | ok       | 0       | 12px     | 0         | ok    | 123/123             | solid>glass      | ok           | ok 127/123 | ok 127/123    | -          | -      | -            | 118px      | -     |
| blog.html    | 812 side | ok       | 0       | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | ok 68/64   | ok 68/64      | -          | -      | -            | 61px       | ok    |
| docs.html    | 390 tab  | ok       | 0       | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | ok 68/64   | ok 68/64      | ok 99/64   | fits   | scrolls,fits | 84px       | -     |
| docs.html    | 390 home | ok       | 0       | 12px     | 0         | ok    | 123/123             | solid>glass      | ok           | ok 127/123 | ok 127/123    | ok 158/123 | fits   | scrolls,fits | 118px      | -     |
| docs.html    | 430 tab  | ok       | 0       | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | ok 68/64   | ok 68/64      | ok 103/64  | fits   | scrolls,fits | 84px       | -     |
| docs.html    | 430 home | ok       | 0       | 12px     | 0         | ok    | 123/123             | solid>glass      | ok           | ok 127/123 | ok 127/123    | ok 159/123 | fits   | scrolls,fits | 118px      | -     |
| docs.html    | 812 side | ok       | 0       | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | ok 68/64   | ok 68/64      | ok 119/64  | fits   | fits         | 61px       | ok    |
| pricing.html | 390 tab  | ok       | 0       | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | ok 68/64   | ok 68/64      | -          | fits   | -            | 84px       | -     |
| pricing.html | 390 home | ok       | 0       | 12px     | 0         | ok    | 123/123             | solid>glass      | ok           | ok 127/123 | ok 127/123    | -          | fits   | -            | 118px      | -     |
| pricing.html | 430 tab  | ok       | 0       | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | ok 68/64   | ok 68/64      | -          | fits   | -            | 84px       | -     |
| pricing.html | 430 home | ok       | 0       | 12px     | 0         | ok    | 123/123             | solid>glass      | ok           | ok 127/123 | ok 127/123    | -          | fits   | -            | 118px      | -     |
| pricing.html | 812 side | ok       | 0       | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | ok 68/64   | ok 68/64      | -          | fits   | -            | 61px       | ok    |
| site.html    | 390 tab  | ok       | 0       | 12px     | 0         | ok    | 88/88               | solid>glass      | ok           | ok 92/88   | ok 92/88      | -          | -      | -            | 84px       | -     |
| site.html    | 390 home | ok       | 0       | 12px     | 0         | ok    | 147/147             | solid>glass      | ok           | ok 151/147 | ok 151/147    | -          | -      | -            | 118px      | -     |
| site.html    | 430 tab  | ok       | 0       | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | ok 68/64   | ok 68/64      | -          | -      | -            | 84px       | -     |
| site.html    | 430 home | ok       | 0       | 12px     | 0         | ok    | 123/123             | solid>glass      | ok           | ok 127/123 | ok 127/123    | -          | -      | -            | 118px      | -     |
| site.html    | 812 side | ok       | 0       | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | ok 68/64   | ok 68/64      | -          | -      | -            | 61px       | ok    |
| index.html   | 390 tab  | ok       | 0       | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | ok 68/64   | ok 68/64      | -          | -      | -            | 41px       | -     |
| index.html   | 390 home | ok       | 0       | 12px     | 0         | ok    | 123/123             | solid>glass      | ok           | ok 127/123 | ok 127/123    | -          | -      | -            | 75px       | -     |
| index.html   | 430 tab  | ok       | 0       | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | ok 68/64   | ok 68/64      | -          | -      | -            | 41px       | -     |
| index.html   | 430 home | ok       | 0       | 12px     | 0         | ok    | 123/123             | solid>glass      | ok           | ok 127/123 | ok 127/123    | -          | -      | -            | 75px       | -     |
| index.html   | 812 side | ok       | 0       | 12px     | 0         | ok    | 64/64               | solid>glass      | ok           | ok 68/64   | ok 68/64      | -          | -      | -            | 46px       | ok    |
```

The header is 123 tall in the home profile (59 inset + 64) and the menu opens under it; on the landing page at the top it
opens at 184 under the header that the announcement pushed to 180, and at 302 in the home profile. The studio page's header
is 88 at 390 in CI's fonts: its kept action and the menu button wrap under the logo (the bar's narrow-screen fallback, issue
78; Futura is not on the CI runner, so an iPhone may differ).

## What changed (Orion's site parts, decision 0121)
- `site.css`: the header carries `env(safe-area-inset-top)`; an announcement above it takes the inset on its own top and
  runs on under the header by as much as the header hangs up over it (`margin-block-start: calc(-1 * inset)`), so at rest
  nothing doubles. `--_wrap` (side padding) is at least the side inset. Anchors (`scroll-padding`) and the comparison
  table's sticky row clear the taller header (a duplicate of that sticky rule in the phone query is gone).
- `site.css` + `site.js`: the menu and the docs panel are one rule, fixed at `--_below` + 4px, which `site.js` sets as one
  opens: the lower of the header's bottom and its own button's bottom. They stop short of the home indicator and inside
  the side insets.
- Targets: footer links take `min-block-size` and `min-inline-size: var(--s4-size-touch-target)` under 840 wide or on a
  coarse pointer; the announcement's link and a heading that is a link take a 48px `::after` layer (as a button does; inline
  padding grew the focus ring and the suite caught it cut off at the top of the page); the docs template's edit link is
  `.s4-site-more`.
- The page checker: `skill/orion/scripts/phone.mjs` (site pages at 390): a target under 44, a field under 16px.
  Fixtures `bad-site-tap.html`, `bad-site-field.html`.

Budgets: site css 43.6 -> 43.7 KB gzip of 44 (44649 -> 44744 bytes), site js 28.8 -> 28.9 KB of 30 (29501 -> 29544); core
untouched.

## Noticed, not changed
- The page checker's 390 view (`isMobile`, `hasTouch`) does not match `(pointer: coarse)` in Chromium, while the site phone
  test's contexts (the same options plus Safari's user agent and a screen size) do. Footer links take their full target under
  840 wide as well, so both agree; a rule that reads `pointer: coarse` (the table hint) is seen as a desktop by the checker.
- Playwright's `tap()` on a button in a stuck sticky header scrolls the page back towards the header's place in the flow
  (Chromium), which no finger does; the test taps where the button is drawn instead.
