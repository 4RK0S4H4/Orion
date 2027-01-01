# Changelog

All notable changes to Orion are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/):

- **Major**: a token, class or other public name is renamed or removed in a way `upgrade.mjs` cannot migrate, a component's markup changes so apps must be edited by hand, or a rule in the skill changes what existing apps should look like.
- **Minor**: new tokens, components, variants or skill guidance that existing apps can ignore; also a removal or move of a public name that `upgrade.mjs` migrates automatically, proven by `test:upgrade` (decision 0136).
- **Patch**: fixes that bring output back in line with the documented rules (contrast, bugs, docs).

## [Unreleased]

**3.0 in short.** Words can be read as soon as you tap, also in large apps. Plain Orion looks finished: white cards on a soft page, and your accent at full strength where you are.
Charts and figures say only what the data says. New: a table to work in all day, a workspace of panes, an assistant, websites with a character, six languages, modules with types for frameworks.
What closes leaves in one piece. The skill is rewritten around how a session works, and its checker sees more. Apps on 2.x upgrade with one script and a short list of things to look at.

### From the last review (round 162)

- **Fixed: a big table scrolled slowly after a click in it.** The row with the focus kept every row between it and the view drawn, up to 200. It stays drawn alone now, wherever the table is scrolled to, and the keyboard goes on from it; 200 rows away the focus used to fall to the page.
- **Fixed: ticking a choice in a filter's panel lost the focus,** so the next key did nothing and Escape left the panel open. The list is written in place now, and a saved view's chip pressed on or off keeps the focus too. In the 5,000-row template on a phone-slow processor a tick shows after about 220 ms (it was about 300).
- **Fixed: a resizable table made once Orion was ready took its widths from the empty header,** which could fold a column away with room to spare. Widths come from the rows, whenever they come, markup or data; a width the person dragged stays.
- **Fixed: beside a detail, rows that were only picked looked like the open row.** The open one is inverted, picked ones are quieter, in tables and lists. Where several can be picked, mark the open row with `aria-current="true"`.
- **A table fills its workspace pane:** `data-fill-view` on the pane and on the table's wrap, as in a view. It used to stop at 10 rows with half the pane empty.
- **Fixed: in dense rows what you type into stood 8 to the side of its header.** They line up now.
- **A right-click on a row opens its row menu** where the pointer is, with or without the button column. Over a link, a field or selected text the browser's own menu stays, and a finger keeps the button. New: `S4.menu.at(menu, x, y, el)`.
- **Fixed: rows set again (`setRows`, a sort, a filter) dropped the focus to the page** when it was on a row. It stays on that row, or goes to the one in its place.
- **Menus, panels and the command palette open sooner** with much in them: what is inside is no longer styled twice. The palette's first opening in the desktop template on a phone-slow processor is about a tenth quicker.
- **A table drawn afresh** (a filter, a sort, a search) draws the rows in view and two spare ones; the other spare ones come when it is scrolled.
- **A release can be cut.** `release.mjs` stopped at the folder of characters. It now ships them, each with its typeface and licence, so a site can load
  `characters/<name>.css` by address, and the upgrade moves such an address. `check:api` runs a release for a version that isn't there and looks for every file a stylesheet loads.
- **A second upgrade keeps what was still open.** The new `orion-upgrade.md` took the place of the last, with its open items, ticks and notes. Open items now go on in the new
  one, marked, with the notes under them; the last report stands whole at the end. Removals have a box to tick too.
- **Fixed: a workspace's bar could have two chosen tabs** when a small window put two panes' tabs in one bar. It has one, and so has each bar when there is room again.
- **Fixed: a stat row cut a number in two** ("£616,73" over "4") at 390. The row wraps first. It is a flex row now, no longer a grid, so a last stat alone in its line takes the
  line; an app that gave the row its own columns adds `display: grid` (the upgrade names the place).
