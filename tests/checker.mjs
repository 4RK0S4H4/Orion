#!/usr/bin/env node
/* Orion checker proofs (round 0059, decision 0067): a rule is only a rule if a known-bad page fails it. Runs the page
   checker (skill/orion/scripts/check.mjs) over the pages in tests/fixtures and expects each to fail with the named
   message, so the claim "the checker catches it" is regression tested; then proves the dial values at runtime:
   S4.theme with a value off a dial's list warns, names the allowed values and writes nothing; every key in S4.theme.keys takes every
   value S4.theme.dials lists, and a seed that is no color, a bad surfaces and an unknown key warn and change nothing (issue 108).
     bad-words.html     a table nothing wraps or stacks, squeezed at 390 until its words break across lines
     bad-fab-rail.html  a .s4-fab straight in .s4-nav-rail, squeezed to a box one glyph wide
     bad-nav-pill.html  five destinations at 390 with the highlight's corner at half its height: a circle "Settings" pokes out of
     bad-dial.html      data-scale="roomy" and data-corners="square" on <html>
     bad-icons.html     a lean page that loads icons.js (every set) without switching sets (issue 109)
     bad-nav-hover.html / bad-nav-hover-box.html  a tab's hover layer that is the icon chip, or narrower than the selected highlight (issue 81)
     bad-rail-motion.html  a rail whose labels follow its moving edge and wrap mid-motion (issue 70)
     bad-motion-late.html / -snap / -shape / -grip  a rail's tree dropped after the collapse, a name dropped before it moves,
                        rows cut square by the moving edge, a grip lit mid-motion (round 0067, issues 135, 136, 138)
     bad-emerge-scale / -size / -side / -plain.html  a menu whose words scale, whose glass opens with its height, whose
                        glass grows from the side away from its button, and that only fades (decision 0091)
     bad-question.html  a question a button opened that sits at the bottom of a wide window, not by its button (decision 0090)
     bad-question-centre.html  a question centred in the window (decision 0090)
     bad-question-answers.html  a question whose Cancel wears a red accent and whose Delete is pale (decision 0141, GitHub #47)
     bad-confirm-words.html  a dialog that asks "Are you sure?" with No and Yes, an inline confirm that answers OK (decision 0120)
     bad-fab-fold.html  an extended FAB whose label wraps letter by letter as it unfolds (issue 190)
     bad-switch-clip.html  tabs whose panels slide outside their card during Switch (issue 192)
     bad-switch-bar.html   a line over the tabs that goes at once as they switch (decision 0145)
     bad-switch-late / -empty / -wrap / -far.html  tabs whose new words wait for the old panel, leave a frame with no words, re-wrap as they come, or come from too far and drop (decision 0145)
     bad-select-place.html  a select whose list starts 12px in from its field (issue 193)
     bad-fab-rest.html  an extended FAB whose label wraps at rest, "New / Note" beside its icon (issue 200)
     bad-leave-glass.html  a menu whose glass shrinks and fades while its words still show (issue 202)
     bad-leave-apart.html  a menu whose words go first and leave its glass standing empty (issue 226, decision 0153)
     bad-tap-ring.html  a menu item that draws a ring when a tap opened its menu (issue 201)
     bad-cover-words / -icon / -gradient / -fit / -title-alone.html, bad-character.html, bad-scroll-taken / -snap.html, bad-still-words.html  a site's scene: words or a
                        menu icon its picture hides, a gradient as shade, a title that is cut, a character that is not loaded, a page that takes the scroll, words that wait for a motion that never comes (decision 0148)
     bad-title-covered.html  a button on a card's title, and Back on the bar's title once a page is open; a link stretched over a card is fine (round 159)
     bad-password-get.html  a password field in a form that is not method="post", so it lands in the address (decision 0148)
     bad-scroll-led.css  (check:motion) a size and a filter that the scroll leads (decision 0148)
     bad-bend-flat.html  (check:motion) a chevron that flips over flat with rotateX (issue 191)
     bad-swap.html      a toggle whose label changes with nothing moving (decision 0093)
    ok-live-log.html / bad-live-log.html  a page whose log and clock go on by themselves, and the same with a line the menu writes late (round 162)
    ok-view-chip.html / loud-view-chip.html  a saved view's chip in the neutral pick's fill, and in the accent (round 162)
    ok-swap-slow.html  known-good: the same toggle with a real cross-fade, on a page stalled past the end of it (round 146)
     bad-slider-glass.html  a held slider thumb that turns to glass (decision 0095)
     bad-slider-chip-off.html  a slider's value bubble that is not centred over its thumb (decision 0095)
     bad-slider-chip-cut.html  a slider flush to the screen whose value bubble is cut by its edge (decision 0095)
     bad-slider-chip-late.html  a slider bubble whose number fades in behind a moving finger (decision 0093)
     bad-slider-fill.html   a slider fill that is not in step with its thumb while dragged (decision 0093)
     bad-slider-lag.html    a slider with stops whose thumb lags a fast drag (decision 0096)
     bad-slider-snap.html   a slider with stops that snaps to its stop while held, with no pull toward the finger (decision 0098)
     bad-slider-follow.html a slider with stops whose thumb sits on the finger between stops (decision 0098)
     bad-switch-knob-size.html / -color / -checked / -stuck / -glass.html  a switch knob that changes size mid-travel, one that is not the accent while touched (unchecked) or on-primary (checked), one that keeps the on look after it arrives at off, and a glass one (decision 0100)
     bad-selection-docked.html  a selection bar docked in the top app bar (decision 0097)
     bad-slider-roll.html   a slider readout that rolls while the thumb is dragged (decision 0093)
     bad-slider-twice.html  a slider value shown in its row and its glass bubble at once (decision 0093)
     bad-ua-border.html  a .s4-* button with no border reset, drawing the browser's 2px outset border (decision 0023)
     bad-cursor.html    an expand that puts the cursor in its reply field when it opens (decisions 0049, 0087, issue 137)
     bad-window-controls.html  small window controls with a gap to the window's top and end edges (decision 0072)
     bad-window-inset.html     Close's layer nearer the window's end edge than its top edge, Minimize inset differently (decision 0077)
     bad-clipboard.html a bare clipboard.writeText (page checker and npm run check:clipboard; decision 0073)
     bad-swipe.html, bad-grip.html  a swipe action nothing can focus, a column grip covered by the next header (decision 0076)
     bad-select.html                a multi-select listbox and grid that the selection model does not drive (decision 0078)
     bad-clipboard-marker.html  a second call under the helper's exemption marker (decision 0076)
     bad-clipboard-write.html  rows written as a ClipboardItem by hand, not through S4.copy.write (decision 0099)
     bad-copy-box.html  a copy box drawn as a div, and one with no value to copy (decision 0099)
     bad-clipped-words.html  a long word cut at a small cover's edge, a line cut at a fixed box's bottom (round 143);
                        ok-clipped-words.html is known-good (an ellipsis, a line clamp, a hidden name, covers set to their width)
     bad-named-color.html  red, RebeccaPurple and tomato in app CSS (transparent, currentColor, system colors pass; round 143)
     bad-overfull.html  a control whose label is wider than its box (decision 0073)
     bad-row-ring.html  a focused data-table row drawn with the row's own outline, under its pinned cells (issue 113)
     bad-press-seam.html  a fused multi-select option whose press layer keeps the fill's square seam (issue 118, decision 0025)
     bad-edge.html      a FAB with the old lit rim and glow, a floating toolbar with a line on its top only (decision 0088)
     bad-edge-color.html  a fixed white glass line on a light FAB (dark mode) and a light panel: the line cannot show (issue 141)
     bad-edge-solid.html  a glass line drawn round glass that is solid (data-glass="off"): the line goes with the glass (issue 142)
     bad-nav-200.html, bad-dirflip.html, bad-long-slot.html  proofs for the reach passes reflowz, dirflip and long320 (decision 0073)
     bad-stamp.html     <meta name="orion"> says 0.9.0 but the page loads this version (decision 0075)
     bad-checkbox-round.html  checkboxes drawn as circles beside a radio (GitHub #8)
     single-file.src.html  a framework app's single-file build: orion.core.min.css and a brand file inlined with no banner,
                        #0000 for transparent, a library's .writeText( and a minified marked copy helper; only the app's one
                        hand-written transition may be reported (GitHub #4, #13)
     ok-clipboard-library.html, ok-clipboard-minified.html  known-good: a library's own writeText method, and a copy helper
                        marked with the legal-comment marker, minified onto one line (GitHub #13)
     loud-screen.html   two filled actions and a pressed "All" chip on one screen (a warning, decision 0070)
     bad-glass-size.html  a jump pill with its own height instead of the small glass family's three (decision 0102)
     bad-wide-only.html  a card's only action marked data-wide-only, so a phone never shows it (decision 0109)
     bad-amount-decimals.html  a hero figure whose decimals are smaller than its whole part (decision 0102)
     loud-selection.html  the rail's place, a pressed filled icon toggle and an Ink Track painted back in the accent (a warning, decision 0082)
     bad-ring-fade.html  a checkbox whose ring on its box appears at full at once, with no fade in (decision 0110)
     bad-group-selected.html  a connected button group whose selected option is under 3:1 from the track (decision 0111)
     bad-nav-muted.html  a nav bar whose current label and icon are a mid gray, under 7:1 on the highlight (decision 0113)
     bad-nav-faint.html  tabs and a nav bar in the quiet pre-0113 tones: the indicator under 1.8:1 from the page, the highlight under 3:1 from the bar (decision 0113)
     bad-nav-label-color.html  a nav bar that recolors its current label and icon after an 80ms wait (decision 0114)
     bad-nav-neutral-label.html  a green-seeded nav bar whose current label and icon are pure white, no hue (decision 0114)
     bad-nav-muted-seed.html  a green-seeded nav bar whose current words are mixed into the highlight, under 4.5:1 (decision 0143)
     bad-nav-ring.html  a green-seeded nav bar whose current destination's focus ring is the accent on the accent highlight (GitHub #33)
     bad-rail-title-jump.html  a collapsed rail whose section title opens at once when it starts to expand, so the rows under it jump (GitHub #20)
     bad-group-label-color.html  a button group that recolors its selected label after an 80ms wait (decision 0112)
     bad-ink-size.html  a highlight that slides by transform and grows by its size on Ink: check:motion fails it (decision 0126)
     bad-has-nameless.html  :has() selectors whose subject or last part names nothing: check:motion fails both (decision 0126)
     bad-has-part.html      a :has() before the rule's last part, four times, and five forms that pass (decision 0138)
     bad-has-root.html      :has() on html or body over the page: check:motion fails both, not the child chain (decision 0127)
     bad-group-label-copy.html  a button group whose labels' copies in the ink drift off their options mid-slide (decision 0112)
     bad-chip-selected.html  a selected chip under 3:1 from an unselected one (decision 0105, 2026-12-16)
     bad-row-tint.html  a list row, tree row and checked table row selected in the old soft accent tint (decision 0124)
     bad-cells-faint.html  a table worked in cell by cell whose block of picked cells is a pale gray, 1.3:1 from its row (decision 0146)
     bad-assistant-live.html, bad-assistant-answers.html, bad-assistant-send.html  an assistant read aloud word by word, an approval answered
                              Approve or No, one that cannot be stopped (decision 0149)
     bad-split-in-split.html  a split inside a split beside an inspector: its first pane has 0 px at 1280 (decision 0147)
     bad-fill-view.html  a view that fills the window with a long list no part of it scrolls (decision 0146)
     bad-menu-instant.html  a menu whose radio items change their fill at once, with no State (decisions 0124, 0093)
     bad-glass-pick-thin.html  a menu radio picked on glass in the see-through thin tint of round 127 (decision 0125)
     bad-glass-pick-faint.html  a menu radio picked on glass in the tab's strong neutral made solid, which the glass reaches (decision 0125)
     bad-link-unstyled / bad-tap-flash / bad-autofill-box / bad-modal-scroll / bad-scroll-shift.html  the browser's own parts
                        showing through: a link in its blue, a tap flash, the autofill square, a page scrolling behind its
                        question, a page shifting 15px between views with scrollbars on (decision 0127)
     bad-mono-place.html  in Mono, the nav highlight, the current step and the current page in the near-black of a pick (decision 0130)
     bad-pick-child.html  a shortcut key in a picked menu item and in a picked row that keeps the page's quiet color (decision 0141, GitHub #44)
     bad-glass-pick-disabled.html  a disabled pick on glass with dimmed on-surface words, dark on dark (decision 0127, GitHub #40)
     bad-scrollbar-system / -hidden / -track / -grow / -faint / -corner.html  the browser's own scrollbar back (scrollbar-color),
                        every scrollbar hidden, a painted track, a room that grows under the pointer, a pill under 3:1 under
                        the pointer, a pill in a rounded corner (decision 0134)
     bad-selection-faint.html / loud-selection-color.html  selected words under 4.5:1 on their fill; a selection not in the
                        theme's selection tone (a warning, decision 0134)
     loud-scrollbar-thin.html  scrollbar-width: thin, which turns Orion's pill off in Chromium (a warning; check:motion fails
                        it as a component would, decision 0134)
     loud-title-tooltip / loud-native-bubble / loud-native-controls.html  title="" on Orion controls, a plain form with the
                        browser's bubbles, a raw progress and meter (warnings, decision 0127)
     bad-button-sharp.html  a square button and a pressed toggle with 0px corners (button.css's old custom-property cycle; 0023)
     bad-nav-ring-under.html  nav destinations that are stacks of their own, so the current one's focus ring is under the highlight (round 127)
     bad-nav-icon-gray.html  the icon on the nav highlight at the page's duotone opacity: a gray icon on the highlight (round 127)
     bad-all-chip.html  a chip set that opens with a pressed Everything chip (decision 0070, round 125)
     bad-chip-invisible.html  chips in a card painted the card's own color, so there is no chip to see (round 0104)
     bad-site-tap.html  a site page's own links, 20px tall lines of text, too small for a finger at 390 (decision 0121)
     bad-site-field.html  a site sign-up form set compact, a 14px field Safari zooms into when focused (decision 0121)
     loud-beside.html   accent tonal and text buttons beside a filled main action, and in a site header (a warning, decision 0085)
     bad-app-tokens.html  a var() of an invented --s4- token with a fallback, a declared --s4- name, an inset box-shadow (decision 0104)
     bad-flat-rows.html  a segmented list in a box of the same tone: rows 1.00:1 from their surface (decision 0106)
     bad-tight-text.html an intro line with margin: 0 touching the pane under it (decision 0106)
     loud-sections.html  a heading no stronger than its list and a plain list in a pane with nothing to mark it (warnings, 0106)
     loud-app-craft.html  a hand-made button with its own hover, font shorthands without tracking, a custom face still named Inter (warnings, 0104)
     loud-app-has.html  an app's own :has() on the shell and the content, each with its replacement (warnings, 0138)
     loud-lean-packs.html a pack rendered by a script is used, a linked pack nothing uses warns (decision 0104)
     bad-pieces.html    a heading row with no heading, a week of 32 tall days, a data-fallback frame with no tile (decision 0107)
     bad-icon-split.html  small icons whose half tone splits their one shape, forced back on by the app (decision 0128)
     bad-badge-spill.html a badge host put back to its icon's box, so "12" lands on the icon beside it (GitHub #38)
     bad-site-menu-fills.html  a site menu that repeats the header's kept filled action (decision 0070, GitHub #38)
     loud-title-case.html "Mark As Paid": a small word capitalised in the middle of a label (a warning, writing.md)
     loud-title-case-lang.html  French, Spanish and German labels in English Title Case (warnings); ok-language.html is known-good: six
                        languages with their own case and direction (decision 0150)
     bad-lang-dir.html  an Arabic page with no dir="rtl", and an English part with one (decision 0150)
     loud-lang-word.html  one Arabic word on a button with no dir (a warning); ok-lang-script.html: the page's script sets dir (tests/static.mjs)
     bad-picture-words.html / ok-picture-words.html  words on a photo they vanish into; words over a picture that read (0144)
     bad-wide-figure.html  money split at 1440 and sideways scroll at 768, with 390 and 1280 clean (0144)
     bad-load-shift.html / bad-board-rail.html  content that moves when the scripts arrive; a board's rail that folds then (0144)
     bad-mount-cost.html  a part that lays the page out once for each copy (0144)
     loud-late-words.html / loud-private-name.html  words that wait for the scripts; an app rule on an internal --_ name (warnings, 0144)
     ok-words-as-drawn.html  units, a drop cap and a selection on glass, which were wrongly warned about (0144)
     loud-pieces.html   a heading row with two actions, one tonal, and a broken picture outside a fallback frame (warnings, 0107)
     bad-chart-hand.html  a column chart drawn by hand in SVG with its series in fixed hex colors (decision 0118)
     bad-chart-no-table.html  a chart that drops its table and names none elsewhere (decision 0118)
     bad-lean-date.html  a date field in a text field on the lean core without the inputs pack, its date picker (round 138)
     bad-site-gap.html   a website on the site bundle that shows a star rating, which the site bundle lacks (round 138)
     ok-lean-reading.html, ok-lean-packs.html  known-good: an app's own data-today and data-chart, pack names in comments,
                        data-icons on a switch and a week strip, a date field that uses the inputs pack: no lean bundle
                        message, written or rendered (round 138; tests/static.mjs proves the same with no browser)
   Usage: node tests/checker.mjs */
