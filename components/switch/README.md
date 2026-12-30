# Switch

Turns a single setting on or off immediately (Autopay, Remind Me). Built on a native checkbox.

```html
<label class="s4-switch"><input type="checkbox" role="switch" checked><span class="s4-switch-track"><span class="s4-switch-handle"></span></span>Autopay</label>
<label class="s4-switch" data-icons>Email Receipts<input type="checkbox" role="switch"><span class="s4-switch-track"><span class="s4-switch-handle"></span></span></label>
```

| Attribute | Meaning |
|---|---|
| `role="switch"` on the input | announces on/off instead of checked |
| `checked` / `disabled` on the input | state |
| `data-icons` on the label | check (on) / close (off) icon in the handle; the off handle grows to 24dp |
| label text before the track | end-aligns the switch (settings rows, with `justify-content: space-between`) |

Track 52×32 (`--s4-space-12 + --s4-space-1` × `--s4-space-8`). Off: surface-container-highest, no border (decision 0023), and
a 16dp outline handle. On: primary track, 24dp on-primary handle. **The switch speaks in color, never glass (decision 0100):**
unchecked and hovered (a pointer), pressed or travelling, the handle is the on size (24dp) in the accent (`primary`, the color
the track turns to; `on-primary` would vanish on the off track) at the off place; released, it travels (Ink) to the on side
as the track turns on, and there it is `on-primary`. Turning off, the handle keeps the on size (accent on the now-off track)
while it travels and shrinks to 16dp and turns to the off color only on arrival. An on switch does not change on hover or
press. The handle is one 24dp box that scales (Morph), recolors (State) and travels by `translate` (Ink); `data-s4-moving` on
the label (set by `core.js` from `change` until the travel is nearly over) holds the look. Instant under reduced motion;
system colors in forced colors. The accent handle is proven 3:1 on the off track in every scheme (`check:accent`). No halo; 48dp target.

**Do:** use for settings that apply at once; label what is on ("Pay Bills Automatically").
**Don't:** use in a form that needs Save (use a [checkbox](../checkbox/)); don't put "On/Off" in the label.

**Event:** `s4-change { value }` on `.s4-switch` (`true`: on) when a person changes it, beside the input's own `change`.

**Order:** the input comes before `.s4-switch-track`; the track reads the input's state as its sibling (decision 0138).

**Accessibility:** native checkbox with `role="switch"` under the label, so Space toggles and screen readers announce
on/off; focus ring on the track; forced-colors mode uses system colors.

**Tokens:** `--md-sys-color-primary`, `on-primary`, `primary-container`, `surface-container-highest`, `outline`,
`--md-sys-motion-spring-fast-spatial`, `--md-sys-state-*`, `--s4-size-touch-target`.

<!-- sheet
<label class="s4-switch"><input type="checkbox" role="switch" checked><span class="s4-switch-track"><span class="s4-switch-handle"></span></span>Autopay</label>
~ for what applies at once · `data-icons`
> s4-change
-->
