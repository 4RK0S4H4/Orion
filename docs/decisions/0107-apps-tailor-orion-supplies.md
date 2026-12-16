# 0107: Apps tailor, Orion supplies (2026-12-15)

**Status:** the owner's answers to the App Pieces lab ([`explore/review-app-pieces.html`](../../explore/review-app-pieces.html)),
2026-12-15. Amends [0104](0104-lessons-from-the-first-real-app.md) (its app rule is now the owner's own answer) and extends
[0053](0053-the-app-is-the-app.md). Built in round 108.

The owner's answers: the lead card D (leave it to each app), a heading with an action A (words at the end), number tiles A
but left to the app, a week of days B (a connected week), one step at a time A but "not one thing applied to all apps", a
picture with a fallback A (a quiet tile), and how strictly apps follow Orion A: **Orion for everything it has, signature
pieces from its rules.** Notes: "I like all the leading card ideas, but I think it should be up to the app on which one to
use. Same for the step screens. Same for number tiles."

## What changed
1. **The rule for apps.** An app uses Orion for anything Orion has, and makes its signature pieces (its lead card, its
   number tiles, a step screen) in its own stylesheet from Orion's rules (tokens only, both color modes, a named motion
   pattern or none, no shadows). A piece two apps need is promoted into Orion by the owner, not copied between apps.
2. **A heading with an action**, `.s4-section-head` (core): the heading first, then one quiet text button at its end
   (`data-variant="text" data-color="neutral"`), the button inside the row's box (never pulled out to line its label up with
   the edge, which cut its focus ring in the suite), the row wrapping under on a narrow box. Neutral, so the screen's one accent stays free (0070, 0085). `.s4-page-header`'s first child now uses a
   logical margin, so it mirrors in right-to-left.
3. **The connected week**, `.s4-month[data-week]` (data pack, an opt-in on the month): the week holding a day (or this
   week) as one joined tonal track, days 48 tall, an icon under a day (`data-icons`, read out with its words from
   `data-mark-labels`), the title the range, the arrows a week. A reading first: today is the one filled day and a tapped
   day is a neutral selection. A month without `data-week` is unchanged.
4. **A picture with a quiet tile**, `data-fallback` on any picture frame (inputs pack): the frame holds the `img` and one tile
   (an icon, and a word where there is room). The tile shows until the photo has loaded and stays if it fails or there is
   none; the photo fades in with State.
5. **Recipes, not components,** for the lead card, number tiles and the step screen: two or three Orion-correct ways each
   in `skill/orion/references/patterns.md` ("Pieces an app makes"); the app picks.
6. **Page checker** (`skill/orion/scripts/pieces.mjs`, fixtures `bad-pieces.html`, `loud-pieces.html`). **Fails:** a
   `.s4-section-head` that does not start with a heading, a week that wraps or whose days are under 48, a `data-fallback`
   frame with no tile. **Warns:** a heading row with more than one action or an action that is not a neutral text button,
   and a picture that failed outside a fallback frame. The contrast pass now reads a month day's disc (its `::after`).

## Where it bends a rule
- A band mark does not show on a week (the whole week is the track); a week uses icons, dots and flags.
- In a phone pane a week's day is about 46 wide (seven across 326): under 48 wide but 48 tall, and the days touch, so the
  track is one target row with no gaps.
- The month's picked day stays `primary-container` in month mode; only the week makes it neutral (an opt-in never changes
  the base component).
- Room was won in the minifier, not by raising a budget: `true`/`false` as `!0`/`!1`, one quote style, `{ a: a }` as
  `{ a }`, no spaces round `*` and `/` in CSS values or `+` between selectors, and a plain-name attribute value unquoted
  (`[data-theme=dark]`). The minified scripts' syntax trees now differ from the source's in those literals and shorthand
  properties; the build still compiles every output.