import { spawnSync } from 'node:child_process';
import { pool } from './pool.mjs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
import * as Q from '../skill/orion/scripts/quiet.mjs';   /* waits on the page's own state, not fixed sleeps (issue #30) */

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fails = [];
const expect = (ok, what) => { if (!ok) fails.push(what); console.log(`  ${ok ? '✓' : '✗'} ${what}`); };

/* 1. known-bad pages must fail the checker with the right message */
const CASES = [
  ['bad-picture-words.html', /low contrast "Dark Words on a Dark Picture"[^\n]*is 1\.0\d:1[^\n]*\(picture contrast\)/, 'dark words on a dark photo, measured on its pixels (decision 0144)'],
  ['bad-picture-words.html', /low contrast "Pale words on a pale wall\."[^\n]*\(picture contrast\)/, 'pale words on a pale background picture (decision 0144)'],
  ['bad-wide-figure.html', /\[1440 wide\] "\+\$11,520" breaks across lines/, 'a figure split across two lines at 1440 only (decision 0144)'],
  ['bad-wide-figure.html', /\[768 wide\] sideways scroll/, 'sideways scroll at a tablet\'s width only (decision 0144)'],
  ['bad-load-shift.html', /\[390 wide\] the page moves while it loads: a layout shift of 0\.\d+[^\n]*moves \d+px down[^\n]*\(load shift\)/, 'words that jump when the script arrives (decision 0144)'],
  ['bad-board-rail.html', /\[1280 wide\] the page moves while it loads[^\n]*moves \d+px sideways[^\n]*write data-rail="collapsed" on <html>, or data-expand="off" on the rail/, 'a board\'s rail that folds after the first paint, with the fix (decision 0144)'],
  ['bad-mount-cost.html', /bad-mount-cost\.html:\d+ \(connectedCallback\) makes the browser lay the page out 20 times[^\n]*\(mount cost\)/, 'a part that measures itself once for each copy (decision 0144)'],
  ['bad-words.html', /breaks across lines/, 'a word split across lines'],
  ['bad-fab-rail.html', /breaks across lines in div\.s4-nav-rail-items/, 'a rail label squeezed by a FAB straight in the rail'],
  ['bad-fab-rail.html', /"Add Bill" is squeezed into a box \d+px wide, one glyph/, 'a box one glyph wide'],
  ['bad-nav-pill.html', /the nav bar's highlight on "Settings" is a circle, not a rounded rectangle/, 'a nav bar highlight drawn as a circle'],
  ['bad-nav-pill.html', /the label "Settings" sticks out of the nav bar's highlight/, 'a nav label poking out of its highlight'],
  ['bad-nav-hover.html', /the state layer of "Settings" is the icon's own chip/, 'a nav tab hover layer drawn as the icon chip'],
  ['bad-nav-hover-box.html', /the hover layer of "Settings" is \d+x\d+ at -?\d+,-?\d+ from the selected highlight/, 'a nav tab hover layer narrower than the selected highlight'],
  ['bad-clipboard.html', /calls clipboard\.writeText directly; use S4\.util\.copy/, 'a bare clipboard.writeText call'],
  ['bad-clipboard-marker.html', /calls clipboard\.writeText directly; use S4\.util\.copy/, 'a second call under the helper\'s exemption marker'],
  ['bad-clipboard-write.html', /calls clipboard\.write directly; use S4\.copy\.write[^\n]*decisions 0073, 0099/, 'a ClipboardItem written by hand (decision 0099)'],
  ['bad-copy-box.html', /div\.s4-copy: a copy box that is a <div>, not a <button>[^\n]*decision 0099/, 'a copy box drawn as a div (decision 0099)'],
  ['bad-copy-box.html', /button\.s4-copy: a copy box with no value[^\n]*decision 0099/, 'a copy box with nothing to copy (decision 0099)'],
  ['bad-swipe.html', /a swipe action that cannot take focus[^\n]*decision 0076/, 'a swipe action hidden until swiped (no keyboard path)'],
  ['bad-select.html', /div#bs-tags: a collection that selects several that Orion's selection model does not drive[^\n]*decision 0078/, 'a multi-select listbox written by hand (no Shift, Ctrl+A or Escape)'],
  ['bad-select.html', /table\.bs-grid: a collection that selects several that Orion's selection model does not drive/, 'a hand-made grid that says aria-multiselectable'],
  ['bad-grip.html', /the column grip is covered at \d+% of its width by [^\n]*, so the border cannot be grabbed/, 'a column grip that overhangs under the next header'],
  ['bad-clipped-words.html', /words cut by a box that clips: "Lighthouse" is cut \d+px at the end edge of [^\n]*div\.bc-cover \(overflow: hidden/, 'a long word cut at the edge of a small cover (round 143)'],
  ['bad-clipped-words.html', /words cut by a box that clips: "[^"]+" is cut \d+px at the bottom edge of [^\n]*p\.bc-note \(overflow: hidden/, 'a line cut at the bottom of a box of fixed height (round 143)'],
  ['bad-named-color.html', /\.bn-alert → color: red \(red is a named color: use a --md-sys-color-\* role\)/, 'a named color (red) in app CSS (round 143)'],
  ['bad-named-color.html', /\.bn-mark → --bn-accent-color: tomato \(tomato is a named color/, 'a custom property set to a named color (round 143)'],
  ['bad-overfull.html', /button\.s4-button\.bf-day holds \d+px of content in a 28px box, \d+px past its (start|end) edge \("1000"\)/, 'a button whose label is wider than its box'],
  ['bad-edge.html', /the floating glass [^\n]*button\.s4-fab\.be-fab draws 3 edge layers [^\n]*a rim, a glow or a shade[^\n]*decision 0088/, 'floating glass with a lit rim and a glow (decision 0088)'],
  ['bad-edge.html', /the floating glass [^\n]*div\.s4-toolbar\.be-tools draws a line on only some sides[^\n]*decision 0088/, 'floating glass with a line on only some sides'],
  ['bad-edge-color.html', /the floating glass [^\n]*button\.s4-fab\.bl-fab draws its line in [^\n]*:1 from its own glass[^\n]*issue 141/, 'a white glass line on a light FAB (issue 141)'],
  ['bad-edge-solid.html', /div\.s4-glass\.bs-panel is solid here [^\n]*still draws its glass line[^\n]*issue 142/, 'a glass line on solid glass (issue 142)'],
  ['bad-edge-color.html', /the floating glass [^\n]*div\.s4-glass\.bl-panel draws its line in [^\n]*:1 from its own glass[^\n]*issue 141/, 'a white glass line on light glass (issue 141)'],
  ['bad-icons.html', /lean bundle: the page loads icons\.js \(every icon set\) but never switches sets; load icons-app\.js/, 'a lean page that loads every icon set (issue 109)'],
  ['bad-lang-dir.html', /the page is lang="ar" but stands left to right: write dir="rtl"/, 'an Arabic page that stands left to right (decision 0150)'],
  ['bad-lang-dir.html', /section#ld-note is lang="en" but stands right to left: write dir="ltr"/, 'an English part that stands right to left (decision 0150)'],
  ['bad-dial.html', /data-scale="roomy" is not a value of that dial; use default, compact or large/, 'an unknown data-scale value'],
  ['bad-stamp.html', /this page is stamped Orion 0\.9\.0 \(meta name="orion"\) but loads Orion \d+\.\d+\.\d+/, 'a stamp that disagrees with the loaded files'],
  ['bad-dial.html', /data-corners="square" is not a value of that dial; use round, soft or firm/, 'an unknown data-corners value'],
  ['bad-rail-motion.html', /mid-motion \(rail [a-z ]+, (25|50|75)%\): "(Scripts|Starred|Translations)" breaks across lines/, 'rail labels that wrap while the rail widens'],
  /* under load the drop can land after a second, trailing animation began: then it is reported between the motion's halves */
  ['bad-live-log.html', /mid-motion \(menu closing, after\): something appears or disappears after the motion has ended \(late\)[^\n]*The menu has closed/, 'a line the menu writes once it has closed, on a page whose log is live'],
  ['bad-motion-late.html', /mid-motion \(rail [a-z ]+, (after\): something appears or disappears after the motion has ended \(late\)|between its halves\): something changes at once)/, 'a rail tree dropped once the collapse has arrived (late)'],
  ['bad-rail-title-jump.html', /mid-motion \(rail expanding or collapsing, 0%\): the rail's rows jump at once, before its edge moves: "Budget" \d+px down[^\n]*\(row jump\)/, 'rail rows that jump when a section title opens as the rail starts to expand (GitHub #20)'],
  ['bad-rail-title-jump.html', /mid-motion \(rail moving back, after\): the rail's rows jump once its edge has arrived: "Budget" \d+px up[^\n]*\(row jump\)/, 'rail rows that jump when a section title closes after the collapse has arrived (GitHub #20)'],
  ['bad-motion-snap.html', /mid-motion \(rail expanding or collapsing, 0%\): something changes at once, before the motion moves \(snap\) at [^\n]*bad-account/, 'an account name dropped the moment the rail starts to collapse (snap)'],
  ['bad-motion-shape.html', /mid-motion \(rail [a-z ]+, (25|50|75)%\): "[^"]*" \([^)]*s4-nav-pill(\.s4-win)?\) loses its round end: cut by the edge of [^\n]*\(shape\)/, 'a rail highlight cut square by the moving edge (shape)'],
  ['bad-motion-grip.html', /mid-motion \(rail [a-z ]+, (25|50|75)%\): [^\n]*s4-nav-rail-grip \("Resize Main"\) ::before shows only while things move \(affordance\)/, 'a resize grip lit mid-motion (affordance)'],
  ['bad-emerge-scale.html', /mid-motion \(menu opening, (25|50|75)%\): text scales: [^\n]*div#bm-sort[^\n]*\(text scales\)/, 'a menu whose words scale as it appears (decision 0091)'],
  ['bad-emerge-size.html', /mid-motion \(menu opening, (25|50|75)%\): size animated: the glass [^\n]*div#bm-sort animates [^\n]*height/, 'a menu whose glass opens by its height (decision 0091)'],
  ['bad-emerge-side.html', /mid-motion \(menu opening, (25|50|75)%\): wrong side: the glass of [^\n]*div#bm-sort grows from its bottom edge, away from what caused it \(top\)/, 'a menu whose glass grows from the side away from its button (decision 0091)'],
  ['bad-emerge-plain.html', /mid-motion \(menu opening, (25|50|75)%\): not Emerge: the glass [^\n]*div#bm-sort moves or fades by itself/, 'a menu that only fades in, not with Emerge (decision 0091)'],
  ['bad-question.html', /the question "Delete this note\?" that "Delete Note" opened sits \d+px from it[^\n]*decision 0090/, 'a question a button opened that does not hang from it (decision 0090)'],
  ['bad-question-answers.html', /the safe answer "Keep Editing" of a question is colored[^\n]*decision 0141/, 'a Cancel in the accent (decision 0141, GitHub #47)'],
  ['bad-question-answers.html', /the destructive answer "Leave" is not filled with the error color[^\n]*decision 0141/, 'a destructive answer that is not the filled one (decision 0141)'],
  ['bad-question-centre.html', /the question "Leave without saving\?" is centred in the window[^\n]*decision 0090/, 'a question centred in the window (decision 0090)'],
  ['bad-confirm-words.html', /the question "Are you sure\?" answers "No" and "Yes"[^\n]*decision 0120/, 'a dialog that asks "Are you sure?" with No and Yes (decision 0120)'],
  ['bad-confirm-words.html', /the question "Remove this tag\?" answers "OK"[^\n]*decision 0120/, 'an inline confirm that answers OK (decision 0120)'],
  ['bad-swap.html', /the control "Follow" swapped its words "Follow" to "Following" with nothing moving \(decision 0093/, 'a toggle whose label just changes (decision 0093)'],
  ['bad-switch-knob-size.html', /the knob of "Autopay" is not one size while it is touched or travelling[^\n]*\(size\)/, 'a switch knob that changes size mid-travel (decision 0100)'],
  ['bad-switch-knob-color.html', /the knob of "Autopay" is [^\n]* and unchecked, where it must be the accent[^\n]*\(color\)/, 'a switch knob that is not the accent while touched, or not on-primary when checked (decision 0100)'],
  ['bad-switch-knob-checked.html', /the knob of "Autopay" is [^\n]* and checked, where it must be on-primary[^\n]*\(color\)/, 'a switch knob that is not on-primary once checked (decision 0100)'],
  ['bad-switch-knob-stuck.html', /the knob of "Remind Me" is still the on color, accent or size after it has arrived at off[^\n]*\(does not settle\)/, 'a switch knob that keeps the on look after it arrives at off (decision 0100)'],
  ['bad-switch-knob-glass.html', /the knob of "Autopay" is glass[^\n]*\(glass\)/, 'a glass switch knob (decision 0100)'],
  ['bad-selection-docked.html', /is docked in the top bar[^\n]*\(docked\)/, 'a selection bar docked in the top app bar (decision 0097)'],
  ['bad-slider-glass.html', /the held thumb of "Volume" turns to glass \(press (25|50|75)%\)[^\n]*\(glass thumb\)/, 'a held slider thumb that turns to glass (decision 0095)'],
  ['bad-slider-chip-off.html', /the value bubble of "Volume" sits [\d.]+px left of its thumb at the (start|middle|end) of the track[^\n]*\(off the thumb\)/, 'a slider value bubble that is not centred over its thumb (decision 0095)'],
  ['bad-slider-chip-cut.html', /the value bubble of "Volume" is cut off by the edge of the screen at the (start|middle|end) of the track[^\n]*\(off screen\)/, 'a slider value bubble cut by the screen\'s edge (decision 0095)'],
  ['bad-slider-chip-late.html', /the value bubble of the slider with stops is not showing the thumb's value while it is dragged: [^\n]*\(bubble lags a fast drag\)/, 'a slider bubble whose number fades in while dragging (decision 0093)'],
  ['bad-slider-fill.html', /the fill of the slider with stops is not in step with its thumb while it is dragged: the gap between them is [\d.]+px off its size[^\n]*\(fill leads or trails thumb\)/, 'a slider fill that glides out of step with its thumb (decision 0093)'],
  ['bad-slider-lag.html', /the thumb of the slider with stops lags a fast drag: [\d.]+ stops behind the pointer[^\n]*\(lags a fast drag\)/, 'a slider with stops whose thumb lags a fast drag (decision 0096)'],
  ['bad-slider-snap.html', /the thumb of the slider with stops snaps to its stop while it is held between two stops[^\n]*\(no pull\)/, 'a slider with stops that snaps while held, with no pull (decision 0098)'],
  ['bad-slider-follow.html', /the thumb of the slider with stops follows the finger exactly while it is held between two stops[^\n]*\(follows the finger\)/, 'a slider with stops whose thumb sits on the finger (decision 0098)'],
  ['bad-slider-roll.html', /the number of the slider "Monthly Budget" rolls while its thumb is dragged[^\n]*\(rolls while dragging\)/, 'a slider readout that rolls while dragging (decision 0093)'],
  ['bad-slider-twice.html', /the slider's value shows twice while its thumb is held[^\n]*\(twice\)/, 'a slider value shown twice while held (decision 0093)'],
  ['bad-cursor.html', /the expand opened by "Reply" put the cursor in a field \([^\n]*textarea#bc-text\) \(decision 0049/, 'an expand that puts the cursor in its field (decision 0049)'],
  ['bad-window-controls.html', /window control "Close" is 32x28, \d+px below the top of a 40px title bar/, 'a window control smaller than a full cell'],
  ['bad-window-controls.html', /Close stops 12px short of the title bar's right edge/, 'Close short of the window edge'],
  ['bad-window-controls.html', /the title bar's top right corner pixel hits header\.s4-titlebar, not Close/, 'the corner pixel misses Close'],
  ['bad-row-ring.html', /the focused row's ring in #br-records "Records" is missing on its left side: the row's outline is under the pinned cell/, 'a focused row whose ring sits under its pinned cells (issue 113)'],
  ['bad-ring-fade.html', /the focus ring of "Remind Me" [^\n]*skips the fade in: drawn on [^\n]*span\.s4-checkbox-box \(outline\), it starts at 100% of its color/, 'a ring on a part that skips the fade in (decision 0110)'],
  ['bad-group-label-color.html', /\(recolored\) the selected option "Week" of "Period" has its own label color[^\n]*decision 0112/, 'a button group that recolors its selected label (decision 0112)'],
  ['bad-group-label-color.html', /\(recolored\) the labels of "Period" change color after a delay/, 'a button group whose labels change color on a timer (decision 0112)'],
  ['bad-group-label-copy.html', /\(misaligned\) the copy of "[^"]+" in the ink of "Period" is [\d.]+px from its label with the slide frozen at \d+%/, 'a button group whose label copies drift mid-slide (decision 0112)'],
  ['bad-nav-label-color.html', /\(recolored\) the current destination "Bills" of "Main" has its own label color[^\n]*decision 0112/, 'a nav that recolors its current label (decision 0114)'],
  ['bad-nav-label-color.html', /\(recolored\) the labels of "Main" change color after a delay/, 'a nav whose labels change color on a timer (decision 0114)'],
  ['bad-nav-neutral-label.html', /the current destination "Bills" has a label with no hue \(.*?\) on its colored highlight[^\n]*decision 0114/, 'a seeded nav with a white label (decision 0114)'],
  ['bad-nav-muted-seed.html', /the current destination "Bills" has its label only [\d.]+:1 on its highlight \(at least 4\.5:1[^\n]*decisions 0113, 0143/, 'a seeded nav whose current words are under 4.5:1 (decision 0143)'],
  ['bad-group-selected.html', /the selected option "Week" of a connected button group is only [\d.]+:1 from its track[^\n]*decision 0111/, 'a button group whose selected option looks like the others (decision 0111)'],
  ['bad-nav-ring.html', /the current destination "Bills" draws its keyboard focus ring only [\d.]+:1 on its highlight \(at least 3:1[^\n]*GitHub #33/, 'a nav whose focus ring is the accent on the accent highlight (GitHub #33)'],
  ['bad-nav-muted.html', /the current destination "Bills" has its label only [\d.]+:1 on its highlight \(at least 7:1[^\n]*decisions 0113, 0143/, 'a nav whose current label is muted on its highlight (decision 0113)'],
  ['bad-nav-faint.html', /the selected destination "Bills" is only [\d.]+:1 from its bar \(at least 3:1[^\n]*decision 0113/, 'a nav highlight that barely stands from its bar (decision 0113)'],
  ['bad-nav-faint.html', /the selected tab "Due" is only [\d.]+:1 from its page \(at least 1\.8:1[^\n]*decision 0113/, 'a tab indicator that barely stands from its page (decision 0113)'],
  ['bad-view-id.html', /id="queue" on [^\n]* is also the name of a view: its link/, 'an element with the id of a view'],
  ['bad-all-chip.html', /a pressed "Everything" chip in [^\n]*no chip for everything \(decision 0070\)/, 'a pressed chip for everything'],
  ['bad-cells-faint.html', /the selected cell of a block "[^"]*" is only 1\.\d+:1 from what it sits on/, 'a block of picked cells in a pale gray (decision 0146)'],
  ['bad-assistant-live.html', /an assistant's thread is in a live region[^\n]*decision 0149/, 'an assistant read aloud as it is written (decision 0149)'],
  ['bad-assistant-answers.html', /the approval "Pay 3 invoices\?" answers "No" and "Approve"[^\n]*decision 0149/, 'an approval whose answers name nothing (decision 0149)'],
  ['bad-assistant-send.html', /an assistant has no composer with a field and a submit button[^\n]*decision 0149/, 'an answer that cannot be stopped (decision 0149)'],
  ['bad-split-in-split.html', /the pane "Draft A" is \d+ px wide: a split keeps no smallest size[^\n]*decision 0147/, 'a pane squeezed by splits inside splits (decision 0147)'],
  ['bad-fill-view.html', /a view that fills the window hides its end: \d+px of "Seed Lots"/, 'a view that fills the window and cannot be scrolled (decision 0146)'],
  ['bad-row-tint.html', /the selected list row "Iron Mountain" is tinted with the accent[^\n]*decision 0124|the selected list row "Iron Mountain" is tinted with the accent/, 'a list row selected in the soft accent tint (decision 0124)'],
  ['bad-row-tint.html', /the selected tree row "October" is (tinted with the accent|only [\d.]+:1 from what it sits on)/, 'a tree row selected in the soft accent tint (decision 0124)'],
  ['bad-row-tint.html', /the selected table row "[^"]*" is (tinted with the accent|only [\d.]+:1 from what it sits on)/, 'a checked table row in the soft accent tint (decision 0124)'],
  ['bad-menu-instant.html', /a menu item \([^\n]*\) changes its selection fill at once[^\n]*decisions 0124, 0093/, 'a menu radio that changes at once (decisions 0124, 0093)'],
  ['bad-glass-pick-thin.html', /the selected menu item "Due Date" sits on glass in a see-through fill[^\n]*decision 0125/, 'a row picked on glass in the thin tint (decision 0125)'],
  ['bad-glass-pick-faint.html', /the selected menu item "Due Date" is only [\d.]+:1 from the glass around it over the worst backdrop[^\n]*decision 0125/, 'a row picked on glass that the glass reaches (decision 0125)'],
  ['bad-glass-pick-faint.html', /the selected menu item "Due Date" has its words only [\d.]+:1 on its solid fill on glass[^\n]*decision 0125/, 'a row picked on glass whose words miss 7:1 (decision 0125)'],
  ['bad-mono-place.html', /in Mono the current destination "Bills" is only [\d.]+:1 from (a pick|the filled main button)[^\n]*decision 0130/, 'in Mono a nav highlight painted the black of a pick (decision 0130)'],
  ['bad-mono-place.html', /in Mono the current step "2[^"]*" is only [\d.]+:1 from (a pick|the filled main button)[^\n]*decision 0130/, 'in Mono a current step painted the black of a pick (decision 0130)'],
  ['bad-mono-place.html', /in Mono the current page "2" is only [\d.]+:1 from (a pick|the filled main button)[^\n]*decision 0130/, 'in Mono a current page painted the black of a pick (decision 0130)'],
  ['bad-button-sharp.html', /button\.s4-button \("Square"\) has sharp corners \(0px\)/, 'a square button with 0px corners (decision 0023)'],
  ['bad-button-sharp.html', /button\.s4-button \("Autopay"\) has sharp corners \(0px\)/, 'a pressed toggle with 0px corners (decision 0023)'],
  ['bad-nav-ring-under.html', /the current destination "Bills" is a stack of its own \(isolation isolate[^\n]*never shows/, 'a nav whose focus ring is painted under its highlight (round 127)'],
  ['bad-nav-icon-gray.html', /the current destination "Home" has an icon whose quiet duotone part is only [\d.]+:1 on its highlight/, 'a gray icon on the nav highlight (round 127)'],
  ['bad-chip-selected.html', /the selected chip "Unpaid" is only [\d.]+:1 from an unselected one \(at least 3:1/, 'a selected chip that looks like the unselected ones'],
  ['bad-chip-invisible.html', /chip "Pay in Full" is the same color as the surface under it \(1\.00:1, at least 1\.1:1\)/, 'a chip painted the color of its card (round 0104)'],
  ['bad-window-inset.html', /Close's hover layer is 4\.0px from the title bar's top edge and 2\.0px from its right edge/, 'Close\'s layer nearer the end edge than the top edge'],
  ['bad-window-inset.html', /the hover layer of window control "Minimize" is inset differently from Close's/, 'a control inset differently from Close'],  ['bad-press-seam.html', /the hover and press layer of .*"Photos"\) has a square corner/, 'a fused option\'s press layer with a square seam (issue 118)'],
  ['bad-fab-fold.html', /mid-motion \(FAB (folding or unfolding|moving back), (25|50|75)%\): ("Note" breaks across lines in [^\n]*span\.s4-fab-label|words re-wrap: [^\n]*New Note)/, 'an extended FAB whose label re-wraps as it unfolds (issue 190)'],
  ['bad-switch-clip.html', /mid-motion \(tab switching( back)?, (25|50|75)%\): switch outside its box: "Step 1: Your Details" paints \d+px outside [^\n]*div\.bw-panels/, 'a Switch whose views paint outside the box they switch in (issue 192)'],
  ['bad-switch-bar.html', /mid-motion \(tab switching, 0%\): something changes at once, before the motion moves \(snap\) at [^\n]*Two minutes left/, 'a line outside the box Switch works in that is gone at once, with no part in its fade (decision 0145)'],
  ['bad-switch-late.html', /mid-motion \(tab switching\): the new words cannot be read 100 ms into the switch: "Step 2: Payment"/, 'tabs whose old panel fades out before the new one comes (late words, decision 0145)'],
  ['bad-switch-empty.html', /mid-motion \(tab switching\): the frame that drops the old words has none of the new: "Step 2: Payment"/, 'tabs whose first frame has neither the old words nor the new (decision 0145)'],
  ['bad-switch-wrap.html', /mid-motion \(tab switching\): the new words break into lines another way once the switch is under way: "Step 2/, 'a panel whose words re-wrap as it comes in (decision 0145)'],
  ['bad-switch-far.html', /mid-motion \(tab switching\): the new view starts further from its place than Switch goes \(30px\): "Step 2/, 'a panel that comes from further off than Switch goes (decision 0145)'],
  ['bad-switch-far.html', /mid-motion \(tab switching\): the new words jump up or down after the switch: "Step 2/, 'a panel whose words drop into place (decision 0145)'],
  ['bad-fab-rest.html', /the extended FAB "New Note" lays its label on 2 lines at rest though it fits on one[^\n]*\(fab rest\)/, 'an extended FAB whose label wraps at rest (issue 200)'],
  ['bad-leave-glass.html', /mid-motion \(menu closing, (25|50|75)%\): words and glass apart: of "Newest First" in div#bl-sort [^\n]*\(leave together\)/, 'a menu whose glass leaves before its words (issue 202)'],
  ['bad-leave-apart.html', /mid-motion \(menu closing, (25|50|75)%\): words and glass apart: of "Newest First" in div#ba-sort [^\n]*\(leave together\)/, 'a menu whose words leave before its glass (issue 226, decision 0153)'],
  ['bad-tap-ring.html', /ring after a tap: "Newest First" \(div#bt-sort > button\.s4-menu-item\) draws a focus ring when a tap on "Sort Notes" opened its popup[^\n]*\(tap ring\)/, 'a menu item that rings after a tap opened its menu (issue 201)'],
  ['bad-select-place.html', /mid-motion \(select opening, landed\): the list of the select "Category" starts 12px from the field's left \(start\) edge/, 'a select whose list is offset from its field (issue 193)'],
  ['bad-checkbox-round.html', /the checkbox [^\n]*\("Email Alerts"\) is drawn round \(corner \d+px on a 20px box\): a checkbox is a rounded square, only a radio is round/, 'a checkbox drawn as a circle (GitHub #8)'],
  ['bad-glass-size.html', /the jump pill \([^\n]*is at least 48px tall: small glass is one pill in three heights[^\n]*\(glass size\)/, 'a jump pill off the family\'s heights (decision 0102)'],
  ['bad-site-tap.html', /a\.bt-link "North Shore" is a \d+x\d+ target: on a phone everything you tap on a site page is at least 44 by 44[^\n]*\(small target\)/, 'a site page\'s own links too small to tap on a phone (decision 0121)'],
  ['bad-site-field.html', /input#bf-email has 14px text: Safari on a phone zooms the page in[^\n]*\(field zoom\)/, 'a site field under 16px that Safari zooms into (decision 0121)'],
  ['bad-amount-decimals.html', /the decimals of the amount "\$1,284\.50" are [\d.]+px beside a whole part of [\d.]+px[^\n]*\(small decimals\)/, 'a hero figure with shrunken decimals (decision 0102)'],
  ['bad-wide-only.html', /div\.s4-card-actions is data-wide-only but holds button\.s4-button "Book This Trip"[^\n]*\(wide only\)/, 'a button hidden in a narrow box by data-wide-only (decision 0109)'],
  ['bad-ua-border.html', /draws the browser's own outset border \(2px\): nothing is outlined/, 'a Orion button showing the browser\'s default outset border'],
  ['bad-novelty-shape.html', /is clipped to a polygon\(\)[^\n]*never a novelty shape \(decision 0101\)/, 'an Orion avatar clipped to a flower polygon (a novelty shape, decision 0101)'],
  ['bad-app-tokens.html', /var\(--s4-weight-emphasized, …\) is a token Orion does not define; the fallback hides it/, 'a var() of an invented --s4- token hidden by its fallback (decision 0104)'],
  ['bad-app-tokens.html', /declares --s4-cup-ratio, a name in Orion's namespace that Orion does not define/, 'an app declaring a name in Orion\'s --s4- namespace (decision 0104)'],
  ['bad-app-tokens.html', /\.bt-cup → box-shadow: inset 0 0 0 5px/, 'an inset box-shadow drawing a ring in the page\'s own CSS (decision 0104)'],
  ['bad-pieces.html', /div#bp-head\.s4-section-head does not start with a heading[^\n]*decision 0107/, 'a heading row with no heading (decision 0107)'],
  ['bad-pieces.html', /a day in the week div\.s4-month\.bp-week is 3\dpx tall[^\n]*decision 0107/, 'a week whose days are under 48 (decision 0107)'],
  ['bad-pieces.html', /span#bp-frame\.bp-frame has data-fallback but no tile[^\n]*decision 0107/, 'a fallback frame with no tile (decision 0107)'],
  ['bad-flat-rows.html', /ul\.s4-list: its filled rows are 1\.0\d:1 from the surface they sit on, the same tone[^\n]*decision 0106/, 'a list whose rows are the tone of their box (decision 0106)'],
  ['bad-chart-hand.html', /svg#bh-chart is a chart drawn by hand \(\d+ marks, \d+ numbers\) in fixed colors \(#[0-9a-f]{6}[^\n]*decision 0118\) \(hand-made chart\)/, 'a chart drawn by hand in fixed colors (decision 0118)'],
  ['bad-chart-no-table.html', /the chart "Spending by Month" \(figure#bn-chart[^\n]*has no table with its numbers \(data-no-table names no table[^\n]*decision 0118\) \(no table\)/, 'a chart with no table of its numbers (decision 0118)'],
  ['bad-icon-split.html', /the favorite icon in [^\n]* is 24px and draws a piece of its shape in the half tone \(0\.\d+\)[^\n]*decision 0128/, 'a small heart drawn half filled (decision 0128, GitHub #38)'],
  ['bad-icon-split.html', /the play icon in [^\n]* is 24px and draws a piece of its shape in the half tone/, 'a small play triangle drawn as a flag (decision 0128)'],
  ['bad-badge-spill.html', /the badge "12" in [^\n]* lands \d+px on [^\n]*beside it[^\n]*GitHub #38/, 'a badge whose number lands on the icon beside it (GitHub #38)'],
  ['bad-site-menu-fills.html', /with the site menu open, 2 filled actions show \("Pre-Order", "Pre-Order"\)[^\n]*\(menu fills\)/, 'a site menu that repeats the header\'s kept action (decision 0070, GitHub #38)'],
  ['bad-tight-text.html', /p\.bt-lede: the last line of text is \d+px above [^\n]*section\.s4-pane\.bt-pane, so text touches what follows it[^\n]*decision 0106/, 'text touching the pane under it (decision 0106)'],
  ['bad-link-unstyled.html', /a "Saved Cards" is drawn in the browser's own link color[^\n]*\(unstyled link\)/, 'a link in the browser\'s own blue (decision 0127)'],
  ['bad-tap-flash.html', /\[390-dark\] a "How Paying Works" flashes the browser's tap highlight[^\n]*\(tap flash\)/, 'a link that flashes when tapped (decision 0127)'],
  ['bad-autofill-box.html', /the field "Email" does not keep its own fill when the browser fills it[^\n]*\(autofill box\)/, 'a field that shows the browser\'s autofill square (decision 0127)'],
  ['bad-modal-scroll.html', /the page behind a modal dialog scrolls \(\d+ -> \d+px[^\n]*\(modal scroll\)/, 'a page that scrolls behind its question (decision 0127)'],
  ['bad-scroll-shift.html', /\[1280-light, view "bills"\] the page shifts sideways when the view changes[^\n]*\(scroll shift\)/, 'a page that shifts sideways when a scrollbar comes (decision 0127)'],
  ['bad-scrollbar-system.html', /section\.s4-pane\.sb-list's scrollbar is \d+px, not Orion's 10px pill[^\n]*\(scrollbar system\)/, 'a pane whose scrollbar-color brings the browser\'s own scrollbar back (decision 0134)'],
  ['bad-scrollbar-hidden.html', /section\.s4-pane\.sb-list scrolls up and down with no scrollbar at all[^\n]*\(scrollbar hidden\)/, 'a pane that scrolls with no scrollbar (decision 0134)'],
  ['bad-scrollbar-hidden.html', /every scrollbar hidden/, 'a page whose CSS hides every scrollbar (decision 0134)'],
  ['bad-scrollbar-track.html', /a scrollbar has no track/, 'a scrollbar with a painted track (decision 0134)'],
  ['bad-scrollbar-grow.html', /a scrollbar's room that grows under the pointer/, 'a scrollbar whose room grows under the pointer (decision 0134)'],
  ['bad-scrollbar-faint.html', /section\.s4-pane\.sb-list's scrollbar pill under the pointer is [\d.]+:1[^\n]*\(scrollbar faint\)/, 'a scrollbar pill under 3:1 under the pointer (decision 0134)'],
  ['bad-scrollbar-corner.html', /section\.sb-box's scrollbar reaches into its rounded corner \(28px\)[^\n]*\(scrollbar corner\)/, 'a scrollbar in a rounded corner (decision 0134)'],
  ['bad-selection-faint.html', /selected words in p "[^"]*" are [\d.]+:1 on their fill[^\n]*\(selection faint\)/, 'selected words under 4.5:1 on their fill (decision 0134)'],
  ['bad-pick-child.html', /"Ctrl D" \(\.s4-kbd\) in the selected menu item "Due Date[^"]*" is only 1\.\d+:1 on what it is drawn on[^\n]*decision 0141/, 'a shortcut key that disappears on the picked row of a glass menu (decision 0141, GitHub #44)'],
  ['bad-pick-child.html', /"Ctrl H" \(\.s4-kbd\) in the selected list row "Harbor Electric" is only [\d.]+:1 on what it is drawn on[^\n]*decision 0141/, 'quiet words too faint on a picked row off glass (decision 0141)'],
  ['bad-glass-pick-disabled.html', /the disabled, selected row "Joint Checking" has its words only [\d.]+:1 on its solid pick on glass, dark on dark/, 'a disabled pick on glass with dark words on its dark fill (decision 0127, GitHub #40)'],
  ['bad-lean-date.html', /lean bundle: the page uses <input type="date"> in a text field \(the date picker\) but does not link orion\.inputs\.min\.css/, 'a date field on the lean core without the inputs pack (round 138)'],
  ['bad-cover-words.html', /low contrast "A line of words[^\n]*picture contrast\); data-shade="(low|medium|high)" on \.s4-cover is the least that passes/, 'words on a cover its picture hides, with the shade that would do (0148)'],
  ['bad-cover-icon.html', /low contrast "the Menu icon"[^\n]*needs 3\)/, 'a menu icon on a picture that hides it (0148)'],
  ['bad-cover-gradient.html', /a gradient lies on the cover[^\n]*one even tone/, 'a gradient as a cover\'s shade (0148)'],
  ['bad-title-covered.html', /"Pin" lies on the title "Iron Mountain Storage"[^\n]*\(control on a title\)/, 'a button over a card\'s title (round 159)'],
  ['bad-title-covered.html', /with a page or a split's detail open, "Back" lies on the title "Bill"[^\n]*\.s4-app-bar-title-group/, 'Back on the bar\'s title once a page is open (round 159)'],
  ['bad-cover-title-alone.html', /the title "Quiet Hill" is a \.s4-cover-title with no box to fill[^\n]*put it in a \.s4-cover-head/, 'a cover title outside a .s4-cover-head (round 159)'],
  ['bad-cover-fit.html', /the cover's title "Quiet Hill" is \d+px wider than its column and is cut: --s4-fit: [\d.]+/, 'a cover title wider than its column (0148)'],
  ['bad-cover-word.html', /the cover's title "Quiethill" is too large for its column, so "Quiethill" breaks inside the word: --s4-fit: [\d.]+/, 'a cover title that breaks inside a word (0148)'],
  ['bad-character.html', /data-character="nobody"[^\n]*no character of that name is loaded/, 'a character named but not loaded (0148)'],
  ['bad-scroll-taken.html', /takes the scroll away from the person \(something cancels the wheel/, 'a site that steers the scroll (0148)'],
  ['bad-password-get.html', /the password field "Password" is in a form that is not method="post"[^\n]*decision 0148/, 'a password sent in the address (0148)'],
  ['bad-scroll-snap.html', /snaps to its sections \(scroll-snap-type: mandatory\)/, 'a site that snaps to its sections (0148)'],
  ['bad-still-words.html', /"More words\." cannot be read with less motion/, 'words that never come with less motion (0148)'],
  ['bad-site-gap.html', /unknown class \.s4-rating on [^\n]*nothing in Orion or the page defines it/, 'a site part the site bundle lacks (round 138)'],
];
const ran = {};
console.log('known-bad pages fail the page checker');
/* every page checker run side by side, a few at a time (tests/pool.mjs; issue #30), then the same checks, in the same order.
   Pages whose rule is timed in frames (a slider under a moving pointer, a held switch knob) run after the rest, one at a time,
   so no other page's browser takes the frames they count. */
{
  const FRAMES = /^bad-(slider-(lag|chip-late|fill|snap|follow|roll|twice)|switch-knob-)/;
  const files = [...new Set(CASES.map((c) => c[0]))], task = (f) => [process.execPath, [join(root, 'skill/orion/scripts/check.mjs'), join(root, 'tests/fixtures', f), '--out', join(root, 'tests/out/checker')], { timeout: 120000 }];
  const side = files.filter((f) => !FRAMES.test(f)), alone = files.filter((f) => FRAMES.test(f));
  (await pool(side.map(task))).forEach((r, i) => { ran[side[i]] = r; });
  (await pool(alone.map(task), 1)).forEach((r, i) => { ran[alone[i]] = r; });
}
for (const [file, re, what] of CASES) {
  if (!ran[file]) ran[file] = spawnSync(process.execPath, [join(root, 'skill/orion/scripts/check.mjs'), join(root, 'tests/fixtures', file), '--out', join(root, 'tests/out/checker')], { encoding: 'utf8', timeout: 120000 });
  const r = ran[file];
  const ok = r.status === 1 && re.test(r.stdout);
  expect(ok, `${file}: ${what} is an error (exit ${r.status})`);
  /* a miss prints what the checker said, run again with its debug notes, so the log shows why (artifacts cannot be read) */
  if (!ok) { const d = spawnSync(process.execPath, [join(root, 'skill/orion/scripts/check.mjs'), join(root, 'tests/fixtures', file), '--out', join(root, 'tests/out/checker')], { encoding: 'utf8', timeout: 120000, env: { ...process.env, S4_CHECK_DEBUG: '1' } }); console.log(`        ${file} said:\n${(d.stdout + d.stderr).split('\n').slice(0, 40).join('\n')}`); }
}

expect(ran['bad-title-covered.html'] && !/Harbor Electric/.test(ran['bad-title-covered.html'].stdout), 'bad-title-covered.html: a link stretched over its card on purpose is not called a control on a title');

/* 1a. a framework app's single-file build (GitHub #4): Orion's own CSS inlined with no banner is not linted, #0000 is
   transparent, a library's .writeText( and a minified marked helper are not clipboard calls (#13); the one app error is */
console.log('a single-file build reports only the app\'s own error');
{
  const { readFileSync: rd, writeFileSync: wr, mkdirSync: mk, readdirSync: ls } = await import('node:fs');
  const strip = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '');   /* a minifier drops the banner and every comment */
  const brand = ls(join(root, 'templates/brand')).filter((f) => f.endsWith('.css'))[0];
  const css = strip(rd(join(root, 'components/orion.core.min.css'), 'utf8')).replace(/url\("assets\//g, 'url("../../../components/assets/');
  const out = join(root, 'tests/out/checker'); mk(out, { recursive: true });
  const page = rd(join(root, 'tests/fixtures/single-file.src.html'), 'utf8').replace('/*@ORION@*/', () => css).replace('/*@BRAND@*/', () => strip(rd(join(root, 'templates/brand', brand), 'utf8')))
    .replace('/*@INPUT@*/', () => strip(rd(join(root, 'components/orion.input.min.js'), 'utf8')));
  wr(join(out, 'single-file.html'), page);
  const r = spawnSync(process.execPath, [join(root, 'skill/orion/scripts/check.mjs'), join(out, 'single-file.html'), '--out', out], { encoding: 'utf8', timeout: 180000 });
  const errs = r.stdout.split('\n').filter((l) => l.startsWith('  ✗'));
  expect(r.status === 1 && errs.length === 1 && /recon-total → transition: opacity \.2s ease/.test(errs[0]), `single-file.html: only the app's own transition is an error (exit ${r.status}; ${errs.length} errors${errs.length !== 1 ? ': ' + errs.slice(0, 4).join(' | ') : ''})`);
  /* a slider flush to both screen edges: its bubble stays fully on screen at both ends (decision 0095) */
  const edge = spawnSync(process.execPath, [join(root, 'skill/orion/scripts/check.mjs'), join(root, 'tests/fixtures/ok-slider-edge.html'), '--out', out], { encoding: 'utf8', timeout: 120000 });
  expect(!/value bubble/.test(edge.stdout), `ok-slider-edge.html: the bubble of a slider flush to the screen stays on screen (exit ${edge.status}): ${(edge.stdout.match(/.*value bubble.*/) || [''])[0].slice(0, 120)}`);
  /* round 143: truncation on purpose (an ellipsis, a line clamp, a visually hidden name, a part folded wholly away) and covers
     whose title is set to their own width are not words cut by a box that clips */
  /* a cross-fade on a machine so busy that it is over before the next frame still counts as moving (round 146) */
  const slowOk = spawnSync(process.execPath, [join(root, 'skill/orion/scripts/check.mjs'), join(root, 'tests/fixtures/ok-swap-slow.html'), '--out', out], { encoding: 'utf8', timeout: 120000 });
  expect(slowOk.status === 0, `ok-swap-slow.html: a real cross-fade on a stalled page is not called instant (exit ${slowOk.status}): ${(slowOk.stdout.match(/.*nothing moving.*/) || [''])[0].slice(0, 160)}`);
  for (const [f, no, what] of [['ok-live-log.html', /mid-motion/, 'a log and a clock that go on by themselves are not a motion\'s fault'], ['ok-view-chip.html', /more than one filled action/, 'the neutral chip of the view you are in is no second filled action']]) {
    const r = spawnSync(process.execPath, [join(root, 'skill/orion/scripts/check.mjs'), join(root, 'tests/fixtures', f), '--out', out], { encoding: 'utf8', timeout: 180000 });
    expect(r.status === 0 && !no.test(r.stdout), `${f}: ${what} (exit ${r.status}): ${(r.stdout.match(/[✗!] .*/) || [''])[0].slice(0, 200)}`);
  }
  const clipOk = spawnSync(process.execPath, [join(root, 'skill/orion/scripts/check.mjs'), join(root, 'tests/fixtures/ok-clipped-words.html'), '--out', out], { encoding: 'utf8', timeout: 120000 });
  expect(!/words cut by a box that clips/.test(clipOk.stdout) && clipOk.status !== 3, `ok-clipped-words.html: truncation on purpose is not called cut (exit ${clipOk.status}): ${(clipOk.stdout.match(/.*words cut by a box.*/) || [''])[0].slice(0, 160)}`);
  /* round 162, GitHub #60: what only the low window of a laptop cuts off is found with --desktop, and only there; a template is clean at those sizes */
  for (const [f, desk, ok, what] of [['tests/fixtures/bad-desktop.html', false, true, 'nothing without --desktop'], ['tests/fixtures/bad-desktop.html', true, false, 'a button no scrolling reaches at 1280 by 660'], ['templates/list-detail.html', true, true, 'a template at the desktop sizes']]) {
    const r = spawnSync(process.execPath, [join(root, 'skill/orion/scripts/check.mjs'), join(root, f), ...(desk ? ['--desktop'] : []), '--out', out], { encoding: 'utf8', timeout: 180000 });
    expect(ok ? r.status === 0 : r.status === 1 && /\[1280 by 660\] cut off: button "Close the Day"/.test(r.stdout) && /1 error\(s\)/.test(r.stdout), `${f}${desk ? ' --desktop' : ''}: ${what} (exit ${r.status}): ${(r.stdout.match(/✗ .*/) || [''])[0].slice(0, 200)}`);
  }
  /* round 152: words over a picture that read, a unit after a number, a drop cap, words on glass */
  for (const ok of ['ok-picture-words.html', 'ok-words-as-drawn.html']) {
    const g = spawnSync(process.execPath, [join(root, 'skill/orion/scripts/check.mjs'), join(root, 'tests/fixtures', ok), '--out', out], { encoding: 'utf8', timeout: 120000 });
    expect(g.status === 0 && /0 error\(s\), 0 warning\(s\)/.test(g.stdout), `${ok}: nothing is reported (decision 0144) (exit ${g.status})`);
  }
  for (const ok of ['ok-clipboard-library.html', 'ok-clipboard-minified.html']) {
    const g = spawnSync(process.execPath, [join(root, 'skill/orion/scripts/check.mjs'), join(root, 'tests/fixtures', ok), '--out', out], { encoding: 'utf8', timeout: 120000 });
    expect(!/clipboard\.writeText/.test(g.stdout), `${ok}: no clipboard error from the page checker (exit ${g.status})`);
  }
}

/* 1b. known-loud pages pass but warn with the right message */
const WARN_CASES = [
  ['loud-late-words.html', /shows none of them until its scripts have come[^\n]*\(late words\)/, 'words that wait for the scripts (decision 0144)'],
  ['loud-private-name.html', /sets --_xw, one of Orion's internal names[^\n]*\(private name\)/, 'an app rule on an internal --_ name (decision 0144)'],
  ['loud-pieces.html', /div#lp-head\.s4-section-head holds 2 actions[^\n]*decision 0107/, 'a heading row with two actions (decision 0107)'],
  ['loud-pieces.html', /the action in div#lp-head\.s4-section-head is not a neutral text button[^\n]*0107/, 'a loud action in a heading row (decision 0107)'],
  ['loud-pieces.html', /the picture missing-photo\.jpg failed and shows a broken image[^\n]*decision 0107/, 'a broken picture outside a fallback frame (decision 0107)'],
  ['loud-sections.html', /h4\.ls-sub: a heading above a list that is no stronger than the rows it heads \(14px at weight 500, rows 16px at 400\)[^\n]*decision 0106/, 'a heading that reads as body text above its list (decision 0106)'],
  ['loud-sections.html', /h4\.ls-sub: the heading sits \d+px above its list and \d+px under what is above it, so it does not bind to its list/, 'a heading that does not bind to its list (decision 0106)'],
  ['loud-sections.html', /ul\.s4-list: 3 rows with no fill, no dividers and no heading in a pane or card read as text on a background/, 'a plain list in a pane with nothing to mark it (decision 0106)'],
  ['loud-view-chip.html', /more than one filled action on one screen at rest \(decision 0070[^\n]*2 accent fills: "All Repairs", "Mark Repaired"/, 'the chip of a saved view in the accent beside the filled action'],
  ['loud-screen.html', /more than one filled action on one screen at rest \(decision 0070[^\n]*3 accent fills: "All", "Next Untranslated", "Approve"/, 'two filled actions and a pressed All chip'],
  ['loud-selection.html', /more than one accent selection on one screen at rest \(decisions 0070, 0082[^\n]*3 accent selections: "Notes", "Month", "Shopping"/, 'three accent selections, an Ink Track among them'],
  ['loud-beside.html', /an accent tonal button "Add Note" beside the filled main action "Reply"[^\n]*decision 0085/, 'an accent tonal button beside the filled main action (issue 161)'],
  ['loud-beside.html', /an accent text button "Customer" beside the filled main action "Reply"/, 'an accent text button beside the filled main action'],
  ['loud-beside.html', /an accent text button "Sign In" beside the filled main action "Start Free" in header/, 'a site header\'s accent text beside its filled action'],
  ['loud-app-craft.html', /3 rules write a font shorthand from the type tokens by hand with no letter-spacing \(\.lc-lede; \.lc-foot; \.lc-note\)/, 'a font shorthand assembled by hand from the type tokens (decision 0104)'],
  ['loud-app-craft.html', /\.lc-parts button:hover gives a button the page draws itself/, 'a button the page draws itself with its own hover look, found in the CSS (decision 0104)'],
  ['loud-app-craft.html', /a hand-rolled control: button has no Orion class/, 'a hand-rolled button found on the page (decision 0104)'],
  ['loud-app-craft.html', /data-type-display="custom" but --md-ref-typeface-brand still names Inter/, 'a custom display face that never names the face (decision 0104)'],
  ['loud-title-case.html', /label may not be Title Case: "Mark As Paid"/, 'a small word capitalised in the middle of a label (writing.md, GitHub #38)'],
  ['loud-title-case-lang.html', /label is in English Title Case in a page or part in "fr": "Marquer Comme Payé"/, 'a French label in English Title Case (decision 0150)'],
  ['loud-title-case-lang.html', /label is in English Title Case in a page or part in "es": "Marcar Como Pagado"/, 'a Spanish one, in a part with its own lang'],
  ['loud-title-case-lang.html', /label is in English Title Case in a page or part in "es": "Guardar Cambios"/, 'one of two words, by a plain word of the language'],
  ['loud-lang-word.html', /button#ll-ar is lang="ar" but stands left to right/, 'one Arabic word on a button with no dir: a warning, since one word reads the same either way'],
  ['loud-title-case-lang.html', /label is in English Title Case in a page or part in "de": "Konto Und Zahlung"[^\n]*"Und" stays lowercase/, 'a German small word with a capital'],
  ['loud-app-has.html', /\.lh-banner → styling by the view that shows: write \.s4-app:is\(:not\(\[data-current="today"\]\), \[data-sub\]\)/, 'an app\'s :has() by the view, with the attribute to write (decision 0138)'],
  ['loud-app-has.html', /\.lh-row → a :has\(\) on \.s4-content that styles what is inside it/, 'an app\'s :has() on the content that styles inside it (decision 0138)'],
  ['loud-app-has.html', /\.s4-app-body:has\(\.s4-content[^\n]*say how deep it is/, 'an app\'s :has() that looks through the whole shell (decision 0138)'],
  ['loud-lean-packs.html', /orion\.inputs\.min\.\* is linked but nothing on the page uses it/, 'a linked pack nothing uses still warns (decision 0104)'],
  ['loud-title-tooltip.html', /2 Orion controls carry a title=""[^\n]*\(title tooltip\)/, 'Orion controls with the browser\'s title tooltip (decision 0127)'],
  ['loud-native-bubble.html', /form#nb-form is a plain form with input#nb-name[^\n]*\(native bubble\)/, 'a plain form that leaves its messages to the browser (decision 0127)'],
  ['loud-native-controls.html', /2 native controls \(progress#nc-progress, meter#nc-meter\)[^\n]*\(native control\)/, 'a raw progress and meter (decision 0127)'],
  ['loud-scrollbar-thin.html', /\.sb-note → scrollbar-width: thin: in Chromium this turns Orion's scrollbar off/, 'a thin standard scrollbar that turns Orion\'s pill off (decision 0134)'],
  ['loud-selection-color.html', /selected text in p "[^"]*" is [^\n]*not the theme's selection tone[^\n]*\(selection color\)/, 'a selection that is not the theme\'s selection tone (decision 0134)'],
];
const warned = {};
{
  const files = [...new Set(WARN_CASES.map((c) => c[0]))];
  (await pool(files.map((f) => [process.execPath, [join(root, 'skill/orion/scripts/check.mjs'), join(root, 'tests/fixtures', f), '--out', join(root, 'tests/out/checker')], { timeout: 120000 }]))).forEach((r, i) => { warned[files[i]] = r; });
}
for (const [file, re, what] of WARN_CASES) {
  const r = warned[file] || (warned[file] = spawnSync(process.execPath, [join(root, 'skill/orion/scripts/check.mjs'), join(root, 'tests/fixtures', file), '--out', join(root, 'tests/out/checker')], { encoding: 'utf8', timeout: 120000 }));
  expect(re.test(r.stdout), `${file}: ${what} is a warning (exit ${r.status})`);
}
{
  const r = warned['loud-lean-packs.html'];
  expect(!/orion\.charts\.min\.\* is linked but nothing/.test(r.stdout), 'loud-lean-packs.html: a pack whose markup a script renders is not called unused (decision 0104)');
}
expect(warned['loud-private-name.html'] && !/--_pn-gap/.test(warned['loud-private-name.html'].stdout), 'loud-private-name.html: an app\'s own --_ name that it sets and reads is not warned about');
expect(warned['loud-beside.html'] && !/"Quiet (Tonal|Text)"/.test(warned['loud-beside.html'].stdout), 'loud-beside.html: neutral buttons are not warned about');
/* round 138: what the lean check must not count, read written and rendered (the same pages pass tests/static.mjs with no browser) */
for (const ok of ['ok-lean-reading.html', 'ok-lean-packs.html']) {
  const g = spawnSync(process.execPath, [join(root, 'skill/orion/scripts/check.mjs'), join(root, 'tests/fixtures', ok), '--out', join(root, 'tests/out/checker')], { encoding: 'utf8', timeout: 120000 });
  const lean = g.stdout.split('\n').filter((l) => /lean bundle|icon set/.test(l));
  expect(!lean.length && g.status !== 3, `${ok}: no lean bundle message with the browser pass (exit ${g.status}${lean.length ? ': ' + lean.join(' | ').slice(0, 200) : ''})`);
}
expect(warned['loud-title-case.html'] && !/"Sign In Again"/.test(warned['loud-title-case.html'].stdout), 'loud-title-case.html: a word that belongs to its verb (Sign In) is not warned about');
{
  const said = (r) => r.stdout.split('\n').filter((l) => /Title Case|decision 0150/.test(l)), fr = warned['loud-title-case-lang.html'];
  expect(said(fr).length === 4, `loud-title-case-lang.html: only the four wrong labels are named, not the right ones beside them (${said(fr).length})`);
  const g = spawnSync(process.execPath, [join(root, 'skill/orion/scripts/check.mjs'), join(root, 'tests/fixtures/ok-language.html'), '--out', join(root, 'tests/out/checker')], { encoding: 'utf8', timeout: 120000 });
  expect(g.status === 0 && !said(g).length, `ok-language.html: Arabic, French, Spanish, German, Japanese and English side by side, each with its own case and direction and names in every one, pass (exit ${g.status}${said(g).length || g.status ? ': ' + g.stdout.slice(0, 400) : ''})`);
}

/* 1c. the repo-wide clipboard lint, and the reach passes that need a known-bad page (decision 0073) */
console.log('clipboard lint and reach passes fail known-bad pages');
const clip = spawnSync(process.execPath, [join(root, 'scripts/check-clipboard.mjs'), join(root, 'tests/fixtures/bad-clipboard.html')], { encoding: 'utf8' });
expect(clip.status === 1 && /bad-clipboard\.html:\d+: .*writeText/.test(clip.stderr), `check:clipboard fails a bare writeText (exit ${clip.status})`);
const clipWrite = spawnSync(process.execPath, [join(root, 'scripts/check-clipboard.mjs'), join(root, 'tests/fixtures/bad-clipboard-write.html')], { encoding: 'utf8' });
expect(clipWrite.status === 1 && /bad-clipboard-write\.html:\d+: .*clipboard\.write\(/.test(clipWrite.stderr), `check:clipboard fails a hand-written clipboard.write (decision 0099; exit ${clipWrite.status})`);
const clipMark = spawnSync(process.execPath, [join(root, 'scripts/check-clipboard.mjs'), join(root, 'tests/fixtures/bad-clipboard-marker.html')], { encoding: 'utf8' });
expect(clipMark.status === 1 && /bad-clipboard-marker\.html:19/.test(clipMark.stderr), `check:clipboard exempts only the first marked call, in one file (exit ${clipMark.status})`);
const oldName = spawnSync(process.execPath, [join(root, 'scripts/check-motion.mjs'), join(root, 'tests/fixtures/bad-emerge-plain.html')], { encoding: 'utf8' });
expect(oldName.status === 1 && /bad-emerge-plain\.html:\d+  a glass entrance that is not Emerge: S4\.transition\.pop is an old name/.test(oldName.stderr), `check:motion fails a glass entrance by an old name (exit ${oldName.status}, decision 0091)`);
const flat = spawnSync(process.execPath, [join(root, 'scripts/check-motion.mjs'), join(root, 'tests/fixtures/bad-bend-flat.html')], { encoding: 'utf8' });
expect(flat.status === 1 && /bad-bend-flat\.html:\d+  rotateX\(…: an icon that turns never flattens/.test(flat.stderr), `check:motion fails a chevron that flips flat (exit ${flat.status}, issue 191)`);
const inkSize = spawnSync(process.execPath, [join(root, 'scripts/check-motion.mjs'), join(root, 'tests/fixtures/bad-ink-size.html')], { encoding: 'utf8' });
expect(inkSize.status === 1 && /bad-ink-size\.html:\d+  "inline-size" does not belong to the ink pattern/.test(inkSize.stderr), `check:motion fails a highlight that slides by its size (Ink moves by transform alone, decision 0126; exit ${inkSize.status})`);
const hasNameless = spawnSync(process.execPath, [join(root, 'scripts/check-motion.mjs'), join(root, 'tests/fixtures/bad-has-nameless.html')], { encoding: 'utf8' });
expect(hasNameless.status === 1 && (hasNameless.stderr.match(/bad-has-nameless\.html:\d+  .*names nothing/g) || []).length === 2, `check:motion fails a :has() selector whose subject or last part names nothing, both rules (it restyles whole subtrees, decision 0126; exit ${hasNameless.status})`);
const thinBar = spawnSync(process.execPath, [join(root, 'scripts/check-motion.mjs'), join(root, 'tests/fixtures/loud-scrollbar-thin.html')], { encoding: 'utf8' });
expect(thinBar.status === 1 && /loud-scrollbar-thin\.html:\d+  scrollbar-width: thin: turns Orion's scrollbar off/.test(thinBar.stderr), `check:motion fails a component's scrollbar-width: thin, which turns Orion's scrollbar off in Chromium (decision 0134)`);
const hasRoot = spawnSync(process.execPath, [join(root, 'scripts/check-motion.mjs'), join(root, 'tests/fixtures/bad-has-root.html')], { encoding: 'utf8' });
expect(hasRoot.status === 1 && (hasRoot.stderr.match(/bad-has-root\.html:\d+  .*on the root or body/g) || []).length === 2, `check:motion fails a :has() on the root or body over its descendants, both rules, and passes the child chain (decision 0127; exit ${hasRoot.status})`);
const hasBig = spawnSync(process.execPath, [join(root, 'scripts/check-motion.mjs'), join(root, 'tests/fixtures/bad-has-container.html')], { encoding: 'utf8' });
expect(hasBig.status === 1 && (hasBig.stderr.match(/bad-has-container\.html:\d+  .*on a large container/g) || []).length === 4, `check:motion fails a :has() on a large container that styles what is inside it, all four rules, and passes the container itself, a row and a field (decision 0138; exit ${hasBig.status})`);
const hasPart = spawnSync(process.execPath, [join(root, 'scripts/check-motion.mjs'), join(root, 'tests/fixtures/bad-has-part.html')], { encoding: 'utf8' });
expect(hasPart.status === 1 && (hasPart.stderr.match(/bad-has-part\.html:\d+  .*before the rule's last part/g) || []).length === 4, `check:motion fails a :has() before the rule's last part, and nothing else (exit ${hasPart.status})`);
const led = spawnSync(process.execPath, [join(root, 'scripts/check-motion.mjs'), join(root, 'tests/fixtures/bad-scroll-led.css')], { encoding: 'utf8' });
expect(led.status === 1 && (led.stderr.match(/bad-scroll-led\.css:\d+  @keyframes \S+ changes "(block-size|filter)"/g) || []).length === 2, `check:motion fails a size and a filter the scroll leads, and passes transform and opacity (decision 0148; exit ${led.status})`);
const clipGood = spawnSync(process.execPath, [join(root, 'scripts/check-clipboard.mjs'), join(root, 'tests/fixtures/ok-clipboard-library.html'), join(root, 'tests/fixtures/ok-clipboard-minified.html')], { encoding: 'utf8' });
expect(clipGood.status === 0, `check:clipboard passes a library's own writeText and a minified marked helper (GitHub #13; exit ${clipGood.status})`);
const clipOk = spawnSync(process.execPath, [join(root, 'scripts/check-clipboard.mjs')], { encoding: 'utf8' });
expect(clipOk.status === 0, `check:clipboard passes the repo (exit ${clipOk.status})`);
const REACH = [
  ['reflowz', 'bad-nav-200.html', /text size 200%\] "(Preferences|Reports|Budgets)" breaks across lines/, 'nav labels that split at 200% text on a 320 screen'],
  ['dirflip', 'bad-dirflip.html', /the Ink Track pill is \d+px from its selected option after dir changed/, 'an ink that is not measured again when dir flips'],
  ['long320', 'bad-long-slot.html', /long text in a slot: sideways scroll/, 'a trailing slot that widens the page with a long phrase'],
];
for (const [pass, file, re, what] of REACH) {
  const r = spawnSync(process.execPath, [join(root, 'tests/reach.mjs'), `--pass=${pass}`, `--file=tests/fixtures/${file}`], { encoding: 'utf8', timeout: 120000 });
  expect(r.status === 1 && re.test(r.stderr + r.stdout), `reach ${pass}: ${file}: ${what} is an error (exit ${r.status})`);
}

/* 2. dial values at runtime */
let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { pw = createRequire(import.meta.url)('playwright'); } }
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = createServer((req, res) => {
  const file = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(root) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await pw.chromium.launch();
const page = await browser.newPage();
const warns = [];
page.on('console', (m) => { if (m.type() === 'warning') warns.push(m.text()); });
await Q.arm(page); await page.goto(`http://127.0.0.1:${server.address().port}/components/base/themes.html`, { waitUntil: 'load' });
await Q.quiet(page);
console.log('S4.theme validates dial values');
const BAD = { scale: 'roomy', corners: 'square', gray: 'neutral', page: 'tinted', energy: 'wild', headings: 'huge', displayWeight: 'bold', mode: 'sepia', variant: 'pastel', contrast: 3 };
const ATTR = { scale: 'data-scale', corners: 'data-corners', gray: 'data-gray', page: 'data-page', energy: 'data-energy', headings: 'data-headings', displayWeight: 'data-type-display-weight', mode: 'data-theme', variant: 'data-accent-variant', contrast: 'data-contrast' };
for (const [key, val] of Object.entries(BAD)) {
  warns.length = 0;
  const wrote = await page.evaluate(([k, v, a]) => { S4.theme({ [k]: v }); return document.documentElement.getAttribute(a); }, [key, val, ATTR[key]]);
  expect(wrote !== String(val) && !(key === 'contrast' && wrote === 'high'), `${key}: "${val}" is not written to <html> (found ${JSON.stringify(wrote)})`);
  expect(warns.some((w) => /^S4: theme /.test(w) && w.includes(`"${val}"`) && /use .+\./.test(w)), `${key}: "${val}" warns and names the allowed values`);
}
/* every value a dial lists is accepted without a warning (decision 0076: the list is the contract; contrast listed words S4.theme refused) */
{
  const listed = await page.evaluate(() => { const w = []; const real = console.warn; console.warn = (m) => w.push(String(m)); const out = []; const D = S4.theme.dials; const KEY = { 'data-contrast': 'contrast', 'data-theme': 'mode', 'data-accent-variant': 'variant', 'data-corners': 'corners', 'data-gray': 'gray', 'data-page': 'page', 'data-energy': 'energy', 'data-scale': 'scale', 'data-headings': 'headings', 'data-surfaces': 'surfaces' }; for (const attr of Object.keys(KEY)) for (const v of D[attr] || []) { w.length = 0; S4.theme({ [KEY[attr]]: v }); if (w.some((m) => /^S4: theme /.test(m))) out.push(attr + '=' + v); } console.warn = real; S4.theme({ contrast: 0, mode: 'system', corners: 'round', gray: 'pure', page: 'plain', energy: 'standard', scale: 'default', headings: 'default', variant: 'auto', surfaces: 'neutral' }); return out; });
  expect(listed.length === 0, `every value a dial lists is accepted by S4.theme (refused: ${listed.join(', ') || 'none'})`);
}
/* issue 108: every key, every bad-value case. S4.theme.keys names each key and its attribute; every dial in S4.theme.dials has a
   key; every listed value of every key is accepted, written, and read back by S4.theme(); a value off the list, a seed that is no
   color, a bad surfaces and an unknown key each warn, saying what is expected, and change nothing (attributes, the color block) */
{
  const r = await page.evaluate(() => {
    const w = []; const real = console.warn; console.warn = (m) => w.push(String(m));
    const K = S4.theme.keys, D = S4.theme.dials, h = document.documentElement, out = { missing: [], refused: [], unwritten: [], unread: [] };
    for (const a of Object.keys(D)) if (!Object.values(K).includes(a)) out.missing.push(a);
    const site = document.body.classList.contains('s4-site'); document.body.classList.add('s4-site');   /* roomy density is a site's (issue 164) */
    const reset = { mode: 'system', contrast: 0, corners: 'round', gray: 'pure', page: 'plain', energy: 'standard', scale: 'default', headings: 'default', density: 'comfortable', buttons: 'filled', cards: 'elevated', lists: 'plain', rail: 'auto', scrollbar: 'orion', displayWeight: 'semibold', display: 'inter', text: 'inter', variant: 'auto', surfaces: 'neutral' };
    for (const [key, attr] of Object.entries(K)) {
      if (key === 'seed') continue;
      for (const v of D[attr] || []) {
        if (v === 'custom') continue;
        w.length = 0; const got = S4.theme({ [key]: v });
        if (w.some((m) => /^S4: theme /.test(m))) out.refused.push(key + '=' + v);
        const at = h.getAttribute(attr), base = reset[key];
        const shown = key === 'contrast' ? ['standard', 'medium', 'high'][Math.round(got.contrast * 2)] : got[key];
        if (key !== 'contrast' && key !== 'variant' && key !== 'surfaces' && v !== base && v !== 'system' && at !== v) out.unwritten.push(`${key}=${v} wrote ${at}`);
        if (String(shown) !== String(v) && !(key === 'mode' && v === 'system')) out.unread.push(`${key}=${v} reads ${shown}`);
      }
      S4.theme(reset);
    }
    if (!site) document.body.classList.remove('s4-site');
    console.warn = real; return out;
  });
  expect(r.missing.length === 0, `every dial in S4.theme.dials is a key of S4.theme (missing: ${r.missing.join(', ') || 'none'})`);
  expect(r.refused.length === 0, `every listed value of every key is accepted (refused: ${r.refused.join(', ') || 'none'})`);
  expect(r.unwritten.length === 0, `every listed value is written to <html> (${r.unwritten.join('; ') || 'all written'})`);
  expect(r.unread.length === 0, `S4.theme() reads every value back (${r.unread.join('; ') || 'all read'})`);
  /* issue 164: roomy density is for content sites (decision 0056); on an app it warns and writes nothing */
  warns.length = 0;
  const density = await page.evaluate(() => {
    const b = document.body, h = document.documentElement, r = {};
    b.classList.remove('s4-site'); S4.theme({ density: 'roomy' }); r.app = h.getAttribute('data-density');
    const app = document.createElement('div'); app.className = 's4-app'; b.appendChild(app); b.classList.add('s4-site');
    S4.theme({ density: 'roomy' }, app); r.inApp = app.getAttribute('data-density'); S4.theme({ density: 'roomy' }); r.siteWithApp = h.getAttribute('data-density'); app.remove();
    S4.theme({ density: 'roomy' }); r.site = h.getAttribute('data-density');
    S4.theme({ density: 'comfortable' }); r.reset = h.getAttribute('data-density'); b.classList.remove('s4-site');
    return r;
  });
  expect(density.app === null && density.inApp === null && density.siteWithApp === null, `density roomy is not written on an app page, an .s4-app or a page holding one (${JSON.stringify(density)})`);
  expect(warns.some((w) => /^S4: theme density "roomy" ignored \(not written\); roomy is for body\.s4-site/.test(w)), 'density roomy on an app warns (issue 164)');
  expect(density.site === 'roomy' && density.reset === null, `density roomy is written on body.s4-site and comfortable removes it (${density.site}, ${density.reset})`);
  /* issue 164: save takes a storage key, true or false; anything else warns and saves nothing (decisions 0067, 0081) */
  warns.length = 0;
  const saved = await page.evaluate(() => {
    const before = Object.keys(localStorage).sort().join(); const r = {};
    S4.theme({ corners: 'soft', save: 'yes' }); r.yes = Object.keys(localStorage).sort().join() === before && !localStorage.getItem('yes');
    r.applied = document.documentElement.getAttribute('data-corners');
    S4.theme({ corners: 'round', save: 7 }); r.num = Object.keys(localStorage).sort().join() === before;
    S4.theme({ corners: 'firm', save: 's4-proof-theme' }); r.key = JSON.parse(localStorage.getItem('s4-proof-theme') || '{}').corners;
    S4.theme({ corners: 'soft', save: false }); r.no = JSON.parse(localStorage.getItem('s4-proof-theme') || '{}').corners;
    S4.theme({ corners: 'round', save: true }); r.yesKey = JSON.parse(localStorage.getItem('s4-proof-theme') || '{}').corners;
    localStorage.removeItem('s4-proof-theme'); S4.theme.key = null; return r;
  });
  expect(saved.yes && saved.num && saved.applied === 'soft', `save "yes" and save 7 save nothing; the dials still apply (${JSON.stringify(saved)})`);
  for (const v of ['"yes"', '"7"']) expect(warns.some((w) => w.startsWith(`S4: theme save ${v} ignored (not saved); use a storage key, true or false`)), `save ${v} warns (issue 164)`);
  expect(saved.key === 'firm' && saved.no === 'firm' && saved.yesKey === 'round', `a key saves, false skips one change, true keeps the key (${saved.key}, ${saved.no}, ${saved.yesKey})`);
  const CASES = [
    [{ density: 'tight' }, /density "tight" ignored .*use comfortable, compact, auto or roomy/, 'data-density'],
    [{ seed: 'notacolor' }, /seed "notacolor" ignored .*#rrggbb or an accent name: mono, blue/, null],
    [{ seed: '#zzz' }, /seed "#zzz" ignored .*#rrggbb/, null],
    [{ seed: '#12' }, /seed "#12" ignored/, null],
    [{ seed: 42 }, /seed "42" ignored/, null],
    [{ surfaces: 'glossy' }, /surfaces "glossy" ignored .*use neutral or tinted/, 'data-surfaces'],
    [{ accent: '#12' }, /key "accent" ignored; use seed instead\. S4\.theme takes mode, seed/, null],
    [{ icons: 'fontawesome' }, /key "icons" ignored; use S4\.icon\.use/, null],
    [{ sparkle: true }, /key "sparkle" ignored; S4\.theme takes .*density.* or save\./, null],
    [{ buttons: 'outlined' }, /buttons "outlined" ignored .*use filled or tonal/, 'data-buttons'],
    [{ rail: 'wide' }, /rail "wide" ignored .*auto, expanded or collapsed/, 'data-rail'],
  ];
  for (const [opts, re, attr] of CASES) {
    warns.length = 0;
    const res = await page.evaluate(([o, a]) => {
      const h = document.documentElement, before = { attrs: [...h.attributes].map((x) => x.name + '=' + x.value).join(' '), color: (document.getElementById('s4-dynamic-color') || {}).textContent || '', primary: getComputedStyle(h).getPropertyValue('--md-sys-color-primary') };
      S4.theme(o);
      return (window.__s4quiet ? window.__s4quiet.idle(3) : new Promise((r) => setTimeout(r, 300))).then(() => ({ same: before.attrs === [...h.attributes].map((x) => x.name + '=' + x.value).join(' ') && before.color === ((document.getElementById('s4-dynamic-color') || {}).textContent || '') && before.primary === getComputedStyle(h).getPropertyValue('--md-sys-color-primary'), attr: a ? h.getAttribute(a) : null }));
    }, [opts, attr]);
    const label = JSON.stringify(opts);
    expect(res.same, `${label} changes nothing on the page`);
    expect(warns.some((w) => re.test(w)), `${label} warns (${re}); got ${JSON.stringify(warns.filter((w) => /^S4/.test(w)).slice(0, 2))}`);
  }
  warns.length = 0;
  const seeds = await page.evaluate(() => { const r = []; for (const v of ['blue', 'Teal', '#0B57D0', 'mono', null]) { S4.theme({ seed: v }); r.push(S4.theme().seed); } return r; });
  expect(!warns.some((w) => /^S4: theme/.test(w)) && seeds[0] === '#0b57d0' && seeds[2] === '#0B57D0' && seeds[3] === null && seeds[4] === null, `a named accent, #rrggbb, mono and null are accepted (${JSON.stringify(seeds)})`);
  /* on a container: the same checks, and the page-wide keys say so */
  warns.length = 0;
  const box = await page.evaluate(() => { const d = document.createElement('div'); document.body.appendChild(d); S4.theme({ density: 'compact', seed: 'nope', surfaces: 'shiny', contrast: 1, accent: 'red' }, d); return [...d.attributes].map((x) => x.name + '=' + x.value).join(' '); });
  expect(box === 'data-density=compact', `a container takes density and drops the bad seed, surfaces, contrast and accent (${box})`);
  for (const re of [/seed "nope" ignored/, /surfaces "shiny" ignored/, /contrast is page-wide/, /key "accent" ignored/]) expect(warns.some((w) => re.test(w)), `a container warns: ${re}`);
}
/* the same on a container, and the good values still work */
warns.length = 0;
const el = await page.evaluate(() => { const d = document.createElement('div'); document.body.appendChild(d); S4.theme({ scale: 'cozy', corners: 'firm' }, d); return { scale: d.getAttribute('data-scale'), corners: d.getAttribute('data-corners') }; });
expect(el.scale === null && el.corners === 'firm', `a container: bad scale not written, good corners written (${JSON.stringify(el)})`);
expect(warns.some((w) => /scale "cozy"/.test(w)), 'a container: the bad scale warns');
const good = await page.evaluate(() => { S4.theme({ scale: 'large', headings: 'editorial', energy: 'calm' }); const h = document.documentElement; const r = [h.dataset.scale, h.dataset.headings, h.dataset.energy]; S4.theme({ scale: 'default', headings: 'default', energy: 'standard' }); return r; });
expect(good.join() === 'large,editorial,calm', `good values are written (${good.join()})`);
/* markup: an unknown value in the page is reported by S4.theme.audit and warned about when it is set later */
warns.length = 0;
const audit = await page.evaluate(() => { const d = document.createElement('section'); document.body.appendChild(d); d.setAttribute('data-energy', 'frantic'); return S4.theme.audit(); });
expect(audit.some((m) => /data-energy="frantic"/.test(m) && /calm, standard or lively/.test(m)), 'S4.theme.audit lists an unknown data-energy in the markup');
/* the warning comes from a MutationObserver and reaches Node as a console event: wait for it (up to 3s), not a fixed 100ms */
for (const t0 = Date.now(); !warns.some((m) => /data-energy="frantic"/.test(m)) && Date.now() - t0 < 3000;) await new Promise((r) => setTimeout(r, 20));
expect(warns.some((m) => /data-energy="frantic"/.test(m)), 'an unknown dial attribute set on an element warns');
/* GitHub #3, #14, #7, #15: the tokens an app without orion.js draws from */
console.log('tokens for apps without the script');
const tok = await page.evaluate(() => {
  const v = (n, e = document.documentElement) => getComputedStyle(e).getPropertyValue(n).trim();
  const g = document.createElement('div'); g.className = 's4-glass'; g.setAttribute('data-glass-scope', 'self'); g.style.cssText = 'position:fixed;top:8px;left:8px;padding:8px';
  const f = document.createElement('div'); g.appendChild(f); document.body.appendChild(g);
  const a = document.createElement('div'); a.className = 's4-glass'; a.style.cssText = 'position:fixed;top:8px;left:200px'; const af = document.createElement('div'); a.appendChild(af); document.body.appendChild(a);
  const cs = getComputedStyle(g), r = {
    self: v('--md-sys-color-surface-container', f) === v('--md-sys-color-surface-container') && v('--md-sys-color-on-surface-variant', f) === v('--md-sys-color-on-surface-variant'),
    remapped: v('--md-sys-color-surface-container', af) !== v('--md-sys-color-surface-container'),
    glass: (cs.backdropFilter || cs.webkitBackdropFilter || 'none') !== 'none' && /inset/.test(cs.boxShadow),
    tokens: ['--s4-motion-emerge', '--s4-motion-emerge-calm', '--s4-motion-emerge-content', '--s4-motion-emerge-delay', '--s4-motion-switch', '--s4-motion-switch-fade', '--s4-motion-hover-delay', '--s4-size-hairline'].filter((n) => !v(n)),
    travel: [v('--s4-travel-emerge'), v('--s4-travel-switch')]
  };
  const t = document.createElement('div'); t.style.cssText = 'width:calc(100px * var(--s4-travel-emerge));height:var(--s4-travel-switch)'; document.body.appendChild(t);
  r.standard = [t.getBoundingClientRect().width, t.getBoundingClientRect().height];
  document.documentElement.setAttribute('data-motion', 'reduced');
  r.reduced = [t.getBoundingClientRect().width, t.getBoundingClientRect().height];
  document.documentElement.removeAttribute('data-motion');
  g.remove(); a.remove(); t.remove();
  return r;
});
expect(tok.self && tok.remapped, `.s4-glass[data-glass-scope="self"] leaves the roles inside alone; plain .s4-glass remaps them (${tok.self}, ${tok.remapped})`);
expect(tok.glass, '.s4-glass[data-glass-scope="self"] is still glass: blur and its edge line');
expect(!tok.tokens.length, `the Emerge, Switch, hover-delay and hairline tokens are defined (${tok.tokens.join(', ') || 'all'})`);
expect(Math.abs(tok.standard[0] - 86) < 0.6 && Math.abs(tok.standard[1] - 30) < 0.6, `travel at standard energy: Emerge scale .86, Switch 30px (${tok.standard})`);
expect(tok.reduced[0] === 100 && tok.reduced[1] === 0, `travel under data-motion="reduced": no movement (${tok.reduced})`);

/* 3. a framework app on the tokens file (GitHub #5, #6, #11, #12) and dense glass (GitHub #10) */
console.log('the base layer leaves an app\'s own markup alone; the input script; dense glass');
{
  const p2 = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  /* count the focus-modality listeners that get installed, to prove orion.input.min.js and core.js never both install them */
  await p2.addInitScript(() => { window.__s4count = 0; const add = EventTarget.prototype.addEventListener; EventTarget.prototype.addEventListener = function (t, f, o) { if (t === 'focusin' && f && /data-s4-focus/.test(String(f))) window.__s4count++; return add.call(this, t, f, o); }; });
  const at = `http://127.0.0.1:${server.address().port}/tests/fixtures/app-tokens.html`;
  await Q.arm(p2); await p2.goto(at, { waitUntil: 'load' });
  const base = await p2.evaluate(() => { const cs = (id) => getComputedStyle(document.getElementById(id)); return { svg: cs('ap-svg').display, td: cs('ap-td').overflowWrap, h: cs('ap-h').overflowWrap, inside: cs('ap-in').overflowWrap, tdNum: cs('ap-td').fontVariantNumeric, num: cs('ap-num').fontVariantNumeric, field: cs('ap-field').fontVariantNumeric, layers: [...document.styleSheets].some((s) => [...s.cssRules].some((r) => r.name === 's4.components' && r.cssRules && r.cssRules.length)) }; });
  expect(base.svg === 'inline', `an inline <svg> in the app's text stays inline (GitHub #5; ${base.svg})`);
  expect(base.td === 'normal' && base.h === 'normal', `the app's own table cells and headings keep the browser's wrapping (GitHub #5; td ${base.td}, h1 ${base.h})`);
  expect(base.inside === 'anywhere', `a heading inside an s4- component still wraps anywhere (${base.inside})`);
  expect(base.tdNum === 'normal' && base.field === 'normal' && base.num === 'tabular-nums', `tabular figures on .s4-num only, not on a text cell or a text field (GitHub #11; td ${base.tdNum}, field ${base.field}, .s4-num ${base.num})`);
  expect(!base.layers, 'orion.tokens.min.css carries no component rules (GitHub #6)');
  await p2.keyboard.press('Tab');
  const key = await p2.evaluate(() => [document.documentElement.getAttribute('data-s4-input'), document.documentElement.getAttribute('data-s4-focus')]);
  await p2.evaluate(() => document.activeElement && document.activeElement.blur());   /* Tab focused the field; a click must focus it afresh */
  await p2.click('#ap-field');
  const ptr = await p2.evaluate(() => [document.documentElement.getAttribute('data-s4-input'), document.documentElement.getAttribute('data-s4-focus')]);
  expect(key.join() === 'key,key' && ptr.join() === 'pointer,pointer', `orion.input.min.js sets data-s4-input and data-s4-focus without orion.js (GitHub #12; key ${key}, click ${ptr})`);
  const once = await p2.evaluate(() => new Promise((ok) => { const s = document.createElement('script'); s.src = '../../components/orion.core.min.js'; s.onload = () => ok([window.__s4count, !!window.S4]); document.head.appendChild(s); }));
  expect(once[1] && once[0] === 1, `with orion.js loaded too, the listeners are installed once (GitHub #12; ${once[0]})`);
  /* and core.js alone still installs them */
  await Q.arm(p2); await p2.goto(`http://127.0.0.1:${server.address().port}/components/base/themes.html`, { waitUntil: 'load' });
  expect(await p2.evaluate(() => window.__s4count) === 1, 'core.js alone installs the listeners once');
  /* dense glass is opt-in: data-glass="dense" takes the dense tint; a two-line menu without it and a plain menu keep the float tint */
  const tint = await p2.evaluate(() => {
    const mk = (html, attrs) => { const m = document.createElement('div'); m.className = 's4-menu'; Object.entries(attrs || {}).forEach(([k, v]) => m.setAttribute(k, v)); m.innerHTML = html; document.body.appendChild(m); const t = getComputedStyle(m).getPropertyValue('--_glass-tint').trim(); m.remove(); return t; };
    return { two: mk('<button class="s4-menu-item"><span class="s4-menu-item-text">Match<span class="s4-menu-item-supporting">Pair the line with a statement entry</span></span></button>'), dense: mk('<button class="s4-menu-item">Match</button>', { 'data-glass': 'dense' }), plain: mk('<button class="s4-menu-item">Match</button>') };
  });
  expect(tint.two === '0.75' && tint.dense === '0.9' && tint.plain === '0.75', `dense glass only with data-glass="dense", float tint otherwise, two-line menus included (GitHub #10; ${JSON.stringify(tint)})`);
  await p2.close();
}
await browser.close(); server.close();

console.log(fails.length ? `\n${fails.length} checker proof(s) failed.` : '\nChecker proofs passed.');
process.exit(fails.length ? 1 : 0);
