# 0151: For frameworks (2026-12-29)

**Status:** Accepted (round 158). Completes 0138 (Orion leaves the markup of a page or a framework alone); uses 0136 for what migrates and 0099 for the budget. The review it answers:
`docs/history/round-0146/review/engineering.md`, items 7, 10 and 14 and breaking changes 3, 5 and 7.

## What was already right

Rounds 146 to 156 had closed most of item 7 and all of item 8. Each has a test that would fail again:

| Finding | Closed by | Held by |
|---|---|---|
| React and a bare table, parents Orion added | 0138: the page writes the wrappers | `test:lifecycle` parents, react |
| Server rendering, no way to hold the first pass | 0138: `data-s4-start="manual"`, `S4.start()` | `test:lifecycle` react (a hydrated page), `test:frameworks` react |
| Stale controls: `.value`, `form.reset()`, `data-icon`, a later `data-tooltip` | 0138 | `test:lifecycle` values |
| Copied markup dead, "done" marks in attributes | 0138: no mark stands in the page | `test:lifecycle` copies, `test:frameworks` copies (htmx, Turbo) |
| Leaks on leaving | 0138: `S4.util.live`, `S4.destroy` | `test:lifecycle` mounts, `test:frameworks` react (30 times) |
| Navigation with two owners | 0141 | `test:navigate` |

Not taken: setting up inside a shadow root. It is written down as a limit.

## One: a strict policy costs nothing

With `style-src 'self'` a theme did nothing and said nothing. Orion now needs neither `unsafe-inline` nor `unsafe-eval`.

- Colors go into the page as constructed stylesheets (`document.adoptedStyleSheets`), written by the color engine's own file, which loads only on a page with a seed. No `<style>` element is made.
- What a script measures (a column's width, a pinned column's place, a tree's depth) is written through `el.style`, never as `style="…"` in markup. A chevron's bend is data on the drawing, `data-arms`.
- What Orion fetches carries the nonce of the page's scripts. There is no option to set.
- The page needs `img-src data:` for the marks its stylesheet carries. That is said, not worked around: files of their own would be more requests for every page.
- Trusted Types are a limit, written down.

## Two: every control says `s4-change`, with `value`

A control had one of three events and one of nine names for what it holds. A person who listens should not have to look it up: `s4-change` on the control's own element, once for each thing a person does,
and `event.detail.value` is what it holds now. More may stand beside it (`previous`, `marks`, `item`).

- A checkbox, radio, switch, text field and select say it too. A value set by a script says nothing, as before.
- `s4-toggle { pressed }` of a toggle button, `s4-select { date }` of a month, and the names `pressed`, `seed`, `files`, `wrap` and `shown` in a detail still come, until 4.0.
- `s4-select` stays for what is chosen and gone (a menu's item, a table's row that opens), `s4-toggle` for what opens and closes.
- A table says many things (`type`: `sort`, `select`, `edit` …), so its detail keeps its own list.
- **The upgrade moves a listener only when the app's own words prove it**: it is on the control itself (an id or a class found in the app's markup), and all its handler does with its own event is read names of the detail.
  Another object's `.detail.date` is the app's data; an event the app sends itself keeps its name. Every other place that names one of these events is listed, on any line and in any form (`skill/orion/scripts/listeners.mjs`).
- **Once is once.** A field that writes what was typed in its own form does it in the input's own `change`, before anyone hears of it, and a browser that sends `change` again for that is not passed on:
  a value a field has said is not said twice until the app writes one. (Before, a number typed as 1200 and a time typed as 9am were said twice, and a filter's `onChange` ran twice.)

Every event and every public name has its types in one hand-written file, `components/signatures.json`. `check:api` holds it to the code both ways: an event the code sends and nobody typed fails, and so does the reverse.

## Three: modules that touch nothing until asked

`orion.mjs`, `orion.core.mjs` and one for each pack, language and icon file. Each holds the finished script file as it is, so there is one Orion and not two. Importing one does nothing to a page (an icon module fills
`window.S4_ICONS`, no more) and does not fail on a server; the first use of `S4` runs the scripts, `S4.start()` sets the page up. `orion/auto` does both, as the plain script does, and the plain script is unchanged.

`orion.d.ts` is generated from `api.json`. `package.json` names all of it, so a folder or a git install works. The package stays private and is published nowhere: that is the owner's to decide.
The skill does not carry the modules (they would double its scripts): it carries the script that makes them beside an app's files, each with its types.
A listener for any control knows the names any of them says and no other, so a mistyped one fails; the names that go with 4.0 are marked deprecated.

## Four: a React example that is a test

`examples/react/`: a form, a table, a dialog, a chart and a theme switch, plain modules, no bundler, under a strict policy, drawn in the browser and written by a server. Four helpers of a few lines are all it needed.
React is in no commit; CI installs it at fixed versions. It found two faults: a menu copied while it moved broke the next press, and a dialog whose opener was gone left the focus nowhere in the example.

**What the framework takes over late.** A server's page can hold parts that are taken over after the rest: a lazy import, a streamed part. React's first effect, where `S4.start()` is, runs before them, and a part Orion has
drawn in by then no longer is what the server wrote. Orion can't see which parts wait without reading React's own marks, so the part says it: `data-s4-skip` on its outermost element until the framework has it. Orion sets a part up when
that attribute goes. The example has such a part, streamed on the server's first answer.

A press on a button whose menu or dialog is not in the page now says which one in the console.

## Five: two token prefixes stay

3.0 keeps both: `--md-*` for the roles of color, type and shape, `--s4-*` for the rest. A new token is `--s4-*`. One prefix was built and measured (191 names) and is not worth it:

- **A renamed bundle ignores, without a word, what an app or a brand file sets under the old names.** The upgrade can't see a name an app puts together in a script.
- **Aliases don't fit and can't work both ways.** They are 838 bytes over the full stylesheet's limit and 235 over the site's; an alias lets an app read the old name, not set it, and in a themed region it must be written again.
- **Nobody gains anything they would see.**

## Costs

No limit raised, no look changed. The color writing moved out of the core script into the color engine's file, which paid for the rest.
