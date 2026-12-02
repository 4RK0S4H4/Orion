# 0087: A search button puts the cursor in its search field (2026-12-02)

**Status:** the owner's request (round 0067, issue 137). Amends [0049](0049-never-focus-a-field.md) (and its 0067 amendment).

## What the owner said
"Search should automatically focus the search bar so I don't have to click twice then type."

Before: every search in the templates and the Showcase is the command palette behind a search icon in the bar
(`[data-palette]`, "Search And Commands"). Opened by mod+K the cursor was in its box (0067); opened by a click or tap it
was not (0049), so the person clicked the icon, then clicked the box, then typed.

## The rule
- **The person's own click or tap on a search button puts the cursor in its search field**, on desktop and on a phone. A
  search button is a control whose only job is to open search: the search icon in the bar (`[data-palette]`), an
  expanding search field, the palette's search opened from a button. Pressing it says "I want to type a query", the same
  as a shortcut does (0067), so the field takes the cursor at once. On a phone the keyboard comes up: that is what the
  person asked for. `palette.js` focuses the box inside the click's own turn (a phone only raises its keyboard for a focus
  inside the person's gesture), and only for a trusted click (`isTrusted`): a script's `.click()` is not the person.
- **Everything else stays as 0049 says.** No cursor in a field on page load; when a page, panel, dialog, menu or expand
  opens for anything else (Reply opens a composer, Edit opens a form: the person may want to read first, and on a phone
  the keyboard would cover what they opened); after a validation error; from `S4.palette.open()` or any other script; for
  any field other than the search field the button opened.
- A search field already on the screen (`.s4-search` in a page) is not opened by anything: the person taps it, as before.

## Proof
- The suite: the search button on every page with one must leave the cursor in the palette's box (it failed the
  opposite before); `S4.palette.open()` from a script must not; mod+K still must.
- The page checker (`skill/orion/scripts/cursor.mjs`, new, run on every page at 390 and 1280): for the first dialog,
  floating panel, expand, page, menu and search button on the page it clicks as a person would and fails a field holding
  the cursor after anything but a search button, and a search button that leaves the cursor outside its search field.
  Known-bad page: `tests/fixtures/bad-cursor.html` (an expand whose script focuses its reply field), in `npm run test:checker`.

Not checked here: the keyboard rising on a real iPhone after the tap (WebKit in CI runs the suite; the device check is
the owner's).

## Rules bullet (for CLAUDE.md)
- Decision 0087 (amends 0049): the person's own click or tap on a search button (`[data-palette]`, the search icon in the bar; an expanding search field) puts the cursor in its search field, on desktop and phone, inside the click's own turn and only for a trusted click; never on load, never when anything opens for another reason, never after a validation error, never from a script (`S4.palette.open()`), never for another field. `skill/orion/scripts/cursor.mjs` (page checker, `tests/fixtures/bad-cursor.html`) and the suite prove both sides.