- **`S4.util.esc(text)`** is public: what people typed, made safe to write into markup. The Workspace template used a private name for it, and the build refuses private names in templates.
- **The skill** says where a filter bar goes beside a detail (in the table's pane, so a phone doesn't keep it over the open record), and that a plain heading keeps the browser's space.
- **The page checker** holds the page's own time while it looks at a motion, so a live log or a clock is no longer a fault of the menu. The neutral chip of a filter's saved view is no second filled action.
- **The skill has `references/working.md`** (#60): how much to ask, a mockup first, what an app that keeps data does, and looking before showing. **`check.mjs --desktop`** goes through four sizes of a window on a desk.
- **`npm run test:use`** uses six templates for a while, at 390 and 1280, and looks after every step: the focus, the chosen tab of each bar, what sticks out of its box, motion that doesn't end,
  the console, and the number of elements and listeners from round to round.
- **Fixed, found by it: the focus fell to `<body>`** when a window made narrower hid what had it (the rail, a list whose detail is open). It goes to the same place in the bar, or to main.
- **Fixed, found by it: in the List and Detail and the Kanban template** the first place's link took the focus to `<body>`: an element had the same id as the view. The page checker fails that now.

### The skill (round 159, decision 0152)

Two more sessions built with only this skill (a bike shop's tool, an observatory's site). What they missed is here first:

- **A markup sheet,** `references/markup.md`: every component's smallest correct markup, its options, calls and events on 39 KB, where `components.md` has 400. The build writes it from the end of each component's README and holds every name in it against the code.
- **A panel with a form stays open until the form is right.** The recipe is under Floating Panels. The Dashboard, Data Table and List and Detail templates closed theirs unchecked; now an empty one says what is missing. The page checker warns about a panel that closes first.
- **With no browser** the page checker also reads the classes and icons an app's scripts write, where the source leaves no doubt, and `references/checker.md` has seven things to find out by reading and computing.
- **A drawing of your own** (`references/patterns.md`): colors a thing has of its own (paint, a product), a ramp from light to dark in both modes, and all that a picker over a drawing owes.
- **For sites:** what "not like every other website" asks for, a form with no server behind it, a date, and the big title without a cover. The restaurant's booking page wrote "Booked" with nothing behind it; it writes an email for the guest to send, and says so.
- **Rules that were unclear:** a row that opens and also acts, when a FAB is the one filled action, which template a one-screen tool starts from, options a combobox has already.
- **`S4.datePicker`** and the snackbar's `undo` and `redo` are documented, and `S4.datePicker` has types.
- **`orion.json` records a site's character,** and the upgrade proves and writes its file again. `packs.mjs` names the scene pack and the character on a website.
- **Fixed:** `data-width` on a `.s4-subpage` moved the bar and left the page at full width. A `.s4-cover-title` with no box to fill fails the page checker. With the system set to more contrast, a dark or light part of a page with a character kept its standard colors.

After an independent review (no component is new):

- **An upgrade knows which code it ships.** `main` is past 2.3.0 and its files still say so: an app that took them got none of the steps for 3.0. Now the steps written so far are done, `orion.json` says `unreleased`, each step is done once, and 3.0.0 clears it.
- **An upgrade keeps to the app.** It never follows a link, leaves a file that is not UTF-8 alone, stops in one line at an `orion.json` it can't read, warns about uncommitted work, and moves whole files into place, so a full disk leaves no half file. Run again it writes nothing.
- **Scripts that failed in silence:** `check.mjs --static` called a missing page clean. Every script of the skill says in one line what was wrong with how it was started, and works when the skill is linked, where five did nothing. `brand.mjs` refuses a variant `S4.theme` doesn't have.
- **A table beside its detail** (`references/patterns.md`): the recipe for the most ordinary tool, with the open row, the widths, the phone, and when it is a pane, a page or in place. `tr[data-split-open]` is new.
- **Fixed: Back lay on a title with no `.s4-app-bar-title-group`,** which the markup sheet wrote. The sheet has the group, a bare title is safe, and the page checker fails a control on a title.
- **Fixed: on a phone the focus fell to `<body>`** when a split opened its detail (since 1.0.0). It goes to the detail and comes back to the row.
- **Fixed: an open detail had two Backs on a phone,** the top bar's arrow and the pane's own button under it (since 1.0.0; the rule against it never won over `.s4-row`). The pane's button steps aside where the top bar shows Back for that detail, and stays where none does. From 840 its row no longer leaves an empty gap above the detail.
- **A bare `<div>` in an `.s4-dl` is a row,** like one with `.s4-dl-row`: its label stood on one line and its value on the next. The table recipe wrote it that way.
- **Fixed in tables:** `redraw()` did not draw rows again that were on screen; a focused row on a phone threw its checkbox into the lines and tinted its words, not the row.
- **`S4.theme.variantFor()`** answers `null` until the color engine has loaded; it said `vibrant`, right or wrong.
- The sheet's cover example split its title; its scripts threw on a page that links Orion at the end of the body; two references sent the reader to the long file for markup. The build fails a lost backtick and a section that a reference names and nobody wrote.

- **The skill follows the way a session works:** what is being made, what to read for it, the closest template, making it its own, build, look, check, hand over. Tools come first. `SKILL.md` is 180 lines (it was 230).
- **Seven questions before the markup** (the idea, what comes first, one memorable thing, accent and type, density, pictures, what stays quiet), and a look at the page before the checks.
- **Art direction for websites:** where pictures come from when there are none, what must never be made up, what makes a page generic and what to do instead, and how to build a tool's site, a shop, a long story and a place (`references/sites.md`).
- **A dark mode with its own accent:** a character file with two seeds and nothing else (`references/characters.md`).
- **Fixed: the skill's `characters.mjs` could not run in an app.** It needs Orion's tokens, which the skill did not ship. `test:static` now runs the skill's scripts where only the skill is.
- **What each file weighs** is one table in `references/setup.md`, written by the build. Two references gave two different numbers.
- **The Data Table template is its own thing:** monochrome, in Inter, its rows first under one line of figures; the decades moved to Insights. It was the dashboard's green, serif and headline figures over again.
- **Fixed:** the Assistant template set a warm gray and the Workspace template a cool one, which only the person may ask for. The build refuses it in a template.
- **Three new evals:** a picture-led site, an assistant in a tool, a price list worked in all day.
- New words on: a page where time passes and the page checker, single letters as shortcuts, reading the mode on screen, a face of one width, tinted surfaces that come out gray.

### Things close as one (round 161, decision 0153, issue 226)

- **Words and glass leave together.** Menus, selects, pickers, tips and messages slip 8px back in 120 ms; panels, the palette and the bar for picked rows sink 40px in 180 ms; a question lights up the button that asked. Before, the words went first and an empty piece of glass followed: in Chromium a menu was gone 340 ms after the press, now after 140 to 170.
- **The bar for picked rows and a rich tooltip have a way out**; they were gone in one frame. The bar keeps the count it had and is `inert` until it is hidden. It is never cut by the box its app scrolls in.
- A press on the page beside a panel that is leaving reaches the page. A field's button, pressed again while its list or picker closes, opens it again.
- `--s4-motion-emerge-calm` is 120 ms with no overshoot (it was 200), for the whole surface; the recipe without the script says how.
- **Fixed: on a phone one Back closed two things,** a panel or a question and the page or detail under it (since pages came). It closes the layer, as 0089 says. A menu open in a detail closes with it; it stayed open unseen.
- `npm run test:closing` holds every surface in three browsers; the page checker fails words and glass that leave apart.

### For frameworks (round 158, decision 0151)

- **Orion works under a strict Content-Security-Policy**, with no `unsafe-inline` and no `unsafe-eval`; before, a theme did nothing there and said nothing. It needs `img-src data:` for its check marks (and `blob:` where people pick pictures). What it fetches carries the nonce of the page's scripts.
- **Every control says `s4-change`, and `event.detail.value` is what it holds.** A checkbox, switch, radio, text field, select, toggle button and month say it too now. `s4-toggle { pressed }`, `s4-select { date }` and the names `pressed`, `seed`, `files`, `wrap` and `shown` keep coming until 4.0; the upgrade script moves a listener only where the app's own words prove what it hears and reads, and lists every other one.
  A listener on something that holds other controls hears more of them than before: ask who spoke first (`e.target`).
- **Orion as JavaScript modules**: `orion`, `orion/core`, a module for each pack, language and icon set. Importing one touches nothing, also on a server; `S4.start()` sets the page up, `orion/auto` does it by itself. The script files work as they did. `node <skill>/scripts/modules.mjs <folder>` makes the modules beside an app's files.
- **Types**: `orion.d.ts` has every public name, every event and its detail, also on `window`; a mistyped name of a detail fails, and the names that go with 4.0 are marked deprecated. `modules.mjs` writes them beside an app's copied files, for each module. A folder or git install finds it all through `package.json`. The package is private and published nowhere.
- **A React example**, `examples/react/`, tested in three browsers, with four small helpers to copy; htmx and Turbo are tested too. `docs/foundations/frameworks.md` (the skill's `references/frameworks.md`) has the rules and the list of every event.
- **A button whose menu or dialog is not in the page** says which one in the console when it is pressed.
- **Fixed:** a menu copied or kept by a library while it moved broke the next press on it.
- **A part that a framework takes over later** (React's `<Suspense>`, a lazy import, a streamed part) carries `data-s4-skip` until it is there; Orion sets a part up when that attribute is taken off.
- **A select with `multiple`** says all its values, as an array.
- **Fixed:** with a color put back before the first paint, picking Mono before the color engine had loaded left the old color, and the engine failed as it arrived.
- **Fixed:** one action, one `s4-change`. A number typed as 1200 or 007 and a time typed as 9am or 930 were said twice (and a rounded number once with the wrong value); so were a choice in a combobox once it was left, and a tag that was there already. A filter's range and its search ran `onChange` twice. A color says `#112` on the way to `#112233` no more, a search field's clear button says that it is empty, and an edited table cell says `edit` alone: `update` is for `S4.table(…).update()`.
- **Different for an app that looked inside:** the page's colors are in `document.adoptedStyleSheets`; the `<style>` elements `s4-dynamic-color` and `s4-scoped-color` are gone.

### Words and region (round 156, decision 0150)

- **Every word Orion writes can be another one**, for the page, for a language or for a part of the page, with `S4.words` (the new words pack, `components/words/`). English stays built in, and a page that asks for nothing shows what it showed.
- **A language is one file,** `orion.words.<lang>.min.js`, loaded only by a page that wants it (8 to 10 KB): Arabic, Bengali, French, German, Japanese and Spanish. `npm run check:language` holds each one complete: every word, every plural form, every name put in.
  No language file has been read by a native speaker yet, and each says so.
- **The dashboard template is in English, German and Arabic,** with Language in its More menu. It opens in English and looks as it did.
- **The skill builds in the language of the request,** and asks when it can't tell (`references/languages.md`).
- **One source of language:** dates, times, numbers, percent, sorting, lists and the first day of the week follow the nearest `lang`. Change it on a live page and they change with it; what is typed stays, and a number in a field is written again in the new figures.
- **A menu, panel, tip or message that stands elsewhere in the page** has the `lang` and `dir` of the part it belongs to.
- **Different in English:** counts have a thousands separator everywhere (1,204 selected); one file reads "Only 1 file can be added."; a date field, a calendar and sorted columns follow the page's `lang`, no longer the browser's language, and so does the first day of the week where the page does not set it.
- **Fixed:** `packs.mjs` and the page checker called the words pack unused on a page that links only a language file.
- **Fixed:** the Maximize button, a submenu's name and an icon button's name followed the first words they were given for good.
- **The .min files** write methods, arrow functions and line breaks shorter, which made room for all of this. The renamer refuses a parameter called `of`, which it used to leave without its name.
  Selectors in strings lose quotes and spaces they don't need, Orion's private marks on elements (`el._s4key`) get short names (one that a page, a checker or a test reads
  stays), and one function, `S4.util.el(tag, class)`, makes the new elements of every component.
- **Digits of every script:** a one-time code, a phone number, a number with a pattern, a slider's exact value, a color code and a filter's range take Arabic, Persian, Hindi, Bengali and
  full-width digits as 0 to 9, as number and time fields did. The filter's range also reads a number the way the page's language writes it.
- **The upload zone's line is one sentence** with a place for its button (`Drop a file here or {button}`), so a language may put the button first or in the middle.
- **A language file without the words pack, or before it, is reported** by the page checker, `packs.mjs` and the build; a page that calls `S4.words` needs the pack.
- **Fixed:** an answer of the assistant that was not on the screen when the language changed kept its old button words; an answer that ended in a number and a full stop ("There are 12.") lost them; the upgrade script knows language files.

### Words and region: after an independent review (round 158, decision 0150)

- **Fixed: a time field could show one time and send another.** A time the app set, a form's reset or a return to the page was forgotten at the next change of `lang` or `dir`.
- **Fixed:** a form with a field named `lang` or `dir` took the field for its language or direction.
- **Fixed: a table written in the page sorts amounts in Arabic, Persian and Burmese as numbers,** and amounts with a currency code or letters in every language ("SAR 1,234.50", "US$ 5", "1.234,50 kr" with the hard space `Intl` writes).
- **Fixed: the exact field of a slider** reads "1.500" and "1.234,5" as German writes them, and shows the plain number in the page's language while it is typed over.
- **Fixed:** words written once on a part that was out of the page, the names of an upload's list and of a slider's exact field, now follow the language. `S4.words(element, …)` no longer keeps the element in memory.
- **Faster:** a `lang` or `dir` that changes on one part writes only that part again; a table is sorted again only when its language changed.
- **One calendar on a page:** dates in tables and charts are Gregorian in Persian and Thai too, as in the date field. `lang="fa-u-ca-persian"` or `{ calendar }` asks for another.
- **`zh-Hant-TW` finds the words of `zh-Hant`** before those of `zh`; digits of every script are read, Myanmar's included; code with no name is "Code", not "Code code", to a screen reader.
- **Document tabs from right to left** say Close to the Left for the tabs that come after.
- **The page checker** leaves names in French, Spanish, Portuguese and Italian labels alone (Ana García, Microsoft Teams), only warns about one Arabic word without `dir`, and with no browser passes a page whose script sets `dir`.
- **German, Spanish, French, Bengali, Arabic and Japanese:** corrections in the words for clearing, files, passwords, the selection keys and stars. An app that replaced Orion's `Code code` now says `Code`.
- **The .min files** are safer: see decision 0150.
- **Dividers and drags** (panes, the rail, the inspector, columns, rows, tabs) share one set of listeners. A divider that is drawn again while it is held lets go.

### Words and region: amounts (round 156, decision 0150)

- **An amount in Arabic, Hebrew, Persian and Urdu is one piece,** its currency whole and to the left of the digits: "US$ −8,600", where the browser drew "$−8,600 US". `S4.util.intl` does it for every table, chart, stat and app; `S4.util.piece` does
  it for a unit put to a number by hand, a slider's prefix and suffix included. A unit beside a field (US$, °C) is whole too.
- **`.s4-amount` puts the currency where the language has it:** "84.320 $" in German. In Arabic it starts at the right, with the change mark after it. `data-currency` and `data-value` let Orion write the sign and the figures, again when the
  language changes. English is as it was.
- **Fixed:** digits that roll changed places on the way in a page that runs from right to left; document tabs measured the page once more than they needed when they were put in it.

### Words and region: typefaces, right to left, long words (round 156, decision 0150)

- **Right to left, faults found by reading every stylesheet.** Uneven sides now change sides in Arabic: chips with an icon, list rows, the search
  field, banners, snackbars, the date picker's month, the color swatch, assistant tables, the docs sidebar and five templates had them fixed. `data-mirror="off"`
  works on an icon that mirrors by itself. The figures of the numbered list and the checks of the checklist are no longer drawn backwards. A site's
  "read more" arrow moves the way it points.
- **Left to right in every language:** code, keys, one-time codes (the boxes ran backwards), phone numbers, addresses, color values and the color
  spectrum. A figure's minus sign stays first.
- **Arabic, Bengali, Hindi, Thai, Japanese, Korean and Chinese** (words pack): no letter spacing, lines tall enough for every mark, no made-up slant, and
  Japanese in Japanese forms on any computer.
- **Long words:** a field's label wraps instead of ending in an ellipsis; long German, Dutch and Nordic words take a hyphen where words may break (words pack).
- **The page checker** goes by the page's `lang` for Title Case, and fails a `lang` and a `dir` that disagree.
- **`npm run check:logical`** fails a side named left or right; **`npm run test:language`** reads 48 pages in five languages in three browsers.
- **The .min.css files are smaller** (core 0.1 KB, a site 0.2 KB, each pack 0.2 KB): the same rules, written shorter.

### An assistant in a tool (round 155, decision 0149)

- **`.s4-assistant`, a new component and pack**: a chat whose answers are written while people read. The page follows while they are at the end, lets go when they scroll up, and has one way back. Headings, lists, tables and code are formatted as they arrive.
- **Stop stands where Send was.** A stopped or failed answer keeps its words. Try Again and Edit Question keep the earlier try.
- **What it did** opens step by step, and **sources** are numbered in the text and listed. A source of the app's own can show its row.
- **It asks in the thread before it sends, pays, deletes or publishes**, says exactly what will happen, and the answer stays as a record. A tap that came too early does not count, and says so.
- **Text from a model is never put in the page as HTML.** Orion knows no service: the app hands in text, steps and sources, or a stream.
- **A screen reader hears whole sentences**, a few seconds apart, and the end once.
- **A new template, `assistant.html`**: the supplier invoices of three cafés. The skill says when an assistant belongs in a tool and when not.
- **The page checker** fails an assistant read aloud as it is written, an approval answered OK, Yes or Approve, and one that cannot be stopped.
- **A new icon name**, `stop`.
- **Fixed:** in compact, the Send button of every message field stood 12 px too low in its line.
- **The .min files write each rule's declarations in one order**, which made room for the pack's styles. The build refuses to move a line past one it could override.

### A room of panes (round 157, decision 0147)

- **`.s4-workspace`, a new component and pack**: several panes in one window, in rows and columns, that people split, move, resize and close. What no longer fits becomes a tab of its neighbour, never a sliver, and comes back when there is room.
- **Every move is a command**, in the palette and in one ready menu for the menu bar. Dragging a tab does the same.
- **A bottom pane** for a log or a console, **arrangements saved by name**, and one pane with tabs on a phone.
- **A pane keeps its scroll, its selection and half-typed text** wherever it goes.
- **F6 walks the panes**, and the one with the keyboard has its tab inverted.
- **A new template, `workspace.html`**: the night desk of an observatory.
- **The page checker fails a split's pane under 200 px**, which is what a split inside a split comes to.
- **Fixed:** document tabs that stopped fitting raised "ResizeObserver loop" in the browser's error log, and a bar taken off the page was still watched. Tabs read their sizes with every other part's now, so adding several costs one layout.

### Sites that can be anything (round 154, decision 0148)

- **Plain Orion stays the default.** Nothing below changes a site that does not ask for it.
- **The scene pack** (`orion.scene.min.css`, `orion.scene.min.js`) beside the site bundle: a cover with a screen of the app or a photo, pictures and color from edge to edge, a picture that holds while the words
  pass, words that arrive, and a soft change from page to page with the header still. No script moves anything; with less motion the page is still and whole.
- **Two new site templates:** `product.html` (a tool's site: home, features, pricing, sign in, with real Orion screens as its pictures) and `restaurant.html` (home, menu, visit).
- **Four characters** (`ember`, `poster`, `workshop`, `field`): a brand's title typeface, colors and corners in one file and one attribute, proven in light and dark. `scripts/characters.mjs` writes and proves a new one; the skill's
  `characters.md` says how.
- **The page checker** measures icons on pictures, names the least shade that passes on a cover, and fails a title that is cut, a gradient as a shade, a character that is not loaded, a page that takes the scroll, and words that never
  come with less motion.
- The review lab is `explore/sites-3.html`. The motion scrubber can freeze motion inside a lab's frames: `S4Scrub.watch(frame.contentWindow)`.
- **On a short phone screen** (Safari with its bars) the cover's words and button are on the first screen, and the bar's copy of the button comes once instead of coming, going and coming.
- **Print:** the picture stands above the words, which were dark ink on a dark photo, and a story is laid out without the scroll's gaps.
- **Right to left,** the words of a photo cover stay on its calm side. **With no script** the bar shows its ground, its name and its button.
- **The page checker fails a password field in a form that is not `method="post"`:** the browser would put the password in the address. `product-sign-in.html` did; it and `sign-in.html` post now.
- **`check:motion` reads the keyframes the scroll leads** and fails anything but transform and opacity. `npm test` runs `test:scene`, and `test:sitephone` runs every template on the site bundle.
- **The skill carries only the pictures its templates show** (336 KB less). The build writes the number of app and site templates wherever it is stated.
- **Fixed:** the Showcase's first page moved 8 px as it loaded in a week whose name takes two lines (December 28 to January 3).
- **With the parts above:** the pack's words, languages and strict security needed nothing; it is a module (`orion/packs/scene`, with the website kit it stands on); a cover's title has room for the marks of Arabic, Bengali and the other
  scripts; and a site whose pages a library swaps or keeps (Turbo, htmx, a router) keeps the bar's theme and its waiting button right.
- `NOTICE.md` names the three title typefaces and says where the pictures come from.
- **Fixed:** on a phone the icon of a site's menu button stood 8 px left of the button's middle, which showed while the button was filled (every site).

### Checks

- The page checker holds a motion at the press instead of at the first frame, and says what a rail's tree was doing when it reports one (`npm run test:held`). Issue 227 stays open: it was not reproduced.
- **Fixed: the mid-motion check mixed up tooltips of pages checked side by side** (issue 229). One page's tooltip could be reported as a part that changes at once, or cover a real one on another page. Each page keeps its own now.
- Its "expand" step presses only buttons that open something, no longer a rail with `data-expand="off"`.

### The working table (round 157, decision 0146)

- **Work in a table cell by cell** (`data-cells`, the new cells pack): arrows move, typing edits, Enter and Tab save and go on, Escape puts back. A value the app refuses keeps its words and what was typed on the cell.
- **Paste a block from a spreadsheet**, with a question first when something will not fit or is refused. **Fill down** by key, button or handle. One step each to undo.
- **One undo for the whole app: `S4.undo`.** Tables, boards, reordered lists and every snackbar with Undo write to it; mod+Z, mod+Shift+Z and Ctrl+Y work. It never takes a text field's own undo.
- **`data-dense-rows`**: rows 28 high for a mouse; touch keeps its size. **`data-fit-columns`**: columns fit a narrow window without splitting a word, and "2 Columns Hidden" says when some are out of sight.
- **`data-fill-view`**: a view that fills the window, with parts that scroll by themselves. Apps no longer write `:has()` rules for it.
- **The palette finds the app's own things** (`S4.palette.source`), also when the answer comes later, without flicker or stale results.
- **Every table method, option and event in one list**, held against the code by `check:api`.
- **Fixed:** opening a question on a short page moved the page 5px. A total wider than its column was cut. A data table with a select column had two Tab stops in its body. A copied row left out the columns folded to fit, in silence. An app's `mod+z` command ran while someone typed in a field.
- `options.parse` works in the plain editable table too.

### The page checker sees more (round 152, decision 0144)

- **Words over a picture are measured on the picture's pixels.** Dark words on a dark photo passed, and white words on it failed.
- **Five more widths** (320, 768, 1024, 1440, 1920) for sideways scroll, split words, cut words and full controls, and a figure split over two lines is found at any width.
- **A page that moves while it loads fails**, and so does a line of the app's script that lays the page out once for each copy of a part. It says when the first words can be read, and warns when they wait for the scripts.
- **It warns on an app rule that uses one of Orion's internal `--_` names**, which does nothing beside the `.min.css` files.
- **No more false warnings** on selected words on glass, on units (250 g), on drop caps, on the scrollbars of panes inside a page and on autofilled fields where Orion's stylesheet is imported.
- **It is quicker:** a dashboard takes 13 seconds where it took 21.
- **`upgrade.mjs` finds a row read on the lines after `setRows()`**, not only on the same line, and points at a page with a board whose rail should say that it starts collapsed.

### Upgrading (round 153)

- **The upgrade reads squeezed files in seconds.** One long line of someone else's code (a PDF reader, a mock's data) could keep it busy for minutes.
- **It points at each place an app uses one of Orion's internal `--_` names**, which are short in the `.min.css` files now, so such a rule does nothing there.
- **A heat grid's place being read keeps its own color** inside its frame. It was painted solid black.

### Honest data (round 150, decision 0140)

- **A chart says only what the data says.** A missing value (`null`, an empty place) is a gap and reads No Data; it used to be drawn as zero. Labels that are ISO dates stand at their true distance and are written in the page's language. No two labels touch, and the first and the last always show (GitHub #46). Past six series a stack or a donut folds the smallest into Other, and any other chart says how many it shows.
- **New charts:** scatter, histogram and heat grid, and lines or bands to read any chart against (`data-refs`: a budget, a safe range, an event).
- **One chart, one pack.** The charts pack draws every `.s4-chart` and needs no other pack; `data-chart` is no longer needed. A page with a chart and no table loads 18.5 KB for it instead of 42 to 49.
- **`.s4-spark`**, a small line beside a number, is a component and a pack of its own (1.4 KB). It was a chart type.
- **Fast with many points:** 5,000 points draw in about 10 ms (it was about 2 seconds) with 54 elements (15,059).
- **A chart is drawn once for each call** (GitHub #53) **and measured in one style pass** (GitHub #52); one in a hidden screen is drawn when it is first shown.
- **A table's columns fit what their cells show** (GitHub #43): fitting measures what `cell()` writes, not the value behind it.
- **Code and diffs are in the code pack** (`orion.code.min.*`), out of the data pack. The selection bar's styles and script come with the data pack too, so a table no longer needs the direct pack for it.
- **Removed:** a chart of `data-type="meter"` (use `.s4-meter`, with `.s4-meter-mark` for a target, or `.s4-ring`) and `S4.charts`.
- **`upgrade.mjs` can rewrite a component's tag** (`rewrites` in a migration), and does so for `data-chart` and sparks. `check:api` counts the entries of a version not released yet.

### Added

- **A review lab, Orion 3.0: The Look** (round 147): seven questions that decide how plain Orion looks from 3.0 on, on real screens in light and dark, with a full-size view that flips between the options. Nothing in Orion changes yet.

- **Orion works under React, Vue and other frameworks as it is** (round 148, decision 0138). A component that mounts is set up in the same frame, one that leaves lets go of everything, and controls follow the state. New: `S4.register(name, selector, init)`, `S4.util.live(el, fn(signal))`, `S4.destroy(el)`, and `<html data-s4-start="manual">` with `S4.start()` for a page a server wrote. `npm run test:lifecycle` proves it with a real React app.

### Changed

- **Words are there at once** (round 149, decision 0145): what a tap or a key brings can be read in the first frames, and the motion happens around it. A view, a tab or a page takes the old one's place at once and slides in as before (the old one no longer fades out first); the words of a menu, panel, question and the palette come with their glass, not 80 ms after it; a menu's items are 24 ms apart in all, not 25 each; with reduced motion nothing waits. On a desktop a click's words are there in 20 to 95 ms, not 141 to 261. On a touch screen the pressed item is drawn first and the view comes in the frame after. An app that wants its glass well before its words sets `--s4-motion-emerge-delay: 80ms`. New token `--s4-motion-lead` for motion of your own. `npm run test:words` holds it.
- **Breaking: going somewhere returns a promise** (round 149, decision 0145). `S4.app.go`, `S4.pages.open`, `S4.pages.back` and `S4.pages.home` answer true once the new screen can be used and false when it will not come (a later call took over, a handler refused, no such view, nothing to go back to). `S4.pages.open` answered at once before, so an `if` around it needs `await`.
- **Button groups, tabs, navigation bars and top app bars ask for no layout of their own** as they are put in a page (round 149); a group cost one each before, a navigation bar two. New: `S4.util.tracks`. `npm run test:mount` counts it for every component.
- **Orion adds no parent around an app's markup** (round 148, decision 0138). Four wrappers it used to add are written in the markup: `.s4-table-wrap`, `.s4-tab-label`, `.s4-slider-head`, `.s4-tag-input-row`. The upgrade writes them into HTML files (`wraps.mjs`) and lists the scripts that make such markup.
- **Setting up a screen costs a quarter of what it did** (round 148): 447 elements in 46 to 49 ms, not 207 to 215, and nothing is left when it goes; each time used to leave 651 nodes and 74 listeners.
- **An app has white cards on a soft gray page** (round 153, decision 0143, the owner's answers to the Look lab, GitHub #41): cards, panes, lists, tables and the fields on the page are white, and in the dark they are one clear step off the black (#282828, 1.32:1; a filled card was 1.53:1 and a row 1.09:1). Websites keep the white page. Nothing to write; `S4.theme({ page: 'plain' })` gives an app the white page back, and a region of one. Tiles an app filled with `surface-container` straight on the page need `surface-container-low`.
- **Where you are is the accent at full strength** (round 153, decision 0143): with a seed the nav bar's and rail's highlight is `primary`, its words the accent's own very light or very dark tone, 4.5:1 or more. The rail's action beside it is neutral on every view. In Mono the highlight stays the mid gray. Generate a fixed brand file again to get it.
- **The row open beside its details is inverted** (round 153, decision 0143): dark in light mode, light in the dark, with its status, avatar and icons turned too. It is the picked `data-split-open` row of a list-detail split from 840 wide; rows that are only picked keep the quieter neutral.
- **A desktop window's content is a rounded sheet in its frame** (round 153, decision 0143): the title bar, sidebar, document tabs, inspector and status bar are one gray, and the content is white (the darkest surface in the dark) with round corners, from 840 wide. `.s4-doc-tabs` moves out of `.s4-app-body`, right before it in new markup; inside it, as before, it looks the same.
- **Section headings are stronger** (round 153): `.s4-section-title` and the h2 or h3 of a `.s4-section-head` are 18 and bold in the text color, a step over a pane's title (16) and the rows under them. The demo's were 16, medium and gray over rows in black.
- **In the dark a picked row's or tab's words are white** (round 153, decision 0143; new token `--s4-color-on-pick`), so a pick stands 2:1 from the lighter cards and its words stay 7:1. Rows inside a card are a step darker than it there, as they are in light mode.
- **Selected text is a step firmer** and its words are the text's color (round 153): 1.30:1 or more from the page and 5.98:1 for the words, on every page and seed; the plain tone sat too close to an app's soft page.
- **The dark error container is lighter** (#5c1d1f, was #4a1719), so a red tag or button keeps its shape on a dark card. On tinted surfaces the firmest gray steps 8% instead of 10%, so a chip's words keep 4.5:1.
- **Green, amber and blue tags, banners and callouts are a step firmer in light mode** (round 153): `--s4-color-success-container` #c5ead3, `-warning-container` #f9dfa0, `-info-container` #d2e1fc. Straight on an app's soft page the green one was 1.03:1 from it; now all are 1.14:1 or more. A disabled card keeps its fill.
- **The `.min.css` files are smaller** (round 153): Orion's internal `--_` properties have short names there, and rules in a row with the same selector or the same declarations are one. The readable `orion.css` is unchanged. An app that set one of Orion's `--_` properties (never part of the public API) loses it.
- **Empty checkboxes and radios are a pale patch, and a chosen radio has a dot** (round 153, decision 0143). With high contrast (`data-contrast="high"` or the system setting) an empty one is firm, 3:1 or more, and forced colors draw an outline. In a table's check column the empty box is the same patch instead of a dot that grew under the pointer. A disabled chosen radio is dimmed, and a chosen radio in error takes the error color, as the checkbox did.
- **A board's lane is a quiet trough** and its cards are white; skeletons, an open accordion section and a lane's count step from whatever they lie on, so they show on the page and on a card.
- **Solid glass is a step firmer** (high contrast, reduced transparency): it has no line, and its old gray is an app's page now.
- **The shell names the view that shows** (round 148, decision 0138): `.s4-app[data-current="bills"]`, for an app's own rules by view. An app's `.s4-app:has(.s4-view…) .thing` made every click style every icon, row and button again, Orion's included; the page checker warns about it and the upgrade lists each one with its replacement.
- **Scrolling a long table does a little less work** (round 153): no rule in core or the inputs pack ends in `+ *` any more. With one on the page, each row a long table drew styled the whole table again. The same elements are reached; only an element Orion has no list for (a custom element) right after a heading, a paragraph of a view or a `legend` no longer gets its space by itself.
- **Large apps feel quick** (round 148, decision 0138). In a made-up app of 8,300 elements, with `:has()` rules of its own as real apps have, a click on a row styled about 2,100 elements again; now about 590. Ticking a table row went from 6,900 to 1,200, an arrow key in a table from 2,500 to 190, and the palette's first opening from 14,000 to 2,400. The look has not changed. `npm run test:desktop` counts this for 15 everyday actions, and `check:motion` refuses the kind of rule that caused it.
- **Table changes made together are drawn once** (round 148, decision 0138, GitHub #56): `setRows`, `filter`, `search`, `sort` and `group` draw at the end of the current task. `t.now()` draws at once, for code that reads the drawn rows straight after. The same grouping again draws nothing.
- **In a question the safe answer is neutral, and a destructive answer is the filled one** (round 151, decision 0141, GitHub #47). With a red accent Cancel was pink and Delete pale. The markup is the same; a destructive answer stays pale beside a filled Save. The page checker fails a question colored the other way.
- **In Mono a pressed toggle looks picked in every variant** (decision 0141, GitHub #39): the inverted neutral of a picked chip. With a seed nothing changes.
- **One solid disc a month** (decision 0141): while another day is picked, today is a pale disc with a bold number.
- **A status in progress is blue in Mono** (decision 0141): `data-tone="primary"` takes the fixed blue there, so Draft, In Progress and Done are three colors, not three grays.
- **A menu's checkbox item tells the app** (GitHub #49): `s4-change { value, checked, item }`, and the menu stays open.
- **The project files are shorter, and say each thing once** (round 146). `docs/NEXT.md` is one page again (it had grown to 925 lines that every session was told to read), `docs/PLAN.md` is archived, the rules for components, labs and the skill are in `.claude/rules/` and load with the files they are about, and `.claude/agents/` has a builder and an independent reviewer. `npm run check:docs` holds the sizes and fails links, paths and scripts that don't exist.
- **Two gates before every release** (the owner, 2026-12-24): a review by someone who didn't build the work, and the owner's phone check for anything people see. The steps are in `.claude/skills/release/SKILL.md`.
- **The page checker no longer calls a real cross-fade instant on a slow machine** (round 146): it looks when the words change, not only two frames later.

### Fixed

- **`--s4-motion-emerge-delay: 0ms` is no delay** (round 149): a 0 was read as the default, 80 ms.
- **The desktop template's inspector opens again under 1440 wide**, and takes its room from the sidebar, which steps back to its icons under 1200
  and returns when the inspector closes (round 149). The pane being worked on was squeezed to about 110px at 1024.
- **Controls show what a script sets** (round 148): a slider, a select, a date, a number, a table's checkboxes after `.value`, `.checked` or `form.reset()`; an icon after its `data-icon` changes; a tooltip added late.
- **An open dialog or menu that is taken out of the page** no longer leaves the page unable to scroll and the focus nowhere (round 148).
- **A filter made again hears its menus once** (round 148). Every filter that had been in the page before still answered, and could write the address and the saved views.
- **A wide app no longer slides sideways as it loads** (round 152, decision 0144): from 1200 the rail opened from 72 to 240 after the first
  paint and pushed everything 168px over. Its width is kept free from the start. A page with a board should also write
  `data-rail="collapsed"` on `<html>` (the Kanban template does), or the lanes move once as its script starts.
- **Escape out of a menu no longer flashes a tooltip** (round 152): the focus goes back to the menu's button without its tip. The next key that lands on
  a button shows it as before.
- **A resizable split stands right before its script runs** (round 152, decision 0144): its second pane was squeezed into the grip's column, one letter to a line.
- **A chart keeps its room until it is drawn** (round 152, decision 0144), so what is under it does not jump. A chart that is still waiting for its numbers keeps it too; bar and donut charts do not.
- **A month and a week strip keep their room until they are drawn** (round 152, decision 0144).
- **Going to a view or a page lays the new screen out once**, not two or three times (round 149, decision 0145).
- **The top bar's title cross-fades as a view or page changes**, and glides over when Back comes or goes (round 149, decision 0145). It faded out and in with the view.
- **An upload keeps the place of its zone until it is drawn** (round 149): what was under it slid down 123px as the script arrived. In five templates an
  empty, error or loading state that is not the first is written `hidden`, so it no longer shows for a moment. Every component's reference page stands still
  as it loads now, and `test:pages` holds them to it.
- **A chart's readout grows out of the point it reads** (round 152) and goes back into it, like all glass; it was there and gone at once.
- **A hidden app keeps its rail as it was** (round 152): one with no width for a moment (a closed tab, a hidden frame) folded the rail and
  sprang it open again when it was shown.
- **Back to the address without a `#` shows the app's first view** (round 148), also after a reload or a start on another view, which it used to show again.
- **A data table no longer measures the rows it just wrote** (round 148, GitHub #55), so a scroll or a resize never makes the browser lay it out twice.
- **The palette's first opening no longer styles the whole page on every frame** (round 148, GitHub #54): the scrollbar's fade sat on the same element as the text selection's color.
- **Opening the palette, a menu or a dialog no longer fades scrollbars that aren't there** (round 148). Every layer under the pointer faded the scrollbar's paint, a restyle each on every frame. Now only what scrolls does; the first time the pointer comes to it, the bar is there at once. Ticking a table row styles 344 elements again, not 1,207.
- **Clicking a row's own checkbox in a table written in the markup tells the app** (round 148): `s4-change` fires, the row is marked selected, and the header's checkbox shows the mixed state. The keys and a click on the row already did.
- **Text an app writes while words cross-fade or numbers roll is kept** (round 148); the animation used to put its own back.
- **One Back leaves a page, whichever items it showed** (decision 0141, GitHub #59). Opening a second or third item on a page that was already open added a step to the history each time, so Back, or a click on the current destination, did nothing or showed the earlier items first. A reload on a page left a dead step too. An item opened while the page had a detail open left a blank screen after Back.
- **A copy box shows and copies "&", "<", ">" and quotes as written** (GitHub #58). A long value with one of them read "Halden &amp;amp; Son", and that is also what was copied unless the box had `data-copy-value`.
- **A number is never split across two lines** (round 151, decision 0141): "+$11,5 / 20" on the Dashboard template at 1440. A column keeps as wide as its figures and the row wraps. `test:reach` looks at eleven widths.
- **Everything on a picked row can be read** (GitHub #44): the palette's shortcut keys were 1.00:1 in the dark. The page checker reads every child of a picked row.
- **A clicked field no longer looks like an error with a red accent** (GitHub #47): its line is neutral.
- **Window controls** (GitHub #48): the hover fill is wider than tall in the unified bar too, and Maximize is a crisp square at 100%.
- **A site's panel opened from a button low on a phone's screen opens above it** (round 151): it lay under the edge of the screen.
- **The 80px FAB is round**, as the 56 and 96 are; a site's short wordmark is a 44px target; a `figure` starts with no margin; a site's header button is tonal while the hero's own is on screen (the landing and studio templates).
- **What has the keyboard focus is never under a bar** (round 151, decision 0141). An app's page keeps room for its top bar and navigation bar when the keyboard, a link or a script brings something into view, and a control that lands under a FAB, a selection bar or a docked toolbar moves clear of it. At 400% zoom (a window 320 by 256) the bars scroll away with the page instead of holding half of it or more. `test:reach` checks both, forwards and backwards.
- **Windows high contrast shows what is selected** (round 151, decision 0141). The selected tab, filter chip, pressed button, current step and page number had their words hidden behind a plate the browser paints, and a linear progress bar showed no value; glass stayed see-through. `test:reach`'s forced pass now compares the words with what is drawn behind them, from a picture, on every selected part.
- **Navigation: the last click or call wins** (round 151, decision 0141, GitHub #50, #51). Two quick clicks could leave the wrong screen up with the right item highlighted, and `S4.app.go` followed at once by `S4.pages.open` showed a view and a page together. A view or page asked for now takes over from a change still running, the screen, title, highlight, address and focus agree once it settles, and a click on the highlighted item puts its view back. Back also returns to the item a page showed before, and to a page on another view. A quick change of mind no longer blinks: the motion goes on from where it is.
- **A generated or replaced copy box value wraps between its parts** (round 145, decision 0137). Only a value that was in the page from the start got its break points, so a new ID could split mid-part at the end of a line (seen in Firefox).
- **The page checker's mid-motion pictures show the moment they ask for** (round 145). A held animation could be drawn a little later than the page reported, and a correct motion was sometimes called a snap.

## [2.3.0] - 2026-12-23

Rounds 130 to 144 (2026-12-20 to 2026-12-23): the plan of 2026-12-20, GitHub #34 to #40. Decisions 0126 to 0136. `migrations/2.3.0.json`.

What 2.3.0 brings:

- **Speed.** Sliding highlights (button groups, tabs, the nav bar and rail) move by transform alone, and a tap restyles what it changed instead of the whole page: at 390 with a 4x slower CPU a button group tap went from 168 to 64 ms to the next paint. `test:speed` gates CI.
- **The browser's own parts, Orion's way.** Links, autofill, the caret, no tap flash, a steady scrollbar gutter, Orion tooltips instead of `title`. Where there is a pointer, a scrollbar is a thin round pill that shows where you point or scroll and fades out after; selected text wears the accent's selection tone. `data-scrollbar="system"` gives the browser's own back.
- **Mono's mid gray for where you are.** With no accent, the navigation's highlight, the current step and the current page take a mid gray (`--s4-color-current`, #535353 light, #a6a6a6 dark), so where you are no longer looks like the black of what you pick.
- **The checker runs without a browser.** It runs its file checks first, always reports them, and with no Chromium prints what it skipped and exits 3 instead of failing.
- **Fixes from fresh builds.** Five apps were built again by new sessions with only the skill; what they ran into is fixed in the skill's docs and templates (`check:skill-links`), the runtime (`S4.ready`, `data-sticky="fill"`, one choice across chip sets, a month you pick a day in) and the checker (words cut by a box, every named color). `test:builds` checks every page of every build in both themes and widths.

### Upgrading from 2.2.1

Run the skill's upgrade on the app (`node <skill>/scripts/upgrade.mjs <app-dir>`, then `--write`). Nothing public was renamed or removed in 2.3.0; new tokens (`--s4-color-current`, `--s4-color-on-current`, `--s4-size-scrollbar`, `--s4-series-quiet-2…6`), a dial (`scrollbar`), a knob (`--s4-scrollbar-clear`), attributes (`data-sticky="fill"`, `data-pick`, `data-disabled-days`), `S4.ready`, `S4.util.win` and the `tick` icon were added.

- **Brand files** are regenerated by the upgrade (one made before 2.3.0 shows Mono's gray on its current step and page).
- **Your own scrollbars and selection:** CSS with `scrollbar-color`, `scrollbar-width` or `::-webkit-scrollbar` turns Orion's pill off in Chromium; the review lists the places (`2.3.0-browser-parts`).
- **Versioning from now on** (decision 0136): a minor may remove or move a public name only when `upgrade.mjs` migrates it for you. An app upgrading from 2.1.0 or older also gets 2.2.0's removed token, `--s4-motion-pattern-unfold-start-scale`, replaced by its old value, 0, wherever it read it.

### Added

- **Orion's own scrollbar and the selection color** (round 142, decision 0134, the owner's answers to the Browser Parts lab, GitHub #36 and #37). Where there is a pointer, a scrollbar is a thin round pill that appears where you point or scroll and fades out after (State), with no track and no arrows, in the text color at 38%; on the pill, or dragging it, it is firmer (62%, 3:1 or more everywhere) and wider inside a 10px room that never changes (`--s4-size-scrollbar`), so nothing reflows. Its track stays out of rounded corners (`--s4-scrollbar-clear`, a new public knob). It shows while a scroller scrolls by the keys too (`data-s4-scrolling`, written by app.js; `--s4-motion-linger`). Chromium paints it through `::-webkit-scrollbar`, Firefox through `scrollbar-color`; Safari, touch screens and forced colors keep their own scrollbars. `data-scrollbar="system"` (a new dial, `S4.theme({ scrollbar })`) gives the browser's own back in a region. Selected text and `::target-text` wear the accent's selection tone (`secondary-container` with its words; a light gray in Mono). The thin `scrollbar-width`/`scrollbar-color` lines in table, code, desktop, board and combobox are gone (in Chromium they turned the pill off). Checks: the page checker fails a scrollbar that is the browser's own, hidden, faint under the pointer, growing or in a rounded corner, and a selection you cannot read or see; its lint fails a painted track, every scrollbar hidden and a room that grows on hover, and warns on `scrollbar-color` or `scrollbar-width: thin` in an app; `check:motion` fails either in a component; `check:accent` proves the selection pair in every scheme; `test:speed` measures the scrollbar's cost against `data-scrollbar="system"`. Nine fixtures.
- **Cleanups from the fresh builds** (round 143, decision 0135). The page checker fails a word cut at the edge of a box that clips (`overflow: hidden` or `clip`), part shown and part gone, unless an ellipsis or a line clamp truncates it on purpose (`tests/fixtures/bad-clipped-words.html`, known-good `ok-clipped-words.html`): the bookshop build's covers cut "Lighthouse" at 500 wide and nothing failed. Every CSS named color in app CSS is an error, not only `white` and `black` (`bad-named-color.html`; `transparent`, `currentColor` and the system colors pass). `skill/orion/scripts/titlecase.mjs` holds the one Title Case list of small words and the one test, shared by the page checker and `check:words`, which fails when the list is not `writing.md`'s.
- **Fresh test builds** (round 141, GitHub #40 item 4): the five test apps were built again, each by a new session with only the packaged skill, and replace the round-125 builds in `skill/orion/evals/builds/` with each builder's log beside it. `npm run test:builds` now runs the page checker on every page of each build in both themes at 390 and 1280 (it ran only `index.html`, 390 dark and 1280 light); `evals/builds/view.html?app=<name>` shows a build on the published site. Grades and the cross-build list of skill problems: `docs/history/round-0141/fresh-builds.md`.
- **Runtime gaps from five fresh app builds** (round 140, decision 0133, GitHub #40 item 4). `S4.ready`, a promise that resolves once every component is set up: an app's end-of-body script runs before that, so it reads a tag input, time field or button group at startup inside `S4.ready.then(...)`. `data-sticky="fill"` on a split pane makes it as tall as the window under the bars, with its last part (a composer) at the bottom, so a short conversation keeps its composer at the foot of the screen. `data-select="single"` (and `data-clearable`) on an element that holds several chip sets makes them one choice (times under Morning, Afternoon and Evening). `.s4-month[data-pick]` picks a day on the page: a tapped day stays picked, in the inverted neutral of a picked chip; `data-disabled`, `data-disabled-days` and a full-date `data-min`/`data-max` disable days (closed, full, past). The site bundle draws `.s4-pane`.
- **The skill, read by five fresh app sessions** (round 139, GitHub #40 item 4). `npm run check:skill-links` fails any file a skill template or reference points to that the packaged skill does not have; a known-bad skill (`tests/fixtures/skill-links/`) must fail it five ways. It found 46 such pointers, now fixed: four templates linked `../components/orion.extras.min.*`, `chat.html` and `onboarding.html` loaded one-set icon files the skill did not ship (it ships them now), `checkout.html`'s back link named the gallery, references sent readers to `examples/`, `components/app/README.md` and other repo paths (the generated references now link repo files on GitHub and component READMEs to `components.md`). One list of files to copy writes setup.md's new "Which files to copy" table and every skill template's first comment (with its brand file). setup.md has a sample service worker (`examples/installed-web-app/sw.js`, its Orion version kept current by the build; it lists `icons-solar.js` and `m3color.js`, which Orion fetches on its own) and says an iPhone needs PNG icons. `tokens.md` lists every token (69 were missing, `--s4-category-1…6` among them). `sites.md` has a post pattern and the two answers for a site page with an app part (the full bundle, as `packs.mjs` says, or the lighter lean core plus `sitekit` and the part's pack). The READMEs say what builders had to read minified code for: the view event, `.s4-states` as a polite live region (`aria-live="off"` for ticking content) and `S4.states.load()`'s timing and failures, showing a banner, `setCustomValidity` and the `data-msg-*` names, `data-cmd-plain` for radio commands, `paletteLabel`, Banner's status tones, a week's icon labels, the percent scale, the date picker's pack, when components are ready, `data-detail-title`.
- **The page checker without a browser** (round 138, decision 0131, GitHub #40). It runs the checks that read the page's files first, for every page, and always reports them: the CSS lint, invented tokens, fonts, the lean packs and icon file, direct clipboard calls, and (when no browser pass runs) unknown classes and icon names read from the markup. `--static` runs only those. With no Playwright or no Chromium it no longer dies with a stack trace: it prints the static results, then one line naming the browser checks it skipped and what they need (`--chromium=<path>`, `S4_CHROMIUM`; nothing is downloaded), and exits 3 when the static half is clean (0 clean, 1 errors, 2 usage). `npm run test:static` proves it with no browser, in the `tokens` job and in a new `checker-no-browser` CI job (Playwright, no Chromium). `upgrade.mjs --write` reports a static-only run as such.
- **The browser's own parts, groundwork and quick wins** (round 131, decision 0127, GitHub #35). Links in running text are the accent, underlined, firmer under the pointer and a step toward the text color while pressed (twelve component pages drew the browser's blue). No tap flash on a phone. The caret and any native checkbox, radio, range or progress an app writes take the accent. A field the browser autofills keeps its own fill and words (an inset box-shadow over the browser's paint, the one 0104 allows) instead of a square of pale blue inside the round box. Plain text fields lose the number spinners and the native search ×, and a search field gets Orion's clear button. `::target-text` wears the accent's container pair. An app shell keeps its scrollbar gutter, so nothing shifts 15px sideways on Windows when a view grows. A modal dialog or panel locks the page behind it (a phone panel still closes with a swipe down). A collapsed rail's items and milestones show the glass tooltip instead of the browser's `title` box. The Electron example has the system's edit menu (spelling, Cut, Copy, Paste). An app shell adds `interactive-widget=resizes-content` to the viewport in Chromium, so Android's keyboard no longer covers a bottom panel or the nav bar; the installed web app example has the iPhone Home Screen metas. `docs/spec.md` §13a lists what Orion owns, paints and leaves native on purpose.
- **Checks that see scrollbars.** The page checker's 1280 light pass and the production suite's Chromium 1280 light pass run with the classic scrollbars of a Windows or Linux desktop (`launchOptions(name, { scrollbars: true })`); Playwright had hidden them, so no check had ever seen one.
- **Page checker** (`native.mjs`): fails a link in the browser's own color, a tap flash, a field that loses its fill when autofilled, a page that scrolls behind a modal, a view switch that shifts the page sideways; warns on `title` on Orion controls, a plain form that leaves its messages to the browser's bubbles, and raw progress, meter, date, time and range inputs. Nine new fixtures. `check:motion` fails a rule that styles the root or body itself by a `:has()` over the page (`bad-has-root.html`). The suite fails a link in browser blue on any page and proves the modal lock and the panel's swipe in each engine.
- Review lab (round 135, GitHub #36) `explore/native-chrome.html` (The Scrollbar and the Text Selection), phase 2 of the browser parts plan: how a scrollbar looks and behaves on a computer (each option a recording made in Chromium with classic scrollbars, with a scrubber, since an iPhone draws none; `explore/lib/clip.js`) and the text selection color. CI proved that a scrollbar's pill can fade in Chromium (a registered color on the scroller) but a thumb's own hover step cannot.
- Review lab (round 133, GitHub #39) `explore/review-mono-selection.html` (Selection in Mono, Toggles and the Pick on Glass), three questions: what Mono does for where you are against what you pick (the real Showcase's Settings and Controls in 390 phones, light and dark), standalone pressed toggles, and the pick on glass of decision 0125 (confirm or an alternative, each measured against the glass over white and black backdrops). Drafts in `explore/mono-selection.css`; questions 2 and 3 on one phone screen of real components (`explore/mono-frame.html`). `explore/lib/phone-review.js` takes an optional seed, attributes and a part to scroll to per Showcase screen. `npm run test:labs` runs the lab. Nothing in Orion changed.

### Changed

- **The versioning policy** (the owner, 2026-12-23, decision 0136, GitHub #40 item 3): a minor release may remove or move a public name when `upgrade.mjs` migrates apps over automatically (a rename, a move to a pack, a removed token whose old value the upgrade writes in its place), proven by `test:upgrade`. A removal it cannot migrate still waits for a major, after at least one minor as a deprecated alias. 2.1.0's four renamed motion names and 2.2.0's move of six components to the extras pack already fit. 2.2.0's removed token, `--s4-motion-pattern-unfold-start-scale`, had a migration entry that only listed where an app used it; its entry now gives the value it held (`"value": "0"`), and `upgrade.mjs` writes that value in place of each `var()` that reads it (a declaration of it stays listed, to delete by hand). `docs/framework.md`, `docs/upgrading.md` (the skill's `references/upgrading.md`), the spec and this file's header say so.
- **Selection in Mono** (round 137, decision 0130, GitHub #39, the owner's answers 1 A and 3 A; the dark gray from the owner's answer of 2026-12-23, decision 0136). With no accent, where you are no longer looks like what you pick: the nav bar's and rail's highlight, the current step and the current page take a mid gray, the new tokens `--s4-color-current` (#535353 light, #a6a6a6 dark) and `--s4-color-on-current` (its words and icons, 7.69:1 and 7.93:1). What you pick (button groups, chips, pressed toggles, picked rows) and the filled main button stay black. The gray stands 1.77:1 (light) and 2.08:1 (dark) from a pick and 2.73 and 2.43:1 from the filled button, where the old pill stood 1.21 and 1.27:1 from a pick, 6.69 and 6.85:1 from the bar (0113's 3:1), and 3:1 or more from the nav bar's glass over a pure white or black backdrop (light 6.93 and 3.67:1, dark 3.02 and 7.36:1; round 137's dark gray, #a1a1a1, stood 2.84:1 over a white picture under the bar). A seed writes both tokens as `initial`, so with an accent nothing changes. Standalone pressed toggles (question 2) are unchanged; the question stays open. The owner confirmed decision 0125's solid inverted row on glass (question 3). **A brand file** made with `brand.mjs` before this shows Mono's gray on its current step and page until regenerated (`upgrade.mjs` regenerates it; by hand, `node brand.mjs --seed … --out brand.css`); its navigation is unaffected.
- **Room in the site stylesheet** (decision 0127): the minifier writes a spring's evenly spaced `linear()` easing without its stops, the same curve by the CSS spec (`tests/regress.mjs` samples all 24 against `tokens.css`). Site stylesheet 45053 -> 43602 bytes gzip before this round's additions, core 42137 -> 40703; no budget changed.
- **The quiet chart palette is tokens** (round 134, GitHub #40): `components/charts/series.css` is now generated as `--s4-series-quiet-2…6` on the root in `@layer s4.tokens`, the way `gray.css` is, and the charts pack reads `var(--s4-series-N, var(--s4-series-quiet-N))`. Every color is the same (`check:charts` prints the same result before and after; `test:charts` compares the drawn colors with the palette). The five tokens are new public names; nothing was renamed or removed.
- **Sliding highlights no longer lay out the page** (round 130, GitHub #34, decision 0126). The button group's ink, the tabs' indicator and the nav bar's and rail's highlight slide and change size by `translate` alone, as a moving window (`S4.util.win`, `S4.util.winAt`, new: four squares clipped round at the box's corners), and a determinate progress bar slides its indicator and track inside its own clip. Every edge and corner moves exactly as before, on the same timing (the mid-motion and label-copy pixel checks prove it). At 390 with a 4x slower CPU (medians of three CI machines), layout during a button group tap went from 225 ms to 0 and input to next paint from 168 to 64 ms; tabs 120 to 96 ms (layout 198 to 79).
- **A tap restyles what it changed, not the page.** Five `:has()` rules that named nothing in their subject or last part made every tap restyle about 600 elements three times; scripts now set `data-loaded` on a picture with its image loaded and `data-s4copy-host` on a copy button's host, and the rules use them; the app shell with a nav bar is matched by `.s4-app:has(> .s4-nav-bar)` (round 136). About half as many elements are restyled per tap in the Showcase (button group 2613 to 1195, nav 1424 to 781).
- `check:motion` allows Ink and calm Ink only transform, translate, scale and rotate (`tests/fixtures/bad-ink-size.html`), and fails a `:has()` selector whose subject or last part names nothing (`tests/fixtures/bad-has-nameless.html`).
- `npm run test:speed` holds every interaction to 1.75 times what it measured in round 130, so a twofold regression fails, now also on style recalculations and elements restyled; the known-bad thrash page must fail on input to next paint too; `--selectors` explains style time and restyles. CI's `pages` and `browsers` wait on the `speed` job.
- Small icons are whole (decision 0128): at 24px and under an icon whose half tone is a piece of its one shape (a heart, a
  play triangle, a bell, a check's arm) is drawn whole (large buttons, icon buttons, FABs, avatars and a site's feature icons
  keep both tones); backdrop icons (a check in a circle) and line icons keep both tones. Search
  is a line magnifier at every size, like the arrows and chevrons.

### Fixed

- Round 143 (decision 0135): a control's shortcut hint (`.s4-kbd` in a button, chip, FAB, menu item or a `data-cmd` element) is not shown where the pointer is a finger and nothing hovers (Coffer showed "Ctrl+Shift+P" on a phone); keys in running text still show. Messages keep a new speaker's room after an element of the app's own between bubbles (a reaction row cancelled it). A signup band that is also `.s4-form` lays out as one row (the form's column won). The page checker's Title Case warning no longer flags "Catch Up" or "Title, A to Z", and both checks agree with `writing.md` on "so" and "yet". The bookshop build's covers set their title to their own width (it leaned on `hyphens: auto`), and the bookshop and salon builds' brand files are regenerated with today's `brand.mjs`. Docs: `glass.md` no longer says items on glass are never solid (a picked row is, 0125); the chip's comment no longer names a shadow; rule 7 says an app's lists; `brand.mjs` names every bundle; `chat.html` opens a new bubble with Reveal, not Emerge (Emerge is for glass, 0091).
- Round 141 (found by rendering the fresh test builds): a floating layer `S4.position` places (menus, a select's list, tooltips, anchored questions) sits on whole device pixels, and a select's list takes its field's width rounded up to one. At a fraction the glass's one-pixel edge was drawn soft across two pixels and turned crisp once Emerge let go. The page checker lays the root out again after its full-page picture: Chromium had left the classic scrollbar off until the next layout, so a site page's first motion at 1280 read as a 15px sideways shift.
- Round 140 (decision 0133): under 840 the top app bar's title follows the split's `data-detail-title` while the detail is open (it was read once, when the split opened, so an app that named the item after the click showed the previous item's name). `S4.states.load` no longer turns a failure the app never catches into an unhandled-rejection console error (the returned promise still rejects for a caller that catches). The month's paging limit compares months when `data-min`/`data-max` carry a full date.
- The skill and its templates say one thing (round 139): no filled red button in any example; Cancel is tonal in a dialog and `text` in a form, expand or panel; chips and cards describe no shadow; the three-dial advice counts a template's set as one choice; SKILL.md's rule 9 names the pane title and the group title; desktop settings rows are list rows or a two-column row; a supporting split stacks on a phone; every fixed-brand template restores with `{ only: ['mode'] }`; the brand file says to link it after any Orion stylesheet. `checkout.html`: a picked seat is the inverted neutral (decision 0124), the total rolls and the Pay button swaps its words; patterns.md says when a Next takes `data-s4-moves` (only one that moves on the page as it loads; Continue needs a seat first, and CI showed the checker reading its error as a snap). The site templates' newsletter forms are `novalidate` with Orion's field error (the checker warned on them).
- `packs.mjs` and the page checker's lean check (round 138, GitHub #40): `data-icons` on a week strip or a switch is no longer read as switching icon sets (it was an error asking for the 60 KB `icons.js`); an app's own `data-today` or `data-chart` no longer demands a pack (a component's own attributes count only with that component, `packs.json` `scoped`); class names and attributes inside HTML, CSS and JavaScript comments no longer count; an `<input type="date">` in a text field needs the inputs pack (its date picker) and is no longer called unused; packs print in their documented order (data before charts). On a website not on the lean core it gives `sites.md`'s answer: the site bundle, or the full bundle when the page uses a part the site bundle lacks (exit 1 if the page links the site bundle anyway). `templates/calendar.html` and `onboarding.html` no longer link the data pack they never used.
- `upgrade.mjs --init` (round 138): a named accent (`seed: 'mono'`) is recorded, not `null`, also from the app's own scripts or the brand file's header; a website is `"site"` and pages on different bundles `"mixed"` with `byPage`, not `"lean"`; a workaround not filed yet (`/* Orion issue: … */`, an override with no issue or a note) is listed as not filed, never read as the issue whose number appears in the note (`docs/upgrading.md`).
- The checker's invented-token message names `references/tokens.md` (the skill has no `tokens/tokens.css`).
- Round 136 (the review of rounds 130 to 134): a collapsed rail's tooltip sits beside the rail, centred on its item (round
  131's sat above the item and covered the icon over it), and the rail, app shell, desktop and themes pages load the tooltip
  script (the rail's own page showed no tooltip). The chart readout wraps within its chart and stays inside it (it ran past a
  500 wide screen, so the charts page scrolled sideways). The app shell's bottom inset (what a FAB or a floating toolbar reads
  to clear the nav bar) no longer waits on nav-bar.js: `.s4-app:has(> .s4-nav-bar)` gives the shell the bar's height and every
  part of the shell reads it as before; the script's `data-s4-navbar` mark is gone. The round-123 selection lab's option B draws its tab labels'
  copies in the moving window again, and the selection audit reads the window's parts. Two standing Firefox flakes in the
  production suite: the upload check reads the bar in the same step that sets it (the page's own pretend upload wrote over
  it in between), and the suite's clicks in Firefox release a press whose release the browser's automation never delivered
  (the page heard the press and the focus, never the mouseup, so a menu did not open); `node tests/stress.mjs --what=clicks`
  stresses menu clicks with several pages at once (see `docs/history/round-0136/fixes.md`).
- Round 132 (GitHub #38, the review of 2.2): a bar chart's names above their bars are no longer crossed by the axis or a
  gridline, and a bar's round end takes at most half its length and a bar shorter than its thickness takes a square end (no more half discs), in both chart packs. The
  stepper's done dot is a plain check (`tick`, a new icon name; `check` stays the check in a circle), and the stepper page
  says what done looks like in dark and Mono. An avatar's presence dot is the success color (it was the accent: black in
  Mono), sits inside the disc so the disc never cuts it, and is ringed in the surface the avatar sits on. A badge host in a
  row is as wide as its icon and the number past it ("12" landed on the envelope beside it). The phone menu of a site never
  repeats the header's kept action (three filled Pre-Order buttons on the landing page, two Download on the docs). The nav
  bar's highlight has 10px of the bar above and below it at 390 (it sat 6px from the edges). Title Case swept on 30
  component pages ("Parts of a Whole", "Drag to Reorder", "Single Open", "Mark as Paid" …). The hub's, `SKILL.md`'s and the
  framework guide's counts come from the source (88 components with `amount`, which the reference had left out; 8 motion
  patterns, the hub said 10).
- **A disabled pick on glass** (GitHub #40): a disabled, selected list row on glass kept dark dimmed words on the solid inverted pick (decision 0125), about 1.1:1; it now dims the pick's own word color (3.1:1 light, 2.1:1 dark). The page checker fails the old look (`bad-glass-pick-disabled.html`).

### Checks

- The page checker fails a small icon drawn split (`bad-icon-split.html`), a badge landing on its neighbour
  (`bad-badge-spill.html`) and a site menu that shows a second filled action when open (`bad-site-menu-fills.html`), and warns
  on a small word capitalised in a label (`loud-title-case.html`). `check:words` fails a component page label that is not
  Title Case. `check:bundle` fails a stale count in the hub, `SKILL.md` or `framework.md`.
- `check:accent` holds Mono's where-you-are gray 1.5:1 from a pick and from the filled button and 3:1 from a page or pane in every mode (the old `primary-container` pill fails) and 3:1 from the nav bar's glass over a pure white and a pure black backdrop in light and dark (round 137's dark #a1a1a1, 2.84:1 over white, is the known-bad and fails; decision 0136); `check:tokens` holds it 3:1 from every surface and its words 7:1. The page checker fails, in Mono, a current destination, step or page painted the black of a pick or the filled button (`bad-mono-place.html`, decision 0130).

### Docs

- The Selection in Mono lab says which questions were answered (1 and 3, decision 0130) and which stays open (2). Round notes `docs/history/round-0137/mono-selection.md`.
- `docs/decisions/README.md` says decision 0123 is unused (round 123 recorded none; round 127 took 0124).
- The spec names the sizes that still animate on Morph (the rail's edge, decision 0115's rail title padding, a standard button group's press, the slider handle) and gains two speed rules; round notes `docs/history/round-0130/speed.md` with the before and after from three CI machines and the meal-plan app's tab switch.

## [2.2.1] - 2026-12-20

Round 129: a pick you can see on glass (decision 0125, the owner's own request). `migrations/2.2.1.json`; nothing public was renamed or removed.

### Fixed

- **A row you pick on glass is clear again.** A checked menu radio or check item, a selected combobox option and a selected list, tree or table row inside glass (a menu, a combobox's list, a dialog, a panel, a modal rail) were a see-through tint since 2.2.0 (`on-surface` at 14% light, 7% dark), only 1.2 to 1.3:1 from the glass at the worst backdrop: nearly invisible in Mono, above all in dark mode over a white page. They are now solid, the inverted neutral (`inverse-surface`, words, icons and focus ring `inverse-on-surface`, a step heavier), the same pair chips and button groups wear and, in Mono, the navigation highlight's look. It stands 5.03:1 at worst from the glass over any backdrop (Mono 6.49:1 light, 6.24:1 dark) with words 7.04:1 at worst (Mono 12.1 and 11.6), in every scheme, contrast level and glass tint; it fills with State. Off glass nothing changes. A `data-check` menu item keeps its check and no fill. The tab's strong neutral made solid was measured too and rejected: 1.00:1 from dark glass over white, words 6.2:1.
- `check:glass` proves the pick (3:1 from the glass over any backdrop, words 7:1) in every seeded scheme with its own surfaces at standard, medium and high contrast and every tint the glass takes; the thin tint and the solid strong neutral are its known-bad. The page checker fails a picked row on glass that is see-through, under 3:1 from the glass at the worst backdrop, or with words under 7:1 (fixtures `bad-glass-pick-thin.html`, `bad-glass-pick-faint.html`).

## [2.2.0] - 2026-12-19

Rounds 116 to 127 (2026-12-17 to 2026-12-19): the plan's GitHub issues #18 to #33. Apps feel faster, the skill is shorter, every selected row speaks one language, charts get their own pack, the lean core has room again in the new extras pack, websites work on a phone, app states have a writing guide, and CI waits on the page instead of the clock. Decisions 0115 to 0124. `migrations/2.2.0.json`.

### Upgrading from 2.1.0

Run the skill's upgrade on the app (`node <skill>/scripts/upgrade.mjs <app-dir>` to see what it would do, then `--write`); it handles both of these and lists what it could not.

- **The extras pack.** On the lean bundle the ring, milestones, slider, accordion, toolbar and reward moved out of `orion.core.min.css` and `.js` into `orion.extras.min.css` and `.js` (decision 0122). Names are unchanged, and the full bundle (`orion.min.*`) and the site bundle still hold them. `upgrade.mjs` links the pack, after the other Orion files, on every lean page whose markup or own scripts use one. A page that builds them from a script it could not follow, and a service worker or build step that lists Orion's files, add the two files by hand (the upgrade names them). Without the pack they draw unstyled and do nothing.
- **One token removed:** `--s4-motion-pattern-unfold-start-scale` (marked Legacy, read by nothing). An app that wrote it deletes that line; there is no replacement. The upgrade shows where.

### Added

- **The extras pack** (round 124, decision 0122, GitHub #29): `orion.extras.min.css` and `.js` hold the ring, milestones, slider, accordion, toolbar and reward, which few apps use, so the lean core has room again: core js 39.9 to 36.6 KB (40,814 to 37,501 bytes gzip, budget 40), core css 44.0 to 41.0 KB (45,041 to 41,976, budget 44). Names are unchanged, the full and site bundles are unchanged, and a lean page that uses one links the pack after core (the settings, tool, checkout and onboarding templates do). The pack is 8.5 KB (budget 9.4).
- **The charts pack** (round 119, decision 0118, GitHub #28): `orion.charts.min.css` and `.js`, an opt-in layer on the data pack's chart. A chart with `data-chart` is drawn by the pack; one without it is drawn as before. Types `line`, `area`, `column`, `bar` (side by side, or stacked with `data-stack`), `donut`, `meter` (`data-max`, `data-target`) and `spark`. Series wear `--s4-series-1…6`: the accent, then five colors the color kit finds from the seed (each 3:1 or more on every surface, apart under protan, deutan and tritan simulation), or a quiet palette with no seed (`components/charts/series.css`, generated by `scripts/build-series.mjs`). Fully round bar ends, gently smoothed lines, half-strength gridlines, Inter tabular figures; Reveal when first seen, numbers roll on new values, reduced motion instant; a table, a description and the arrow keys for every chart, a tap shows the readout, right-to-left mirrored. The pack is 8.1 KB gzip (budget 8.9); the full bundle grows by its size (budgets css 69.3, js 136.9). `components/charts/charts.html` shows every type. The dashboard template's money chart and the Showcase's notes chart use it.
- `npm run check:charts` proves the series colors over 568 palettes (worst 3.10:1 on a surface; every two series 6.2 apart, neighbours 8.0, in the worst of normal, protan, deutan and tritan vision); `npm run check:series` keeps `series.css` fresh; `npm run test:charts` measures the pack in CI.
- The page checker fails a chart with no table of its numbers and a chart drawn by hand in SVG with fixed colors (`skill/orion/scripts/charts.mjs`; fixtures `bad-chart-no-table.html`, `bad-chart-hand.html`).
- A writing guide for app states (decision 0120, GitHub #31): `docs/foundations/writing.md`, in the skill as `references/writing.md` and in its reference index. Short do/don't examples for the voice, labels in Title Case, empty states, errors (field, page, offline, permission), loading (nothing, skeleton, progress, a small spinner), success snackbars and destructive confirmations. It defines Title Case (a, an, the, and, but, or, nor and short prepositions stay lowercase in the middle; a verb's own word, the first and the last word are capitalised) and makes every question sentence case.
- The page checker fails a dialog or inline confirm (`.s4-confirm`) that asks "Are you sure?" or answers OK, Okay, Yes, No, Sure or Confirm (`tests/fixtures/bad-confirm-words.html`); `check:words` fails the same written in markup in the docs, the skill, the component pages, the templates and the Showcase, with a built-in known-bad case.
- `npm run test:speed` (`tests/speed.mjs`, GitHub #24, decision 0116, CI job `speed`): input to next paint, long tasks, layouts,
  style and script time and forced layouts per interaction (Showcase, dashboard, data-table, list-detail, the docs keymap and
  a stand-in app fixture, `tests/fixtures/speed-tabs.html`) at 390 with a 4x and 6x slower CPU and at 1280, held to
  per-interaction budgets; the known-bad `tests/fixtures/bad-speed-thrash.html` must fail them. Round notes with the before
  and after table: `docs/history/round-0117/speed.md`.
- `S4.transition.roll(el, value, shown)` and `swap(el, text, from, shown)`: an optional `shown` (whether el is on screen), for
  a caller that changes many elements at once and reads them all before the first write.
- **Test builds** (round 125, GitHub #26): five apps built from the packaged skill alone (each in an empty folder beside the unzipped skill, reading nothing else) (a habit tracker to install on a phone, a class booking flow, a content site, a desktop settings tool, a team chat) kept in `skill/orion/evals/builds/` with five new eval cases (`habit-tracker-installed`, `booking-flow`, `content-site`, `desktop-settings-tool`, `team-chat`); `npm run test:builds` (CI job `site-checker`) runs the page checker on each beside today's assets. Round notes: `docs/history/round-0125/test-builds.md`.
- Skill recipes (round 125): moving between steps (`patterns.md`, One step at a time), settings search and Undo for many settings, messages beside their conversations, and "An app people install" in `setup.md` (manifest, one `theme-color` with no `media`, safe areas, offline).
- `npm run test:sitephone` (round 122, decision 0121, GitHub #32; `tests/site-phone.mjs`, CI: Chromium in `site-misc`, WebKit in the second WebKit shard): every site page as an iPhone, 390 and 430 wide, upright with no inset, as a Home Screen page (59px top, 34px bottom) and on its side (812 wide, 50px each side), the safe areas simulated by rewriting `env(safe-area-inset-*)` as the pages are served. It prints one table (sideways scroll, targets under 44, smallest text, fields under 16px, headings that split a word, the header's height, glass and safe areas, the menu and docs panel at the top and scrolled, tables, code, the footer, words under the notch) and fails any problem.
- The page checker, on a site page at 390, fails anything you tap under 44 by 44 (a link in running text aside) and a field under 16px, which Safari zooms into (`skill/orion/scripts/phone.mjs`; fixtures `bad-site-tap.html`, `bad-site-field.html`; decision 0121).
- The page checker fails a selected row tinted with the accent, under 1.8:1 from what it sits on or with words under 7:1 (4.5 on a tinted or raised surface), a row kind whose fill changes with no State, a button, chip or FAB with 0px corners, a current nav destination that is a stack of its own (its ring painted under the highlight) and an icon on the highlight whose duotone part is under 3:1 (fixtures `bad-row-tint.html`, `bad-menu-instant.html`, `bad-button-sharp.html`, `bad-nav-ring-under.html`, `bad-nav-icon-gray.html`).
- The page checker fails a pressed chip reading All, Everything, Any or Show All in a chip set (decision 0070; `tests/fixtures/bad-all-chip.html`).
- The selection audit (round 123, GitHub #27): `docs/reviews/selection-audit.md`, every selected state (filter and input chips, the connected button group, tabs, the navigation bar, switches, checkboxes, radios, segmented and plain list rows, the tree, a menu's radio item, a checked table row) measured at 390 in light and dark, with a blue accent and with none: the painted fill, the label on it, both contrasts and the motion. Measured by `tests/selection-audit.mjs` (Playwright, not part of `npm test`).
  Noticed there, not changed: a connected button group's first move after the page opens (or after a resize) jumps instead of sliding, on the component's own page too (`button-group.js` measures the options after writing the ink's new place and before marking it to animate). The audit shows it step by step; it is fixed when the owner's answers are built.
- Review lab (round 123, GitHub #27) `explore/review-selection.html` (One Selection Language), three questions: the family, how rows read, and how selection moves. Each option is real 390 phone screens (`explore/selection-frame.html`), drafted in `explore/selection.css` and `explore/lib/selection.js`. `explore/lib/phone-review.js` takes an optional page and caption per screen. `npm run test:labs` runs the lab. Nothing in Orion changed for the lab or the audit.

### Changed

- **One selection language** (round 127, decision 0124, GitHub #27; the owner's A, A, A in `explore/review-selection.html`): accent for where you are, neutral for what you pick. A selected or current list row, a picked row, a selected tree row, a checked menu item (radio or check), a selected combobox option and a checked or picked table row wear the selected tab's strong neutral (`on-surface` at 34% light, 25% dark; solid in a table and on a swiped face), words `on-surface` and a step heavier (table rows keep their weight), instead of the soft accent tint (`secondary-container`, 1.1 to 2.0:1 from the rows around it and with a seed a second accent selection). `check:accent`: 2.05:1 from a page or pane and words 7.22:1 at worst; 2.02 and 4.61 on a card, menu or rail; 1.85 and 5.21 on tinted surfaces. A list's open item (`data-split-open`) and a rail's tree selection take the same neutral. On glass (menus, a combobox's list, dialogs) a row you pick is the glass's own neutral selection (`on-surface` at `--s4-glass-fill-selected-opacity`, 0082), so the glass guarantee holds; a selected row's focus ring is `on-surface` on its fill (the accent ring was 2.8:1). The navigation, chips, button groups, tabs, switches, checkboxes and radios are unchanged. Strips slide, rows fill in place; **a menu's radio item now fades with State** (it changed at once, against 0093).
- **A shorter skill** (round 118, GitHub #25, decision 0117). `skill/orion/SKILL.md` went from 499 to about 210 lines: "Build an app in five steps" (pick a template, set the seed and brand, build from components, run the page checker, fix what it reports), "The ten rules that matter most" (the ones app sessions break most or the checker can't catch), a short "Upgrading an app", "Found a problem in Orion?" and an index of the reference files (what each holds, when to open it). Everything else moved word for word into new hand-written references, `setup.md`, `dials.md`, `app-rules.md`, `sites.md` and `checker.md`, and the icon names and credit into the generated `icons.md`. No rule changed; the rule-by-rule map is `docs/history/round-0118/skill-map.md`. The frontmatter is unchanged. The page checker's summary names `references/checker.md` when it finds anything. Two stale lines were mended on the way: the energy dial keeps the eight motion patterns (it said ten), and a broken half-sentence in the websites rules.
- Faster interactions, nothing looks or moves differently (GitHub #24, decision 0116):
  - The indeterminate linear progress clips its two bars to their stretch instead of moving their start and size: it laid
    the whole page out every frame while a loading bar was on screen (0.3 s of layout a second at full speed in the
    Showcase's controls view, 0.7 s at 4x on a phone).
  - Read before write: `S4.util.inkCopies`, the nav pill and the button group's ink read every box before writing any; the
    site's `[data-period]` switch reads all its keys first (the docs keymap: 34 forced layouts a switch, now 2).
  - `S4.transition` reads each motion token once a task (in an app every computed style read lays the page out first).
  - The data pack keeps each row's searchable text until one of its values changes; the filter's counts search once, and a
    sort from a table's header is drawn once, not twice.
  - Core js 40.8 KB gzip (was 40.8: the round's code won its bytes back in the components it touched); core css +31 bytes.
- `npm run check` runs every `check:*` script side by side (round 126, `scripts/check-all.mjs`, a pool as wide as the machine, each check's output under its name, then a summary that names any failure): about 25 seconds instead of about 3.1 minutes on four cores. Every check still runs on its own (`npm run check:accent`), and `node scripts/check-all.mjs accent charts` runs just those. The contrast sweeps work each color scheme out once and on worker threads (`scripts/color-memo.mjs`): `check:accent` 81 to 15 s, `check:charts` 48 to 15 s, `check:glass` 37 to 3 s alone, the same output byte for byte; the build's script minifier no longer copies its whole output on every token (`check:bundle` and `npm run build` about 15 s faster, the same files). `check:accent` now gives the same answer on every run: the color engine's picture quantizer starts from a fixed random sequence there (before, the worst accent on a neutral surface moved between 4.27 and 4.30:1 from run to run).
- Steady CI (round 120, GitHub #30, decision 0119): the tests wait on the page, not on the clock. `skill/orion/scripts/quiet.mjs` gives the page checker and every suite `quiet(page)` (until no animation is on its way, no page timer of a second or less is still to fire, no clipboard write, fetch or added script is pending and no font is loading, two frames in a row; 5s is a ceiling, never a pause), `until(page, fn)` for a state, `ready(page)` after a load, and `window.__s4quiet.idle()` inside the page. About 280 fixed sleeps became one of these; six holds that are the gesture itself stay; every one is listed in `docs/history/round-0120/ci-audit.md`. No check is weaker: every known-bad page still fails. Checks that raced now wait on the real condition (a dialog, an expand, a site panel opened; a tree folder; the palette's focus; mod+comma's view); a number field's "a tap steps once" is judged by how long the page saw the press (held 450ms it repeats, by design); the slider's fast drag records until the page has drawn past the landing and says what the page heard when it fails; before the next menu button no menu may still be open (in a menu bar, pointing at the next item would switch to it and the click close it). The Firefox rail snap was the check, not the rail: under load its width transition, paused at 0ms from the rest width, was drawn a few pixels on; the mid-motion check now puts a held animation's time again once it is ready and after a frame (stress: 4 of 128 runs before, 1 of 128 after), and a rail snap's note names the rail's own transition and computed width. The WebKit slider landing failures were all before round 115 timed it from the page's pointerup (stress: 65 runs, landed 9 to 13ms after it). `tests/stress.mjs` runs one check again and again (`--what=slider|twice|rail --browser --runs --parallel`) to show a race as a rate.
- Faster workflow: the checker proofs run three at a time (`tests/pool.mjs`; pages whose rule is timed in frames run alone, after), `npm run test:pages` checks two pages at a time (`tests/pages.mjs`), WebKit and Firefox run in four shards each with WebKit's dial presets and frames shared out among its shards (no `webkit-extras` job), and the system libraries' `.deb` files are cached by runner image (the Ubuntu mirror sometimes sent them at 128 kB/s).
- `upgrade.mjs` reads what a lean page uses from its markup and from the app's own scripts it loads and imports, so a ring an app draws from `app.js` gets its pack; it names a script that lists Orion's files (a service worker's cache list) for the new pack's two files. `migrations/2.2.0.json` lists where an app uses the six components that moved to the extras pack (round 124).
- The current destination's keyboard focus ring in a nav bar or rail with the sliding highlight is drawn inside the highlight in its label color (`--s4-color-on-nav-selected`, monochrome `on-primary-container`): 7.17:1 or more. The accent ring there was 1.00:1 at worst and under 3:1 in all 286 schemes `check:accent` sweeps. `check:accent`, the page checker (`tests/fixtures/bad-nav-ring.html`) and the reach pass hold it (decision 0115, GitHub #33).
- A collapsed rail's section title opens and closes its padding with the rail's edge (Morph), so the rows under it glide instead of jumping when the rail starts to expand or once a collapse has arrived. The mid-motion pass fails a rail row that moves at once before the edge moves or after it has arrived (`row jump`, `tests/fixtures/bad-rail-title-jump.html`; decision 0115, GitHub #20). The nav rail's reference page has a section title in each rail.
- Template and Showcase wording brought in line with the guide (words only): about 65 labels lose a capital on a short word in the middle ("Continue to Payment", "Search and Commands", "Share with My Team"), questions set as labels become sentence case ("Where should we send the tickets?", "Forgot password?"), four one-sentence snackbars lose their full stop, and two field errors that asked a question say what to do ("Pick the boat that needs a fix."). The progress page says a circular progress never sits alone on an empty page (it said "a full-screen load", against the states rule).
- The selection lab's phone frame (`explore/selection-frame.html`): the Pay From radios start at the left edge like the rows above them (the frame's own row layout centred them).

### Fixed

- The current nav destination's keyboard focus ring never showed (round 127). The shared state layer isolates every nav item, so the ring drawn on the indicator over the highlight (0115) was painted inside the item, under the highlight; items of a bar or rail with the sliding highlight are no longer isolated. `npm run test:navlabels` compares the painted pixels with and without focus on the bar and the rail, light and dark, seeded and Mono, and proves the old isolation changes none.
- The icons on the nav highlight read gray (round 127): Solar's duotone part (38 to 42%) was 1.9:1 on the highlight. On it the icon keeps its duotone part at 65%: 3.42:1 at worst, 1.75:1 from its strong part (`check:accent`, `test:navlabels`).
- Square buttons and pressed toggle buttons had 0px corners (round 127): `button.css` read `--_radius` and `--_radius-selected` from each other, a cycle that made both invalid. `data-shape="square"` now rests square-ish (12, 16 at m, 28 at l and xl), a selected toggle keeps its round shape (decision 0023) and still squares off while held.
- Websites' Theme buttons did nothing (round 127): `data-theme-mode` and the other theme controls lived in `swatches.js`, which the site bundle does not carry, so the landing, blog, docs, pricing and site templates' Dark button was pressed and the page stayed light, even after a reload. They now live in `button-group.js`. Site js 29.5 to 29.8 KB gzip (budget 30). `npm run test:regress` presses Dark on each template and reloads.
- Websites on a phone (round 122, decision 0121, GitHub #32): the site menu covered the header and its own button when an announcement or a wrapped header pushed the header down, and the docs panel covered Browse Docs; both now open under the header and the button that opened them (`site.js` sets `--_below`) and stop short of the home indicator and the sides. The header carries the top safe area (it sat under the status bar on a page drawn there; an announcement above takes the inset instead), the side padding includes the side safe area (the hero, plans, code and the comparison table ran under the notch on a phone on its side), anchors and the comparison table's sticky row clear the taller header. Footer links are a full touch target under 840 wide or on a coarse pointer, the announcement's link and headings that are links take a 48px layer over them (as a button's `::after`; no line moves, the focus ring stays on the words), and the docs template's edit link is `.s4-site-more`. Site css 43.6 -> 43.7 KB gzip (budget 44), site js 28.8 -> 28.9 KB (budget 30).
- A connected button group's first move after the page opens, or after a resize, slides instead of jumping: the ink is marked to slide before its new place is written (round 123's finding 9). `npm run test:group` taps once right after load and after a resize, and serves the old order (written, measured, then marked) to prove the check sees the jump (round 124).
- Checkbox and radio: the native input covers the 40dp control and takes a click on the box itself (it was a 1px input that only the label reached); the label still takes a click on the words and widens the touch target to 48. A table's row checkbox takes focus when clicked, as a click on its label gave it (GitHub #18).
- Top app bar: a filled button (or any component) placed straight in the bar kept the bar's `on-surface` text, dark on the accent (2.66:1); the leading slot's color now has no weight of its own (GitHub #19).
- A pressed neutral tonal toggle drew the accent's `secondary` (and `secondary-container` unpressed); it now selects with the inverted neutral pill and rests on the neutral fill, as an outlined toggle, a selected chip and a group's option do (decisions 0085, 0105, 0111). The neutral filled toggle keeps the inverted pill. The report's 12% layer was not built: decision 0111 replaced it because it could not be seen (GitHub #21).
- Text field without `text-field.js`: a click on the box's padding or the empty part of the label's row focuses the control (the label spreads a layer under the field's parts); a click on the helper text does not. The README says what still needs the script (GitHub #22).
- Card README: how to hold a row in a card (a `.s4-row` in its body), and that a card, a box since 2.0, has no width of its own in a parent that sizes it by its content (GitHub #23).
- `npm run test:regress` proves #18, #19, #21, #22 and #23 in a browser.
- `upgrade.mjs --init` threw (`newName` before it was set) on any app with Orion's files beside it, so no new app could write `orion.json`; it also missed `inter-app.woff2` among the vendored files. `test:upgrade` now runs `--init` on a new lean app (round 125).
- The stepper changed at once when a flow moved a step (its fill, track and labels): it now moves on State, and a dot written as its number plus a check cross-fades them (`checkout.html` uses it; decision 0093). The minifier writes `outline:none` as `outline:0` and the background shorthand's `transparent` as `none` (the same values, a few bytes in every bundle), and one dead stepper rule is gone.
- `blog.html` opened with a pressed "Everything" chip (now `data-clearable` with none pressed); `chat.html`'s booked walks were a bare list in a pane (now `data-dividers`).
- Skill text that sent builders astray: `app-rules.md` still called `follow`, `pop`, `rise` and `tip` aliases (removed in 2.1.0); links in `components.md` and the copied foundations left the skill (`../../templates/`, `../decisions/`); "the repo's `examples/`" now says the skill has none; `patterns.md` had its Theme controls heading twice; `brand.mjs` says to link the brand file after whichever Orion stylesheet the page uses; `packs.mjs` reads the page's own scripts and names the site bundle on a site; SKILL.md no longer sends a phone app that people install to `desktop-app.html`, and says templates show data in place while the app's lists go in `.s4-states`.
- CI on 2.1.0 was red in WebKit and Firefox on three checks, each a test race, not a product change (the minified full bundle parses to the same syntax tree as `orion.js`, and nothing still calls the removed motion names). Each check proves the same rule as before, with the same limits:
  - The slider fast-drag check (`skill/orion/scripts/slider.mjs`, decision 0096) timed the landing from when the test sent the release, not from the pointerup the page got: on a busy runner the event can arrive much later. It is now timed from the pointerup (still at most 120ms; the thumb lands in the frame after it, 8 to 18ms in WebKit in CI). Its "a frame drew at least every 100ms" guard now also covers the gap across the 120ms, so a renderer that stalls right after the release counts as not measurable rather than as a late thumb. The lag check compares the thumb with the pointer as of the frame before the one read, not a median frame earlier, so a late frame is not held to moves made after the frame that drew it (it failed at 2.1 stops under load). A steady frame rate gives the same numbers as before.
  - The color field's Escape check (`tests/suite.mjs`) waits up to 3s for the panel to close, like the menus' check. Emerge's way out runs in two steps with a timer between them (the words fade, then the glass goes, issue 202), so "no motion running" can be true for a moment while the panel is still up.
  - The period switch check (`[data-period]`) waits up to 3s for the texts to change: on a busy runner the click can reach the page after the motion check has looked.
- Docs: the button page said toggle buttons "turn square when selected", and the icon button page, README and skill reference said a selected toggle "swaps shape". The code keeps a selected toggle's shape (decision 0023): round stays round, `data-shape="square"` stays square-ish, and both square off only while held. The pages, READMEs, CSS comments and skill reference now say so (round 128).

### Removed

- The token `--s4-motion-pattern-unfold-start-scale`: marked Legacy (the quiet unfold menu style of decision 0018) and read by nothing. `migrations/2.2.0.json` lists it, so `upgrade.mjs` shows an app that wrote it where (GitHub #33).

## [2.1.0] - 2026-12-17

Round 115 (branch `round115/room`), for 2.1.0 (`package.json` is 2.1.0, `migrations/2.1.0.json`).

### Removed

- `S4.transition.follow`, `pop`, `rise` and `tip`, aliases for Emerge since 1.3.0 (decision 0091) that were due to go at 1.4.0. A minor version, as when 1.3.0 removed `drop`, `unfold`, `slide` and `containerTransform` after their minor as aliases (framework.md: an old name stays an alias for at least one minor before it goes). `migrations/2.1.0.json` renames every call to `S4.transition.emerge`, so `upgrade.mjs` moves an app over with nothing to do by hand; a judgment item lists the calls whose glass should now name what it comes out of (`follow` grew from the top, `tip` with `from: 'bottom'` from the top, `pop` with `axis: 'x'` from the end, a pulled `pop` is `pulled`). Core js 39.9 KB gzip (was 40.0 of 40).

### Changed

- The Showcase, the brand trial and the installed web app example load the minified full bundle, `orion.min.css` and `orion.min.js`: the same code as `orion.css` and `orion.js` without comments and spare whitespace (the Showcase's own copies are now `demo/orion.min.css` and `demo/orion.min.js`; `demo/orion.css` and `demo/orion.js` are gone). Orion transferred by the Showcase and the brand trial: 196.2 KB of bundle instead of 344.0 (budget 345, unchanged). `orion.css` and `orion.js` stay the readable source; the skill says a page people load links the `.min` pair.
- `upgrade.mjs`: a judgment item's search also reads the app as it was before the renames, so an item about an old name finds the calls a rename just moved (1.3.0's Emerge item never could).
- `check:api`: a rename whose new name is gone passes when a later migration renames or removes that name in turn (1.2.0's `drop` to `follow`, then `follow` to `emerge`).
- The brand trial's brand file is regenerated with `brand.mjs` (it predated 0113 and 0114: its nav highlight fell back to the container tones, 15 page-checker errors, 2.38:1 from the bar and a 6.08:1 label), and its kickers take `s4-label-large` instead of a hand-written font shorthand (the checker's tracking warning). `npm run build` now writes every `examples/<name>/brand.css` again from its own header, as it does the templates' brand files, so `check:bundle` fails one that falls behind; `test:pages` also checks `examples/brand-trial` and `examples/installed-web-app` (branch `round115/brand-trial`).
- `npm run test:upgrade`: a 2.0.2 app calling all four old names (`tests/fixtures/upgrade/app-2.0`) is upgraded, renamed exactly, checker-clean, and clicked through with every transition finishing; the same app on today's files without the upgrade throws on each name.

- The mid-motion check names the rails' widths at rest and held at 0% in a rail snap report (`[rail widths 240 at rest, 213 held]`). A Firefox-only "rail moving back, 0%" snap has come and gone in CI since 2026-12-13, before round 114 (the Showcase's New Note FAB 34px, themes.html's rail items 7px, nav-rail.html's Add Bill FAB 27px on 2.0.2): its size changes from run to run, it has never shown in Chromium, and Firefox cannot be installed where it was looked into, so the next report will say whether the edge had already moved when the motion was held (a race in the check) or something really changed at once (branch `round114/rail-fab`).

## [2.0.2] - 2026-12-17

### Fixed

- The navigation bar's sliding highlight and its copies landed a scroll's width off their destination when the bar was scrolled inside itself as they were measured (large text, issue 78; either direction). They now count the bar's own horizontal scroll, as the rail already counted its vertical scroll (issue 131). Found by the reach suite's dirflip pass in WebKit (`[customers]` on templates/list-detail.html, 95px off); `test:navlabels` now scrolls the bar both ways before a slide (branch `round114/dirflip`).

## [2.0.1] - 2026-12-17

Round 114 (decision 0114, amending 0113; the owner on the navigation's selected label, 2026-12-17, branch `round114/nav-labels`), for 2.0.1.

- Changed: with a seed the nav bar's and rail's selected label and icon are the accent itself, very light or very dark, never white or black (decision 0114, the owner: "it does look odd to have it be white or black or neutral ... the accent color but super dark or light"): `--s4-color-on-nav-selected` is the accent's own tone 90 in light and tone 20 in dark, on a highlight of calm tone 30 in light and 80 in dark (were tone 100 on 35, and tone 10 on 70). Worst over the 286 schemes `check:accent` builds: 7.17:1 on the highlight, the highlight 7.99:1 from the bar, the label's chroma 13 in light and 23.8 in dark. Monochrome and tabs unchanged.
- Changed: the nav bar's and rail's labels change under the highlight, as a button group's do (0112): the highlight is drawn over the items and carries a copy of each destination (icon, label, badge), held still by the opposite transform, so a label and icon turn exactly where it covers them; the real ones never change color and 0113's 80ms wait is gone. The current destination's focus ring is drawn over the highlight (by the indicator's `::after`); its own hover and press layer is under it.
- Added: `S4.util.inkCopies(layers, items)`, the label copies both the Ink Track and `S4.navPill` use (the button group's own copying moved there).
- Added: `check:accent` proves the seeded label's hue (and fails 0113's white and tone-10 labels); page checker: a seeded highlight whose label or icon has no hue (`tests/fixtures/bad-nav-neutral-label.html`), and `inklabels.mjs` now audits navigations too: a recolored or late current label (`bad-nav-label-color.html`), no copies, copies off their items at rest or mid-slide; `bad-nav-muted.html` and `bad-nav-faint.html` now mute the highlight's text color (what shows); `npm run test:navlabels` (`tests/nav-labels.mjs`).
- Build: room won in core js before adding (budgets unchanged): the nav highlight's script drops what core's layout hook already does (its own `fonts.ready` and window `resize` listeners) and its `ResizeObserver` check, writes its place in one style assignment, and its per-item corner cap moved to CSS; the minifier joins back-to-back `var` statements in a block (syntax trees otherwise identical, checked with a full parser on every bundle). Core js 40945 of 40960 bytes gzip (40949 before the round), core css 45016 of 45056 (44917 before).

Round 113 (decision 0113, the owner's answers to the Tabs and Navigation lab, 2026-12-16, branch `round113/nav-selection`): navigation you can see.

- Changed: the nav bar's and rail's selected destination is the accent's container tone made strong, with a crisp label and icon (decision 0113): `--s4-color-nav-selected` and `--s4-color-on-nav-selected`, written by the color kit from the calm palette (tone 35 with white in light, tone 70 with tone 10 in dark), monochrome `primary-container` and `on-primary-container` without a seed. 6.6 to 7.8:1 from the bar (was 1.1 to 1.2:1), the label and icon 7.4:1 or more on it (11 to 14:1 monochrome). The label and icon turn as the highlight arrives (`--s4-motion-emerge-delay`, none under reduced motion). Unselected labels unchanged.
- Changed: the tab indicator is a stronger neutral, `on-surface` at 34% in light and 25% in dark over whatever the tabs sit on (primary and secondary alike), 2.0 to 2.3:1 from a page or pane (was 1.3 to 1.7:1), the selected label `on-surface` at 7.2:1 or more (tinted surfaces: 1.9:1 and 5.9:1 at worst).
- Added: `check:accent` proves both in every scheme (and fails the old `secondary-container` highlight); page checker rules in `silent.mjs` with known-bad fixtures `bad-nav-muted.html` and `bad-nav-faint.html`. A brand file made with `brand.mjs` before this falls back to the container tones until regenerated.

Round 111 (decision 0112, amending 0111; 2026-12-16, branch `round111/group-labels`), for 2.0.1.

- Changed: a single-select connected button group's labels change exactly where the pill covers them (decision 0112, the owner: "have the font change color only when the selected part of the pill is under the text"). The real labels keep the track's color, selected or not; the ink, now drawn over the options, carries a copy of every label in `inverse-on-surface`, held still against the track (the pill moves by transform, its labels by the opposite one), so the change is a wipe that follows the pill. 0111's 80ms label wait is gone; no label changes color on a timer. Both copies of the pill (Ink and calm Ink) carry the labels and the front hides the back's words. The copies are `aria-hidden`, unfocusable, unselectable, without ids, follow `S4.transition.swap` and icon changes, and are measured again on resize, a direction or dial change and a face loading. Multi-select, reduced motion, forced colors and no script are unchanged. The selected option's own hover, focus and press layer is now under the pill (its focus ring still shows); a focused unselected option sits above the ink. The ink's private place variables are `--_left`, `--_top`, `--_width`, `--_height` (were `--_ix`, `--_iy`, `--_iw`, `--_ih`).
- Added: page checker rule `inklabels.mjs`: a single-select group whose selected label is recolored or whose labels change color after a delay (`tests/fixtures/bad-group-label-color.html`), whose ink holds no label copies, or whose copies sit more than 1px from their labels at rest or with the slide frozen at 25, 50 and 75% (`tests/fixtures/bad-group-label-copy.html`). The contrast and accent passes read the ink's front pill. `npm run test:group` (CI): slides frozen at 0 to 100% both ways in light and dark on words, icons, a large size, glass and a disabled option, every pixel under the pill the ink's and outside it the track's, then the group's behaviours with the copies in.
- Build: room won in core js before adding (budgets unchanged): the button group no longer waits on `document.fonts.ready` itself (core's layout hook already runs on it) nor checks for `ResizeObserver`, and the ink's place is written in one style assignment; core js 40950 of 40960 bytes gzip. The full bundle as written (what the Showcase loads) is 0.45 KB smaller than before, its button group comments shortened (the README holds the rules): 344.5 of 345 KB.

Round 112 (branch `round112/nav-selection-lab`).

- Added: review lab `explore/review-nav-selection.html` (Tabs and Navigation: How Selected Looks), drafts in `explore/nav-selection.css`; nothing in Orion changed.

Round 109 (decision 0099 amended, the owner's answers to the Copy Motion lab, 2026-12-16, branch `round109/copy-motion`).

- Changed: the copy icon turns into the check with Shrink and Pop (it shrinks away on Morph while the check pops in from small on Ink; back, calmer; transform and opacity only, instant under reduced motion) on copy boxes, a field's Copy, Copy All and the code block's Copy.
- Changed: a copy box no longer flashes when clicked; only its icon moves (its hover, focus and press layers are the usual). Tables that copy keep their fill and Copied pill. The `data-s4-flash` mark and the `show` option of `S4.copy`'s internal `copy()` are gone (no public API).

## [2.0.0] - 2026-12-16

Round 110 (decisions 0110, amending 0105's ring, and 0111, amending 0082; 2026-12-16, branch `round110/polish`).

- Changed: the keyboard focus ring simply fades in, from transparent to its full color in the State pattern (90ms), and does so on every control (decision 0110, the owner: "abandon this and make it a super simple animation"): 0105's 32% dim start is gone, and the rings a control draws on a part now fade in too (checkbox, switch, radio, slider handle, nav indicator, a text field's box, a tree row, a table row's cells, the tag input, code field, search bar, composer, a list row that is a label, a rating star, a document tab and a window control). The ring at rest is unchanged; touch, a click, reduced motion and forced colors show it at once. A part's ring takes `animation: s4-focus-in var(--_fi)`; `--_fi` is the State beat only while the person is on the keyboard.
- Changed: a connected button group's selected option is the inverted neutral pill, `inverse-surface` with an `inverse-on-surface` label (on a page and on glass), replacing 0082's `on-surface` tint at 12% (decision 0111): 7.2 to 17:1 from the track instead of 1.17 to 1.46:1 (light, dark, high contrast, monochrome, seeded, neutral and tinted). Still neutral, still the sliding Ink with its trailing copy; multi-select still fills and fuses. In a single-select group a label turns as the ink arrives (`--s4-motion-emerge-delay`, none under reduced motion). An app that set `--_ink` or `--_on-ink` on a group keeps its values; `--_ink-alpha` and `--_ink-fill` (private) are gone.
- Added: page checker rules: a focus ring that skips the State fade in (`focusring.mjs`, `tests/fixtures/bad-ring-fade.html`) and a connected button group whose selected option is under 3:1 from its track (`silent.mjs`, `tests/fixtures/bad-group-selected.html`); `check:accent` proves the group's selected label 4.5:1 on its pill and the pill 3:1 from the track in every scheme; `check:motion` reads `--_fi` as State.
- Build: room won in core css before adding (budgets unchanged): the text field's dead ring shadow (`--_ring`, also the composer's) and the Ink Track's single alpha (`--_ink-alpha`, `--_ink-fill`); with the new rules in, core css is 28 bytes gzip smaller than round 108's (44799 against 44827), core js unchanged; packs grow by their own ring rules (data 42, inputs 20, commands 15, desktop 10 bytes).
Round 108 (decision 0107, the owner's answers to the App Pieces lab, 2026-12-15, branch `round108/app-pieces`): apps tailor, Orion supplies.

- Decision: Orion for everything it has; an app's signature pieces are made from Orion's rules in its own stylesheet and promoted by the owner once a second app needs them. The lead card, number tiles and the step screen stay the app's: recipes in `skill/orion/references/patterns.md` ("Pieces an app makes") and SKILL "Using Orion in an app".
- Added: `.s4-section-head` (core), a heading with one quiet text action at its end ("See All", "Add"), wrapping under on a narrow box. `.s4-page-header`'s first child now uses a logical margin (mirrors in right-to-left).
- Added: the connected week, `.s4-month[data-week]` (+ `data-icons`, `S4.month.set(el, { week, icons })`, `s4-month` now carries `week`): one joined tonal track, 48 tall days, an icon under a day, the range as the title, a week per arrow; today the one filled day, a tapped day a neutral selection. A month without `data-week` is unchanged.
- Added: a picture with a quiet tile, `data-fallback` on any picture frame (`components/picture/`, inputs pack): the tile (an icon, a word where there is room) shows until the photo loads and stays if it fails; the photo fades in with State.
- Added: `skill/orion/scripts/pieces.mjs` in the page checker (fails a heading row with no heading, a week that wraps or has days under 48, a fallback frame with no tile; warns on a heading row with more than one action or a loud one, and a broken picture outside a fallback frame), fixtures `bad-pieces.html` and `loud-pieces.html`. The page checker's and the suite's contrast passes read a month day's disc.
- Changed: the minifier makes room (no budget raised): `true`/`false` as `!0`/`!1`, one quote style, `{ a: a }` as `{ a }`, no spaces round `*` and `/` in CSS values or `+` between selectors, and a plain-name attribute value unquoted (`[data-theme=dark]`). After round 107 merged: full bundle css 67.23 to 67.08 KB of 68, js 129.02 to 128.97 of 130; core css 44.00 to 43.82 of 44, js 40.00 to 39.78 of 40; site css 43.96 to 43.75, js 28.95 to 28.83 (gzip, with the three pieces in).
- Changed: the Showcase's Home uses the three pieces: its section heads are `.s4-section-head` with a neutral See All, Your Week opens with this week (an icon under each day so far), Folders has See All, shared notes show a quiet tile.

Round 107 (decisions 0108 and 0109, the owner's answers to the Color From a Picture and Fit to the Box lab, 2026-12-15, branch `round107/color-and-fit`).

- Added: color from a picture (decision 0108, the `imagecolor` pack, `components/image-color/`): `S4.theme.fromImage(source, { count, swatches, done, fail })` reads an image, file or URL on the device (at most 128 pixels a side, nothing sent) and resolves to up to three suggested seeds with distinct hues, each `{ seed, name, variant }`, named in words; a gray picture suggests Mono. Never applied by itself: the person picks, then the normal seed path. It never rejects (`fail('load' | 'cors' | 'empty', sentence)`). The `.s4-image-color` pattern (pick a picture, its colors as swatches) needs no script. The pack loads the color engine itself (core unchanged). `npm run check:accent` puts the suggestions of nine test pictures through the accent checks (78 schemes).
- Changed: pieces fit their box, not the window (decision 0109): split panes, cards and panels are size containers like panes, forms and tables; a list's tighter gaps (box under 300), a stepper's labels (box under 480) and a filter's scrolling row (box under 600) follow their box. The shell keeps its window classes. A pane's padding still follows the window class. The demo and every template are identical at 390, 1024, 1280 and 1600 except lists in boxes under 300 (4px tighter).
- Added: the `fit` pack (`components/fit/`): `data-wide-only` (extra information only in a box 600 wide or more), `.s4-card[data-adapt]` (picture beside the words from a 400 card), `.s4-dl[data-adapt]` (two columns of rows from 600). The rule: a phone has all the information; a wide box adds, never removes. The page checker fails a control, heading or status inside `data-wide-only` (`tests/fixtures/bad-wide-only.html`); `npm run test:fit` measures it.
- Changed: pack detection reads one level below `S4` (`S4.theme.fromImage`).
- Migration (judgment): an app's own unnamed `@container` rule inside a split pane, card or panel now measures that box; name `s4-app` for a rule meant for the whole app (`migrations/2.0.0.json`, `2.0.0-fit-box`).
- Build: full bundle budget css 67 -> 68, js 127 -> 130 by the two new packs' own sizes (decision 0099; 1.3.0 shipped at 66.97 css and 126.94 js, now 67.23 and 129.03); pack budgets fit 1, imagecolor 3.5 (the pack loads the color engine itself: core js is at its 40 KB); the full page's network budget 340 -> 345 KB (the packs' 4.4 KB in orion.css and orion.js; the Showcase transfers 344.0, 339.6 at 1.3.0). Core js unchanged (40.0 of 40); core css 43.997 of 44 (the box containers on cards, split panes and panels); no other budget raised.

Round 104 (decision 0105, the owner's answers on the focus ring, chips and notes, 2026-12-15, branch `round104/subtle-focus`).

- Changed: a selected filter or input chip is inverted and neutral (`inverse-surface` fill, `inverse-on-surface` label) instead of `secondary-container`, about 12:1 from an unselected chip in both modes and any accent, so what is selected reads at a glance and it still is no accent fill (decision 0105, item 7). Added: the page checker fails a chip set whose selected chip is under 3:1 from an unselected one (`bad-chip-selected.html`). Internal: dead `--_outline` (chip) and `--_border` (checkbox, switch) declarations and a redundant right-to-left chip mask removed to keep the core budget.
- Changed: the keyboard focus ring on the control you reach starts at 32% of its color and is full in 90ms (State; same ring at rest; none for touch, click, reduced motion, forced colors). The directional sweep of the review's option A was not built (see the decision).
- Fixed: the scrolling chip row's fade is 16px (a chip's side padding), so a chip in view whole is never under it; an elevated chip was the same color as its card (1.00:1) and now stands off it. Added: the page checker and suite fail a chip under 1.1:1 against its surface (`bad-chip-invisible.html`).
- Added: every review lab has a Notes field under each question, saved and copied with the answers (`S4Review`, `npm run test:labs`).

- Changed: no old names left (owner, 2026-12-15): `main` is the one working branch (the old working branch is gone; CLAUDE.md, PLAN, the skill and the issue inbox say `main`), the review labs save answers under `orion-review` (answers under the old key move over once), and `npm run check:words` fails the old repo name outside records, migrations and the upgrade path that still recognizes old apps.

## [1.3.0] - 2026-12-16

Round 106 (the owner's notes on the copy page, 2026-12-15, branch `round106/copy-polish`).

- Fixed: a floating layer stays on its anchor while anything scrolls (issue 215). A menu, a select's list, Copy All As, a submenu, a rich tooltip, an anchored question, the date picker and the color field's panel were placed once, when they opened, and stayed where they were on the screen when the page or a pane scrolled. `S4.position` now remembers the anchor and its options and core places every open layer again on each scroll (capture, passive) and resize event; when the anchor leaves the screen or the scroller it sits in, a menu and a rich tooltip close (focus back on the anchor, never `<body>`) through the new `s4-anchor-out` event and a question and the date picker keep following. The menu's, the date picker's and the color field's own resize and scroll listeners are gone. `npm run test:follow` (`tests/follow.mjs`) fails on the build before.
- Fixed: a table that copies showed `cursor: copy` (an old arrow with a plus) on its cells (issue 216); it shows the pointer like a copy box. Orion's other non-default cursors (grab, resize) name what a drag does and stay.
- Changed: core js 40.0 of 40 KB again after the fix (the color field places with `S4.position`, `S4.position` shares one clamp, the legacy `Spacebar` key name is gone, the version-stamp warning is shorter); no budget raised.
- Added: the Copy Motion review lab (`explore/review-copy-motion.html`, issues 217 and 218): how the copy icon turns into its check (shrink and pop, turn over, a round fill, today's cross-fade) and what a copy box does when clicked (no flash, a soft slow layer, a dip, today's flash), with the scrubber. Drafts only (`explore/copy-motion.css`, `explore/lib/copy-motion.js`); the copy component is unchanged until the owner picks.

Round 105 (decision 0106, sections you can see, 2026-12-15, branch `round105/sections`): from the Meal Plan app's Sunday prep and Plan screens.

- Changed: a segmented list inside a pane, card, dialog or sheet steps its rows 8% of on-surface from that container (`--s4-row-fill`), so rows are never the tone of what holds them (they were 1.00:1 in a pane); on the bare page they are unchanged. `.s4-list-subheader` is now an emphasized `on-surface` heading with its words at the bottom of its box.
- Added: `.s4-group-title`, the same heading above a list in a pane, card or view (24 above and 8 below in a pane). A line of text (`p`, `h1`-`h6`) directly in a `.s4-view` or `.s4-content` puts 16 before the block under it, so text never touches a pane or card (not in a `.s4-stack`; an app's margin on the block itself still wins).
- Added: page checker `sections.mjs`: fails a list whose filled rows are under 1.03:1 from their surface and text under 8px above a filled surface; warns on a heading no stronger than its list, a heading no nearer its list than what is above it, and a bare list in a pane or card (`tests/fixtures/bad-flat-rows.html`, `bad-tight-text.html`, `loud-sections.html`).
- Docs: the pane, list, app and layout READMEs, the spec, the skill's "Using Orion in an app". A plain list in a pane no longer advised: segmented or dividers.

- Changed: no old names left (owner, 2026-12-15): `main` is the one working branch (the old working branch is gone; CLAUDE.md, PLAN, the skill and the issue inbox say `main`), the review labs save answers under `orion-review` (answers under the old key move over once), and `npm run check:words` fails the old repo name outside records, migrations and the upgrade path that still recognizes old apps.
Round 101 (decision 0104, lessons from the first real app, 2026-12-15, branch `round101/app-lessons`).

- Added: the page checker fails an app's `var()` of a `--s4-*`/`--md-sys-*` name Orion does not define (with or without a fallback), a declaration of a new `--s4-` name, and any box, text or drop shadow in its own CSS; it warns on a hand-made button with its own hover or focus, a `font:` shorthand from the type tokens with no tracking, a `custom` face that still names Inter or loads from a remote host. Pack detection reads the page's scripts and the live page, so a pack a script renders is not "unused" (fixtures `bad-app-tokens`, `loud-app-craft`, `loud-lean-packs`).
- Changed: `.s4-chip-set[data-scroll]` fades the side with chips out of sight (a mask, no shadow), scrolls a focused chip into view and mirrors in right-to-left (`npm run test:chip`). Filter chips no longer get the hidden `.s4-chip-check` span. Byte trims in rating, upload and core; no budget raised.
- Docs: one way to say a text style (`.s4-<role>`, shorthand tokens declined for budget and `font-variant` reasons), bring your own heading face (`npm run test:face`), "Using Orion in an app" in the skill and spec, the Orion report.

- Changed: review labs put the recommended option first as A with a Recommended tag (round 103, owner 2026-12-15): `S4Review.card` takes `recommended: true`; the Focus That Fills In, Color Fit and App Pieces labs are re-lettered and `explore/lib/questions.js` follows.
- Added: the App Pieces review lab (round 102, `explore/review-app-pieces.html`): six pieces an app had to make for itself (lead card, heading with an action, number tiles, week of days, one step at a time, picture with a fallback), each drawn two or three ways in 390 phones, plus how strictly apps follow Orion. Drafts only; nothing in Orion changes until the owner answers.
- Changed: Orion is its own design language (decision 0103, round 0100; the owner, 2026-12-15). The README, the hub, `package.json`, the docs, the component READMEs and comments, the token descriptions, the skill and its description no longer describe Orion as built on, the same as or a successor to another system, or by an earlier name. The skill description keeps one legacy clause so apps made earlier still upgrade. No class, token or API changed (`--md-sys-*` and `m3color` are historical namespaces and stay). `npm run check:words` now fails the old phrases and tests itself.

Round 95 (decision 0101, the owner's answers to the How It Feels quiz, 2026-12-14, branch `round95/feel-rules`): precise controls by the finger; rounded while reordering; no novelty shapes.

- Decision: precise controls (anything that picks a value or a place: slider, reorder landing, a committing swipe action) go only by where the finger is, never a fast throw, and settle smoothly; all already did. Owner refined it on 2026-12-14: opening and closing gestures, such as swiping a dialog or panel down, keep their flick. No behavior change.
- Changed: while a `[data-reorder]` list is being reordered every row is fully rounded (`data-reordering` on the list and its group): a segmented list's rows take the group corner from the lift until the dropped row has settled, so the lifted row and the end rows never show small or changing corners. No animated radius.
- Added: no novelty shapes (decision 0101): the page checker fails an Orion element clipped with `polygon()`, `path()`, `shape()`, `circle()` or `ellipse()` (`tests/fixtures/bad-novelty-shape.html`), `npm run check:words` bans the phrases, and the spec, shape and motion foundations and the skill say it.

Round 97 (decision 0102, the owner's answers to the Small Glass and Numbers quiz, 2026-12-14, branch `round97/glass-family-figures`): one family of small glass, and hero figures.

- Added: tokens `--s4-size-glass-small|medium|large` (28, 36, 44). The tooltip (small), the slider value chip and the fast-scroll letter bubble (medium), the jump pill and the chart readout (large) are one full pill with the one hairline, a least height (`min-block-size`, they grow with their words) and one type style a size; the shared rule is in `glass/glass.css`, which replaces each component's own size, padding, radius and type.
- Changed: the slider chip and the letter bubble leave with the tokens they come in with (the chip's calmer, delayed leave is gone); the letter bubble emerges by scale out of the rail instead of sliding; the chart readout is a 44 one-line pill, always in the DOM (`aria-hidden` while hidden) so it Emerges and leaves the same way, its series dot returning when there are several; the jump pill is 44 (was 48) and keeps a 48 touch target.
- Added: `.s4-amount` (components/amount/, data pack): hero figures with `.s4-amount-cur|whole|dec|unit|mark|delta`, `data-size="hero"`, `S4.amount.set` and `S4.amount.format`. Decimals are the same size and color as the whole part (the owner's note); the currency and unit are smaller and quieter; the change mark is a status tint with a chevron and an `aria-label`; the delta fades about two seconds after the roll and is said through `S4.util.say`. In the Showcase (Your Week) and the dashboard template (Cash On Hand).
- Added: page checker `figures.mjs` fails small glass off its three heights or not a full pill, and an amount whose decimals are smaller or quieter than the whole part; known-bad fixtures `bad-glass-size.html` and `bad-amount-decimals.html`.
- Build: data pack 42.0 to 43.0 of 44 KB; site css 43.7 to 43.8 of 44, core css 43.6 to 43.7 of 44, full js at 127.0 of 127 KB. No budget raised.

- Fixed: `.s4-jump-pill` (the "New Items" / "Back to Top" pill) is a `<button>` with no border reset, so browsers drew their default 2px outset border round it, a thick outline against "nothing is outlined" (decision 0023). The border is reset in `jump-pill.css`. The page checker and suite now fail any `.s4-*` button or link that shows the browser's outset, inset, groove or ridge border (`tests/fixtures/bad-ua-border.html`).

Round 99 (an amendment to decision 0099, the owner, 2026-12-14: "it's hard to tell if I actually copied it ... I want a clearer indicator that it was copied", branch `round99/table-copy-feedback`): clearer feedback in tables that copy.

- Changed: in a table with `data-copy-cells` or `data-copy-range` the row draws no hover or press layer; only the hovered cell shows its rounded layer (a keyboard-focused row keeps its focus layer, ticked rows their selected look). Nothing hovers while a drag selects a range, or over a fresh copy.
- Changed: a table's copy fills the copied cell, range or run of rows under its text in a stronger neutral (`on-surface` at 18%, 1.5 times the selection's opacity: no hue, never the screen's accent job; the owner picked it over no fill, the inverse surface and the accent's container) for 1.5 s, and a "Copied" pill says it: the tooltip (glass, its hairline edge, emerging from what was copied) with a check, "Copied", "Copied 9 Cells", "Copied 2 Rows", above what went (below at the top edge), inside the window, one at a time. Copied rows drop their selected fill and take the table's text colour meanwhile. The live region still says it; reduced motion shows both at once. The copy box and a field's Copy are unchanged.
- Added: `S4.tooltip.show(el, words, { icon, ms })` and `S4.tooltip.hide()` (core): the tooltip as a word that answers an act, describing nothing, gone after `ms` (1.5 s). Plain tooltips also stay inside the window's height now.
- Fixed: under reduced motion a table's copy shapes still faded (the reduced-motion rule lost on specificity); the fill and the range are now instant there.
- Tests: `tests/copy.mjs` part 2c (no row hover, no hover mid-drag, the pill's words, one pill, inside the viewport, gone after 1.5 s, the neutral fill, a default table keeps its row hover) and part 4 (every table behaviour with copying on: sorting, filtering, 10,000 virtual rows copied through `plain()`, checkbox, Shift and Ctrl selection, the selection bar, cells that edit, the row menu, a density dial, right-to-left).
- Build: the copy pack 7.95 -> 7.99 of 8 KB (room won inside it; the pill is core's tooltip), core js 39.8 of 40 KB, no budget raised.

Round 0090 (an amendment to decision 0099, the owner, 2026-12-14: "make sure when copying from a table that it looks nice, rounded corners", branch `round90/table-copy-shape`): tables that copy look like Orion.

- Changed: in a table with `data-copy-cells` or `data-copy-range`, a selected range is one rounded shape over its cells' rectangle (`.s4-copy-shape`, measured from the cells' boxes, inside the grid lines by `space-1`, `--s4-shape-list-segment`, the neutral selection fill, no row line across it) instead of a square fill per cell; one cell's hover and flash are the cell's own rounded layer; the keyboard's ring on a cell is a rounded ring inside that layer (`:focus-visible` only), concentric with a range, instead of the cell's square outline; a copied range or copied rows flash as one rounded shape per run of touching rows. State only; the text never moves. Forced colors: a Highlight outline on the same shape. Reduced motion: the copy flash (box and table) is instant.
- Tests: `tests/copy.mjs` proves the range is one element with a rounded fill covering exactly the selected cells' rectangle, the flash and the ring are rounded, copied rows flash as rounded shapes, and a default table draws no shape and no cell layer.
- Build: the copy pack is 7.99 of 8 KB (room won inside it: one mutation observer, no `getSelection` guards); core untouched. The Showcase transfers 335.1 KB of its 340 (324.5 KB before the copy pack, 334.1 KB with it: the pack's css and js 9.3 KB and its hooks in `core.js` and `table.js` 0.4 KB, nothing else).

Round 0088 (decision 0099, the owner's answers to the Copy Boxes lab, 2026-12-13, branch `round88/copy`): copy boxes, and tables that copy.

- Added: the copy pack (`components/copy/`, `orion.copy.min.css` and `.js`, budget 8 KB, 7.5 KB built). `button.s4-copy` is a copy box (label, value, icon; the whole box is one button: tap, click, Enter, Space, or Ctrl/⌘ C while it has focus and nothing is selected); after a copy it flashes once and its icon cross-fades to a check; long values wrap between their parts. `.s4-text-field[data-copy]` gets a trailing Copy once it has text (its place kept, so nothing shifts). `data-copy-all` copies a form or list one value per line, `data-copy-format="labels|row"` picks another single format, `data-copy-formats` (a rare opt-in) a menu of formats. `.s4-copy-list` (a batch), `.s4-copy-gen` with `data-copy-new` and `data-generate="password|id|code"` (generated text). API `S4.copy.text`, `toTSV`, `toHTML`, `write`, `copy`, `all`, `set`, `generate`, `renew`, `rows`, `formats`; event `s4-copy { text, ok, kind }`.
- Added: tables that copy, opt-in only: `data-copy-cells` (a tap on a value cell copies it, and neither selects nor opens the row), `data-copy-range` (a rectangle of cells by Shift+click, a mouse drag or Shift with the arrows), `data-copy-rows`, and `[data-copy-selection]` (copy the selected rows). Rows and ranges go as TSV and an HTML table, so they paste as a table in Excel, Google Sheets and Numbers. A table without these attributes is unchanged. `S4.table` gains `plain(row)` so rows that are not drawn copy too.
- Changed: `S4.util.copy(text, opts)` takes `opts.items` (a ClipboardItem list) and writes it in place of the text; still one call site, still never rejects. `check:clipboard` and the page checker also fail a direct `clipboard.write` (`tests/fixtures/bad-clipboard-write.html`); the page checker fails a copy box that is not a button or has no value or name (`bad-copy-box.html`). New `npm run test:copy` (`tests/copy.mjs`, in CI).
- Changed: full bundle budget css 66 -> 67 KB and js 124 -> 127 KB, and its network budget 325 -> 340 KB (it holds the new pack; decision 0099). Core, site and the other packs are unchanged and within their budgets.
- Added: the rule for exports (decision 0099): one format by default, a format menu only as a rare opt-in (no export built yet).

Owner review, 2026-12-13: the switch settles faster on release.

- Fixed: a switch knob turned solid only after every animation's `finished` promise, which WebKit settles late (issue 210), so on an iPhone it stayed glass and waited to shrink. It now turns solid by the clock, at 70% of the Ink travel, as the spring's tail starts.
- Build: round 0088 won the core script back to 39.7 KB of its 40 KB budget (no behavior change): `S4.theme()` and a container's `S4.theme(…, el)` read their dials from the shared lists, the dial checks of `mode`, `variant` and `surfaces` run once, scoped accents are collected in one pass, `S4.position` reads the direction once, and an unused parameter left `S4.transition`'s swap and roll parts.
- Tests: the suite parks the pointer in the corner before the mid-motion pass (the slider audit left it over a slider), so a hover left behind is never what the first rail motion's picture differs by.

Round 0086 (decision 0098, the owner's answer to the Glide Between Stops lab, branch `round86/magnetic-slider`): a held slider with stops is Magnetic.

- Changed: while a finger holds a slider with stops, the thumb, fill, gap and dots are drawn at the finger's stop plus 30% of its offset, gliding to the next stop at each midpoint and landing exactly on release; `S4.transition.chase` takes `n` and `at` for it. The page checker holds the pull (`bad-slider-snap.html`, `bad-slider-follow.html`).
- Fixed: `S4.motion.spring('follow')` was 0ms (the picker did not know Orion's own `follow` spring), so the 0096 chase was instant. `follow` is now 140ms; `npm run check:springs` fails any spring name that reads 0ms.
- Build: the minifier joins more line breaks, so the core script stays inside its 40 KB budget.

Round 0089 (decision 0100, the owner's new switch design, 2026-12-14, branch `round89/switch-colors`): the switch speaks in color, never glass. Amends 0097.

- Changed: the switch knob is no longer glass. Off and hovered (a pointer), pressed or travelling it is the on size (3h/4) at the off place (in the accent, see below); turning on it travels like that; turning off it keeps them until it arrives (`data-s4-moving`), then shrinks and turns to the off look. An on switch no longer grows on hover. Size is Morph, color State, travel Ink.
- Removed (unreleased in 1.3.0): tokens `--s4-glass-tint-opacity-knob`, `--s4-glass-blur-knob`, `--s4-glass-knob-line`, the knob's glass layer, and `check-glass`'s held-knob proof. Migration `1.3.0-switch-knob` rewritten.
- Changed: `switch.mjs` holds the knob to the on size and color from press to arrival in both directions, to the off look after arriving at off, and to never glass. Known-bad fixtures `bad-switch-knob-size.html`, `bad-switch-knob-color.html` (was `-solid`), `bad-switch-knob-stuck.html`, `bad-switch-knob-glass.html`.
- Changed (the owner's answer, 2026-12-14, "Accent knob"): the hovered, pressed or travelling off knob is the on size in the accent (`primary`), not `on-primary`, which was invisible on the off track (1.00:1 light monochrome, worst 1.04:1 over accents). Checked, the knob is `on-primary` on the primary track, travelling to the on side included; turning off it stays the accent at the on size until it arrives, then shrinks to the off knob. One rule: the knob's color follows the track's state.
- Added: `check:accent` proves the `primary` knob 3:1 on the off track in monochrome and every accent scheme (worst 4.55:1, light #9bc322 vibrant; monochrome 16.21:1 light, 12.63:1 dark) and that the `on-primary` knob fails the same sweep. `switch.mjs` holds unchecked-and-touched to `primary` and checked to `on-primary`; known-bad `bad-switch-knob-checked.html` added, `-color` and `-stuck` rewritten.

Round 0083 (decision 0097, the owner's answers to the Glass Places lab, 2026-12-12, branch `round83/glass-places-build`): glass on what lies over content, and the held switch knob.

- Changed: the switch knob is clear glass at the on size (3h/4) while it is touched or travelling, and the solid knob of today at rest: off grows to the on size, travels as glass and turns solid when it settles; on stays the on size, travels as glass, then shrinks and turns solid on arrival. The handle is one 3h/4 box that scales (Morph) and travels by `translate` (Ink); `data-s4-moving` (set by `core.js`) keeps it glass through the travel. Press no longer grows it to 7h/8; hover keeps its small growth. Solid in forced colors, reduced transparency, high contrast and without `backdrop-filter`.
- Changed: the selection bar floats: `.s4-selection-bar` is a glass bar near the bottom at its own fixed size, a child of `.s4-app-body` after the content (above the nav bar on a phone, centred over the content pane, at most `--s4-selection-bar-max` wide, on a wide window), emerging from the bottom. It no longer lives in the top app bar (the Showcase, the data table and gallery templates moved it; migration `1.3.0-selection-bar-floats`).
- Changed: the chart readout (`.s4-chart-tip`) is glass. A pinned FAB (`.s4-fab[data-fixed]`) steps out while a selection bar shows, so two glass layers never stack in one corner.
- Added: `.s4-jump-pill` with `S4.jumpPill()` and `data-jump` ("New Items", "Back to Top"), `.s4-media-overlay` with `.s4-media-chip` and `.s4-media-bar` (caption, counter and play strip over a picture), `.s4-index` with `.s4-index-bubble` (fast-scroll index letters, a glass bubble the shape of the slider chip), all in the `inputs` pack (32.9 of 35 KB), and a map-overlay pattern page (`components/map-overlay/`; no map component) in the spec and the skill.
- Added: tokens `--s4-glass-tint-opacity-knob` (65%, dark 72%), `--s4-glass-blur-knob` (5px), `--s4-glass-knob-line` (70%), and a `check-glass` proof that the held knob is 3:1 against its track in every scheme (worst 3.34:1 light, 3.29:1 dark).
- Added: page checker and suite audits `skill/orion/scripts/switch.mjs` (the knob stays the on size and glass from press to arrival, solid at rest) and `floating.mjs` (a selection bar docked in a top bar, a floating surface that is not glass), with known-bad fixtures `bad-switch-knob-size.html`, `bad-switch-knob-solid.html`, `bad-selection-docked.html`.

Round 0082 (decisions 0095 amended and 0096, branch `round82/slider-fixes`): two slider bugs from the owner's iPhone.

- Fixed: the slider's value chip is centred over the thumb again, also at 100% (it was pushed inward and sat left of the thumb); it may reach past its row or card. Only the screen's edge holds it back: it shifts in to keep `--s4-space-2` from the visual viewport (`--_sh`). The `--_cs` clamp is removed from `slider.js` and `slider.css`. The page checker and suite fail a chip more than 1px off its thumb at the start, middle or end (`tests/fixtures/bad-slider-chip-off.html`) or cut by the screen (`bad-slider-chip-cut.html`, with `ok-slider-edge.html` proving a slider flush to the screen stays on it); `bad-slider-chip-out.html` is gone with the withdrawn rule.
- Fixed: a slider with stops lagged a fast drag (up to six stops behind): each stop restarted the 250ms ink glide. While the finger moves, `slider.js` now chases the thumb, fill, gap and stop dots each frame with the new `S4.transition.chase` (a frame loop on the new `follow` spring, 35ms critically damped, retargeted with the speed it has, ending exactly on the stop); tap and keys keep the full glide. In WebKit (iPhone) the old transition never moved while the value changed every frame: a transform transition whose last change is still pending restarts from its start. The bubble's glass and number no longer wait for the press Emerge once the finger moves (full opacity every frame, `bad-slider-chip-late.html`). Thumb, fill and gap move in step (the fill is placed by the handle at rest, `--_bar-w`; a press no longer starts a second glide on the fill; `bad-slider-fill.html`). The audit drags across all stops in about 150ms and fails a lag over 2 stops or a late landing (`bad-slider-lag.html`).

Round 0080 (decision 0095, the owner's answers to the Touch Glass lab, 2026-12-12, branch `round80/slider-revert`): the round 0077 glass slider thumb is scaled back.

- Changed: the slider is the round 0071 slider again (decision 0093 as first built): the thumb is the solid vertical bar, narrowing to 2dp while pressed, and never glass. Kept from round 0077 and nothing else: the value chip (`data-label`) is standard floating glass (tint 75%, blur 8, saturate 150%, one `--s4-glass-edge-line` hairline, `on-surface` text; its number in `.s4-slider-value` never scales), it sits close above the thumb and slides along the track just far enough to stay inside the slider's row at both ends, the row's own value (a heading's output or an `<output for>`) fades while the chip shows it so the value never shows twice, and the number never rolls while the thumb is held. The roll is calmer everywhere (a third of a line, the fade leading, about 90 to 120ms).
- Removed: `--s4-glass-held-line-opacity` (it only served the glass thumb; added in this unreleased version, so no migration entry), the glass thumb's `check-glass` proof, and `tests/fixtures/bad-slider-round.html`. Touch glass on moving parts (switch knob, nav tabs, button groups, range thumbs, reordered rows) is not adopted; the lab stays in `explore/` as a record.
- Added: `tests/frames-slider.mjs`, a 390-dark contact sheet of a held slider (press, held, drag, release) in CI's WebKit job, printed into its log with `--log`. The page checker and suite (`skill/orion/scripts/slider.mjs`) fail a held thumb that turns to glass (`tests/fixtures/bad-slider-glass.html`), a value chip that leaves its slider's row at either end (`bad-slider-chip-out.html`), a number that rolls while dragging (`bad-slider-roll.html`) and a value shown twice (`bad-slider-twice.html`).

Round 0076: rounds 0072 to 0075 integrated, and the spec made current.

- Changed: `docs/spec.md` is the one current rulebook (0093 and 0094 in); CLAUDE.md's "Rules that are easy to break" is a short list that points to it.
- Fixed: the public API snapshot (`components/api.json`, which `check:api` guards from the next release) now records names defined in object literals and under a documented `S4.x.*`: `S4.util.copy`, `release`, `land`, `onLayoutChange`, `say`, `multiselect`, `S4.theme.audit`, `S4.transition.scrim`, `restore`, `S4.icon.set`, `S4.desktop.regions` and the rest (`scripts/api.mjs`, `docs/framework.md`).
- Fixed: docs that disagreed with the code: the medium-contrast glass tint (86%) and the FAB tints in `glass.md`; a doc tab's label as the sixth truncation place (0058, `accessibility.md`); the reasons `check:words` prints; Emerge, not "pop", in `SKILL.md` and `philosophy.md`; later amendments in the decisions index; the two hairline tokens described apart.
- Fixed: the mid-motion checker took a date or select field's own hover (drawn round the whole field, which Firefox can finish before the first held frame) for a snap (`mid-motion (select opening, 0%)` on the date picker's Due Date, seen in CI's Firefox job in rounds 0072 and 0076); the pressed control's own box is now its field's box, as the focus box already was (`skill/orion/scripts/midmotion.mjs`).
- Fixed: the extended FAB's room observer (round 0072) looped in WebKit at 320 wide with text at 200% (`ResizeObserver loop completed with undelivered notifications` in reach's `reflowz` on the motion page): it now measures again only when the parent's width changes, in the next frame.
- Added: `tests/frames.mjs` shows a select closed by a tap (no ring on its field) and with keys (its field rings), and prints its menu's backdrop filter at rest.

Round 0071 (decision 0093, nothing just changes, owner approved 2026-12-10, branch `round71/nothing-just-changes`).

- Added: `S4.transition.swap(el, to)` cross-fades words or an icon in place (State), and `S4.transition.roll(el, value)` rolls the digits of a number that change, up or down (Switch at digit size, tabular figures, clipped so nothing re-wraps; reduced motion and off-screen elements are set at once; the final text is what screen readers read). `S4.icon.set` cross-fades by itself once an icon is drawn. No new motion pattern.
- Changed: nothing just changes (decision 0093). Button toggle labels, the copy button, chart and table toggles, selection counts (tables, lists, direct), filter badges and counts, board lane counts, the tag field's counter, the pricing period, month and date picker titles, the top bar's title, form status, rating words, the select's trigger, swatch names and every icon swapped through `S4.icon.set` (password, code copy, combobox, maximize) now cross-fade or roll. Typing, reduced motion and large data refreshes stay instant.
- Changed: a slider's value label rolls, and a discrete slider (`data-stops`) glides to the nearest stop on the ink spring (the one exception to 0052(4)). Its tracks moved into `.s4-slider-track` and its handle into `.s4-slider-thumb` (`migrations/1.3.0.json`).
- Added: the page checker and suite fail a toggle whose words change with nothing moving (`skill/orion/scripts/swap.mjs`; `tests/fixtures/bad-swap.html`).
- Size: the color kit moved out of core into `m3color.js` (loaded only with a seed), so core JS is about 39.3 of 40 KB gzip with the new motion; core CSS 42.9 of 44.

Round 0069 (decisions 0090 and 0091, the owner's picks in the Dialogs and Motion lab, 2026-12-09).

- Changed: one liquid material for glass and ink (decision 0091). A new pattern, **Emerge** (`S4.transition.emerge(el, { open, from })`, tokens `--s4-motion-emerge`, `-emerge-calm`, `-emerge-content`), replaces Follow, Pop and Rise: glass grows out of its cause (a button, the FAB, or the edge it lives at) by transform, on a layer behind its content, the far edge leading on the ink spring with ink's small overshoot; its content never scales and fades in behind, rising 4px (a menu's items in turn); leaving runs on the calm spring, content first. How far it grows scales with its size (14%, 4 to 44px); `data-energy` and reduced motion (fades only) apply. Menus, selects, the date picker, combobox, color field, tooltips, rich tooltips, snackbars, dialogs, panels (including from the FAB), the site's phone panel and chat messages use it. At rest the surface draws its own glass and its one device-pixel line (0088) again. Switch rides the ink spring. Eight patterns now: State, Ink, Morph, Bend, Reveal, Emerge, Switch, Loop (`docs/foundations/motion.md`).
- Changed: questions hang from what asked them (decision 0090). From 600 wide a question a button asked is anchored to that button like a menu, with no scrim and the floating glass tint; it holds focus, and Escape, Back or a click outside is Cancel, with focus back on the button. `S4.dialog.open(id, { anchor })` names the button; without it the button of the click that opened it (a menu item's question hangs from the menu's button). Under 600, and on every width for a question nothing on screen asked, it is the bottom card. Never centred.
- Added: page checker and suite rules, each with a known-bad page: a scaled text or content, an animated size, glass growing from the wrong side, and a glass entrance that is not Emerge (`midmotion.mjs`, `check:motion`; `tests/fixtures/bad-emerge-scale|size|side|plain.html`); an unanchored question a button opened and a centred question (`skill/orion/scripts/question.mjs`; `bad-question.html`, `bad-question-centre.html`).
- Deprecated: `S4.transition.follow`, `pop`, `rise` and `tip` are aliases for Emerge until 1.4.0 (`migrations/1.3.0.json`).
- Removed: `S4.transition.drop`, `unfold`, `slide` and `containerTransform` (aliases since 1.2.0), and the twelve retired glass edge and glow tokens of decision 0088. `S4.position` moved from the menu into core (same API).
- Added (from the Bank Reconciliation app, issues 170 to 174): tokens for an app that draws Orion's patterns without `orion.js`: `--s4-motion-emerge-delay`, `--s4-motion-switch`, `--s4-motion-switch-fade` (GitHub #3), travel tokens `--s4-travel-emerge`, `-emerge-cross`, `-emerge-content` and `--s4-travel-switch` that follow `data-energy` and are no movement under reduced motion (GitHub #14), and `--s4-motion-hover-delay`, the tooltip's own delay (GitHub #16); a CSS-only recipe for Emerge in `docs/foundations/motion.md`.
- Added: `--s4-size-hairline`, the glass line's device-pixel width, public (`--_hair` stays as its alias; GitHub #7), and `.s4-glass[data-glass-scope="self"]`, glass for the surface alone with no roles remapped inside (GitHub #15).
- Size: the core runtime grows from 39.2 to about 39.7 KB gzip (budget 40), with room won back in the motion runtime; still within 5% of its budget (issue 148).

Round 0075 (decision 0094): writing tools and a lighter font for apps.

- Added: 26 icon names for a text editor's toolbar, in all three sets: `bold`, `italic`, `underline`, `strikethrough`, `heading`, `quote`, `code-block`, `unlink`, `list-bulleted`, `list-numbered`, `checklist`, `indent`, `outdent`, `align-start`, `align-center`, `align-end`, `align-justify`, `text-color`, `highlight`, `clear-formatting`, `table`, `horizontal-rule`, `redo`, `comment`, `mention`, `emoji` (with the existing `code`, `link`, `image`, `undo`, `attach`). Solar has no text alignment, bullets, indent, outdent or text color, so Orion draws those in Solar's own linear duotone style (`components/icons/solar-text.json`). The lists, `indent`, `outdent`, `align-start`, `align-end` and `redo` mirror in right-to-left. They load from `icons-solar.js` on first use, so `icons-app.js` and its 28 KB budget are unchanged. New reference page `components/icons/icons.html` (every name, the writing tools first, which mirror) and `components/icons/README.md`.
- Added: `inter-app.woff2`, Inter for the lean bundle: Latin, Latin Extended, punctuation, symbols, weights 400 to 900, tabular and lining figures, small caps and the other features Orion's CSS uses (plus case, zero, fractions), 109 KB instead of 161 KB. `orion.core.min.css` draws with it and the app templates preload it; `orion.css`, `orion.min.css` and `orion.tokens.min.css` keep the full font, and an app that needs more loads `inter-variable.woff2` (typography.md, "Inter for apps"). A lean page's font budget falls from 170 to 118 KB (`APP_BUDGET.font`).
- Added: `npm run check:font` (part of `npm run check`): fails a lean or site template, or the runtime it links, that uses a character its Inter subset lacks while the full Inter has it, a subset file that does not match its ranges, or a lost feature; proved by `tests/fixtures/bad-glyph.html`.

Framework apps are first class (round 0069, branch `round69/apps`): the issues the owner's Bank Reconciliation app (React, a single-file Vite build, `orion.core.min.css` and a brand file, no orion.js) filed on GitHub, logged as issues 180 to 189.

- Added: `orion.tokens.min.css` (tokens and their modes, the dials and the base layer only, 15.6 KB gzip, budget 17 KB in `scripts/budgets.mjs`) for an app that draws its own elements from Orion's rules, the first step of moving an app to Orion; core replaces it once components arrive (GitHub #6, issue 182). `docs/framework.md` and the skill describe the steps.
- Added: `orion.input.min.js` (718 bytes, 0.4 KB gzip) sets `data-s4-input` and `data-s4-focus` from the last key or pointer for an app with no orion.js, so a text field rings only after keyboard use; core.js does the same and whichever loads first installs the listeners once (`window.__s4input`) (GitHub #12, issue 187).
- Changed: the base layer leaves an app's own markup alone (GitHub #5, #11; issues 181, 186). An inline `<svg>` is no longer made a block (`img` and `video` still are); `overflow-wrap: anywhere` applies to headings, paragraphs, list items, labels and the like only inside elements with an `s4-` class (the app shell, a site, a component), and no longer to every `th` and `td` (`.s4-table` keeps its own rule); tabular figures are on `.s4-num` (and `.s4-num` table cells), number fields, `output` and `time`, no longer on every table, input and select, nor on `.s4-table` or a text field as a whole, so Inter's wide tabular hyphen no longer spaces "Pre-authorized". The reach suite (long320, reflowz) proves no word splits.
- Changed: a checkbox is a rounded square and only a radio is round (GitHub #8, issue 183). Its corner follows the corners dial and stops well short of a circle: 28% of the box on round, a third of the control's corner on soft and firm, never sharp. The page checker and the suite's dial pass fail a round or sharp checkbox (`tests/fixtures/bad-checkbox-round.html`).
- Changed: a selected filter chip is `secondary-container` with `on-secondary-container`, not the primary fill, so in a row of many chips it is never louder than the one filled main action (GitHub #9, issue 184; 0068, 0070, 0082). The page checker still counts a pressed chip at rest in any accent fill.
- Added: dense glass (GitHub #10, issue 185). Opt-in only: glass marked `data-glass="dense"` (a menu or popup whose items are sentences, over busy text) takes `--s4-glass-tint-opacity-dense` (90%, `-dense-phone` 96% under 600 wide); nothing turns dense by itself, so every other glass keeps 75%. `check-glass` proves text and items on it.
- Changed: the gray dial is a light-mode temperature (GitHub #17, issue 189, the owner's call): under warm and cool, dark mode keeps the pure grays (cool dark `surface` is `#0e0e0e` instead of `#0b0e13`), and `npm run check:gray` fails a dark role with a hue; only the accent's tinted surfaces mode colors dark surfaces (`docs/issues/img/2026-12-09-cool-gray-dark.png`). The skill never picks `warm` or `cool` itself: `pure` unless the person asks for a warmer or cooler gray (the dial row, the pairings and the example no longer steer by kind of app, and every template and the hub's template cards are on pure gray; the dial is shown only in the brand trial, the gallery's dial section and the Showcase's settings).
- Fixed: the page checker on a single-file build (GitHub #4, issue 180). It lints only the app's CSS: Orion's own `@layer s4.*` blocks (the bundle, a brand file, whatever the build inlined, with or without the banner) are taken out; `#0000`, `#00000000` and any fully transparent hex are transparent; it loads `playwright` or `playwright-core` and starts Playwright's Chromium or any installed one (`--chromium=<path>`, `S4_CHROMIUM`, `CHROME_PATH`, Playwright caches, a system Chrome; `skill/orion/scripts/browser.mjs`). `npm run test:checker` builds a single-file page from `tests/fixtures/single-file.src.html` and expects exactly its one app error.
- Fixed: the clipboard rule (GitHub #13, issue 188). The page checker and `npm run check:clipboard` match only a call on the clipboard (`navigator.clipboard.writeText(`, `clipboard?.writeText(`, `clipboard['writeText'](`), not a library's own `.writeText(`, and accept the legal-comment marker `/*! s4-clipboard-helper */`, which minifiers keep, as well as the old one; the exempt call is the one nearest the first marker, so a one-line minified bundle works. Known-good fixtures `ok-clipboard-library.html` and `ok-clipboard-minified.html`.
- Changed: `migrations/<version>.json` may list `fixed_github` (GitHub issue numbers), and the upgrade script flags an app's "Orion issue #N" workaround as possibly unnecessary when N is in it.

The owner's 1.3.0 motion review on the iPhone (round 0070, branch `round70/motion-fixes`, issues 190 to 193).

- Fixed: nothing re-wraps while it changes size (issue 190, decision 0072). The extended FAB's label is a one-column grid at its full measured width (`--_label-w`), clipped by the width that animates, so "New Note" no longer breaks letter by letter as it unfolds; a chip leaving keeps its line, and a tag field's chip takes its gap with it (the chips' box is `display: contents`, so the gap was read as 0 and the next chip jumped 8px after the motion). The page checker now folds and unfolds every extended FAB and fails a text with more lines mid-motion than at either end (`tests/fixtures/bad-fab-fold.html`).
- Changed: Bend is a hinged chevron (issue 191). `chevron-down` and `chevron-up` are drawn as two arms (`.s4-arms`, every icon set) that swing in the plane about their joint, pass through a straight line halfway and land on the opposite chevron, strokes constant; `--s4-bend: 1` sets it (accordion, select, combobox, table sort and row expand). `--s4-motion-bend` rides the ink spring. No `rotateX` or `scaleY` anywhere in Bend: `check:motion` fails `rotateX`, `rotateY`, `perspective` and an upside-down scale (`tests/fixtures/bad-bend-flat.html`). The filter's descending arrow turns in the plane.
- Fixed: Switch clips its views to the box they switch in (issue 192). While `S4.transition.sharedAxis` or `enter` runs, the parent carries `data-s4-switching` (`overflow-x: clip`). The page checker now switches every tab and presses controls marked `data-s4-moves`, and fails text or a picture painted outside the switch box at 25/50/75% (`tests/fixtures/bad-switch-clip.html`).
- Fixed: a select's list hangs from its field (issue 193): it starts at the field's start edge (not the inner trigger's, 12px in), is at least the field's width, sits below with the standard gap or above when there is no room, and keeps no transform when it lands. The page checker opens every select and fails a list off its field (`tests/fixtures/bad-select-place.html`).
- Size: the minifier drops a `;` before `}`, which wins back room in every bundle; the core runtime is 39.98 KB gzip of its 40 KB budget, within 5% of it, so the next round wins room back before it adds to core.

Three Safari fixes from the owner's iPhone (round 0072, branch `round72/safari-fixes`, issues 200 to 202; seen only in WebKit, which CI's `browsers (webkit)` job now exercises with real taps).

- Fixed: an extended FAB at rest is icon, gap and its words on one line (issue 200). Safari measured the label's width before Inter had loaded, from a narrower face, and "New Note" landed on two lines in a column too narrow for it. The label's words never wrap now (`white-space: nowrap` at rest and mid-motion); their one-line width is read with a Range (which a clip or a fold does not change), rounded up, and read again when the fonts are ready or a face loads, when the text, the FAB's room or a type dial changes. Only a label too long for the room it has wraps (`data-s4-wrap`, set by `fab.js`). `S4.util.onLayoutChange` now also runs when a font has loaded. The page checker and suite fail a label on more than one line at rest that fits on one (`tests/fixtures/bad-fab-rest.html`).
- Fixed: no focus ring inside a popup a finger opened (issue 201). A menu, a select's list or a listbox puts focus on its first or chosen item from script, and WebKit counts that as `:focus-visible`, so a thick ring sat round the first option. While `data-s4-input` is `pointer`, what is inside a menu, listbox or popover draws no ring (base.css, `s4.utilities`); the first navigation key brings it back. The page checker and the suite (phone, with real taps where the engine has touch) tap every popup opener and fail a ring on what got focus (`tests/fixtures/bad-tap-ring.html`).
- Fixed: leaving, a glass surface's words go before its glass (issue 202, decision 0091). Emerge now fades the content first on the surface's own glass, standing still, and only then hands the glass to its layer to shrink and fade; in WebKit a moving layer with a backdrop filter stopped drawing at once and left "Personal, Work, Travel" painted over the field below. Every Emerge surface (menus, selects, pickers, tooltips, snackbars, questions, panels). The mid-motion checker fails a word that still shows while its glass shrinks or fades (`leaveFrame`, `tests/fixtures/bad-leave-glass.html`).
- Added: `tests/frames.mjs` holds these three too (the FAB at rest after folding and unfolding, a select opened by a tap, the select closing in two halves) and prints what it measured; with `--log` (CI's WebKit job) it also prints the contact sheet into the job's log, where it can be read when the artifact cannot be downloaded.
- Size: room won back for these fixes in core (one set of input listeners, smaller motion helpers) and the minifier, which now also joins a line that starts with a word after `)`, `]`, `}` or a string wherever the script still compiles (else it keeps the line break): core stays inside its 40 KB.

The WebKit Escape flake (round 0073, branch `round73/escape-flake`, issues 210 to 212).

- Fixed: a transition is done when its animations reach their end by the clock, not when the browser settles their `finished` promise (issue 210). WebKit settles `finished` only at its next animation update, which a loaded machine put off for half a second or more: a list put away with Escape (combobox, time field, tag field) stayed open, faded to nothing, over the page, and CI's `browsers (webkit)` job failed `opener "...": Escape did not close what it opened` now and then. Every pattern that settles a surface or a view (Emerge, Reveal, fade, shift and enter) now settles that way, so menus, selects, pickers and views put themselves away on time in every engine; a cancelled animation (a newer transition took over) still settles false. The suite's opener audit waits for what Escape promises (the opener says closed and the popup has gone, at most 2s) instead of a fixed 650ms.
- Fixed: a list that is opened again while it is still going away turns round instead of being left on screen with nothing to put it away (`S4.listbox`, issue 212).
- Fixed: the time field's Show Times button opened its list and the field's blur closed it at once when the cursor was in the field (issue 211); focus on the button, or in the list, keeps it open, as the combobox does.
- Size: the core runtime stays inside its 40 KB budget (40915 of 40960 bytes gzip, 45 bytes more headroom than before): Emerge's cause lost a second search for the nearest edge that always gave the same side as the first, and fade, shift and the scrim are shorter. Still within 5% of the budget, so the next round wins room back before it adds to core.

## [1.2.0] - 2026-12-06

Rounds 0059 to 0068 (decisions 0067 to 0088: dial values, one accent job, the lean bundle, the name Orion, window controls, the two QA passes, versions and upgrades, selecting several, a softer glow (since replaced by flat glass, 0088), real requests and headroom, a neutral Ink Track, tables at common widths, getting past the chrome, quieter accents, the Desktop Check, a search button that takes the cursor, flat glass) and the fixes from reviews 5 and 6. Released 2026-12-06 with no review 7 (owner's call); what is still open is under Known limits below. No git tag is needed (decision 0075).

Review 6's items, workstream B (round 0068, issues 160 to 166).

- Fixed: the hub passes its own page checker (issue 160): one filled action on the first screen (See the Templates and the preview's Share neutral, Plan a Run elevated, no chip pressed at rest), Title Case group names ("Navigation and Shell", "Containment and Data") and component titles ("Expand in Place", "Direct Manipulation", "Small Rewards", "Command Palette"). `npm run test:pages` now checks `index.html` and `components/index.html` too.
- Added: a page-checker warning for an accent tonal, elevated or text button in the filled main action's own row or bar (decision 0085; `tests/fixtures/loud-beside.html`). Fixed with it (issue 161): Relay's Add Note and Customer, the Sign In of the pricing and blog headers, the docs header's GitHub link, the landing header's Your Plants, the second buttons of the blog, landing, pricing and site heroes and contact rows, sign-in's Forgot Password?, the brand trial's Skip and the Showcase's button row take `data-color="neutral"`. A neutral tonal or elevated button inside an accent band or a featured plan keeps the page's neutral fill and text (the band remapped only its text, 1.01:1).
- Fixed: Parley on a phone reaches every command (issue 162): under 600 its top app bar shows Search And Commands (the palette) and More Options (Next Untranslated, Language and Files submenus, Save, Export), built from the same `S4.commands`; from 600 the title bar, menu bar and sidebar hold them.
- Changed: `S4.theme({ density: 'roomy' })` warns and writes nothing on an app (roomy is for `body.s4-site`, decision 0056), and `save` takes a storage key, `true` or `false`; anything else warns and saves nothing (issue 164).
- Fixed: the upgrade report lists under "Removals to do by hand" only names the app uses; retired names it never wrote share one line (issue 166). The 1.2.0 migration describes the glass line in the glass's own text color, not "neutral", and `npm run check:words` bans the old wording in `migrations/` too (issue 165). NEXT, PLAN, the README phase table and this intro caught up with round 0067 (issue 163).

Review 6, workstream A (round 0068, issues 145 to 148).

- Fixed: Back (the browser's Back, a phone's Back gesture, a mouse's back button) with a dialog, the palette or a panel open moved the view behind it and left the layer up (issue 145). It now closes the topmost layer as Cancel, focus goes back to its opener, and the address and the view stay; Forward does the same. Built once in `dialog.js`; a layer adds no history entry. Draft decision 0089; `tests/back.mjs` proves it on the Showcase at 390 and 1280.
- Fixed: the mid-motion proofs `bad-motion-late` and `bad-motion-grip` were not caught every time (issue 146): the rail's fallback timer could drop the tree while the end picture was being taken, so the picture already showed the drop. While the end picture is taken the page's own timers wait with the end events, then run in order. Proven by 10 runs of `test:checker` beside two busy loops, and by 4x CPU throttling.
- Changed: CI runs the dial presets in WebKit at 390 dark too (issue 147): `tests/suite.mjs --dials-only --dial-modes=phone-dark --browser=webkit`.
- Known limit: six budgets stay within 5% of their limit and apps load the full Inter (issue 148); see the issue log.

Flat glass: one even line (round 0067, decision 0088, the owner's answers to the Flat Glass Edge lab).

- Changed: every glass surface ends in one line, `--s4-glass-edge-line` (first a neutral device pixel, ink 20% on light glass and white 16% on dark; see the fix below). Floating glass (menus, tooltips, snackbars, FABs, floating toolbars, panels, dialogs, the palette, an app's own `.s4-glass`) draws it all the way round, following the corners; docked bars (the scrolled top bar, the site header, the nav bar, a docked toolbar, an overlay rail) draw the same line on the edge that faces the content, from one rule. The lit rim top and bottom, the glow, the edge shade and the lightness flip are gone (replaces the edge of decisions 0029 to 0031, 0033, 0034, 0036, 0037 and 0080). The tint, blur and color boost do not change.
- Fixed: the line could not show on a light FAB in dark mode (issue 141, decision 0088 amended): a fixed white line is the same as a light FAB. The line is now drawn in the glass's own text color (`--s4-glass-edge-line` is `color-mix(in srgb, currentColor 20%, transparent)`, defined in `glass.css`): a light line on dark glass, a dark one on light glass and on a light FAB. `edgeAudit` fails floating glass whose line is less than 1.2:1 from its own glass (`tests/fixtures/bad-edge-color.html`). Issue 141 first also made the line one CSS pixel at 24%, after a report that turned out to be the Claude app's in-app browser (Safari drew the line as intended); that read as too prominent (issue 144) and is undone: the line is one device pixel again (1px, .5px at 2x, a third at 3x) at 20% on light glass and 17% on dark glass (scaled by the line color's own lightness), so it reads as the first build's 20% ink and 16% white, 1.27 to 1.64:1 from its glass. A Glass Clarity lab (`explore/review-glass-clarity.html`) asks the owner whether the tint should be clearer; the tint is unchanged.
- Removed: `components/glass/glass.js` (it only measured heights for the glow) and the per-component `--_glass-h`. Retired, kept as aliases with no effect until 1.3.0 (`migrations/1.2.0.json`): `--s4-glass-edge-width`, `-edge-scale-standard`, `-edge-scale-large`, `-edge-top-alpha`, `-edge-side-alpha`, `-edge-bottom-alpha`, `-edge-lift`, `--s4-glass-glow-alpha`, `-glow-shade-alpha`, `-glow-flip`, `-glow-size`, `-glow-ratio`.
- Changed: the page checker and the suite run `edgeAudit` (floating glass with a rim, a glow, a shade or a line on only some sides fails; a docked bar with more than its one line fails) instead of `glowAudit`; `tests/fixtures/bad-edge.html` replaces `bad-glow.html`. Core CSS is 0.8 KB smaller gzipped (42.8 to 42.0), core JS 0.15 KB (38.2 to 38.1), the site CSS 0.8 KB (42.9 to 42.1).
- Added: a Flat Glass step to the iPhone and Desktop checks.
- Fixed: solid glass still drew its line in some ways of asking for solid glass (issue 142): the default line strength outweighed `data-contrast="high"` and `data-glass="off"`, and the system's own high contrast (`prefers-contrast: more`, Increase Contrast on an iPhone) never turned it off. The line is gone wherever the glass is solid; `edgeAudit` fails a line on solid glass (`tests/fixtures/bad-edge-solid.html`) and the reach suite has a `contrast` pass. The owner's "broken" iPhone glass was Increase Contrast, which makes all glass solid by design.
- Fixed: the mid-motion check failed on CI's slower runner (issue 143): Chromium runs with LCD text off in the suite and the page checker, pixels compare by lightness, motion made with `element.animate()` is held from its first frame, the pictures before and after wait for the page to hold still, the end picture is taken before the page hears the motion end, a hover fade is read at where it is going, and an opener's own open look and words written into a live region are not counted as motion. Two real glitches CI's fonts showed are fixed: Parley's account keeps its width when the rail collapses (Settings no longer jumps), and a rail section's space under its title opens with the reveal. Issue 128's template fixes, undone by a merge, are back.
- Fixed: the dial pass measured contrast mid-crossfade when a view change stepped the rail's action down or up (a flaky 2.67:1 on "New Note"); it now waits for every finite motion to arrive before measuring a view or an open overlay.
- Fixed: `upgrade.mjs --write` failed on the unescaped `sharedAxis(` pattern in `migrations/1.2.0.json`.

Motion fixes from Parley and a motion sweep, and a search that takes the cursor (round 0067, decision 0087, issues 134 to 140).

- Fixed: a folder's guide line in a tree showed only after its reveal had ended (issue 134). Reveal clips only the axis that grows, so what sits beside the box (a guide line, a focus ring, a round end) shows from the first frame.
- Fixed: the rail's resize grip lit its accent line while the rail collapsed or expanded (issue 135); rows, the main action and the highlight lost their round ends to the moving edge (issue 136); the trees in the rail (Languages, Files) stayed fully shown and dropped out after the collapse, and came back at once on expand (issue 138). Rows now shrink with the edge and stay pills, only a label keeps its expanded width; trees fade with the labels and step out after the motion; the grip is never held.
- Fixed: opening or closing a page swapped the bar's title, Back and a phone's nav bar at once at the crossover, and a view's pinned FAB left the screen for the length of the motion (issue 139). They now fade with the views; `S4.transition.sharedAxis` takes a sixth argument (`along`), and a view that holds a `[data-fixed]` FAB is moved by its parts.
- Fixed: the website kit's component page did not load the accordion's script, so its FAQ snapped (issue 140).
- Changed: the person's own click or tap on a search button (`[data-palette]`) puts the cursor in the palette's box, on a phone too (decision 0087, amends 0049; issue 137). A script's `S4.palette.open()` still does not.
- Added: the mid-motion check (`skill/orion/scripts/midmotion.mjs`, page checker and suite) catches four more glitches: something that appears or disappears after the motion (`late`), something that changes at once before it moves (`snap`), a round fill cut square by a moving edge (`shape`) and a grip, divider or focus ring that shows only mid-motion (`affordance`); tree folders and rail sections join the motions it drives; known-bad pages `bad-motion-late`, `-snap`, `-shape`, `-grip`. `skill/orion/scripts/cursor.mjs` (page checker) fails a field that takes the cursor when anything but a search button opens it, and a search button that does not (`bad-cursor.html`).

Fixes from the first WebKit and Firefox CI run (round 0067, issues 123 to 129; no public API change).

- Fixed: in WebKit a closed menu could stay on the page as a small glass box when its `popover` attribute was added by script (issue 123); `.s4-menu` and `.s4-rich-tooltip` now hide themselves when closed.
- Fixed: printing a virtual data table drew every row (a page about a million pixels tall, blank sheets from the spacers, a ResizeObserver loop in WebKit); paper keeps the rows that are drawn and hides the spacers, and a table's columns are laid out in the frame after a resize (issue 124).
- Fixed: in Firefox one-word breadcrumbs split across two lines; crumbs set no letter spacing of their own, which Firefox sizes exactly (issue 125).
- Fixed: a ring grows round its value and label when they need more room (text at 200%), instead of spilling into its neighbour (issue 127).
- Fixed: the upload reference page's example ran before Orion booted in Firefox, and its pretend server kept reporting progress after a file failed (issue 126); the blog's covers, sign-in's hero word and Proof's total fit their boxes in wider fallback faces and at large text (issue 128).
- Changed (tests): the suite's swipe check works in WebKit, the reduced-motion pass runs in every engine (the `browsers` job now does 236 page runs per engine), `SUITE_DEBUG=1` prints a whole error, and the scroll-edge cue is read where it settles (issue 129).

Fixes from the owner's Desktop Check in the Electron shell on Windows (round 0067, decision 0086, issues 130 to 133).

- Changed: a window control's mark is 10px across with a 1px stroke, as Windows 11 draws its caption glyphs (issue 130). `--s4-size-window-control-icon` is now the mark's span (10, was the 24 box); the new `--s4-size-window-control-stroke` (1px) holds the stroke at any size.
- Changed: Close hovers in Windows' red, the new `--s4-color-window-close` (#c42b1c) with `--s4-color-on-window-close` (white), the same in both modes, a step lighter on press (issue 130; `error` was a light pink in dark mode). Never red at rest.
- Fixed: two stray red pixels could stay over Close at rest on Windows (issue 132). The control's layer keeps its fill and fades with opacity on its own compositing layer, instead of animating its color to transparent.
- Fixed: resizing a window from its top or bottom edge carried the rail's Settings and account along the bottom and then dropped them out of sight (issue 131). A rail's items now scroll between a fixed header and footer; the sliding highlight follows them.
- Added: `--s4-size-switch` and `--s4-size-switch-width` (52x32); compact density makes the switch 40x20, Windows 11's toggle (issue 133). The handle, its travel, hover and press follow the height.
- Added: `explore/review-flat-glass.html`, a review lab for a flatter glass edge (one even line all round floating glass).

Fixes from the owner's iPhone check (round 0067, issues 118 to 121).

- Fixed: a fused option in a multi-select Ink Track lit a press layer with square corners at the seam (issue 118); the hover, focus and press layer keeps the option's own round corner. The page checker and suite now fail a button, icon button, chip or FAB whose state layer has a square corner (`silentAudit` `sharp`, `tests/fixtures/bad-press-seam.html`).
- Fixed: a board straight in a view scrolls edge to edge on a phone (issue 119): the scroller bleeds into the content's margins and pads them back (`scroll-padding-inline` too), so lanes slide off the screen's edge instead of vanishing 16px in; LTR and RTL.
- Fixed: the iPhone check's step 7 sent the owner to Controls for a Floating Panel that lives in Forms (issue 121); it now opens a note and says to tap Share. Step 4's note matching step 1's was checked: no note leaks between steps (issue 120).

Fixes found by an app's end-to-end tests (patch-level, no public API change; issue 122).

- Fixed: `S4.table(...).setRows(rows)` threw ("Cannot read properties of undefined (reading 'id')") when the new list was shorter than the index of the row that was current, and never finished (a caller that then marked its state ready left the table on its skeleton). The current row's key is now read before the rows are replaced (also for `remove()`); the row stays current when it still exists and is clamped into the new list when it does not. `redraw()` is guarded the same way.
- Fixed: Back asked for (`S4.pages.back`, asynchronous) and then `S4.app.go` to a view before the popstate arrived left two views visible, because the popstate re-showed the page's old view beside the new one. A page that closes while another view is showing now just closes and leaves that view; at most one view is ever visible, and focus lands on it.
- Added: `tests/regress.mjs` (`npm run test:regress`, in `npm test`): both cases above, each failing without its fix.

Review 5's items 2, 4, 5, 6 and 9 (round 0066 B, decisions 0082 to 0085, issues 111 to 117).

- Changed: the Ink Track's selected option is neutral (decision 0082, the owner's "Neutral fill"): `on-surface` at the new `--s4-selection-neutral-opacity` (0.12) over the track, an `on-surface` label; on glass `on-surface` at the selected-fill opacity. Motion, trailing copy, multi fusing and the glass track unchanged. `check-glass` and `check-accent` prove the new pairs (worst label 6.84:1).
- Added: the page checker warns on more than one accent selection fill on the first screen at rest (selected, current or pressed things drawn in `primary`, `primary-container` or `secondary-container`; today, the current step and chart marks not counted), with `tests/fixtures/loud-selection.html`. Tally's chart month is `aria-current="date"`.
- Added: column priority for data tables (decision 0083): `th[data-priority="1…5"]` folds the lowest-priority columns when the window is narrow; folded columns are "Folded to Fit" in the Columns menu and listed in a row's details (`.s4-table-folded`). Linnea keeps Status on screen at 1024, 1280 and 1600 without scrolling.
- Added: the scroll-edge cue (decision 0083): a table that hides columns to one side fades that side into its surface inside the pinned columns (`.s4-table-cue`); the suite fails a sideways-scrolling table without it.
- Fixed: a focused grid row's ring is drawn by its cells and shows on all four sides over pinned cells, in both directions and modes (issue 113); `ringAudit` in the page checker and suite, `tests/fixtures/bad-row-ring.html`. New stylesheet `table/table-edges.css` (data pack only).
- Added: a skip link in every app shell, written by `app.js` (decision 0084), and F6 / Shift+F6 / Ctrl+F6 region cycling in desktop apps (`desktop.js`, `S4.desktop.regions()`); the skip link's style moved from the site kit to base. The suite proves one Tab plus Enter reaches main in every app template and that F6 cycles.
- Added: `.s4-button[data-color="neutral"]` (decision 0085). Changed: the rail's stepped-down action has an `on-surface` label; Parley's secondary actions and match scores are neutral; the selection bar spans the top app bar with words beside its icons from 840; under 840 a list beside a closed detail shows no resting selection.
- Added: `--browser=webkit|firefox` for `tests/suite.mjs` and `tests/reach.mjs`, and a non-blocking CI job `browsers` (WebKit and Firefox); the blocking `pages` job runs the suite in Chromium (issue 116).
- Added: `docs/device-check.md`, the owner's one-time 20-minute device checklist (issue 117).
- Added: two device check review pages, `explore/device-iphone.html` (11 steps) and `explore/device-desktop.html` (6 steps): one card per step with a button to the page under test, Looks Right or Problem with a note, a progress meter and Copy Answers; steps in `explore/lib/device-steps.js` for later rounds. The review kit's copy uses `S4.util.copy`.

Real requests, headroom and an app icon pack (round 0066 A, decision 0081, issues 107 to 110): review 5's N1, N3, N8, N9 and N12.

- Fixed: the font was fetched twice on 21 pages (a preload with `?v=`, a `@font-face` without): the build stamps the `@font-face` url in every repo bundle with the font's hash. `m3color.js` loads once however many theme calls wait for it.
- Added: `tests/network.mjs` (`npm run test:network`, in `npm test` and CI): every template, the Showcase, the hub and the brand trial, from a gzipping server; fails on a file fetched twice, a failed request, or Orion files over the page kind's budget. Budgets now live in `scripts/budgets.mjs`.
- Changed: room won back without raising a budget (gzip KB): site bundle 150.0 → 141.2 of 150 (css 43.0 → 42.6, js 28.7 → 27.6, font 67.4 → 63.3, icons 10.9 → 7.7); core css 42.7 → 42.2 of 44, core js 39.5 → 37.7 of 40; packs data 42.9 → 40.9, inputs 33.6 → 31.7, direct 9.8 → 9.4, commands 11.3 → 10.8, desktop 12.0 → 11.6; lean pages 82–169 → 80–162 of 170; full bundle 188 → 180. How: a minifier that drops spaces no token needs and joins lines that cannot end a statement (the full bundle parses to its source's syntax tree); leading zeros and repeated layer blocks out of the CSS; `icons.js` no longer writes the active set twice (103 → 60 KB) and icon paths are written at three decimals; the site font zeroes variation rows only unkept glyphs reach; the site icon set no longer counts words that only look like icon names.
- Added: `icons-app.js` (25 KB, was `icons.js` at 103): the icons the app templates and the lean bundle draw; any other name fetches `icons-solar.js` once (icons an app added stay). The 13 lean templates load it; `scripts/packs.mjs` names it; the build and the page checker fail a lean page that loads `icons.js` without switching sets (`tests/fixtures/bad-icons.html`); `test:lean` compares every drawn icon with `icons.js`.
- Added: `density`, `buttons`, `cards`, `lists` and `rail` are `S4.theme` keys (every dial in `S4.theme.dials` is one); `S4.theme.keys` lists each key and its attribute. Changed: a seed that is not `#rrggbb` or an accent name, a `surfaces` off its list and an unknown key warn with what is expected and write nothing (they were silent).
- Fixed: the site font's pair-kerning variation data is read from the pair set, as OpenType says (no visible change: every pair renders the same at four weights).
- Changed: the upgrade report gives a tick box only to review items that matched something in the app (or have no search) and lists the rest on one line.
- Fixed: the components gallery and the button, card and icon-button docs no longer describe an outlined look; `check:words` reads component pages, READMEs, templates and the Showcase.

A softer glass glow (round 0065, decision 0080, issue 106): the owner's "Softer" from the Glass Glow lab.

- Changed: the glow inside a glass edge is 0.144 (was 0.24) and the shade on light glass 0.168 (was 0.28), and it reaches 15% of the surface's height, 3 to 12px, instead of a fixed 12px: about 4 on a tooltip, 8 on a snackbar and a FAB, 10 on the glass toolbar, 12 on menus, panels and dialogs.
- Added: `--s4-glass-glow-ratio` (0.15). Each short component names its least height from its size tokens (no script, follows density and the scale dial); new `glass/glass.js` (core pack and full bundle) measures an app's own `.s4-glass` and each snackbar once laid out.
- Added: the page checker and the suite fail a glass glow deeper than 15% of its surface plus 1px (`glowAudit`, `tests/fixtures/bad-glow.html`).

Selecting several (round 0064, decision 0078, issue 104): tables, trees, listboxes and select-several lists take the desktop selection model.

- Added: `components/core/select.js` (core pack and full bundle, not the site bundle): `S4.util.multiselect(o)`, the one selection model, and `S4.util.say(text)`, a polite live region.
- Added: Shift+click selects the range from the anchor (replacing the last range from it), Ctrl/⌘+click adds or removes one, Ctrl+Shift+click adds a range; Shift with Up, Down, Home, End, Page Up and Page Down extends; Ctrl with them moves without selecting; Space, Shift+Space, Ctrl/⌘+A (every row the filter shows, drawn or not) and Escape, in `S4.table`, static tables with a select column, multi-select trees and listboxes and `data-selectable` lists. Each change is said ("12 selected"). Touch is unchanged.
- Changed: in a table with a select column a mouse click on a row selects it (it opens by its link, Enter or a double-click); a tap still opens it. Static tables with a select column are one Tab stop with the grid's keys, `role="grid"`, `aria-multiselectable` and `aria-selected`; data tables are `role="grid"`.
- Added: `table.selection()`, `table.select(ids, { add })`, `select('all')`; `s4-change` `select` carries `ids`, `hidden`, `added`, `removed` and `why`. Selected rows a filter hides stay selected and the bar counts them ("12 Selected, 3 Not Shown").
- Changed: the data table's header keys line and `aria-description` (0067) name the selection keys.
- Added: the page checker fails a collection that selects several without the model (`tests/fixtures/bad-select.html`); the suite's `selectAudit` drives every one on every page.
- Changed: budgets: core js 40 KB, data pack 44 KB, full bundle js 124 KB.

QA pass 2 (round 0063, decision 0076, issues 84 to 102): the second Full QA pass found 18 things; all are fixed at their root.

- Fixed: focus no longer falls to `<body>` after a table or inline edit, Undo, a hidden selection bar, a removed row, a moved card, a closed document tab or a keyboard command. New `S4.util.release(box, to)`.
- Fixed: swipe actions take Tab (they were `visibility: hidden`); starting a selection by keyboard is documented (Shift+Space).
- Fixed: the Showcase (any `.s4-app` with views) follows the browser's Back and Forward; `hashchange` switches the view.
- Fixed: the column-resize grip lives inside its header, so its whole box is reachable.
- Fixed: number cells (`data-edit="number"`) refuse garbage with `aria-invalid` and a message; `data-min`, `data-max`, `data-required`, `data-format="integer"` apply. The number field no longer reads "1,5" as 15.
- Changed: `S4.snackbar` keeps several pending Undos (newest first) and returns focus to what had it.
- Added: `table.restore(rows)` and `.at` on `table.remove()`'s result: Undo puts rows back where they were; the filter's count follows the table.
- Fixed: `.s4-form` Reset clears errors; palette list follows its box, End, PageDown, Enter with no match; code field takes a paste over a full code; select trigger opens on Down, Up, Home, End and letters; inline edit says `aria-invalid`; pasted color codes are trimmed; an empty board draft says so.
- Added: `s4-open` on a page is cancelable (a missing id opens nothing and leaves the URL alone); `S4.theme({ contrast })` takes `standard`, `medium`, `high`.
- Fixed: `check:clipboard` and the page checker exempt only `S4.util.copy`'s own call.

Versions and upgrades (decision 0075, issue 83): "update to latest Orion" in an app's session now works with no guesswork.

- Changed: one version. `package.json` says 1.2.0 (it said 1.1.0 while the runtime said 1.0.0); the build writes it into `S4.version`, every banner and the tokens.
- Added: every template, example and the Showcase carries `<meta name="orion" content="1.2.0">`; `core.js` warns, and the page checker fails, when the stamp and the loaded files disagree (`tests/fixtures/bad-stamp.html`).
- Added: `orion.json` at an app's root (version, how Orion is loaded, packs, brand and dials, pages, workarounds with their issue); the skill writes it when it starts an app (`upgrade.mjs --init`).
- Added: `migrations/1.1.0.json` and `1.2.0.json` (renames, removals, judgment items with their decision, fixed issues) and `docs/upgrading.md` (also the skill's `references/upgrading.md`).
- Added: `scripts/api.mjs` and `components/api.json` (the public API as built); `npm run check:api` fails a public name gone since the last release without a migration entry, a rename to a missing name and any change to a released file.
- Added: `releases/1.0.0/` and `releases/1.1.0/` (backfilled from their tags) and `scripts/release.mjs`: immutable pinned copies at `https://4rk0s4h4.github.io/Orion/releases/<version>/<file>`.
- Added: `skill/orion/scripts/upgrade.mjs <app-dir> [--to] [--write]` (dry run by default; vendored files, pinned URLs, renames by context, packs, brand file, stamps, `orion.json`, `orion-upgrade.md`, the page checker) and the skill's "Update to latest Orion" section; the description now triggers on it.
- Deprecated: `S4.transition.drop`, `unfold` (use `follow`), `slide` (use `pop`) and `containerTransform` (use `pop(surface, opts)`); they stay as aliases until 1.3.0 and the upgrade renames the first three.
- Added: `npm run test:upgrade` (in CI's pages job).

- Changed: window controls draw Orion's duotone icons again (decision 0074, issue 82): new icon names `window-minimize`, `window-maximize`, `window-restore`, `window-close` (Solar Bold Duotone square tiles; Phosphor too), written into each `.s4-window-control` by `desktop.js` at the new `--s4-size-window-control-icon` (24); the 12px drawn glyphs are gone. Cells, corner rule, firm layer, Close error on hover, Restore, right to left and forced colors are unchanged.
- Changed: window controls draw Solar Line Duotone icons (decision 0079, issue 105, the owner's pick C in `review-window-icons`): `window-minimize|maximize|restore|close` are `minus`, `full-screen`, `quit-full-screen` and `close` line duotone strokes (1.5 at 24, no tile); the second tone is the token `--s4-window-control-tone` (0.65) at rest, hover and press, replacing Close's 0.5; both tones measure 3:1 or more against the bar and against Close's red in light, dark and high contrast (lowest: 3.4:1). Phosphor sets keep the square tiles.
- Fixed: window controls sit evenly in the corner (decision 0077, issue 103): each hover and press layer is inset 4 on every side (it was 4 top and bottom, 2 at the sides), so Close's is as far from the window's top edge as from its end edge; Close's outer corner is concentric with the window's (`--s4-window-corner`, 8 in a restored Windows shell). The page checker and suite fail unequal gaps (`tests/fixtures/bad-window-inset.html`).

Round 0062, the first Full QA pass (decision 0073, issues 73 to 81):

- Fixed: the combobox's list closed on Escape only from its input; now from the Show Options button too (issue 73). The suite clicks every popup opener on every page and requires Escape to close it with focus on the opener.
- Added: `S4.util.copy(text, { done, fail, silent })`, the one clipboard helper (a promise that never rejects, a snackbar that says "Copied" or that it could not); the article, tool, data table, desktop app and code block use it (issue 74). `npm run check:clipboard` and the page checker fail any other `clipboard.writeText`; the suite runs every page with the clipboard refusing.
- Fixed: list rows have tighter gaps under 360 wide, so the filter panel's labels fit (issue 75); children of `.s4-stack` and `.s4-split-pane` may shrink, so a fixed-column row no longer widens the article at 320 with larger text (issue 76).
- Added: `S4.util.onLayoutChange(fn)`; the Ink Track, tabs indicator and nav highlight are measured again when `dir`, `lang` or a type, density or corner dial changes after load (issue 77).
- Fixed: at 320 with 200% text, nav-bar labels and stat figures no longer split mid-word (the bar scrolls inside itself, a stat row goes to one column), nor table cells, upload names, site logos, toolbars and several template layouts (issue 78).
- Fixed: trailing, meta and status text wraps inside its row and never widens the page (list, tree, timeline, upload, status, site header and sign-up, docs bar) (issue 79).
- Added: the page checker and suite fail a control whose content sticks out of its box (issue 80); the pagination arrows' 44px was the touch-target pseudo-element, not content, and is not counted.
- Changed: a nav tab's hover, focus and pressed layer is exactly the selected highlight's box, at every width, and lies on the highlight for the selected tab; the rail's rows already were (issue 81, owner, 2026-11-22).
- Added: reach passes `reflowz`, `dirflip` and `long320`; known-bad fixtures `bad-clipboard`, `bad-overfull`, `bad-nav-200`, `bad-dirflip`, `bad-long-slot`, `bad-nav-hover`, `bad-nav-hover-box` with proofs in `tests/checker.mjs`.

Renamed (decision 0071): the design language is **Orion** (formerly S4 Orion). The skill is `skill/orion/` and packages as `orion.skill`; the repository is `4RK0S4H4/Orion` and Pages is `https://4rk0s4h4.github.io/Orion/` (the old Pages address no longer works). The `s4-` classes, `--s4-` tokens, `data-s4-*`, `S4.*` and file names are unchanged. `npm run check:words` fails a stray "S4 Orion".

Round 0061 (decision 0072 and issues 69 to 72, the owner's notes from a Windows desktop app and an iPhone):

- Changed: window controls act like Windows' (decision 0072, issue 69): full 46-wide cells to the window's top and end edges, a firm layer inside, drawn glyphs, Close `error` only on hover, Restore while maximized, mirrored in right-to-left.
- Fixed: the rail's text wrapped letter by letter while it expanded (issue 70). Contents keep their end layout while a size changes. `skill/orion/scripts/midmotion.mjs` freezes every motion at 25, 50 and 75% and the page checker and suite fail a split word or sideways scroll there (`tests/fixtures/bad-rail-motion.html`, `bad-window-controls.html`).
- Fixed: on an iPhone a ring no longer outlines the whole screen after a view switch, Back or a closed panel (issue 71); containers that hold the place ring only for the keyboard (`data-s4-input` on `<html>`, set by core.js).
- Fixed: the nav bar's selected tab is a rounded rectangle again under 600 (it had become a circle at five tabs) and always holds its label (issue 72). The page checker and suite fail a round highlight or a label poking out of it (`tests/fixtures/bad-nav-pill.html`).
- Added: intake from app sessions: `.github/ISSUE_TEMPLATE/from-app.yml`, `docs/issues/inbox.md`, a section in CLAUDE.md and SKILL.md ("Found a problem in Orion?"), and a Triage step and a Full QA pass stage in `docs/PLAN.md`.

Round 0060, workstream A, review 4's blockers (decision 0069):

- Added: the lean app bundle. `orion.core.min.css`/`.js` (78 KB gzip, was 178 KB for everything) plus one css and js file per pack (`data`, `commands`, `desktop`, `direct`, `inputs`, `sitekit`), generated by `npm run build`; `orion.css`, `orion.js` and `orion.min.*` load everything as before. `scripts/packs.mjs page.html` (also in the skill) lists the packs a page needs and the tags; `components/packs.json` is its index. The 15 app templates use it (78 to 160 KB). `npm run check` holds budgets for core, every pack and every lean page, and fails a lean page that links too few or too many packs; the page checker does the same; `npm run test:lean` compares every lean page's computed styles and runtime with the full bundle.
- Changed: the checked-item, shortcut and chevron rules of menus moved from `commands.css` to `menu.css` (a core menu looked different without the commands pack).
- Fixed: closing a dialog, sheet or the palette with no opener (Ctrl+K from a fresh load, then Escape) left focus on `<body>`; it now returns to what had focus, else the main landmark (`S4.util.land()`), and the suite fails the old behaviour.
- Fixed: the data table's hint line was hidden on every coarse pointer; a tablet with a keyboard now sees it after the first navigation key in the table (a phone keeps its space). Checked and guarded: a table's toolbar "Columns" button is not inside the table.

Round 0060, workstream B, hierarchy and a brand trial (decision 0070):

- Changed: one accent job per screen (refines 0068): the rail's main action steps down to elevated by itself while the open view shows a filled button (`data-variant="elevated"` pins it); the open row beside its detail is neutral (`data-split-open`); Parley, Relay, Moorings, Stock and the Showcase lose their second filled action and their pressed "All" chip.
- Added: `data-clearable` on a single-select chip set (none pressed is everything; pressing the pressed chip clears it); the filter's first saved view may be `hidden: true` (Linnea's All Records: no chip, none pressed is every record).
- Changed: chart columns are 16 wide at most (were 24); the Showcase's side column is two panes (Storage folded into Folders) and ends above the fold at 1280 and 1600.
- Added: the page checker warns on more than one filled accent action on the first screen (`tests/fixtures/loud-screen.html`); `examples/brand-trial/` (Dosewise, a product built from the skill alone) and its lessons: `references/patterns.md` gained "One accent job per screen" and "Making it the app's own" and lost six statements that contradicted later decisions; SKILL.md's worked example, charts bullet and display-stack note were corrected.

Round 0059 (decisions 0067 and 0068).

Workstream A, the small things review 3 found (decision 0067):

- Added: dial values are validated. `S4.theme` (and `S4.theme(options, element)`) with a value off a dial's list (`scale: 'roomy'`, `corners: 'square'`, `mode: 'sepia'`, a bad `variant` or `contrast`) warns in the console, names the allowed values and does not write the attribute. `S4.theme.dials` is the list and `S4.theme.audit()` returns the dial attributes in the page with a bad value (a page that writes `data-scale="roomy"` in its markup is warned too). The page checker fails them. Covers every dial of decisions 0055, 0056 and 0066 and the app defaults (`data-buttons`, `data-cards`, `data-lists`, `data-rail`, `data-density`).
- Added: a data table says its header keys out loud: `aria-description` on the table, and a one-line `p.s4-table-hint` under the wrap that shows while the keyboard is in the table (`data-hint="off"` leaves the line out). A "Header keys" section in the table README and the skill reference.
- Added: the page checker's one-glyph-wide rule now fires on a box with no width at all (a FAB straight in a rail), not only on a split word; known-bad pages in `tests/fixtures` (a table nothing stacks, a FAB in a rail, unknown dial values) and `npm run test:checker`, which expects the checker to fail each with its message. `npm run test:back` proves Back restores scroll and returns focus in the editor, the calendar and the Showcase, by the browser's Back and the bar's.
- Changed: decision 0049 words its one exception: a palette or search that the person's own keyboard shortcut opens (mod+K, mod+comma into the palette) may put the cursor in its search field; by tap or click it never does. The suite proves both halves.

Workstream B, hierarchy, wide windows and site weight (decision 0068):

- Changed: Parley's list column is wider (`clamp(320px, 52%, 640px)`, resizable) and each line reads in one or two rows; one accent fill per job in a region: Parley loses its "All" chip, Copy Source is `elevated`; a tree's selection in a rail with a current item is neutral; Mallet docs' modifier keys are neutral and the held layer key is `inverse-surface`.
- Changed: wide windows get more real content, not a capped shell: Tally's Coming Up covers thirty days with a foot and a new Where It Sits pane, Owed By Age has a supporting line, the grid areas at 840 and 1400 leave nothing empty; the Showcase gains Shared With You and a Folders pane (opens All Notes filtered to the folder).
- Added: `icons-site.js`, the 37 icons the site templates draw (11 KB gzip, was 37); the five site templates and the hub load it, and `core.js` fetches `icons-solar.js` once for a name outside the subset. Budgets: icons 12 KB, the site bundle 150 KB in all (was 180; it measures 147 KB). The check fails a site page that loads another icon file.

### Known limits

What is still open at this release (owner decided 2026-12-06: release now, no review 7, no chasing 10s).

- Six budgets stay within 5% of their limit (commands, the lean pages, core CSS, data, core JS, direct); decision 0081 says to win room back first (issue 148).
- Apps load the full variable Inter (161 KB, more than their own bundle); there is no Latin subset for apps yet (issue 148).
- Review 5's N9 (headroom) is only partly fixed: the same budget and font items as above.
- Review 5's N13 (the device pass) is only partly done: the owner's iPhone Check and Desktop Check in Electron on Windows are in, the rest below is not.
- Waiting for the owner, on an iPhone in Safari: the glass line on a menu, a snackbar, the FAB and the tab bar in light and dark, the search button raising the keyboard at once, and the Back swipe with a dialog open.
- Waiting for the owner, on Windows in Electron: Close's stray red pixels (issue 132), a top-edge resize of Parley (issue 131), the rail collapse and folder open (issues 134 to 138), and the window controls at 100%, 125% and 150%.
- Never checked with a screen reader: Narrator or NVDA on Linnea's grid and the selection announcements.
- Never checked in a real Tauri shell.

## [1.1.0] - 2026-11-22

Released as the state of the repository at the end of round 0058 (the section grew from 2026-11-14, when it was opened, to this date). Round 0058, workstream B: a light site bundle, a wide Showcase and the new dials (decision 0066):

- Added: the site bundle, `orion.site.min.css` and `orion.site.min.js` (what a `body.s4-site` page uses: 42 KB + 26 KB gzip, was 63 + 114), and `inter-site.woff2` (Inter cut to Latin and weights 400 to 900: 67 KB, was 161), written by a dependency-free subsetter (`scripts/font-subset.mjs`). The five site templates and the hub load it; `npm run check` holds a size budget (CSS 44, JS 30, font 70, total 180 KB) and fails a site template that needs something the site bundle leaves out.
- Added: two brand dials, `scale` (`compact`, `large`: type and spacing step together; `components/base/scale.css`, generated from the tokens) and `headings` (`tight`, `editorial`: weight, tracking and leading of the heading roles), through `S4.theme`, `data-*` on any element and `data-brand-dial`. Tally uses compact and tight; Tidewater uses editorial in place of its own heading CSS.
- Added: a grabber on modal panels on a phone, and a scrim that follows a downward drag and leaves from where the finger let go (`S4.transition.scrim(d, open, { from })`). Dialogs keep their scrim.
- Added: the Showcase covers every element again: pages (a note opens as a page), states, swipe and select several, a table at scale with filters and saved views (All Notes), a board, a chart, a meter and the command palette.
- Changed: `corners: firm` reaches containers (cards 8, panes 12, list groups 16, menus, dialogs and panels 20, bands 32); `soft` goes halfway. The default look is unchanged.
- Changed: danger zones are neutral panes with a tonal error button; the dialog carries the weight (`data-color="error"` on a pane is old markup).
- Changed: modal dialogs and panels on a phone are tinted 96% (no show-through of the button behind them).
- Changed: the hub is a front page: a live preview with dials, the templates as specimens, the component groups and labs written by the build, counts and version stamped from the repo (78 components, 81 folders with glass, motion and icons).
- Changed: Showcase Home is two columns on a wide window; Controls flows in two columns.
- Changed: a site header marks the section being read and nothing over the hero; on a docs page only the sidebar's page wears the selection fill.
- Fixed: Tally's chart no longer stretches to its neighbour's height and its period switch sits beside the main action; Relay's queue no longer wraps titles to four lines at 1600; Sprig and Hollis & Vane no longer open with a nav item selected; Mallet no longer shows three accent fills at once.
- Fixed: swipeable rows in a segmented list keep the segment fill and corners.

Round 0058, workstream A: your place, your focus and silent failures (decision 0065):

- Added: the page checker and the suite fail silent failures (`skill/orion/scripts/silent.mjs`): an `s4-` class nothing defines, a word split across lines or a box one glyph wide, a part outside its component, a status drawn as a fill.
- Added: `npm run check:words` (in `npm run check`): phrases that describe the old look fail in docs, the skill, component READMEs and reference pages (decisions, history and the issue log exempt).
- Added: `data-cmd-plain` runs a check command without showing its pressed state (a panel's own Close button).
- Changed: data tables have two Tab stops, the header and the body (WAI-ARIA grid): arrows move along the header, a grip resizes with Shift+arrows or Enter then arrows, Home/End within a row, Ctrl+Home/End for the first and last row, Up from the first row to the header; the same header order in every column; Select All rests as the quiet dot (amends 0063).
- Changed: statuses are tints: the accent tones draw as a 16% wash with the surface's text, never the accent's container fill; only the state that needs action now is warm. Parley and Linnea retoned by meaning.
- Changed: `.s4-num` is the documented class for figures and right-aligns in table cells and headers (a column of `.s4-num` cells right-aligns its header); `.num` still works.
- Changed: the filter bar has one tonal tool (Add Filter); the rest are text buttons, icon-only on a phone (one row). Parley: inspector section renamed, a quiet close button, a wider resizable list, the inspector open from 1440.
- Changed: `S4.app.go` moves focus into the new view; the menu bar's second Escape returns focus to where it was (also after a click); the palette lists a destination a command opens only once.
- Fixed: Back from a page restored the scroll before the view showed (it landed at the top) and left focus on `<body>`; it now keeps the place and returns focus to the item that opened the page.
- Fixed: the board's Add left focus on `<body>`; the draft holds the focus (never the field) and Add gives the button back.
- Fixed: a bare `.s4-table` never stacked on a phone (table.js adds its wrap); a `.s4-fab` or items straight in `.s4-nav-rail` rendered as a column of letters (drawn as the rail's own now).
- Fixed: table cells that do not stack broke words mid-word; they keep words whole and the wrap scrolls; status pills keep words whole; columns measured in a hidden view or rounded below their text.
- Fixed: doc drift (foundations index, glass edge snippet and items on glass, text field comments, the outline token, SKILL.md dialog answers); issues 61, 62, 64, 65 marked Done.

Round 0057: the eleven calls (decision 0063, the owner handed us the lead):

- Added: brand files (`scripts/brand.mjs`, also in the skill): a fixed brand's scheme as CSS linked after `orion.css`, so it paints on the first frame; `core.js` recognises it (`--s4-brand`) and loads, generates and repaints nothing. Every branded template links `templates/brand/<name>.css`, written by `npm run build` and covered by the stale check. A visitor-picked color is cached under the save key and put back before the first paint by a head snippet (Larkline, Puck). `inline.mjs` leaves out `m3color.js` when a brand file holds the page's only color.
- Added: meter (`.s4-meter`): a label, the value in words, a filled track, target and now marks, tone by state, segments with a legend, counted steps, ranges, four sizes, `role="meter"`. Tally, Relay, Pressroom, Moorings and Larkline use it.
- Added: board (`.s4-board`, `.s4-lane`): lane counts and limits, add in place (`s4-lane-add`), Alt and the arrow keys to move a card, lanes that snap on a phone; a page with a board starts with its rail collapsed. Pressroom runs on it. 81 components.
- Added: `.s4-kicker` (real small capitals, never faked), `figure.s4-figure`, `.s4-post-byline`, token `--s4-type-caps-tracking`; Tidewater, Penumbra and Hollis & Vane use them.
- Added: `data-dense` for maps of real things, held to WCAG 2.5.8's spacing rule by the suite (The Velvet's seat plan).
- Added: `.s4-slider[data-value="heading"]` with an optional paired exact-value field; swatches `data-show-name`; icons `wind`, `sun`, `moon`, `night-sky`, `cloud`, `rain`, `sunrise`, `sunset`, `temperature`, `compass`, `hike` in all three sets.
- Added: glass tint tokens per FAB color and for the vibrant toolbar (`--s4-glass-tint-opacity-fab-<color>`, `-toolbar-vibrant`), computed by the token build with the label rule (`com.s4.label-tint`).
- Changed: one label rule for everything floating in its own color: monochrome colored FABs (tertiary-container 0.99 in light mode) and the vibrant toolbar with any seed; the suite's vibrant-toolbar exemption is gone.
- Changed: in tables an empty resting checkbox is a quiet half-size dot in the same 3:1 color, full on row hover, focus or while anything is selected (amends 0044 inside tables).
- Changed: the selection a seed writes is never more colorful than the tonal palette for its hue (dark mode: secondary tone 25), so vivid accents select quietly.
- Changed: `core.js`'s color engine is a pure block (`colorKit`) shared with `brand.mjs`.
- Fixed: Parley's phone title bar showed a search button right above its filter field.
- Fixed: a tonal button on the vibrant toolbar kept the selection fill with the toolbar's text color (3.97:1 with a muted seed in dark mode, hidden by the old exemption); it is now the accent pair, the bar's strong action.
- Docs: how an app ships its own face (one `@font-face`, `font-display: swap`, first in `custom`); two trailing statuses in a list row.

Round 0057: calm dialogs and docked glass (decision 0064, the owner's notes, issues 67 and 68):

- Added: on a phone a swipe down puts a dialog or floating panel away (it follows the finger; past a quarter of its height or a flick it leaves, otherwise it settles back; `data-persistent` only settles back). `S4.transition.pop(el, { open: false, from })` leaves from where a finger let go.
- Added: tokens `--s4-shape-screen` (48, a phone's own screen corner) and `--s4-glass-tint-opacity-modal` (0.9).
- Added: the page checker and the suite fail a dialog with fewer than two answers or holding a form (unless its answer is destructive); the suite's phone pass checks every dialog and panel sits at the bottom and closes with a swipe down.
- Added: `explore/calm-dialogs.html`, before and after on the live Showcase in phone frames; a Dialogs and Panels section in `references/patterns.md`.
- Changed: on a phone, dialogs and modal panels are a card in the bottom of the screen: inset 16, bottom corners concentric with the screen, answers 48 high filling the width (two side by side, three or more stacked with Cancel at the bottom). `data-placement="center"` panels center only from 600.
- Changed: dialogs everywhere: a title-large start-aligned headline, the icon at the start, as wide as the question needs (20 to 28rem), Cancel tonal and a destructive answer tonal error.
- Changed: scrim 16% in light mode (was 32%); dark and high contrast keep 32%. Dialogs and modal panels are 90% glass (was 75%); tool panels keep 75%.
- Changed: docked glass (top bar scrolled, site header, nav bar, docked toolbar) has no rim, glow or shade: one device-pixel hairline (`--s4-glass-edge-line`) on the edge facing the content. Replaces 0039/0040.
- Changed: the Showcase's Filters is a tool panel (no Apply); Combobox Move to Folder is a floating panel; the dialog page shows the three true questions and a "Not a Dialog" example.
- Fixed: issues 67 and 68.

Round 0056: themes on any container, the website kit, reach, lessons from the templates, data at scale, desktop anatomy (decisions 0056 to 0062):

- Added: tables at scale (decision 0061): `data-resizable` column grips, `th[data-pin]` pinned columns, `data-column-menu`, a Columns menu (`.s4-menu[data-table-columns]`), saved layout (`data-key`), `S4.tableColumns`.
- Added: data tables, `S4.table(el, options)`: virtual rows, one Tab stop with arrow keys, groups and subtotals, a sticky totals footer, details in place, editing in place with Undo, a row menu (`s4-row-action`), the selection bar, states with skeleton rows, `data-layout="scroll"` for a real table on a phone.
- Added: filters and saved views (`.s4-filter`, `S4.filter`), state in the address query.
- Added: code blocks (`.s4-code`, `S4.code`), inline code (`.s4-code-inline`), key combinations (`.s4-keys`), diffs; syntax color tokens `--s4-syntax-*`, proven in four modes and on every tinted scheme.
- Added: chart time range control (`.s4-chart-range`, `s4-range`) and a legend that switches series (`data-legend="toggle"`).
- Added: icons `columns` and `pin`.
- Added: template Data Table (Linnea, a museum's collections register, 5,000 rows).
- Changed: table header sort buttons draw their focus ring inside (a scrolling wrap no longer cuts it); `components/table/table.html` loads the bundle.
- Added: `S4.commands` (decision 0062), one list of an app's actions feeding the menu bar, menus, right-click menus, shortcuts, buttons (`data-cmd`), the palette and a shell's native menu (`S4.commands.native`).
- Added: menu bar (`.s4-menubar`), status bar (`.s4-statusbar`), document tabs (`.s4-doc-tabs`), tree view (`.s4-tree`); submenus in menus (`data-submenu`); keyboard context menus (Shift+F10, the menu key). 79 components.
- Added: the rail as a source list: folding groups, a tree inside, `data-resizable`.
- Added: title bar variants `tabs` and `unified`; `<html data-shell>`, `data-native-menu`, `data-window-blurred`, `data-window-state`; the inspector pane (`.s4-inspector`).
- Added: tokens `--s4-size-statusbar`, `-menubar-item`, `-doc-tab`, `-tree-row`, `-tree-indent`, `-inspector`.
- Added: `examples/` with an Electron shell, an installed web app with window controls overlay, and a shell bridge.
- Changed: the desktop app template is Parley, a translation workbench with the whole desktop anatomy and its own brand. 20 templates (15 app, five site), every one its own product (issue 66).
- Changed: `S4.palette.register` adds to `S4.commands`; registered shortcuts now run from anywhere.
- Fixed: the rail's sliding highlight stayed on the list when the current destination was in the footer; a collapsed rail's main action grew tall when its hidden label wrapped; a keyboard hint inside a filled button had low contrast.
- Fixed (found by testing the last three workstreams together): a keyboard hint on a control is the label's own color on the control's fill (a tinted keycap fell to 4.42:1 with a tinted blue seed) and keeps its width beside a long label; a code block re-reads code written into it before `S4.code.render`; the layout pass measures a leading Back or menu button again; the reach keys pass tells a loop by the element, not by its words, and skips elements with no box.
- Changed: a seed with no variant picks one by itself (`auto`, decision 0060): `fidelity` for a muted or deep brand color (chroma under 60 or tone under 35), `vibrant` for a vivid one; `S4.theme.variantFor(seed)`. Muted brand colors no longer turn neon. Swatches keep the page's own variant. `S4.theme()` reports `variant: 'auto'` when none was named.
- Fixed: glass FAB labels reach 4.5:1 with any seed: the default FAB's icon and label (`--s4-color-on-fab`) and every FAB's tint are chosen per scheme, the owner's tint kept wherever the label allows (decision 0060); `check-glass` proves FAB labels for 192 seeded schemes; the suite no longer exempts seeded FABs.
- Fixed: a restored tinted app no longer switches from tonal to vibrant (the saved theme held `variant: 'vibrant'`).
- Added: `S4.theme.restore(key, defaults, { only: ['mode'] })`: a fixed brand with only the visitor's choices saved; the seven templates that hand-wrote this use it.
- Added: face presets `geometric` and `humanist`; `rounded` falls back to rounded faces off Apple devices; the display weight dial (`displayWeight: 'medium' | 'regular'`, `data-type-display-weight`).
- Added: `--s4-category-1…6` (category colors, aliases of the chart palette); `--s4-space-hairline` (2px).
- Added: `S4.buttonGroup.set(group, value)` and `.value(group)` (the Ink Track follows; no `s4-change`).
- Added: `.s4-stat[data-size="hero"]`; `.s4-swatches[data-size="s"]`; `.s4-message[data-kind="note"]` and `[data-kind="card"]`; a scoped theme on `.s4-docs-nav` makes a toned, rounded sidebar.
- Fixed: a select changed from script (options, `value`, `selectedIndex`) redraws its glass picker; `data-accent` set with `setAttribute` recolors its element; a sticky split pane no longer clips a focus ring at its edge.
- Fixed: the page checker no longer reads the parts of `:is()` / `:where()` lists as bare selectors; the layout pass reads "3.4 GB" as a number and accepts a leading avatar in the top app bar.
- Added: `docs/history/round-0056/lessons.md`: every lesson from the template round, what was built and eight proposals for the owner.

- Added: themes on any container: `data-theme`, `data-gray`, `data-page`, `data-corners`, `data-type-*`, `data-accent` (+ `data-accent-variant`, `data-surfaces`) on any element, nesting; `S4.theme(options, element)`; reference page `components/base/themes.html`; `npm run check:scopes` (scopes match the page-wide modes token for token, and dark scopes print light).
- Added: motion energy (`data-energy="calm|standard|lively"`, `S4.theme({ energy })`, `S4.transition.energy(el)`), eight spring tokens, checked by `check:motion`.
- Added: app defaults `data-buttons="tonal"`, `data-cards="filled"`, `data-lists="segmented"`, `data-rail`; `data-variant="filled"` on buttons and `data-variant="elevated"` on cards as explicit names.
- Added: `data-density="roomy"` for content sites (site section rhythm grows with it).
- Added: the website kit `components/site/` (site header with phone menu panel, hero, feature rows, bento, icon list, logos, quotes, numbers, pricing with period switch and comparison table, call to action, media figures, blog index, docs layout with contents, footer); site tokens (`--s4-site-hero|title|lead-*`, section rhythm, site width and measures).
- Added: templates `pricing.html`, `blog.html`, `docs.html`, `site.html` (19 in all); `landing.html` rebuilt as a complete product home page.
- Added: `orion.min.css`, `orion.min.js` and one icon file per set (`icons-solar.js`, …), checked for staleness; site templates load them.
- Added: print stylesheet (`components/base/print.css`, `data-s4-print="hide"`); right-to-left mirroring of directional icons (`data-mirror`); `tests/reach.mjs` in `npm test` (rtl, print, 200% text, 320 reflow, long text, forced colors, reduced motion, keyboard).
- Added: a dial-presets pass in the suite (corners, gray, page tone, typefaces, combined and seeded tinted presets).
- Added: the showcase's Make It Yours gets Motion (energy) and Dark Navigation (a scoped theme on the rail and nav bar).
- Changed: connected button groups are the Ink Track (decision 0059, owner's pick in the Button Groups Round 2 quiz; replaces the Joined Capsule of 0026): one filled track with the options as words on it; the selected option is the accent ink, which slides to the next choice with its front edge leading and its back edge trailing (Ink and calm Ink); several selected options fill in place and selected neighbours fuse into one pill; icon options are short pills; on glass the glass is the track and the ink a tint of the accent. Same markup and API. Pairs are a two-option group.
- Changed: tabs join the navigation family (decision 0059, amends 0009): no tray, labels on the surface, start-aligned and as wide as their labels; the selected tab gets the nav bar's and rail's neutral indicator (`secondary-container`) sliding on Ink and a heavier label that never shifts its neighbours; secondary tabs are smaller with a quieter indicator; the row scrolls, never wraps. Same markup and API.
- Added: the rule "if it swaps what is on the screen, it is tabs; if it changes a value or how the same thing is shown, it is a button group; if it narrows a collection and there can be many, it is chips" in the READMEs and the skill; the page checker and the suite fail a button group that swaps panels and tabs without panels; the suite checks that the ink and the tab indicator land on the choice.
- Changed: the tabs and motion reference pages use tabs only for panels (their period, view and month examples were values).
- Changed: dark color blocks apply to screens only (print is light), including scoped themes and a seed's colors.
- Changed: buttons, chips, FABs, status, nav items grow with text; list headlines and nav labels wrap; button groups wrap; tabs scroll.
- Changed: Elevated button is a fill one step above its surface (no shadow); unselected filled toggles likewise; avatar stacks overlap less, with a ring in the surrounding surface color.
- Changed: dials written in `<html>` markup are `S4.theme()`'s starting state; the site header and site panels are glass.
- Changed: app templates no longer write `data-expand="auto"` on their rails (it is the default), so an app's `data-rail` applies.
- Fixed: right-to-left slider, progress, stepper, switch, menu alignment, FAB and rail safe areas; invisible checkbox and radio in forced colors; missing focus ring on date fields; 1.19:1 focus ring in vibrant toolbars; text field counter overlap.
- Fixed: the corner dial reaches the tabs tray, the nav pill and the chip remove button; pressed icon buttons are never rounder than at rest; error and text buttons on glass reach 4.5:1; vibrant toolbar tonal buttons readable; breadcrumb chevron spacing; the landing feature grid no longer leaves a hole at 1280.
- Fixed (found by combining the round's work): the site header, logo row and hero frames grow with 200% text and fit 320 wide; the focus ring stays 3:1 on the accent band; the landing phone's button stays concentric under the corner dials; unselected toggle button text reaches 4.5:1 in tinted mode.

Brand dials (decision 0055):

- Added: `S4.theme({ corners, gray, page, display, text })` and the matching attributes on `<html>` (`data-corners`, `data-gray`, `data-page`, `data-type-display`, `data-type-text`); `--s4-shape-control`; warm and cool grays (`components/base/gray.css`, generated and checked by `npm run check:gray`); a "Make It Yours" pane in the showcase.
- Changed (visible in every app): letter spacing is tuned for Inter instead of Material's Roboto values; display, headline and title-large are weight 600 (emphasized 700).
- Changed: buttons, icon buttons, chips, status pills, tabs, pagination, breadcrumbs, navigation rows, menu items, FABs, snackbars and tooltips take their corner from `--s4-shape-control`. No change at the default.

- Fixed: the dashboard template shows a rise in revenue in the success tone, not the accent (an orange or red accent made good news look like a warning).

The overhaul (decision 0043): one language for phones, desktop windows and desktop apps.

### Added
- **Tool panels** (decision 0054): `data-modeless` on a floating panel: no scrim and a live page behind it from 600 wide; closes with Close, Escape or its opener.
- **Ring, Milestones, Month, Timeline** (decision 0053, "the app is the app"): `.s4-ring` (a share of a whole, value in the middle), `.s4-milestones` (a road of steps with a marker), `.s4-month` (a month with marks: today, dot, band, flag; `S4.month`, `s4-select`), `.s4-timeline` (bars along one span). `data-ink="current"` for colored surfaces. 61 components.
- Long swipe on a `data-swipe` row: the action color fills the row past the point of no return and letting go runs `data-swipe-primary` (it could not be reached before).
- **Pages** (decision 0050): `.s4-subpage`, `data-page-open`, `S4.pages`: going into a thing with Back in the bar, a title, a URL and the Back gesture.
- **Command palette** (`S4.palette`, mod+K, `data-palette`, `data-command`), **resizable panes** (`data-resizable` on `.s4-split`), **states** (`.s4-states`, `S4.states`), **forms** (`.s4-form`, `S4.form`, `data-autosave`), **small rewards** (`.s4-done-mark`, `data-count-to`), **direct manipulation** (`data-reorder`, `.s4-drag-handle`, `data-swipe`, `data-selectable`, `.s4-selection-bar`), **charts** (`.s4-chart`, `--s4-chart-1…6`) (decision 0051).
- Templates: board, calendar, editor, media gallery, checkout, onboarding (15 in all).
- `docs/ROADMAP.md`: the long view.
- **Production suite** (`npm test`): every component page, template and the showcase in Chromium and WebKit, in CI.
- **Motion patterns** (decision 0046): `--s4-motion-state|ink|ink-calm|morph|morph-calm|bend|reveal-content|loop`, `S4.transition.reveal|follow|scrim|enter|move`, the motion page (`components/motion/motion.html`) and the gate `npm run check:motion`.
- **Expand in place** (decision 0047): `.s4-expand`, `data-expand`, `S4.expand`, and the inline confirm `.s4-confirm` / `data-confirm`.
- Density: `data-density="compact|auto"` and the `--s4-density-compact-*` tokens.
- Desktop: `data-window` on `.s4-app`, `.s4-titlebar`, `.s4-window-controls`, `.s4-kbd`, `data-shortcut`, `data-context-menu`, `S4.desktop`, the `s4-window` and `s4-context` events, `templates/desktop-app.html`.
- Date picker for `input[type=date]` in a text field (range, min/max, disabled dates, keyboard).
- Status colors `--s4-color-success|warning|info` (with containers), `--s4-color-badge`; `data-tone="success|warning|info"` on status and banner.
- `S4.theme({ surfaces: 'neutral' | 'tinted' })`; rail group titles and footer; `data-autofocus`; `data-placement="center"` on panels; glass fill tokens.

### Changed
- Tinted surfaces (`surfaces: 'tinted'`) are a first-class second color mode; reference pages have a Surfaces control, the showcase has "Color The Whole App".
- The editor template's formatting bar is a solid joined button group (glass only on what floats).
- **Nothing puts the cursor in a text field by itself** (decision 0049): expands and dialogs focus themselves, `autofocus` on a field is ignored, a failed form does not jump the cursor.
- The list-detail split on a phone goes one level in like a page (Back in the bar, the bottom navigation steps aside).
- Review labs are built on the live Orion bundle (decision 0048); the scrubber also freezes CSS transitions.
- Mail templates: Reply and Forward open a composer under the message; Compose is a floating panel (decision 0047).
- Every component's transitions use a motion pattern token; the nav bar pill, tab indicator and switch handle move as Ink, the FAB morphs like buttons. `S4.transition.slide` now pops (nothing slides from an edge).
- Base grays are "Crisper": a white page in light mode, a deeper black in dark mode, clearer surface steps (decision 0045).
- Orion is documented as any accent on a neutral base; monochrome is the shipped accent, not a rule. Named accents: `S4.theme({ seed: 'blue' })`. New gate `npm run check:accent`.
- List dividers sit between rows, inset, and fade beside a hovered or selected row.
- A seed colors only accents; surfaces stay neutral (stock M3 with `surfaces: 'tinted'`).
- The navigation rail is side navigation: rows, 72 wide collapsed, hamburger menu icon, solid main action, expands by itself from 1200.
- Bottom and side sheets are floating glass panels that pop in; no handle or drag.
- Items on glass are tints; fields in error keep their fill; chips keep their size when selected; checkbox, radio and switch have no hover halo; table rows hover as a flat band; lists are inset on every side; avatars are neutral by default; duotone icons have clearer tones.
- Dialogs and panels no longer focus a text field when they open.
- List rows hover with "Edges Lean": the box's edges flow out, the edge nearest the pointer first (decision 0044).

### Fixed
- Accordion and expand-in-place: closing no longer stalls and snaps at the end (Reveal closes the box's padding with its height).
- Dragging on a real phone: the dragged element is no longer re-inserted mid-touch (reorder kept cancelling on iOS); a swiped row settles from where the finger left it instead of snapping (decision 0052).
- The command palette's search box and rows are concentric with its corners; the suite now checks nested corners on every page.
- Focus rings were cut off in the accordion, in scrolling chip rows and in the desktop title bar.
- Switching views no longer makes the page wider than the screen for a moment.
- The search bar's focus ring is no longer cut off at the top of a pane.
- A checkbox no longer flashes a square while it unchecks.
- Empty checkboxes and radios keep 3:1 against their surface (`--s4-color-control`); placeholder text keeps 4.5:1.
- Slider reaches both ends; stop dots no longer peek out beside the handle. The composer's buttons line up with its field. The select on the text field reference page opens the glass menu.

## [1.0.0] - 2026-11-13

The first version of S4 Orion, a leaner rebuild of S4 Material 1.3 on Material 3 Expressive.

### Changed: motion (2026-11-14, decision 0042)

- Liquid motion only for ink (state fills), glass moves plainly. New spring tokens `ink`, `rise`, `settle`, `tip`, `reveal`, `bend`.
- Accordion opens on a calm spring with its text fading in; the chevron bends over instead of spinning (new `accordion.js`).
- Snackbars and plain tooltips are glass; snackbars rise 14px, tooltips 4px and appear after 350ms (`S4.transition.tip`).
- Menus fade in where they sit and their items follow (no longer out of the button).
- Skeleton: one sheen wave across the loading region (new `skeleton.js`). Progress: drop-like linear indicator, breathing ring, completely full at 100%; download demo on the progress page.
- Radio: the selected disc fills with ink, no inner dot. Rich tooltips: extra-large corners.

### Added: the framework layer (2026-11-13, decision 0041)

- **Templates** (`templates/`, also in the skill): dashboard, list and detail, settings, sign-in, article, chat, tool, landing page, plus a gallery page. Each passes the page checker at 390 dark and 1280 light.
- **Canonical layouts** (`components/layout/`): `.s4-split` list-detail (one pane at a time under 840 with history-aware Back, side by side from 840) and supporting pane; `data-sticky` panes; `S4.split.open()`.
- **Page widths:** `data-width="reading|wide|full"` on `.s4-content` or a view (tokens `--s4-layout-content-reading` 720, `--s4-layout-content-wide` 1600).
- **Rail auto-expands** on large windows (≥ 1200) with `data-expand="auto"`.
- **New components:** stat (`.s4-stat`, `.s4-stat-row`), description list (`.s4-dl`), messages (`.s4-thread`, `.s4-message`, `.s4-composer`), prose (`.s4-prose`). 46 components in all.
- **Theme controls without script:** `data-theme-mode` and `data-theme-contrast` on connected button groups (like `data-theme-seed`).
- **Deep links:** `#view` in the URL opens that view on load; nav links keep the URL in step.
- **15 icons** in all three sets: send, attach, inbox, archive, login, key, security, cart, globe, help, code, list, book, tune, mic (`scripts/add-icons.mjs` adds more).
- **Docs:** `docs/framework.md` (layers, public API, versioning, extending, quality gates), `docs/decisions/README.md` (status of every decision), the framework review. The hub is rebuilt with Orion itself; the labs moved to an Archive section.

### Fixed (2026-11-13)

- Docs described motion removed in 0022 (container transform, menu emerge) in `philosophy.md` and the list-detail pattern; the skill's page shape used the old demo's storage key.

### Changed and added (2026-11-11 to 11-12, decisions 0023 to 0025)

- Nothing is outlined: chips, fields, checkboxes, radios, cards, buttons and the switch are filled (the `outlined` variants still work and draw filled). Small things are pills; inputs are medium-rounded (12). Checkboxes and radios are filled circles.
- Button groups are the Joined Capsule: round ends, small rounded joins, the selected segment a full pill, no tray. Selects open the glass menu. Group legends sit inside the box.
- No sharp corners in hover, focus and press layers (lists 16, segments 12, table rows rounded).
- Glass edge corrected to the owner's playground numbers (top 80.5% / 21%, sides 30% / 8.5%, bottom 8% / 5%, light / dark; decision 0027).
- Glass numbers updated to the owner's latest (edge top 50, sides 25% of top, bottom 50, FAB tint 75%); optional edge glow and top sheen tokens (off by default; decision 0028).
- Decision 0040: docked glass lights, glows and shades only the edge that faces the content, not the edge touching the screen.
- Decision 0039: docked glass (top bar, nav bar, docked toolbar, rail, sheets) uses the same rim, glow and edge shade as every other glass surface; the single-line edge is gone.
- Decision 0038: floating top bar, bottom nav and rail were tried and reverted at the owner's request (the bars are docked again, as before).
- Decision 0037: the glow/shade is now a hard flip at OKLCH lightness 0.6 (`--s4-glass-glow-flip`), with identical top/bottom geometry and strength in light and dark (`glow-alpha`, `glow-shade-alpha`; `glow-amount` and `glow-shade-side-alpha` removed).
- (Superseded by 0037) The edge glow inverts into an ink edge shade on light surfaces and stays a white glow on dark ones, per surface, continuous in lightness (`--s4-glass-glow-shade-alpha`, `-shade-side-alpha`; decision 0036).
- Glass edge calibrated to the iOS tab bar (rim top and bottom 1.0 light / 0.55 dark, none on the sides, glow 0.5 over 12px) with a plain fallback where color-mix math is unsupported (decision 0034).
- Top and bottom glass edges are lit equally (no dark bottom line; tokens `bottom-lift` and `bottom-target` removed; decision 0033).
- Floating buttons with a `data-color` use a 90% tint (`--s4-glass-tint-opacity-fab-color`); the default FAB keeps 75% (decision 0032).
- Glass edge light takes its color from the surface (`--s4-glass-edge-lift`; tokens `-top/-side/-bottom` became `-top-alpha/-side-alpha/-bottom-alpha`), the glow is stronger (decision 0031).
- Optional edge glow follows the edge light per side (`--s4-glass-glow-amount`, `--s4-glass-glow-size`; replaces the all-round glow and sheen tokens; decision 0030).
- Glass edge width follows the screen: x1.5 on standard-density monitors, x2 on large ones (decision 0029).
- FABs are glass tinted with their own color (`--s4-glass-tint-opacity-fab`, 90%); `check-glass` proves 3:1.
- Icon sets: Solar (default), Phosphor Duotone, Phosphor Bold Duotone; `S4.icon.use(id)`.
- New components: avatar (moved from list), accordion, banner, skeleton, breadcrumbs, pagination, stepper, empty state (41 in all).
- Demo is now Orion Showcase, a generic mobile app showing every element.

### Changed (glass from the playground, 2026-11-11, decision 0021)

- Glass: tint 60% to 75%, blur 16px to 8px, saturate 120% to 150%, backdrop contrast/brightness filter removed (the tint alone keeps text at 5.5:1 or better over any backdrop).
- Glass edge: the 0.5px frost line is replaced by a 1px top-light edge (`--s4-glass-edge-top`, `-side`, `-bottom`, `-line`; `--s4-glass-highlight-*` removed). Drawn with inset shadows, so it follows corners and does not scroll with content.

### Changed (simpler motion, 2026-11-11, decision 0022)

- Dialogs and the phone sheet card **pop** (rise 16px and fade); menus **drop** 8px from their button. Container transform, menu emerge and the other menu styles removed; `S4.transition.containerTransform` and `unfold` remain as aliases; `data-motion` on menus is ignored.
- Every transition animates only transform and opacity, glass stays glass throughout, and a new transition on an element starts from where the previous one was (no stuck states on fast taps). orion.js 125 KB to 95 KB.
- The Claude Design drafts of decision 0020 were not adopted apart from the glass.

### Fixed (QA pass on motion, 2026-11-07)

- Container transform (dialogs, sheets, row to detail): the blur is now off for the whole time the shape moves (WebKit draws a backdrop blur unclipped by `clip-path`, the likely cause of the choppy iPhone morph). After landing the blur comes on under the still-solid color, holds 120ms, then the color fades to glass; closing settles the glass to solid in place first, then collapses.
- Container transform: closing while it is still opening no longer flashes back to glass; the running transition is ended cleanly first.
- Menus (`emerge`): re-tapping the button while its menu opened or closed left the button with a raised `z-index` and `position` that grew with every tap; now the running animation is ended first and the button is always restored. The layer is also corrected when the button sits inside a glass bar (a backdrop-filter ancestor moves `position: fixed`).
- Tooltips never show over their button's own open menu.
- Extended FAB: the label fold animated from a 20em cap, so it stalled and then snapped; `fab.js` measures the label so the fold starts at once.
- Snackbar arrival: no more 0.97 scale (content is never scaled to appear); a 10px rise and fade as decided in 0010.
- Docs and skill: menus emerge from their button (was "unfold"); snackbars rise (was "slide from the edge").

### Changed (glass edge, 2026-11-07, decision 0013)

- Glass: a 1px frost line (white at 20%, `--s4-glass-highlight-*`) replaces the elevation shadow on glass surfaces; the shadow returns wherever glass is solid. Fill and contrast guarantee unchanged.
- Glass: color boost through the backdrop reduced from 180% to 120% (decision 0014); blur and tint unchanged.
- Glass: items on glass (decision 0015): buttons, chips and text fields keep their own color at full fill (`--s4-glass-item-fill`), text fields and the unchecked switch lose their outline at rest, outline-only items (outlined button, unselected chip) get the frost line (`--s4-glass-item-outline`).
- Glass: frost line thinner (0.5px, 28%) and drawn only on the content-facing edge of full-width bars (decision 0016). The demo's stylesheet copy is now built and checked by `npm run build`.
- No shadows anywhere (decision 0017): all elevation tokens are flat.
- Menu motion (decision 0018): menus now emerge from underneath their button (default `emerge`): only the shape moves, the button and its label stay still. Other styles via `data-motion` (`quiet` is the old unfold).
- Review labs: an animation scrubber (`explore/lib/scrub.js`, also `demo/index.html?scrub`) to freeze and drag through any animation.
- Review labs: a picked card or chip can be tapped again to deselect.

### Explored (not part of 1.0.0 yet)

- Liquid Glass Lab 5 (decision 0019, abandoned 2026-11-10): liquid glass over real pages through a mirror (a live copy of the content with the lens filter on it), meant to work on iPhone (the demo hook was removed).

- Liquid Glass Lab (`explore/liquid-glass.html`, engine in `explore/lib/liquid-glass.js`): glass that refracts like a thick slab with curved edges (squircle bevel, Snell's law), light blur, specular rim, soft shadow, shapes that melt together and a magnifying lens on the nav bar. WebGL2 engine (all browsers, over app-drawn backdrops) and SVG `backdrop-filter` engine (Chromium, over any DOM). Proposes an adaptive tint that keeps text at AA per pixel. Awaiting the owner's picks. After the first look: no color split (no rainbow fringes on white), a slight blur that's always on, and extra softening along the rim where the bend stretches content, so it never pixelates. Owner picks recorded in decision 0006 (extra liquid, adaptive tint, melt, every glass surface); added the frosted extra liquid material (more blur, firmer base tint, calmer colors, 7:1 text target, clearer outer rim) and a Frost Level question. Second round (owner: Material first, refraction and transparency only): new Material Liquid material (Liquid bend with a soft, seamless edge; frosted; no melting, lens, edge highlight or glow), M3 layout in the lab (full-width bars bend only along the content-facing edge), and a question on which raised surfaces get it. 0006 rewritten. Then shelved by the owner: today's glass (0004) already gives raised surfaces the transparency and depth wanted; liquid glass is not adopted.

### Changed (owner critique round 2, 2026-11-07, decision 0010)

- Progress: no stop dot at the end of the linear track.
- Snackbar: pill shaped, arrives with a small rise and fade.
- Menus: more rounded, quieter open. Tabs: fully rounded tray and pill.
- Nav bar and rail: a rounded highlight covering icon and label slides between items.

### Changed (Style Lab, 2026-11-07, decision 0009)

- Text fields are the Quiet Box: label above a thin-outlined box, ink focus ring; the filled and outlined variants, the floating label and the notch are gone (`data-variant` is ignored).
- Checkboxes are Soft Squares (20dp, 6dp corners, thin outline).
- Tabs are a Segmented Tray: a flat ink pill slides between tabs in a soft tray (secondary: a quiet pill, no tray).

### Changed (owner critique, 2026-11-07, decision 0008)

- Motion is much quicker and tighter: spatial 260 ms (was 415), fast-spatial 220, slow-spatial 340, effects 120, fast-effects 90; far less bounce.
- Glass surfaces opened by a container transform turn to glass during the last part of the move instead of after landing.
- Menus grow out of their anchor like a container transform; clicking an open menu's button closes it (menus are `popover="manual"` with their own outside-click).
- Table sorting uses the calm spring (no overshoot). Checkbox mark fades out on uncheck. Slider has no end-of-track dot (dots only with `data-stops`).

### Fixed (2026-11-07)

- Removed the light hairline on the top edge of glass surfaces (menus, tooltips, sheets, bars).

### Changed (owner review, 2026-11-04)

- Connected button groups are angular again: inner corners use the M3 Expressive values (xs 4, s and m 8, l 16, xl 20; tighter while pressed) and the selected button morphs fully round. The "too sharp" look from 2026-10-28 came from the 9999px bug, fixed then, not from the small corners.
- App shell: from 840 a FAB in the rail's slot hides the views' pinned (`data-fixed`) FABs, which otherwise floated over list content. The demo has a rail FAB.
- List: a trailing value followed by an icon sits on one line instead of stacking.
- Container transform: parts of the source hidden by its context (the label of a FAB in a collapsed rail) stay hidden in the carried copy.
- Page checker: also audits every app-shell view that was hidden on load (contrast, names, sideways scroll, glass on content), not just the first one.
- Icon Lab (`explore/icons.html`): plain or boxed glyphs for add, close, check and menu; awaiting the owner's pick.

### Fixed (end-to-end review, 2026-11-03: "symbols moving around" in the container transform)

- The surface now travels from the source (transform + clip) instead of being revealed by a clip window moving across still content, so icons and labels ride on the container instead of sliding through it.
- A source outside the surface's box (FAB beside a centered sheet on desktop, a button below a dialog, a wide row opening a narrower dialog) is now where the morph starts; before, it started from the surface's edge and the label was clipped away. Parts of the source reaching past the box are painted by a spread shadow in the container color.
- Closing: the carried label no longer inherits the hidden source's `visibility: hidden`; it fades back in instead of the real source popping in at the end. Content is gone by 20% of the close.
- Glass surfaces stay solid (no blur) while the shape moves and turn to glass once landed; the page behind no longer shows through sharp mid-morph, and `clip-path` never moves over `backdrop-filter`. The shadow rises after landing.
- Colors given as `oklab()` / `color-mix()` are read correctly (through a 1px canvas), so list rows start from the color the eye sees. Corners are taken per corner (sheets keep their square bottom), and spring overshoot no longer applies to the container's edges.
- Gallery theme bar: the Color, Theme and Contrast groups follow theme changes made elsewhere (swatches, a saved theme).

### Fixed (owner review of the demo: animations glitchy, button group corners too sharp)

- Root cause of the "sharp angles" and of jumpy press/toggle animations: buttons used a literal 9999px for "fully round". Browsers scale all of an element's corner radii down together when two on one side add up to more than the side, so in a connected group the inner corners collapsed to square whatever their value, and press/toggle morphs between 9999px and 8-28px sat unseen until their last few percent and then snapped. Buttons, icon buttons and group buttons now use half their height as "full".
- Tabs: no more filled slab behind the tab row (it read as a square cut-out); the row and each tab have soft top corners.
- Radio and checkbox groups in a `<fieldset>`: a soft outlined box (medium corners) instead of the browser's square one.
- Demo: KPI status pills hug their label instead of stretching across the card.

- Container transform: a transparent source (outlined or text button, list row) no longer makes the morphing surface see-through; it starts from the color the eye sees there. An outlined source keeps its ring until it fades. The clip now leaves room for the surface's shadow, so the shadow no longer pops in when the morph ends (same for menus). Glass surfaces fade their blur in with the color instead of switching it on at the end.
- Container transform: the source's label and icon no longer shift when the morph starts. The carried copy keeps the source's own classes (icon size, gap, letter spacing), so it lays out exactly like the real button.
- Shared axis: the app bar title and the scroll reset now happen at the moment of the swap, so the old view no longer jumps to the top while it fades out (`sharedAxis` takes an optional `onSwap`).
- Connected button groups: inner corners are large (xs medium, l extra-large, xl extra-extra-large) instead of small, so they sit softly next to the fully round selected button. (Reverted 2026-11-04: angular inner corners again, see above.)

### Added

- `demo/`: Pocket Ledger, a personal finance app that uses every component, built from the skill alone (Phase 6). Review in `docs/decisions/0005-phase-6-review.md`.
- Skill: "Build notes" in `patterns.md` (rail FAB, list/detail, sheet validation, search empty state, charts in hidden panels).

- Repo structure: `tokens/`, `components/`, `docs/`, `skill/`, `demo/`, `explore/`, `scripts/`, `LICENSES/`.
- Decision log: [0001](docs/decisions/0001-phase-1-audit.md) (audit and design decisions), [0002](docs/decisions/0002-repo-structure.md) (repo structure).
- Review labs on GitHub Pages (`explore/`): States and Shape, Motion Lab, Transitions Lab, with a saved questionnaire.
- Tokens ([0003](docs/decisions/0003-tokens.md)): 291 tokens in W3C DTCG format across color (49 M3 roles × 4 modes), typography, shape, spacing and size, elevation, state, motion (9 springs) and glass.
- `scripts/build-tokens.mjs`: generates `tokens.css` (every mode, zero-specificity blocks in `@layer s4.tokens`), `tokens.ts` and `tokens.json`; validates aliases and types; checks WCAG AA on 42 color pairs per mode.
- `scripts/generate-color.mjs`: default color roles from a seed with Material Color Utilities.
- CI workflow running `npm run check`.
- Tokens reference page (`tokens/index.html`) and foundation docs for color, typography, shape, spacing, elevation and motion.

- Glass layer ([0004](docs/decisions/0004-glass.md)): very clear 60% glass on chrome and overlays with a backdrop compression that guarantees AA text over any backdrop for every seed (`scripts/check-glass.mjs`), hairline edge, two-layer limit, solid fallbacks.
- 33 components with reference pages and READMEs: button, icon button, button group, FAB, app shell, top app bar, nav bar, nav rail, tabs, toolbar, search, card, pane, list, divider, table, text field, chips, switch, checkbox, radio, slider, swatches, badge, status, progress, menu, dialog, bottom and side sheets, snackbar, tooltips.
- Runtime (`orion.js`): auto-init, theme (seed, mode, contrast, saving), icons, and the transition patterns (container transform, unfold, shared axis, slide from edge).
- Set-neutral icon vocabulary (`components/icons/names.json`) built from Solar.
- `scripts/build.mjs`: bundles `components/orion.css` and `orion.js` and copies assets into the skill.
- The S4 Orion skill (`skill/orion/`, packaged as `skill/dist/orion.skill`), replacing the S4 Material skill:
  `SKILL.md` (trigger, philosophy, page shape, decision rules, common mistakes, worked example), hand-written
  `references/patterns.md` (screen patterns, theme controls, saving data, theming API), and references generated from
  the repo (components, tokens, icons, foundations).
- `skill/orion/scripts/check.mjs`: loads a page at 390px dark and 1280px light and reports console errors, unknown
  icons, sideways scroll, rendered contrast (including worst case on glass), unnamed controls, glass on content, and app
  CSS that breaks the rules; warns on extra filled buttons and non-Title Case labels; saves screenshots.
- `skill/orion/scripts/inline.mjs`: turns a page into one self-contained HTML file (CSS, JS, icons, font, color).
- Three eval cases for the skill (`skill/orion/evals/`).

### Fixed (during 1.0.0)

- A fixed FAB inside the app shell now floats above the nav bar instead of covering it (`--s4-app-inset-bottom`).

### Fixed (from S4 Material 1.3)

- Reduced motion now wins over every motion scheme; medium/high contrast no longer leaks into other looks; the no-blur fallback now applies in dark mode. All mode blocks share zero specificity and a fixed order.

### Decided (from S4 Material 1.3)

- Stock M3 states (secondary focus ring) and the stock M3 Expressive shape scale, replacing S4 Material's softer corners.
- Default color is monochrome; any app can set its own seed.
- M3 Expressive springs replace S4 Material's Fluid motion.
- Origin motion (scaling a surface out of its source) is replaced by container transform, unfold, shared axis and slide from edge.
- Glass only on floating chrome; cards, panes, lists and fields become solid tinted surfaces.
