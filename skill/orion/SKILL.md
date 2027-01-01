---
name: orion
description: "Orion, the user's own design language for tools, dashboards, desktop apps and websites: one seed color drives the accent roles on a neutral base, with Inter, Solar icons, Title Case labels, round filled shapes, eight named springy motion patterns and a very clear, contrast-guaranteed glass layer on what floats. Ships CSS and JS with 93 components (app shell, tables, filters, charts, fields, menus, dialogs, desktop menu bar, assistant…), 17 app templates (dashboard, data table, desktop app, workspace, board, chat…), 7 site templates, tokens, and a page checker. Use it whenever the user wants a web app, tool, dashboard, page, site, prototype or mockup built or restyled in Orion or in \"my design system\". Also use it to upgrade an app that already uses Orion or the older S4 Orion or S4 Material skills, or when the user says \"update to latest Orion\". Not for S4 Glass or S4 Flat, and not for documents, slides or charts on their own."
---

# Orion

Orion is the user's own design language, first of all for tools, dashboards and websites. What it looks like:

- **A neutral base and one accent.** Surfaces, text and lines are gray; one seed color marks where you are, the main action, switches and focus. Status has its own fixed tones.
- **Inter, round filled shapes, Solar icons, Title Case labels.** Nothing is outlined and nothing has a shadow.
- **Clear glass on what floats** (bars over scrolled content, menus, dialogs, panels), with proven contrast. Content is solid.
- **Motion that answers at once:** eight named patterns on Orion's springs. What a tap brings can be read in the first frames.

It comes with its own files, checks and templates, so most of a build is choosing well. When a question isn't answered here,
do what the closest template does. Open a reference when a step names it, not up front.

## 1. Decide what is being made

Read the row's files before you write anything. For markup every job uses **`references/markup.md`**: each component once, the smallest markup that is right, its options, calls and events. `components.md` has the whole story of a part (when to use it, all options, its keyboard): search it for the class. Every `S4` name with its types is in `assets/orion.d.ts`.

| The job | Start from | Read first |
|---|---|---|
| **A tool or dashboard** in the browser: records, numbers, a calculator, a tracker | step 2, "Tools and apps" | `app-rules.md`, `setup.md` ("The shell") |
| **A desktop app**, or a tool open all day in a window | `desktop-app.html`, or `workspace.html` when several panes stay in view | the same, with "Desktop windows" and "Data at scale" in `app-rules.md` |
| **A phone app** people install | the template for what it does | the same, with "An app people install" in `setup.md` |
| **A website** | step 2, "Websites" | `sites.md`, `writing.md`; with a big picture or title the scene section of `components.md`, with a brand look `characters.md` |
| **A new screen or a change** in an app that has a look already | the app itself: its files, its stylesheet, its `orion.json` | the section of `app-rules.md` the change touches |
| **A newer Orion** for an existing app | "Upgrading an app", below | `upgrading.md` |

Four questions change what you load, so settle them now:

- **A new app for someone, or one that keeps their data?** `working.md`: how much to ask, a mockup before the build, saving without losing.
- **Which language?** The app speaks the language of the request and its people. Not English: `languages.md`.
- **A framework or a build step?** `frameworks.md` (modules, types, React, server rendering, a strict security policy).
- **Something Orion doesn't have** (a map, a canvas, a drawing)? The app makes it from Orion's rules (rule 2; `patterns.md`, "A drawing of your own").

## 2. Start from the closest template

Copy the file from `templates/`, the files its first comment names (from `assets/`) and its `brand/<name>.css`, if it has one,
into one folder. Pick by what people do, not by the subject. Keep the structure, replace every word and all the data. In
an app with several screens each view may come from another template, inside one shell (`.s4-app`).

**Tools and apps**

