# Coverage and ambition review of Orion 2.3.0 (main 0f17a50f)

Everything marked **measured** was produced for this review in Chromium 158 on this machine; probes and pictures are in this
folder. Firefox and WebKit were not available. Browser support comes from the `web-features` 3.51.0 data (npm), read
2026-12-24. Direct page fetches were blocked by this session's network, so claims about other systems rest on search
summaries and published packages and are marked where thin.

## Verdict

As a language for **phone apps, business desktop apps and tidy product sites**, Orion is unusually complete and well proven.
As the *only* language for *any* app and *any* website it is not there yet. Its gaps are not mostly missing widgets; they are
four closed doors:

1. **Sites cannot be art-directed.** No picture-led hero, no words over a picture, no full-bleed band, hero type stops at 57px, no
   motion linked to scrolling, and the site bundle accepts no pack, so none of this can be added as an option.
2. **It speaks only English.** Words that Orion's own scripts write cannot be replaced.
3. **AI apps get a chat bubble and a composer,** nothing for how such an app actually behaves.
4. **Dense tools stop at two panes and a side inspector,** and charts stop at small, evenly spaced, complete data.

| Area | Score | Why |
|---|---|---|
| Phone apps | **9** | Shell, pages, Back, sheets, swipe, reorder, safe areas, states, install notes: all there and coherent. Missing: live progress for background work, long lists drawn cheaply, and any language but English. |
| Desktop apps | **8** | Title bar, menu bar, one command list, document tabs, tree, inspector, status bar, F6 regions, window states. Better than most web systems. Missing: side-by-side documents, a bottom pane, a second window, a shared undo history. |
| Dense professional tools | **6** | The data grid is excellent to read, sort and select. It cannot paste, fill, edit a range, undo a sequence or show rows inside rows; nested panes are forbidden; no canvas behaviour. |
| Marketing sites | **7.5** | A sound kit: header, bento, pricing, comparison, FAQ, docs, 141 KB. But every page has the same voice: start-aligned, capped, inset rounded blocks, still. |
| Editorial and expressive sites | **4** | Good reading type and a nice journal index, all quiet. 0 `<img>` and 0 `<video>` in 20 templates; no full-bleed, no overlap, no large type, no scroll story. |
| AI apps | **4** | Thread, composer, prose, code. No streaming behaviour, Stop, steps, tool runs, sources, approval, retry, versions. |
| Data visualization | **6** | Six honest basic forms with a table, keyboard, proven colors. Missing values become 0, uneven dates are drawn evenly, 5,000 points take 2.3 s, no scatter, histogram, heat grid, reference line or range brush. |
| Customization range | **7** | Accent, surfaces, corners, faces, scale, density, energy, per-region themes: safe and well checked. Four very different dial sets (`dials.png`) still produce the same page in a different coat, because no dial touches layout, type size, picture treatment or section shape. |

## Five additions that would most widen what can be made

1. **Cover and Bleed:** pictures, video and big type for sites, with contrast measured on the real picture.
2. **Story:** motion tied to scrolling as one named, bounded ninth pattern, plus page-to-page Switch.
3. **Assistant pack:** live answers, steps, sources, approval, stop and retry.
4. **Workspace:** panes that split either way, a bottom pane, saved arrangements.
5. **Words and Region:** every word Orion writes can be replaced; one source of locale.

---

# Part 1: Faults found on the way (fix these first)

**F1. Major. The checker does not see pictures, so it passes unreadable text.** `probe/pic.html` puts near-black words on a
near-black photo; the shipped checker prints "no problems found" in both themes (`pic-1280-0.png`). In `probe/story.html`
white 240px words on a dark photo *fail* at 1.00:1, while the black kicker above them, unreadable on the dark hills, is not
mentioned (`story-sheet.png`).
Cause: `skill/orion/scripts/check.mjs:253` climbs the *ancestors'* `background-color`; an `<img>` or `<video>` behind the words is a
sibling and is ignored, and any `background-image` is marked unknown and skipped.
This breaks `docs/philosophy.md` section 5 ("against what is actually painted behind it") exactly where sites need it.
Fix: where a picture or video lies under a text box, hide the text, sample the rendered pixels in that box and test
against the worst 5%. Add both probes as known-bad and known-good pages.

