# 0128: Small icons are whole (2026-12-20)

**Status:** built in round 132 from the owner-requested review of 2.2.0 and 2.2.1 (GitHub #38, item 4: "Decide on a size below
which icons use the plain (linear or bold) style, and check every place icons appear under it"). Refines
[0007](0007-icons.md) and [0079](0079-window-controls-use-the-line-duotone-icons.md) (Solar Bold Duotone behind semantic names). Keeps the window controls' Line Duotone
second tone (0072, 0081) and the navigation's 65% second tone on its highlight (round 127).

## The problem
Solar Bold Duotone draws an icon in two tones: some parts at full strength, the rest at the half tone
(`--s4-icon-duo-opacity`, 0.42 light, 0.38 dark). In about half the vocabulary the half tone is a *backdrop* behind a full
symbol: a check in a circle, an envelope's flap on its body, a keyhole on a lock. In the other half it is a *piece of the one
shape*: the left half of a heart, the lower half of a play triangle, a bell's body under its clapper, a magnifier's lens. At
the sizes an app draws its icons (24 in bars and buttons, 20 in menus, 16 and 12 in dense places) a half shape reads as
another shape: the review saw a heart half filled, the landing page's play icon as a flag, the bell mostly gone under its
badge and the search icon as a gray disc with a tiny handle.

## The rule
- **At the standard and small sizes (24 and under: every bar, button, field, list, menu and chip) an icon whose half tone is
  a piece of its one shape is drawn whole** (Solar's Bold silhouette: every part at full strength). At the large sizes (32 and
  up: a large or extra-large button, icon button, FAB or avatar, a site's feature icons) it keeps both tones, as Solar draws
  it.
- **An icon whose half tone is a backdrop keeps both tones at every size**: drawn whole, its symbol would vanish into the
  backdrop (a check in a solid disc).
- **A line icon keeps its second tone**: a half-tone line reads as a line at any size (the window controls, the menu, the
  writing tools).
- **The sidebar keeps both tones** (`wholeWhenSmall.keep` in `components/icons/names.json`): its two panes touch, and the
  tones are what tell them apart.
- **Search is a line magnifier at every size**, the weight of the set's line arrows (stroke 2): drawn whole, the bold lens is a
  solid disc, which still reads as a disc. Arrows, chevrons and search are Linear; everything else Bold Duotone.
- **The stepper's done dot is the new `tick` name**, a plain check (Solar `check`, Phosphor `check` without its tinted square):
  `check` stays the check in a circle.

## How it is decided and drawn
- `scripts/icon-tones.mjs` rasterizes each Solar icon body (paths with curves and arcs, circles, groups, fill rules) on a 64
  grid and measures, for each full-strength part, the share of it that lies on the half tone or in a hole the half tone
  encloses. Under 0.2 the icon is split (a check's two arms meet at its corner, 0.18; a plus's strokes cross, 0.09); above it
  the icon is a symbol on a backdrop (an arrow starting inside its tray 0.29, a person in front of another 0.23, a check in a
  circle 1). 62 of the 135 names are split.
- `scripts/build-icons.mjs` marks the half-tone parts of a split icon `data-w`. `base.css` draws `[data-w]` at full strength,
  and gives the half tone back inside the large places (`[data-size="l"]`, `[data-size="xl"]`, `.s4-feature`). It goes by
  place, not by measured size: a container query on every icon was tried first and cost style recalculations wherever many
  icons are laid out (`test:speed`: a data table's search 145 recalculations against 118, its scroll 18 against 11). An app
  that draws an icon at 32 or more elsewhere can give it back with `--s4-icon-duo-opacity` on a parent of `[opacity]` parts,
  as Orion's large places do.
- Only the Solar set is classified: Phosphor's duotone tint sits inside a whole outline, so its icons never split.

## Proof
- The page checker fails a page where an icon of 24px or under draws a marked part in the half tone
  (`tests/fixtures/bad-icon-split.html`: an app forcing the half tone back on a heart and a play icon at 24).
- `npm run test:regress` measures the Showcase in light and dark, Mono and seeded: a heart and a bell at 24 are whole, search
  is a line, the stepper's done dot a whole plain check 4.5:1 or more on its dot.

## Not changed
- Phosphor sets, the window controls, the nav highlight's 65% second tone (on icons that keep both tones), and any icon an
  app registers itself with `S4.icon.add` (it is not classified; an app that adds a split icon can draw it whole).