| Template | For | What comes first |
|---|---|---|
| `dashboard.html` | how are things: cash, sales, health, status | the one number, then why it moved, then who to act on |
| `data-table.html` | hundreds of records or more: registers, stock, admin | the filter bar and the rows |
| `list-detail.html` | a queue worked item by item: mail, tickets, orders, contacts | the list with the open item beside it |
| `kanban.html` | things that move through stages | the columns |
| `calendar.html` | bookings, shifts, schedules | the month with the day beside it |
| `editor.html` | notes, documents, anything people write | the page being written, its outline beside it |
| `gallery.html` | photos, files, products browsed by eye | the pictures |
| `chat.html` | people talking (a list of conversations beside the thread: `patterns.md`, "Messages beside their conversations") | the thread |
| `assistant.html` | a tool with an assistant beside its data; `app-rules.md`, "An assistant in a tool", says when one belongs | the records, then the assistant |
| `tool.html` | a calculator, converter or generator | the inputs with the live result beside them |
| `desktop-app.html` | a desktop app with files, a menu bar and settings | the sidebar, the open file, its inspector |
| `workspace.html` | a control room: several panes in view, arranged by the person | the panes, a console under them |
| `settings.html` | an app's settings (with many categories: the settings view in `desktop-app.html`) | who you are, how it looks, the rest |
| `checkout.html` | a booking, an application, any task in steps | the step, its summary beside it |
| `onboarding.html`, `sign-in.html` | the first minute; one task on one screen | one idea or one form |
| `article.html` | long reading inside an app | the title and the text |

**A tool with one screen:** pick by the question it answers ("how are things" is the dashboard, "what do I do next" is `list-detail` or `kanban`, "what comes out" is `tool.html`) and take that one's body. Its shell is `tool.html`'s: a
top bar and the content, with no rail and no nav bar. A second place is a page over the first (`.s4-subpage`), which needs no navigation either.

**Websites** (`body.s4-site`: no app shell, no navigation bar)

| Template | For |
|---|---|
| `product.html` and its `product-*.html` pages | a tool or app with screens worth showing |
| `landing.html` | a product told in short sections; also what to take a bento, a FAQ or a quote from |
| `pricing.html`, `docs.html`, `blog.html` | plans, documentation, an index of posts |
| `site.html` | a studio, a portfolio, a person |
| `restaurant.html` and its `restaurant-*.html` pages | a place or a thing with a real photograph, and a brand look that was asked for |

## 3. Make it its own

A template with new words is still the template. Answer these in a few lines before you write markup, and show them to
the person if there is a choice to make:

1. **The idea.** One sentence about the people and the job, not the design: "she opens it on Monday to see who owes her". If it would fit any app, look again.
2. **What comes first.** The number, the row or the moment they came for. It gets the size and the place; the rest steps back.
3. **One memorable thing**, drawn from what the product is about: a tide curve on a boat calendar, a road of today's doses. An app piece on Orion's tokens (`patterns.md`, "Making it the app's own"). One, not three; a tool may need none.
4. **The accent and the type.** The brand's color, or `mono` when there is none. Inter, unless the brand has a face of its own for headings.
5. **Density.** At a desk all day: `density: 'auto'`, and for a wide table `data-dense-rows`. Read on a phone: leave it.
6. **What the pictures are.** Real screens, real photographs, a drawing of the thing itself, or none. In a tool usually none. For a site: `sites.md`, "Pictures".
7. **What stays quiet.** Name two things you will leave plain. If everything asks to be looked at, nothing is seen.

Then set it in one call, with about three dials of your own as one character (`dials.md`). Write the same dials as attributes on
`<html>` (`data-corners="soft"`) and link a brand file, so the first frame is right already:

```js
S4.theme.restore('my-app-theme', { seed: '#a33a12', corners: 'soft' }, { only: ['mode'] });   // a fixed brand: only light or dark is saved
```
```sh
node <skill>/scripts/brand.mjs --seed '#a33a12' --out brand.css    # linked right after Orion's stylesheet; not needed for mono
```

