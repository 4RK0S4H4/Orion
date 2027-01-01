# Menu

A short list of choices opened from a button. **Emerges** out of the side of its button (Emerge, decision 0091): its glass grows from that edge with the far edge leading, and the items fade in behind it in turn, never scaled, positioned by `orion.js` (flips above when there's no room below). Closing, it slips 8px back toward its button as one piece (decision 0153).

```html
<button class="s4-button" data-variant="tonal" data-menu="sort-menu">Sort By</button>
<div class="s4-menu" id="sort-menu" aria-label="Sort by">
  <div class="s4-menu-label">Sort By</div>
  <button class="s4-menu-item" role="menuitemradio" aria-checked="true"><span class="s4-icon" data-icon="calendar"></span>Due Date</button>
  <button class="s4-menu-item" role="menuitemradio" aria-checked="false"><span class="s4-icon" data-icon="wallet"></span>Amount</button>
  <hr class="s4-menu-divider">
  <button class="s4-menu-item" data-color="error"><span class="s4-icon" data-icon="delete"></span>Delete</button>
</div>
```

| Part / attribute | Use |
|---|---|
| `[data-menu="id"]` on the opener | Opens the menu; gets `aria-haspopup`, `aria-expanded`, `aria-controls` |
| `.s4-menu[data-align="end"]` | Align the menu's end edge with the opener (for overflow menus at the right) |
| `.s4-menu[data-color="vibrant"]` | Tertiary-container menu |
| `.s4-menu-item` + `.s4-menu-item-text`, `.s4-menu-item-supporting`, `.s4-menu-item-trailing` | Item, with optional second line and a shortcut or value at the end |
| `data-glass="dense"` on the menu | dense glass (90%, 96% on a phone), opt-in only: for a menu or popup whose items are sentences, over busy text. Two-line items alone do not make a menu dense; every other menu keeps the 75% float tint (GitHub #10) |
| `role="menuitemradio|menuitemcheckbox"` + `aria-checked` | Choice items; checked items wear the strong neutral of a selected tab (`on-surface` at 34% light, 24.5% dark with white words), words `on-surface` (decision 0124), a step heavier, filling in with State; on glass (a menu is always glass) solid, the inverted neutral (`inverse-surface`, words `inverse-on-surface`, decision 0125), 5:1 or more from the glass over any backdrop, so the pick shows in Mono and dark over a white page. A `data-check` item keeps its check mark and no fill |
| `.s4-menu-label`, `.s4-menu-divider` | Group label, separator |
| `data-submenu="menu-id"` on an item | Opens that menu beside it (click, Enter, Space, the arrow toward it, or resting the pointer on it); the arrow back or Escape closes only the submenu, choosing in it closes them all. Add a trailing `<span class="s4-icon s4-menu-item-sub" data-icon="chevron-right"></span>` |
| Built from commands | `S4.commands.menu('id', [...])` writes a whole menu (icons, check and radio items, shortcuts, submenus) from the app's [commands](../commands/) |
| Events, on the menu | `s4-select { value, item }` when an item or a radio item (`menuitemradio`) is chosen, and the menu closes; `s4-change { value, checked, item }` when a checkbox item (`menuitemcheckbox`) is switched, and the menu stays open so several can be set (decision 0141, GitHub #49); `s4-open`, `s4-close`. `value` is the item's `value`, `data-value` or words |
| JS | `S4.menu.open(menu, anchor)`, `S4.menu.close(menu)`, `S4.menu.at(menu, x, y, el)` (at a point of the window, for a right-click; the focus goes back to `el`; not in the site bundle), `S4.position(popup, anchor, { align, gap })` |

**Scrolling:** an open menu stays on its opener while the page or any scroller scrolls and while the window resizes (core's
`S4.position` places every open layer again, once a frame); when the opener leaves the screen the menu closes, focus back on it
(the `s4-anchor-out` event, which a rich tooltip handles the same way). Nothing for an app to do. `npm run test:follow`.

**Do:** keep menus short (2–7 items), Title Case items, icons for every item or none. **Don't:** put forms or long text in a
menu (use a dialog or sheet); don't color items except a destructive one.

**Accessibility:** native popover (top layer, light dismiss); arrows, Home/End, type-to-jump, Escape returns focus to the
opener; Tab closes (a submenu and its parents together). Submenu items say `aria-haspopup="menu"` and `aria-expanded`.
48dp item targets (32 in compact density). Keep submenus one level deep.

<!-- sheet
<button class="s4-button" data-variant="tonal" type="button" data-menu="more">More</button>
<div class="s4-menu" id="more" aria-label="More"><button class="s4-menu-item" type="button" value="share"><span class="s4-icon" data-icon="share"></span>Share</button><hr class="s4-menu-divider"><button class="s4-menu-item" type="button" value="delete" data-color="error">Delete</button></div>
~ one of several: `role="menuitemradio" aria-checked` · `data-align="end"` · `data-submenu`
> S4.menu.open S4.menu.close S4.menu.at s4-select
-->
