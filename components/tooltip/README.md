# Tooltips

**Plain** tooltips name an icon-only control: `data-tooltip="Copy invoice number"`. They appear after a 500ms hover, on
keyboard focus, or on a long press; Escape hides them; they can be hovered (WCAG 1.4.13). Glass (decision 0042), rising 4px into place fast; they appear 350ms after the pointer arrives. A tip sits above its control (below when there is no room); in a navigation rail it sits beside the rail, past its edge, centred on its item, so it never covers the item above (round 136).

**Rich** tooltips explain something in a few lines and may hold an action; they sit on glass:

```html
<button class="s4-button" data-variant="text" data-rich-tooltip="autopay-tip">What Is Autopay?</button>
<div class="s4-rich-tooltip" id="autopay-tip" role="dialog" aria-label="About Autopay">
  <span class="s4-rich-tooltip-subhead">Autopay</span>
  <span>Pays the bill from your default card on its due date.</span>
  <div class="s4-rich-tooltip-actions"><button class="s4-button" data-variant="text">Learn More</button></div>
</div>
```

Hover or focus shows a rich tooltip; a click pins it until you click elsewhere.

**Do:** keep plain tooltips to a few words that name the action. The control still needs its own `aria-label`; the tooltip
is linked with `aria-describedby` (added to any existing ids, never replacing them). **Don't:** put essential information
only in a tooltip, or put interactive content in a plain one.

**A word that answers an act** (decision 0099, round 99): `S4.tooltip.show(el, words, { icon, ms })` shows the one tooltip
from `el` with an optional icon before the words, without hover and without describing `el` (say it in the live region too,
`S4.util.say`), and hides it after `ms` (1.5 s); `S4.tooltip.hide()` hides it now. Above `el`, below where there is no room,
inside the window; one at a time; reduced motion shows and hides it at once. A table that copies uses it for its "Copied"
pill. Use it for a word or two that confirms what just happened where it happened; a message with an action is a snackbar.

<!-- sheet
<button class="s4-icon-button" type="button" aria-label="Share" data-tooltip="Share"><span class="s4-icon" data-icon="share"></span></button>
~ a longer one: `data-rich-tooltip="id"` and `.s4-rich-tooltip`
> S4.tooltip.show
-->