Leave `only` out when people pick their own accent. A **character** (a brand's own title face and colors, `characters.md`) is
only for a website whose person asked for a brand look, never for a tool. "Not like every other website" asks for an idea, not for a character (`sites.md`).

## 4. Build

- **Files.** `setup.md`, "Which files to copy", is the one list. A prototype links `orion.css` and `orion.js`; a finished app the lean core and the packs it uses (`node <skill>/scripts/packs.mjs page.html` prints the tags); a site the site bundle. One self-contained file: `node <skill>/scripts/inline.mjs page.html`.
- **Markup** comes from `markup.md` and wires itself, also what your script adds later. Code that reads a component's value at the start waits: `S4.ready.then(start)`.
- **Values** come back as `s4-change`, with `event.detail.value`. Copying is `S4.util.copy`, undo is `S4.undo`, desktop actions are `S4.commands`. A form that saves from a panel closes it when it is right, not before (`markup.md`, sheet).
- **Real content.** Write the actual words, names and numbers of this job, long ones too. What isn't known is missing (`null` in a chart), never 0.
- **Record the version:** keep `<meta name="orion">` and run `node <skill>/scripts/upgrade.mjs <app-dir> --init`; the next upgrade reads the `orion.json` it writes.

## 5. Look, then check

Look before you check: a page can pass every check and still be dull.

- **Look** at 390 and 1280, in light and in dark (and at 1600 for a desktop tool). Is the first thing you see the first thing they came for? Can you point at the memorable thing? Cover the name: could this be any other app? Then go back to step 3, not to more decoration.
- **No browser here?** Then this half is done by reading and computing: seven checks in `checker.md`, "Looking with no browser". Say in the hand-over that nobody has seen the page.
- **Use it:** the main task with the keyboard alone, an empty list, a very long name, a failed load, Undo.
- **Check:** `node <skill>/scripts/check.mjs page.html`. It opens every view as a dark phone and a light desktop and fails what breaks a rule: contrast as drawn (over pictures too), overflow at seven widths, unknown classes and icons, raw values, broken words, a page that jumps as it loads. Fix every error, run it again, look at the two screenshots. With no browser it runs the half that needs none, which also reads the classes and icons your scripts write, and exits 3. Messages, and what it can't see: `checker.md`.

## 6. Hand over

Say what you built and what to open first; what is made up (data, a service, a language no native speaker has read); and a
short **Orion report**: custom pieces and why Orion had none, rules bent and why, problems logged, what wasn't checked.

## The ten rules that matter most

These are the ones app sessions break most, or the ones the checker can't see. The full rules are in `references/app-rules.md`.

1. **The app is the app** (0053). Restyling keeps every screen, their order and the app's own pieces (its calendar, its road). Never drop one or swap it for the nearest stock component.
2. **Orion for what it has; your own pieces from its rules** (0104, 0107). A choice is `.s4-chip`, an action `.s4-button`, a text style `.s4-<role>`; a row opens or acts, or does both with two controls side by side. Never hand-roll what Orion owns: selection, the clipboard, big or editable tables (`S4.table`), charts, commands, panes, an assistant's thread. What it lacks goes in the app's stylesheet with an app prefix (`.mp-cup`, `--mp-gap`), never as an invented `--s4-` token.
3. **Roles and tokens, never values.** No hex (but for what has a color of its own, paint or a product: `patterns.md`), no alpha gray, no raw duration, no `transition: all`, no shadow, no `!important`, no bare element selectors, never an edit to Orion's files. These are still the most common failures.
4. **One accent job per screen** (0070, 0143). At rest: one filled action (the next act on the work in front of them) and one accent selection (where you are). A FAB counts only in `data-color="primary"`. Everything else is neutral, the rail's button and a picked row included.
5. **In place first; a dialog only asks** (0047, 0064). In place, expand, menu, pane, floating panel, dialog: the first that fits. A dialog is a question with named answers, never "OK" and never a form. Working on one item is a page (`.s4-subpage`).
6. **Glass only on what floats** (0004, 0088). The components have it already. Cards, lists, panes, fields and tables are solid, also when someone asks for glass cards: say why (words over moving color stop being readable) and offer the floating parts.
7. **Every collection has its states; forms never nag** (0051). What an app loads or can empty sits in `.s4-states`: loading, empty, error, offline. Errors appear on leaving a field, settings save as they change, reversible actions just happen and offer Undo. (A site bundle page has no states; it shows an `.s4-empty` itself, as `blog.html` does.)
8. **Words** (0065, 0120, 0150). In English, Title Case for labels and sentence case for sentences; other languages use their own case. Units keep theirs (250 g). Name an action by what happens ("Pay Bill") and keep the word through the flow. A status is a tinted pill with a word, never color alone.
9. **Groups you can see; one page for phone and desktop** (0106, 0109). Rows sit in a `.s4-pane` or `.s4-card` with a heading. A phone has all the information and a wide box adds: use `.s4-split`, `.s4-grid`, `th[data-priority]` and container queries, never a window media query.
10. **Character comes from the dials, never from restyling** (0055, 0067). A dial takes only its listed values. Never shrink, dim or brighten one component: density, a dial or a region's theme does it. `gray` only when the person asks; every font is self-hosted.

## Upgrading an app

When the user says **"update to latest Orion"** (or "upgrade Orion"), follow `references/upgrading.md`. In short:

1. **Get the latest Orion first**, even if this skill is older: the attached repo `4RK0S4H4/Orion` (pull it), else unzip `https://github.com/4RK0S4H4/Orion/raw/main/skill/dist/orion.skill`. That folder is `<source>`.
2. Read the app's `orion.json`, then the plan: `node <source>/scripts/upgrade.mjs <app-dir> --source <source>`.
3. Apply it with `--write`, work through every judgment item in `orion-upgrade.md`, and try to delete each workaround whose problem it says is fixed.
4. Check and look at every page as in step 5; commit with the version the report names. The latest Orion can be past its last release: the script knows, does the steps written so far, and records it in `orion.json` ("unreleased").

A **major** version changes how things look: redraw each screen in the new rules, and keep every screen and element the app has.

## Found a problem in Orion?

Something broken, missing or surprising in a component, token, rule or the checker: don't patch Orion's files and don't work
around it in silence, because every other app has the same problem. Where the repo `4RK0S4H4/Orion` is attached, open an issue with its
`from-app` form (else an entry in the repo's [inbox](https://github.com/4RK0S4H4/Orion/blob/main/docs/issues/inbox.md) on a branch `issues/<app>-<date>`, never `main`); with only this
skill, tell the owner in chat: component or page, what happened, what you expected, steps, browser and Orion version. One
problem each. The workaround goes in the app's own stylesheet with a comment naming it. An element Orion doesn't have is no defect: make it.

## Reference files

| File | Open it when |
|---|---|
| `references/working.md` | starting an app with someone (how much to ask, a mockup first), or an app that keeps people's data |
| `references/setup.md` | copying Orion in, linking files, writing the shell, an installed app, a single file |
| `references/app-rules.md` | choosing between components, or deciding how a behaviour works |
| `references/patterns.md` | laying out a screen (dashboard, settings, forms, states), an app's own piece, its colors, a picker over a drawing |
| `references/markup.md` | writing any markup: every component on one short sheet |
| `references/components.md` | when to use a part, all its options, its keyboard; it is long, so search for the class |
| `references/sites.md` | building any website |
| `references/characters.md` | a brand look was asked for |
| `references/dials.md` | choosing the accent's companions, or theming a region |
| `references/checker.md` | running the checker, reading its report, or working with no browser |
| `references/languages.md` | the app isn't in English, or is in several languages |
| `references/frameworks.md` | a framework, TypeScript, modules, a strict security policy, the list of every event |
| `references/upgrading.md` | moving an app to a newer Orion |
| `references/writing.md` | writing any words on a screen |
| `references/tokens.md`, `references/icons.md` | you need a name |
| `references/color.md`, `references/typography.md`, `references/spacing.md`, `references/shape.md` | choosing a color role, setting type or bringing a face, spacing a layout, choosing a corner |
| `references/glass.md`, `references/elevation.md` | anything see-through, or raising a surface |
| `references/motion.md` | writing an animation |
| `references/accessibility.md` | what Orion guarantees, and what stays yours |
