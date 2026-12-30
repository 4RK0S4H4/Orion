# 0153: Things close as one (2026-12-30)

**Status:** Accepted (round 161, the owner's answers to the lab [How Things Close](../../explore/motion-3.html), A in all four). Amends 0091 (how Emerge leaves), 0072 (what the mid-motion check
asks of a surface that leaves) and 0046 (Emerge's calm token); keeps 0064 (a panel pulled away by a finger), 0090 and 0145.

The owner, 2026-12-26: "I want to improve some animations later on such as the menu animation and how it collapses kind of strange with the words disappearing and taking a bit for the panel to disappear".

Closing ran in two steps: the words faded on their glass, then the empty glass shrank and faded. The order was there because of issue 202: Safari's engine stopped drawing a glass layer that moved by itself and
left the words on the page.

## The rule

**What closes fades and moves back as one piece, words and glass on one animation, quicker than it came.** The surface itself carries both, so nothing between them can part, in any browser, and no glass layer
moves by itself. How things open has not changed.

| The pick | How it goes | What follows it, and why |
|---|---|---|
| A menu slips back as one | 8px back toward its button, 120 ms | Menus and submenus, selects, comboboxes, the date picker, the color panel: small lists that hang from a button. Tooltips, rich tooltips, a chart's readout, snackbars, the jump pill and the assistant's: the lab said tips and messages go the menu's way, and it is the calmest. A site's phone menu: it hangs from its button and dims nothing |
| A panel sinks and fades as one | 40px back to the edge it came from, 180 ms, the page's dimming in step | Floating panels, modal or not, and the palette, which stands over a dimmed page as they do and goes back up |
| A question sinks, and the button lights up | the panel's way; the button that asked shows its own state layer for a moment (0.24, 300 ms) | Questions with a button that asked. Without one, nothing lights up |
| The bar for picked rows sinks and fades as one | the panel's way, with the count it had | The bar of a list and of a table |

- A panel pulled down by a finger leaves from where it was let go, as before (0064). A slider's value and the fast index's letter come and go by CSS (0102), and docked bars never close: untouched.
- **A bar whose app scrolls in a box of its own** (a desktop window, a view that fills the page) would sink behind the edge of that box. It steps out of the box for its way out, in the frame after the press's own, so
  the press measures nothing; the box keeps hiding what it hides. Where it cannot step out (a workspace pane, a glass panel, which hold even what is fixed) it slips the menu's 8px: it stands 16px from the edge.
- Opened again on its way out, a surface turns round from where it is. Closed while it still arrives, it goes from as much as its words had come.
- A press on the page beside a panel that is leaving reaches the page. A second tap on the same spot does not: it is the second half of a double tap.
- Less motion: gone at once.
- `--s4-motion-emerge-calm` is the menu's way out, for an app that draws its own surfaces.

## Held by

- `npm run test:closing`, in Chromium, WebKit and Firefox: every surface held frame by frame, words against glass, in the styles and in pictures; distance, time and way against its pick; nothing cut by a box; the
  bars in a list, a table, a pane, a split and a panel, with nothing around them moving; reopening, fast presses, Escape, Back, `S4.destroy`, the promise; no style or size read at the press.
- The page checker: `leave together` fails a word that is more there, or less, than its glass while they leave (`bad-leave-glass.html`, `bad-leave-apart.html`).
- A table beside its detail (`--part=detail`): the bar, a menu, a panel and a question on their way out while the detail opens or closes, or the person goes Back.

## Known

- A list read to its very end gives back the bar's room when the bar goes, so its rows move by that much, as they did before.
- A rich tooltip put away by the browser itself (a press beside it, Escape) is gone at once: the browser hides it before Orion hears of it.
