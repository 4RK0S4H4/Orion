# Review labs

Interactive pages used to make Orion's design decisions with the owner. They are **not** part of the design system,
but since decision 0048 they are **built with it**: the quiz UI (`lib/review.css`, `lib/review.js`) is the live Orion
bundle, so a decision made in one quiz shows in the next. What is being judged sits in a "Preview" well inside its
option card. Answers are saved in the browser so several labs can be worked through at once.

| Page | Decided |
|---|---|
| `motion-3.html` | Open (round 161, issue 226): How Things Close. Four questions: how a menu closes, how a panel closes, how a question closes back to its button, and how the bar for picked rows goes (today it has no way out). In every new option words and glass leave on one clock. Drafts in `lib/leaving.js`, scenes in `lib/motion-3.js`, held frame by frame by `npm run test:closing` |
| `sites-3.html` | Answered A in all five (round 154, decision 0148, built): Sites That Can Be Anything. Five questions: how a site opens, what may touch the edge of the screen, what moves as you scroll, from page to page, and how far a brand may go; on top, four invented one-page sites. Every phone is `sites-frame.html` on the live site bundle, drafts in `sites/` (rendered pictures, three open-licence typefaces with their licences), drawn by `lib/sites-frame.js` and `lib/sites-lab.js`. Its test went when it was answered; `npm run test:scene` holds what was built. |
| `review-look.html` | Answered 2026-12-24, shipped in round 153 ([0143](../docs/decisions/0143-the-look-of-3.md)); its pictures stay on release 2.3.0, but for the desktop windows. Round 147: Orion 3.0's look in seven questions: the page, the accent in the navigation, the phone's main button, the open and picked rows, icons, empty checkboxes and radios, desktop windows; then today against all of it together, which follows the answers. Its screens are `look-frame.html` and the real Desktop App template; the drafts are in `look.css`, `lib/look.js` and `lib/look-icons.js` |
| `review-copy-motion.html` | Answered 2026-12-16 (round 109): A, Shrink and Pop for the copy icon's change to the check; A, no flash on the copy box, only the icon moves ([0099](../docs/decisions/0099-copy-boxes.md) amended); shipped in the copy pack and the code block. The drafts `copy-motion.css` and `lib/copy-motion.js` stay for the lab. |
| `review-copy-boxes.html` | Open (round 0087): copy boxes, from the owner's request for values that are easy to copy, as eight direction questions, each option a working demo through `S4.util.copy`: the plain copy box, what you see after copying, fields you type in, Copy All Fields, copying from a table, the batch helper (list, Copy Next queue, paste in and copy out), keyboard for batch work on desktop, and generated text. Drafts in `copy-boxes.css` and `lib/copy-boxes.js` |
| `device-iphone.html`, `device-desktop.html` | Not quizzes: the device check (`docs/device-check.md`) as one card per step, Looks Right or Problem with a note, Copy Answers. Steps in `lib/device-steps.js` (edit that list for a later round), rendered by `lib/device.js` |
| `direction.html` | Superseded by design drafts (0020 accepted): the overhaul to Orion's own language (surfaces, corners, controls, depth, nav, type, motion, framework shape, token names) ([0020](../docs/decisions/0020-own-language.md)) |
| `states-shape.html` | States A (stock M3), Shape A (stock M3 Expressive), default color Mono |
| `motion.html` | Springs D (M3 Expressive) |
| `liquid-glass.html` | Not adopted: liquid glass (refraction + frost) was explored and shelved; 0004 glass stays ([0006](../docs/decisions/0006-liquid-glass.md)) |
| `liquid5.html` | Abandoned 2026-11-10: liquid glass over real pages via a mirror (a live copy of the content with the SVG lens filter on it), iPhone-safe ([0019](../docs/decisions/0019-liquid-glass-mirror.md)); phone page `liquid5-app.html` |
| `liquid4.html` | Open: the WebGL liquid glass over a real DOM page, using a snapshot of the page as the texture (needs the iPhone check) |
| `liquid3.html` | Open: glass with a magnified-rim copy of the content behind it (iPhone-safe, no WebGL) |
| `review-direction.html` | Superseded by [0023](../docs/decisions/0023-filled-and-pills.md): the owner kept the current direction, filled and pills (it restyles the old demo and no longer fits the new one) |
| `review-icon-set.html` | Open: icon set (Solar Bold Duotone today, Phosphor Duotone, Phosphor Bold Duotone); also switchable live in the showcase, Settings, Icon Style |
| `glass-playground.html` | Tool, not a quiz: tune the real glass (tint, blur, boost, edge, floating button tint) over three backdrops, with the live contrast guarantee; send the numbers back |
| `review-button-group.html` | Answered: E, Joined Capsule ([0026](../docs/decisions/0026-joined-capsule-and-accurate-glass-lab.md), superseded by 0059) |
| `review-button-group-2.html` | Answered 2026-11-17: A, Ink Track; pairs Same As The Take (issue 63, [0059](../docs/decisions/0059-button-groups-and-tabs.md), which also moved tabs to the navigation family). Its Keep card now shows the shipped Ink Track |
| `review-glass-glow.html` | Answered 2026-11-25 (decision 0080, issue 106): A "Softer", 60% strength with the depth scaled to the surface's height (15%, 3 to 12px); shipped in `glass.css` |
| `review-dialogs-motion.html` | Open: where a question appears (today, anchored to its button, a bottom card everywhere, in place first, growing from its source; phone and 1280 window) and one motion style for everything, glass included (today, one spring from the source, one spring with no scaling, liquid everywhere), plus a free note. Motion lab with the scrubber |
| `review-flat-glass.html` | Open (round 0067): a flatter glass edge, one thin even line all round floating glass instead of today's top and bottom rim with its glow: the edge (today, hairline, firmer line, hairline with today's glow), the line color (docked line or accent), and where it goes (floating only or docked too) |
| `review-lens-edge-2.html` | Open: the second lens edge, after the owner found the first rims too thick: a rim as thin as today's edge (1x or 1.5x) in a slightly different tone of the glass (lighter, darker, toward the accent), a gentle color lift behind it (none, 140%, 180%), with or without a faint glow |
| `review-lens-edge.html` | Open: a lens rim in place of today's glass edge (the body unchanged, an even band of clear glass that deepens what is behind it): overall with or without glow, width, strength, blur, docked bars |
| `review-window-icons.html` | Answered 2026-11-24: C, Line Duotone, no tile (issue 105, [0079](../docs/decisions/0079-window-controls-use-the-line-duotone-icons.md)) |
| `review-light-edge.html` | Open: how glass edges should read on light mode (today, hairline outline, shaded rim, edge shade); dark unchanged |
| `review-depth.html` | Open: how glass and the solid base combine as elevation (chrome only, three levels, one glass hero, glass sheet) |
| `review-edge-refract.html` | Open: glass rim line (clear rim that shows and brightens the backdrop; today, hairline, bright, wide) |
| `style2.html` | Open: button groups, sliders, phone sheets and glass edge looks |
| `style.html` | Open: alternative looks (less Material) for text fields, checkboxes, tables and tab headers |
| `icons.html` | Open: plain or boxed glyphs for add, close, check and menu (Solar Bold Duotone either way) |
| `transitions.html` | Unfold menus, container transform for dialogs, sheets and list-to-detail, shared axis between views, snackbars slide from the edge |

`lib/` holds the shared review tooling: `review.js` and `questions.js` (the questionnaire), `theme.js` (seed to M3 roles),
`springs.js` (spring presets as CSS `linear()` easings), `liquid-glass.js` (the liquid glass engine: WebGL2 refraction over a canvas backdrop everywhere, SVG `backdrop-filter` refraction in Chromium), plus copies of `m3color.js`, Inter and a few Solar icons. Once the
build exists, the labs will load these from the built assets instead.
