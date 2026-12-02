# 0086: Window controls at Windows' size, Close in Windows' red, a compact switch, a rail whose items scroll (2026-12-02)

**Status:** the owner's Desktop Check in the Electron shell on Windows (round 0067; issues 130 to 133). Amends
[0072](0072-window-controls-and-nothing-wraps-mid-motion.md), [0074](0074-window-controls-use-the-duotone-icons.md) and
[0079](0079-window-controls-use-the-line-duotone-icons.md) (the icon size and Close's color); amends the switch (M3's 52x32 at every density).

## What the owner said
- Window buttons: "They look good, only issue is that the actual symbols feel way too big, should be similar size to other windows
  programs. also the close button should be red, not light pink. Also small glitch where sometimes the close button shows two red
  pixels above it" (`docs/issues/img/2026-12-02-window-icons-size.png`, `2026-12-02-close-red-pixels.png`).
- Resizing from the top edge: "Works, but the elements near the bottom of the screen look weird and disappearing or moving up when
  dragging size up or down."
- "App in general looks mostly good, but toggles look way too big."

## The rules
1. **A window control's mark is 10px across, with a 1px stroke**, as Windows 11 draws its caption glyphs (Segoe Fluent Icons at 10 in a
   46 wide cell). `--s4-size-window-control-icon` is now that span (10, was the 24 box); each icon's box is sized so its own mark spans
   it (the Solar paths span 16, 20 and 14 of their 24 box), and `--s4-size-window-control-stroke` (1px) holds the stroke at any box size
   (`vector-effect: non-scaling-stroke`). The second tone stays at `--s4-window-control-tone`.
2. **Close is Windows' red**, `--s4-color-window-close` (#c42b1c) with a white mark (`--s4-color-on-window-close`), the same in both
   modes, on hover; on press a step lighter (the pressed state layer of white over it). `error` was the wrong role: in dark mode it is a
   light pink meant for text on dark surfaces. Never red at rest (0072).
3. **A state layer fades with opacity, never by animating its color to transparent.** The window controls' layer keeps its fill and
   fades (State) on its own compositing layer. The two red dots over Close at rest were Chromium's partial repaint of a rounded layer
   whose color had been animating, at Windows' fractional scale; a layer that only fades is never repainted in parts.
4. **A switch follows its height.** `--s4-size-switch` and `--s4-size-switch-width` (52x32, M3) set the track; the handle, its travel,
   hover and press follow the height. Compact density (desktop windows) is **40x20**, Windows 11's toggle; touch keeps 52x32.
5. **A rail's items scroll between a fixed header and footer.** The whole rail scrolled before, so a window resized from its top or
   bottom carried Settings and the account along the bottom edge and then dropped them out of sight once the items no longer fit.
   Now only `.s4-nav-rail-items` scrolls; the header (menu button, main action) and the footer stay where they are at every height.

## What was checked and what was not
Checked in Chromium (Playwright) at 1280x800, scale 1.25, dark and light: each mark measures 10.0px (Maximize 10x10, Close 10x10,
Minimize 10 wide), Close's hover fill is #c42b1c, and its white mark is 5.9:1 on it. The window was resized in 8px and 10px steps from
800 to 560 and back while the composited frames were recorded: no transitions ran, no long frames, and the status bar and the footer
stay at the bottom in every frame. The suite proves the size, the red and that Close is not red at rest. Not reproducible here: the
stray pixels (they need Windows' GPU rasterizer at a fractional scale), and the native lag of a frameless window's top-edge resize,
where Windows can show the last frame for a moment before the page lays out at the new size. Both need the owner's second look on Windows.

## Rules bullet (for CLAUDE.md)
- Decision 0086 (Desktop Check, amends 0072/0074/0079): a window control's mark spans 10px (`--s4-size-window-control-icon`) with a 1px stroke (`--s4-size-window-control-stroke`), as Windows draws its caption glyphs; Close hovers in Windows' red `--s4-color-window-close` with `--s4-color-on-window-close` in both modes (never `error`, a pink in dark mode), a step lighter on press, never red at rest; a state layer fades with opacity, never by animating its color to transparent; a switch follows `--s4-size-switch`/`-width` (52x32, compact 40x20); a rail's items scroll between its fixed header and footer.
