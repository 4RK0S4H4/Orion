# Orion skill: first-use log (salon booking app)

Building a hair salon booking flow in /home/claude/fb/booking/app/ from only /home/claude/fb/booking/skill/orion/.
Entries are added in the order I hit them.

## Log

### Getting started (SKILL.md, setup.md, templates/checkout.html)

1. **Component count disagrees.** SKILL.md front matter and the reference table say "88 components"; the skill listing
   that pointed me here says "78 components". Minor, but the first number I read was wrong somewhere.
2. **Which files to copy is said three different ways.** setup.md "Get the files" says copy "the five files"
   (`orion.css`, `orion.js`, `icons.js`, `m3color.js`, `inter-variable.woff2`). SKILL.md step 3 says a finished app links
   the lean core plus packs. The checkout template's header comment lists yet another set (`orion.core.min.*`,
   `orion.extras.min.*`, `icons-app.js`, `icons-solar.js`, `m3color.js`, `inter-app.woff2`). I went with the template's
   list (lean bundle, it is a finished app), but "the five files" in setup.md is out of date for the lean path.
3. **The template's links do not work after "copy it next to the assets".** `templates/checkout.html` links
   `../components/orion.extras.min.css` and `../components/orion.extras.min.js` (a repo layout: there is no
   `components/` folder in the skill), and `brand/checkout.css?v=941087d` (lives in `templates/brand/`, which SKILL.md
   step 1 never mentions copying). Copying the template beside the assets as step 1 says gives a page with two 404s.
   Workaround: rewrote both links to `orion.extras.min.*` in the same folder and made my own brand file.
4. **Template code and patterns.md disagree on the stepper recipe.** patterns.md "One step at a time" says give each
   step's Next `data-s4-moves` so the checker presses it, roll prices with `S4.transition.roll`, and swap a "Pay $27.00"
   button's words with `S4.transition.swap`. checkout.html (which patterns.md calls the full recipe) has no
   `data-s4-moves`, rolls the total with `S4.reward.count`, and sets `co-place.textContent` directly. I followed
   patterns.md (newer-sounding, and the checker apparently fails "nothing just changes").
5. **Chip check contradiction.** app-rules.md says "a selected chip is aria-pressed="true" and never gets a check icon"
   and components.md Chip says "no check slides in", but the worked example at the end of app-rules.md writes
   `<span class="s4-chip-check"></span>` inside each filter chip. Is `s4-chip-check` a real class? I left it out.
6. **No inline date chooser.** A booking flow wants a calendar always on screen. Orion has the Date Picker (only as a glass
   popup from an `<input type="date">`) and `.s4-month` ("for seeing a plan... Don't use it to pick a date for a field"),
   which has marks but no way to disable days (closed days, fully booked, past). `calendar.html` hand-rolls its own month
   grid (`.mr-grid`, `.mr-day`). Unclear whether picking a booking day with `.s4-month` + `s4-select` is allowed. I built
   the app's own grid (`.sb-day`) following calendar.html's recipe (table of buttons, aria-pressed, neutral pick, arrow keys).
7. **Supporting split on a phone: two answers.** setup.md "The shell" says both `.s4-split` layouts show "one pane at a
   time on phones". components.md Layout's table says the supporting pane "stacks under the main pane" under 840. The
   template and the table agree (stacks), so setup.md's line is the odd one out. For a checkout this matters: on a phone
   the order summary is under the step, so on the Pay step the total is below the card form. I put the price in the Pay
   button's words ("Pay $151.74") so it is never out of sight, as the template does.
8. **`S4.theme.restore` for a fixed brand: two shapes.** SKILL.md step 2 and dials.md show `restore(key, { seed, … })`.
   app-rules.md Color says a fixed brand the visitor never changes is `restore(key, brand, { only: ['mode'] })` and
   "never hand-write a mode-only restore". checkout.html (a fixed brand) uses the two-argument form with `mode: 'system'`.
   I used the three-argument form; I could not tell whether the template is out of date or the rule is.
9. **The brand dials are written twice.** SKILL says set dials "before first paint, in one call". The template also writes
   `data-corners="soft" data-type-display="custom"` on `<html>` and calls `S4.theme.restore` at the end of `<body>`.
   I copied that (attributes on `<html>` for the first frame, plus the call), but nothing says the attributes are needed
   or whether they and the call can disagree. `upgrade.mjs --init` read the dials from the `<html>` attributes, so they
   do seem to matter.

### Building (components.md, patterns.md, the runtime)

