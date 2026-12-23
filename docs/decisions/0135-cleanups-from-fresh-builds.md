# 0135: Cleanups from the fresh builds (2026-12-23)

**Status:** accepted (round 143). The rest of the still-open list from the five fresh builds (round 141,
`docs/history/round-0141/fresh-builds.md`). Three rules change; the rest are fixes. Markup that does not ask for anything
new behaves as before, and no budget went up. Refines [0058](0058-reach-and-proven-dials.md) (text is not cut), [0065](0065-place-focus-and-silent-failures.md)
(silent failures), [0120](0120-words-for-app-states.md) (Title Case) and the CSS lint of [0067](0067-dial-values-header-keys-and-proofs.md).

## Rules
1. **Words cut by a box that clips are an error.** The page checker (`silent.mjs`, `clipped`) fails a word that a box with
   `overflow: hidden` or `clip` cuts at its edge, part shown and part gone. Not counted: words wholly outside the box
   (hidden on purpose: a folded part, a rolling number's other digits), truncation on purpose (an ellipsis, a line clamp,
   the places of 0058), a box two pixels or smaller (a visually hidden name), the moving highlights' copies of their labels,
   and anything a scroller holds. It reads what shows, so decoration hidden from screen readers is read too. Why: the
   bookshop's covers cut "Lighthouse" at 500 wide and nothing failed, since the page did not scroll and the covers kept
   their size. Proof: `bad-clipped-words.html` fails, `ok-clipped-words.html` passes.
2. **Every CSS named color is an error in app CSS**, not only `white` and `black` (`color: red` passed). `transparent`,
   `currentColor` and the system colors (`Canvas`, `ButtonText` …, for forced colors) are not named colors. Proof:
   `bad-named-color.html`.
3. **A control's shortcut hint is not shown where the pointer is a finger** (`(hover: none) and (pointer: coarse)`: a
   phone, a tablet held in the hand). A hint on a button, chip, FAB, menu item or any `data-cmd` / `data-shortcut`
   element speaks to a keyboard; keys written in running text (`.s4-keys`) still show. A tablet with a keyboard and no
   trackpad loses the hint too; the shortcut itself still works. Proof: `tests/regress.mjs` (round 143).

## Fixes
- **One Title Case list.** The page checker had two lists of small words that disagreed with each other and with
  `writing.md` (`so`, `yet`), and a particle list without "catch" ("Catch Up" warned); "Title, A to Z" warned (the letter
  read as the article). `skill/orion/scripts/titlecase.mjs` holds the one list and the one test; the page checker and
  `check:words` both use it, and `check:words` fails when the list is not `writing.md`'s word for word.
- **Messages:** a new speaker keeps its room after one element of the app's own between the bubbles (a reaction row); a day
  has room of its own.
- **A signup band that is also `.s4-form`** stays one row (the form's column and gap came later in the site bundle).
- **Docs:** `glass.md` no longer says items on glass are never solid (0125's pick is); the chip's comment no longer names a
  shadow; rule 7 says an app's lists; `brand.mjs` names every bundle it follows; `chat.html` opens a new bubble with Reveal
  (Emerge is for glass, 0091).