**F2. Major. Orion's own words cannot be translated.** Measured on an Arabic page (`probe/ar.html`, `ar-sheet.png`): "Sort
Ascending", "Pin Column", "Hide Column", "Total", "3 Rows", "Skip to Content", "Today", "Clear", the grid's whole keyboard help, "Select …", "Resize …",
"pixels". At least 47 distinct labels in 24 scripts by a narrow pattern search (a floor); only a handful have an attribute
to replace them (`data-label-previous`, `-next`, `-restore`, `-expand`, `-on/-off`). Right-to-left layout itself is good. Some phrases are
glued together ("Group by " + name), which no word-for-word swap can fix. Title Case is also an English rule. See proposal 5.

**F3. Major. Two sources of locale on one page.** The table, amount, chart, month, number and time fields follow `<html lang>`; the
date picker (`date-picker.js:40`), sorting (`table.js:349`, `1213`), selection counts (`core/select.js:54`), slider and filter sorting
pass `undefined` and follow the *browser*. On the Arabic page the date reads "Dec 24, 2026" and the calendar is English, week
starting Sunday. Fix: one `S4.util.locale(el)` (nearest `lang`), used by every formatter; `check:api` or a lint fails `undefined`.

**F4. Major. Charts state things that are not true.** Measured (`ch.png`): `null` is drawn as a mark at zero and listed as **0** in the table
(the open from-app issue #45, still present in the charts pack); the labels 1 Jan, 2 Jan and 30 Nov are equally spaced on a line, so
the slope is wrong; `chart.js:37` keeps the first six series and drops the rest without a word. 5,000 points: 2.3 s to draw and 15,049
elements. The accessible table repeats the wrong 0. See proposal 6.

**F5. Major. The Dashboard template splits money mid-number at common laptop widths.** At 1440: "+$11,5 / 20", "−$20,55 / 0", "− /
$9,030"; at 1520 two of three (`templates_dashboard_html-1440.png`; `dash.cjs` measured twelve widths, only 1440 and 1520 fail).
Cause: `overflow-wrap: anywhere` (`base.css:312`) lets a narrow grid column shrink below its number. It breaks decision 0073 and is unseen because
the page checker looks at 390 and 1280 only. Fix: figures (`.s4-num`, amounts, stats, `dd` numbers) never break
inside a number, their rows wrap instead; add 1024, 1440 and 1920 to the overflow and broken-word pass (no motion checks there, so it is cheap).

**F6. Medium. Long plain lists cost far more than they need.** 1,500 `.s4-list-item` rows, 390 wide, 4x slower CPU, four runs each:

| | Layout at load | Style at load | Layout again on resize |
|---|---|---|---|
| Today | 345 to 506 ms | 1238 to 1495 ms | 116 to 134 ms |
| With `content-visibility: auto` on rows | 47 to 123 ms | 357 to 668 ms | 9 to 20 ms |

It is Baseline (newly available since 2025-09-15: Chrome 108, Firefox 130, Safari 26); older browsers just ignore it. It is already an open owner
question in `NEXT.md`; these numbers say yes. Make it an opt-in (`data-long`) on lists, threads, boards and long site pages first: it clips paint at the
row, so prove swipe rows, focus rings, sticky group headers and reorder with it on.

**F7. Minor. The checker forbids drop caps.** A normal `::first-letter` initial fails as `"Twice" breaks across lines`
(`probe/story.html`, both sizes). Skip the first letter's box when `::first-letter` floats.

**F8. Minor. A short wordmark is a 38px target.** `.s4-site-logo` holding just "Salt" fails Orion's own 44px rule on a phone. Give it a minimum inline size.

---

# Part 2: What is there, against current practice

## Covered as well as anyone (leave it)
Placement ladder and undo-first behaviour; focus return; glass with a proven contrast floor; reduced motion, forced colors, print, right-to-left; one selection model for
lists, trees and grids; commands feeding menus, shortcuts and palette; chart colors proven for color-blind readers with a table behind each chart; copy pack; upgrade
script; a checker that ships with the system. Few systems have the last three at all. Per-region theming and brand files are strong.

## Missing for real, against what an app should make itself

| Need | Orion today | Belongs in Orion? |
|---|---|---|
| Words over pictures, picture and video heroes | none; "no gradients", pictures are drawn components | **Yes**: contrast is Orion's promise |
| Full-bleed, overlap, captions in the margin, wraps round pictures | explicitly banned for bands (0057) | **Yes**, a small layout set |
| Scroll-linked storytelling | none | **Yes**, or everyone hand-rolls motion outside the rules |
| Live AI answers, tool runs, sources, approval | none | **Yes** |
| Split documents, bottom pane, saved arrangement | "Don't nest splits" | **Yes** |
| Tear-off windows | none | Recipe only |
| Paste, fill, undo in a grid | none | **Yes**, opt-in layer |
| Infinite canvas, node editor, timeline editor | overlay recipe only | **No**: the app's own. Orion should ship the recipe for selection, zoom and snapping feedback |
| Rich text engine | toolbar icons and template | **No**: the app's own engine, drawn in Orion |
| Maps, 3D, shader effects | overlay recipe | **No** |
| Specialised charts (candles, networks, maps) | none | **No**; give the color and axis tokens |
| Illustration style | drawn by hand on fixed roles | A recipe, not a library |
| Pivot tables, formulas | none | **No** |
| Other calendar systems | month and picker assume the Gregorian calendar | Later, when someone needs one |

Probe behind the workspace row (`probe/ws.html`, `ws-1280.png`): list, two editors and an inspector at 1280 wide. The second editor keeps a fixed 400 and squeezes the
first to **88px**; at 1728 the first is still 176, because the joined context pane takes the space.

Probe behind the AI row (`probe/ai.html`, `ai.png`): 1,500 words streamed over 7 s. Drawing is smooth (frames 16.7 ms at the 95th
percentile), so speed is not the problem. But the page never follows the answer (it ended at scroll 0 of 4,024px), the thread has no live region, there is no Stop state,
and no stop icon exists among Orion's names.

## Comparison (this section only; not wording for proposals)
- **AI:** Vercel's AI Elements (about 48 installable parts by most listings) and IBM's `@carbon/ai-chat` 1.26 (its type files hold streaming state, stop streaming, reasoning steps, citations, feedback and hand-off to a person) show what
  is now ordinary. Current guidance agrees on: one visible Stop where Send was, approval for what sends, pays, deletes or publishes, a stated end of the answer, and
  announcements that are batched rather than word by word. IBM also marks AI content and opens an explanation from the mark; Apple's guidance asks apps to say where AI is used and that it can be wrong.
- **Dense tools:** Dockview (dependency-free) ships tabs, groups, drag to split, floating groups, separate windows and saved layouts. AG Grid ships range paste and a fill handle. I found nothing
  confirming Dockview's keyboard story, which is where Orion could be better than the field.
- **Internationalization:** React Aria: 30+ languages, 13 calendar systems, 5 numbering systems.
- **Sites:** the 2025 Awwwards Site of the Year (Lando Norris, OFF+BRAND) is picture-led, reactive and motion-led; 2026 trend round-ups agree on oversized type, full scroll stories and
  asymmetry. Orion should not chase cursor effects or 3D, but a language that cannot do *picture, scale and pace* is absent from that whole field.
- **Platforms:** Apple's guidance allows split panes both ways and combined; Orion allows one way, once.

---

# Part 3: Proposals, by value against cost

Each is opt-in: markup that does not ask for it is unchanged. Sizes are my estimates.

### 1. Cover and Bleed (site pack, about 5 KB) · value very high, cost medium
**Who:** any restaurant, hotel, shop, photographer, magazine, festival, school.
**What:**
- `.s4-cover`: a picture or muted video filling its box, with words placed `data-place="bottom-start"` and so on. **The words are always proven.** A build
  script reads the picture under them and writes the light or dark theme for the words and, if needed, an *even veil* (one flat tone at one strength, never a gradient), at the
  lightest strength that passes. Where the picture is too busy the words sit on a glass plate. Video: a visible Pause, a still under reduced motion.
- `data-bleed="full"` on a section or figure: edge to edge, square only where it meets the window's edge (concentric with a square window).
- `.s4-spread`: twelve columns with named places (`lead`, `aside`, `over`), so a quote may overlap a picture and captions sit in the margin; one column on a phone, reading order kept.
- `data-type-size="poster"` on one heading a page: up to about 16% of the window's width, tracking tightened with size. Today the hero stops at 57px.
- Prose: initials, a picture the text wraps around, side notes that become notes in place on a phone.
**Change of decision:** 0057 items 4 (never full-bleed) and 8 (pictures without files) are right as *defaults* for product homes and wrong as laws for every site.
0066's "the site bundle takes no pack" must also change: it has 578 bytes left (44,478 of 45,056), so today *nothing* optional can ever reach a site cheaply.
**Prove it:** F1's pixel check; one new template with real pictures (a place or a magazine story), since no template uses one.

### 2. Words and Region (core, about 1 KB; language files loaded only when used) · value very high, cost medium
**Who:** everyone outside English; also anyone who wants "Bin" for "Delete".
**What:** `S4.words({ 'table.sort-up': 'Aufsteigend Sortieren', 'table.rows': { one: '{n} Zeile', other: '{n} Zeilen' } })`; phrases with places and plural forms, never glued; English stays inside as
the fallback. Six maintained files to start. `S4.util.locale(el)` everywhere (F3). Title Case applies by language: English yes, others follow their own habit. The
checker loads every template with marker words and fails any English left over.

### 3. Assistant pack (about 7 KB) · value very high, cost medium
**Who:** every AI product, and any app with a long-running helper.
**What, in existing patterns:**
- `data-kind="answer"`: full reading width, no bubble (the docs already advise it; nothing implements it).
- `S4.thread.stream(el)`: new words arrive with State; the page follows only if the person is at the end, else the existing Jump Pill says "New Answer Below"; code and tables keep their height; the live region speaks by
  sentence and says "Answer finished".
- Send becomes **Stop** in the same place (icon cross-fade); Escape in the composer stops too. Half answers stay, marked "Stopped", with Continue and Try Again.
- `.s4-steps-run`: one line saying what is happening now, opening in place to the steps (waiting, running, done, failed, each in words), with input and result.
- **Sources:** numbered marks in the text; the source comes out of its number, and a list under the answer holds the same. Never hover only.
- **Approval:** the action, its exact values, editable in place, and two named answers ("Send Email", "Don't Send"). It sits in the thread, not in a dialog, and nothing runs until it is answered.
- Versions of an answer, feedback, copy (exists), a quiet "Made with AI" mark that opens how.
- Icons: stop, thumbs-up, thumbs-down, expand.
Update `chat.html`'s claim that it covers AI assistants, or add `assistant.html`.

### 4. Workspace (desktop pack layer, about 5 KB) · value high, cost high
**Who:** editors, trading, support, monitoring, translation, any tool open all day.
**What:** `.s4-workspace` holds panes in rows and columns; each has a smallest useful size; when they no longer fit, the least important becomes a tab in its neighbour (never an 88px pane). Every move is a command
first ("Split Right", "Move to Next Pane", "Close Pane") and a drag second; F6 already walks regions. A bottom pane for logs or a console. Arrangements saved by name. On a phone, one pane and tabs. Second windows as a recipe: `window.open`
plus `BroadcastChannel`, and Document Picture-in-Picture as an extra (Chrome 130 and Firefox 151; not Safari).
Amends 0062 and the layout rule "Don't nest splits". The bare rule is right for `.s4-split`; the workspace replaces nesting.

### 5. Story (same site pack, about 2 KB, no script) · value high, cost low to medium
**Who:** launches, annual reports, journalism, product explainers.
**What:** a ninth pattern, **Follow**: something moves *because the person scrolls*, exactly as far, and back again. Three uses only: **Arrive** (fade and rise 24px in a section's first
quarter), **Hold** (a picture stays while steps pass and swaps with a cross-fade), **Drift** (a picture scales by up to 6% inside its own frame). Bounds: transform and opacity only; never takes over the scroll; everything visible with it
off; off under reduced motion; never on app screens. `animation-timeline: view()` is Baseline newly since 2026-10-27 (Chrome 115, Firefox 159, Safari 26); older browsers show the still page. Amends 0046.
**With it, page-to-page Switch:** `@view-transition { navigation: auto }` in the site stylesheet, one line under reduced-motion care. It ran in a two-page test on the site bundle here. Baseline newly since 2026-12-08 (Chrome 126, Safari 18.2, Firefox 162). Keep the header still by naming it.

### 6. Charts that can be trusted (charts pack, about 4 KB, paid for by the merge below) · value high, cost medium
Gaps for missing values (and "No Data" in the table); `data-axis="time"` with true distances and dates in the person's language; a warning instead of silent dropping past six series; thinning to about two points a pixel before
drawing, and one hit layer instead of one element a point. Then four small forms: `scatter`, `histogram`, `heat` (a grid of cells), and a reference line or band with a label. A range brush that
drives a table's filter comes last. Refuse candles, networks and maps.

### 7. Grid that can be worked in (data pack layer, about 4 KB) · value high for few, cost medium
Opt-in `data-edit-range` on the same table: paste a block from a spreadsheet with a preview of what will not fit, fill down with a key (and a handle), `S4.undo` as one shared history (mod+Z) that snackbars, grids, boards and reorder all write to, and rows inside rows
(`data-tree`) reusing the tree's keyboard. **`S4.undo` is worth building alone:** Orion promises undo everywhere and has only one-shot snackbars.

### 8. Three layout dials for sites · value medium, cost low
`data-sections="inset | open | full"`, `data-pictures="drawn | photo"`, `data-hero="split | poster | cover"`: values with checked results. It is the cheapest answer to every Orion site looking like a sibling. Offer them as sets, not free choices.

### 9. Smaller ones
A single "which progress" page; a print-ready report template; a status screen for background work on a phone; type steps for faces other than Inter in Arabic, Hebrew, Japanese and Chinese (line height and no tight tracking).

---

# Part 4: Platform features

Orion's floor is "current" browsers (`framework.md:186`). *Newly* means in current versions of all; phones that are not updated lag, so replacing a script should wait and enhancing need not.

| Feature | Support | Advice |
|---|---|---|
| `content-visibility` | newly, 2025-09-15 | **Now**, opt-in (F6) |
| Page-to-page view transitions | newly, 2026-12-08 | **Now** on sites; harmless where missing |
| Scroll-driven animation | newly, 2026-10-27 | **Now**, enhancement only (proposal 5) |
| `field-sizing: content` | newly, 2026-06-16 (Firefox 152, Safari 26.2) | Add behind `@supports`; it removes a height read on each keystroke (`text-field.js:99`). Drop the script in a later major |
| `text-box` trim | newly, 2026-08-18 | Good for poster type and optical centring in buttons and chips; enhancement |
| Style queries for custom properties | newly, 2026-05-19 | Could simplify dials on regions; try on one dial, measure bytes |
| `light-dark()` | widely available on 2026-11-13 by the usual 30-month count | Already used; finish the job where mode blocks still repeat |
| `@scope` | newly, 2026-03-24 | Already used |
| Popover | newly, 2025-01-27 | Already used. `popover="hint"` (2026-12-14) suits tooltips: later |
| Anchor positioning | newly, 2026-12-08 (Chrome 157, Firefox 162, Safari 27) | **Not yet.** The placing and following code is only 1.5 KB gzip and also handles whole device pixels and closing when the anchor leaves. First use it for *following* only, behind `@supports`; replace in 2027 or 2028 |
| `commandfor`, `closedby` | newly, 2025-12-12 and 2026-12-14 | Accept as another way to open what `data-menu` and `data-dialog` open; no removal yet |
| Same-page view transitions | newly, 2025-10-14 | **Do not** swap the motion engine: Orion's motions can be interrupted mid-way, and these freeze the page as pictures |
| Customizable `<select>` | Chrome 135, Safari 27; not Firefox | Wait |
| `interpolate-size`, `calc-size()` | Chrome only | Wait; Reveal stays scripted |
| Scroll markers and buttons, scroll-state queries, scroll-triggered animation | Chrome only | Wait |
| `corner-shape` | Chrome 139, Safari 27.3; not Firefox | Skip: changes every corner's meaning |
| Speculation rules | Chrome 109, Safari 27.3 | One optional line in site templates; harmless elsewhere |
| CSS custom highlights | newly, 2026-03-24 | Use for find-in-page and matched text in tables |

**Bottom line on speed:** almost no script can honestly be *removed* today. The gains are not drawing what is off screen, and using plain CSS for the new site motion.

---

# Part 5: What to cut or merge

1. **Two chart drawers.** `chart.js` (7.9 KB gzip as written) and `charts.js` (9.9 KB) draw the same types with the same markup, told apart by `data-chart`. Make the newer one the only drawer, in the charts pack, with a spark in data. That pays for
   proposal 6. The opt-in bridge was right for one release, not as a permanent state.
2. **Ways to say "this far".** Progress bar, ring progress, `.s4-ring`, `.s4-meter`, the meter *chart*, milestones, stepper. Merge the meter chart into `.s4-ring` (give it the target mark); keep the bar for rows.
3. **Things called inputs that are not.** Fast index, jump pill, media overlay and picture sit in a 26 KB script pack. Fast index, jump pill, media overlay, timeline and color from a picture appear in **no template and no test build** by class name. Move jump pill to the
   assistant pack, media overlay to the site picture pack; publish fast index as a recipe.
4. **Three full icon sets** (33, 17 and 17 KB gzip) while 135 names lack stop, thumbs, expand and zoom. Keep one alternative and spend the effort on about 40 names people need.
5. **Laws that are really defaults.** "No full-bleed", "pictures are components", "no nested panes", "one pattern list, nothing tied to scroll". Mark each as *default for this kind of page*, with the door named. The absolute ones worth keeping: contrast, one accent job, no cursor stealing, no shadows, glass only where it floats.
6. **Template sameness.** Most of the 15 app templates share one shell. Fold sign-in, onboarding and checkout toward one stepped flow; spend the saved upkeep on three that open new ground: assistant, workspace, picture-led story.
7. **Do not add** the cursor effects, 3D, bouncing text or a general canvas engine. They would cost the calm that makes Orion recognisable.

# Order I would build in
F1, F3, F4 (null), F5 → content-visibility and page-to-page Switch (small, felt at once) → Words → site packs allowed, then Cover, Bleed and Story with one picture-led template → Assistant → chart merge and honest axes → `S4.undo`, Workspace, grid editing.

# Sources
- Feature data: npm `web-features` 3.51.0 (web-platform-dx), and [web.dev on scroll-driven animations in the monthly round-up](https://web.dev/blog/web-platform-10-2026)
- [Chrome's scrollytelling guide](https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/scrollytelling), [W3C on motion from interaction](https://w3c.github.io/wcag/understanding/animation-from-interactions.html)
- [AI Elements](https://github.com/vercel/ai-elements), npm `@carbon/ai-chat` 1.26.0, [IBM's AI label](https://carbondesignsystem.com/components/ai-label/usage/), [Apple: generative AI](https://developer.apple.com/design/human-interface-guidelines/generative-ai.md), [agent interface checklist](https://www.agenticwire.news/article/agent-ux-design-patterns), [streaming and live regions](https://www.educative.io/courses/engineering-reliable-state-logic-for-ai-features/accessible-streaming-output-live-regions)
- [Dockview](https://github.com/mathuo/dockview), [AG Grid fill handle](https://www.ag-grid.com/javascript-data-grid/cell-selection-fill-handle.md), [Apple: split views](https://developer.apple.com/design/human-interface-guidelines/split-views.md)
- [React Aria](https://react-aria.adobe.com)
- [2025 Site of the Year](https://www.awwwards.com/sites/lando-norris), [Figma: web design trends](https://www.figma.com/resource-library/web-design-trends/), [Line25: 2026 trends](https://line25.com/articles/web-design-trends-2026/)