10. **No "pick one across several chip sets".** Times are grouped Morning / Afternoon / Evening, each a chip set (patterns:
    headed groups). `data-select="single"` works per set only; there is nothing like a radio `name` to make three sets one
    choice. Workaround in salon.js: on `s4-change` I unpress the chips in the other sets by hand. (Is that "hand-rolling
    selection" that rule 2 forbids? I could not tell.)
11. **Custom validation is undocumented.** Expiry in the past, a Luhn typo, a 10-digit phone number and a promo code the
    "server" rejects all need a message the built-in constraints can't express. components.md Forms lists only
    `data-msg-required|type|pattern|min|max|length` and `data-msg`. I had to read form.js in `assets/orion.js` to learn that
    `setCustomValidity()` works (its text comes through `validationMessage`, after `data-msg`), and that setting
    `data-error` by hand on the field is also fine. One line in Forms would have saved the detour.
12. **`S4.states.load` and drawing the content.** The docs say "loading while the promise runs, then ready". They don't
    say that `.then()` on the returned promise runs *after* the ready part has already faded in, so content drawn there
    flashes an empty part first. Reading the source showed it; I now draw inside the promise passed to `load`. A sentence
    and an example (`load(el, fetch().then(draw))`) would help.
13. **How to *show* a banner.** Banner documents `data-dismiss` (fades out) but not how one appears. Setting `hidden = false`
    pops it in, which may break "nothing just changes" (0093). I used `S4.transition.reveal(el, { open: true })` after
    unhiding, a guess from motion.md's "content opening in place". Same for the hold box and the declined-card banner.
14. **What a picked calendar day looks like.** calendar.html paints the picked day `surface-container-highest` (a faint
    step), decision 0124 says rows you pick wear the strong neutral and chips the inverted neutral, and the month
    component is not for picking. A booking day sits beside chip-style time slots, so I used the inverted neutral (same as
    the picked chip) so day and time read as one language and the pick is unmistakable. A rule for "a picked cell in a
    grid" (calendar, seat plan) would remove the guess: the seat plan in checkout.html uses the *accent* for a picked seat,
    which seems to contradict 0124 too.
15. **Checkbox as a list row's leading part.** components.md List says the leading slot may hold a checkbox, but there is
    no markup for it, and `.s4-checkbox` is always shown as a `<label>` (a label inside the row's label is invalid HTML).
    I used `<label class="s4-list-item">` with `<span class="s4-checkbox">` inside the leading slot; the CSS targets the
    class, not the element, so it should work, but no template shows it.
16. **Errors that are neither a field, a page nor a background job.** writing.md covers field errors, page/pane errors,
    background failures and offline. "The slot you picked was taken a second ago" (a conflict on Continue) fits none. I
    followed checkout.html's declined-card pattern: an error banner in the step with `role="alert"` that says what is kept
    ("your services and stylist are kept"), plus the slot redrawn as taken.
17. **Dangling reference.** components.md Pane ends "(decision 0107; `components/app/README.md`)": not in the skill.
18. **`data-s4-moves`**: patterns.md says to put it on each step's Next "so the page checker presses it". It is not in
    components.md, checker.md or the template. I put it on every Continue and on Pay; I could not verify what it does.

### Checks (scripts/)

19. **packs.mjs false positive.** My calendar grid copied calendar.html's `data-today` attribute on the app's own day
    buttons. `packs.mjs` then said the page needs the `data` pack ("data: data-today") and exits 1 (`MISSING packs: data`),
    because `data-today` is also a `.s4-month` attribute in packs.json. calendar.html gets away with it only because it
    links the data pack for other reasons. Workaround: renamed mine to `data-is-today`. Worse, the scan also reads *comments*
    in the app's script: my workaround comment that named `data-today` brought the error straight back (it also made the
    page checker's lean-bundle check fail). packs.json could match `data-today` only on `.s4-month`, and skip comments.
20. **The page checker cannot run here, and says so badly.** `check.mjs` found a Playwright module but no Chromium and died
    with an uncaught Playwright stack trace suggesting `npx playwright install` (a download, which browser.mjs's comment
    says the checker never does). Exit code 1, no report. Half of what it checks is static (the CSS lint, invented tokens,
    fonts, the lean-bundle packs, direct clipboard calls) and runs before any page is loaded, but the browser is launched
    first, so none of it is reported. A `--static` mode (or running the static half and then saying "no browser: N checks
    skipped") would have given me most of the value. Workaround: a throwaway harness in /tmp that imports
    `lessons.mjs`/`packs.mjs` and copies the static functions out of check.mjs (lines 73 to 181), proven on a known-bad
    page first (it caught a hex color, `transition: all .3s ease`, a shadow, a bare `p` selector and an invented token).
    My page: 0 static errors.
21. **Checks I could not run** (they need a browser): contrast as rendered (light and dark, glass), sideways scroll at 390,
    unknown icons as rendered, `s4-` classes nothing defines as rendered (I grep-checked them instead: all defined),
    words split mid-motion, dialogs/questions placement, the 3:1 picked-chip rule, picked-row rules, "nothing just
    changes" (swap.mjs), mid-motion frames of the step switch (`data-s4-moves`), Title Case warnings, the
    one-filled-action warning, native-parts checks, and both screenshots. I also could not look at the screens by eye
    (SKILL step 5) at 390 and 1280.
22. **Recording workarounds.** SKILL.md says a workaround gets a comment naming the issue, and upgrading.md shows
    `orion.json` `overrides` entries with an `issue` URL and `/* Orion issue #123: … */` comments. With only the skill
    (no repo) there is no issue number to write. I wrote "Orion issue (not filed yet; LOG.md item N)" in the comments and
    the same in `overrides`; `upgrade.mjs` would not recognise these as "Orion issue #N" comments.

### What worked well

- **checkout.html** is a superb starting point: a real stepped flow with the step script, a declined card, a hold timer,
  an e-ticket and a calendar file. Almost every behaviour I needed had a model there.
- **form.js** gets the timing right with no code: errors on leaving a field, none while typing, a quiet check when fixed,
  `s4-submit` only when valid. Custom messages slotted in with `setCustomValidity` once I knew.
- **brand.mjs**, **packs.mjs** and **upgrade.mjs --init** each ran first time with clear output and no dependencies;
  `orion.json` came out right (lean bundle, the extras pack, the brand seed and both dials).
- **writing.md** answered every wording question (Title Case small words, error sentences, snackbar tense, "Continue to
  Payment").
- Searching components.md by class name (as SKILL.md says) worked; the State/empty/error parts were copy-paste.

### Time sinks

- Working out the three file lists and the template's broken `../components/` links (items 2, 3).
- The page checker: discovering it needs Chromium, then building and proving the static harness (item 20).
- Reading `assets/orion.js` to learn custom validity, `S4.states.load` ordering, banner dismiss and `reveal` (11 to 13).
- app-rules.md is 30 KB in one file; the first `cat` was cut off and I had to read it in pieces.
