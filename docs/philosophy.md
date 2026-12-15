# Philosophy

Orion is a personal design language for the apps and pages its owner builds. It should make a new app look
finished on day one and make the hundredth app look like it belongs with the first.

## 1. Orion is its own language

Orion is a design language for web apps and sites: one seed color drives the accent roles on a neutral base, Inter is the typeface, shapes are round and filled, motion is eight named springy patterns, and a clear, contrast-guaranteed glass layer covers only what floats. Roles, scales and components have fixed names, so a question the docs don't answer is answered by what the existing components do. That keeps the system predictable and avoids a pile of personal exceptions that drift over time.

What makes it Orion is short and deliberate:

- **Inter** as the default typeface, with its full OpenType features and letter spacing tuned for it.
- **Solar icons**: Bold Duotone where the icon carries the screen, Linear at small sizes.
- **Title Case** for labels; sentences stay sentence case.
- **Any accent on a neutral base.** Surfaces stay neutral gray; one accent color, any color, marks actions and selection (decisions 0043, 0045). Black and white is the owner's favorite accent and what the stylesheet ships with, but it is a choice, not the language.
- **Glass on floating chrome** and nowhere else.
- **Simple, sturdy motion**: glass (menus, dialogs, panels, snackbars, tooltips) emerges out of what caused it, shared axis between views; controls answer where they are (decisions 0022, 0043, 0091).
- **Plain before decorated** (decision 0043): no tinted surfaces by default, no halos, no sheets that slide up the screen; Orion does the plain thing.
- **Brand dials** (decision 0055): an app makes Orion its own with a short list of checked settings (accent, gray temperature, page tone, corners, typefaces), never by restyling components.
- **One language, three places**: phones, desktop windows and desktop apps share the components; density and the window layer adapt them.

## 2. One source of color

Every color is a role: primary, surface containers, outlines, and so on. Surfaces, text and outlines are neutral grays; a seed generates the accent roles (primary, selection, focus) with Material Color Utilities (open source, vendored as `m3color`); status colors are fixed.
Nobody picks hex values for components. To raise contrast you raise the contrast level, which regenerates every role;
you don't darken one color by hand. The shipped accent is monochrome, so an app that sets nothing looks calm and neutral, and
an app with one gets a complete, accessible scheme from a single value.

## 3. Solid content, glass chrome

Content sits on solid tonal surfaces: cards, panes, lists, fields and tables are all surface containers. Glass is reserved
for layers that float above content and move or overlay it: app bars once content scrolls under them, nav bars, toolbars,
menus, floating panels, dialogs and tooltips. A filled thing that sits on glass is a tint, never a solid patch. Glass is never used under dense text, and it always has a fallback: more contrast,
reduced transparency, or a browser without backdrop blur all turn it solid.

## 4. Motion that never gets in the way

Motion says where something came from and keeps out of the way. Glass emerges out of its cause (decision 0091): a menu, a
dialog, a panel, a snackbar or a tooltip grows from the side that touches the button or edge it came from, its content fading in behind and
never scaling; nothing slides in from a screen edge, and sibling views move along a shared axis. Only
transform and opacity animate, one transition per element at a time, so fast taps can never leave anything half-open.
Movement uses Orion springs; fades use effects springs that never overshoot. Reduced motion makes movement
instant. (Decision 0022 replaced the earlier container transform and menu emerge.)

## 5. Readable for everyone

All text meets WCAG AA against what is actually painted behind it, including on glass. Every control has a visible focus
ring, touch targets are at least 48dp, and the system respects reduced motion, reduced transparency, more contrast and
forced colors. These are built into the components rather than left to each app.

## 6. Data reads cleanly

Numbers that are compared or scanned (amounts, counts, dates, IDs) use tabular figures. Tables become lists on phones.
Status is shown with a label and a tone, never color alone.

## 7. One way to do each thing

A framework earns trust by being boring to use. Each need has one answer: one shell, three page widths, two canonical
two-pane layouts, one component per job, one set of decision rules. Apps start from a template, change content, and
override only through tokens and documented attributes, never by editing `orion.css`. If an app needs something the
system doesn't have, that's a proposal for the system (a new component or token, recorded as a decision), not a local fork.

## 8. Proven, not promised

Every guarantee is checked by a script: contrast pairs in four modes, glass legibility over 97 color schemes, stale
generated files, and the page checker on every template and the showcase. A rule that can't be checked is written down
in the skill with a reason, so it's applied the same way every time.
