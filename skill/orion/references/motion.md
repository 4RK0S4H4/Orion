<!-- GENERATED copy of docs/foundations/motion.md (scripts/build.mjs). Edit the original. -->
# Motion

**One page, eight named patterns** (decisions [0046](https://github.com/4RK0S4H4/Orion/blob/main/docs/decisions/0046-one-motion-philosophy.md) and
[0091](https://github.com/4RK0S4H4/Orion/blob/main/docs/decisions/0091-one-liquid-material.md)). Every transition and animation in Orion is one of the patterns below. Nothing else may set a duration or an easing: `npm run check:motion`
rejects it. Live, with the scrubber: [motion page](https://4rk0s4h4.github.io/Orion/components/motion/motion.html).

## The philosophy

1. **Motion says what happened, nothing more.** A thing moves because it changed state, arrived, left or went
   somewhere. No motion for decoration.
2. **Subtle but liquid.** Quick enough to never be in the way, never instant. Glass and ink are one material (decision
   0091): a fill that flows and a menu that pours out of its button move on the same springs, a leading edge running a
   little past and settling.
3. **Everything that appears comes out of its cause.** A menu, a picker, a tooltip, a question or a panel comes out of
   the button that asked for it; a snackbar, the phone's bottom card or a question nothing on screen asked comes out
   of the screen edge it lives at. Only the glass grows; text never stretches.
4. **What you touched answers where you touched it.** A control changes in place; new content opens where you asked
   for it and pushes its neighbors away (reveal) before anything is allowed to float over the page.
5. **One pattern per situation, the same everywhere.** If two things do the same job, they move the same way. A new
   component picks a pattern from the table; it never invents one.
6. **Words first.** Motion never keeps anyone waiting for what they asked for (decision
   [0145](https://github.com/4RK0S4H4/Orion/blob/main/docs/decisions/0145-words-at-once.md)). The first frame after a tap has the new words in it, on their way, and they can be
   read within 100 ms on a desktop. Nothing waits for something else to leave.
7. **Sturdy.** One transition per element at a time (a new one starts from where the old one was). Nothing is cloned.
   Under reduced motion everything that moves takes 0ms and only fades remain.

## The patterns

| | Pattern | When | What moves | How to use it |
|---|---|---|---|---|
| **In place** | **State** | A control answers: hover, press, focus, selected, disabled; words or an icon a control swaps cross-fade (0093) | Color, opacity, shadow. 90ms, no overshoot | `--s4-motion-state`; `S4.transition.swap(el, text)` for words, `S4.icon.set` for an icon |
| | **Ink** | A state fill moves or grows: nav and tab pill, the button group's ink (front edge on Ink, back edge on calm Ink), switch handle, check and radio fill, slider label, the row lean | Position and size of the fill. 250ms, a subtle liquid overshoot | `--s4-motion-ink`; `--s4-motion-ink-calm` when it must land exactly (progress fills, ink leaving) |
| | **Morph** | A control changes its own shape or size: press to square, a segment widening, the FAB's label, the rail's edge | Corner, padding, width. 220ms, a small overshoot | `--s4-motion-morph`; `--s4-motion-morph-calm` when it must land exactly (the rail, rows after a sort: `S4.transition.move(el, dx, dy)`) |
| | **Bend** | An icon turns into its next state: chevrons, sort arrows | A chevron is two arms hinged at their joint: each swings in the plane about it (the joint lifts as they swing), the arms pass through a straight line halfway and land exactly on the opposite chevron, strokes the same width throughout; set `--s4-bend: 1` on the icon or its row. Another two-stroke icon turns in the plane. Never `rotateX`, `rotateY`, a perspective or an upside-down scale (`check:motion` fails them, issue 191). On the ink spring | `--s4-motion-bend` |
| **Appear** | **Reveal** | Content opens in the page, where you asked for it: accordion, inline expand, a composer under a message, a row's details | The box grows on a calm 300ms spring and pushes what is below; what is inside fades in just behind, rising 4px | `S4.transition.reveal(el, { open })` (the script sizes the box); `--s4-motion-reveal-content` for the fade without script |
| | **Emerge** | Glass that appears out of its cause: menus, selects, the date picker, tooltips and rich tooltips, snackbars, questions (0090), floating panels (from a button or the FAB), the palette | The glass layer (its tint, blur and line) grows by transform from the edge that touches its cause: the far edge leads on the ink spring with ink's own small overshoot, the near edge holds. How far it grows scales with its size (14%, 4 to 44px), so every surface lands in the same 250ms. Its content never scales: it fades in with the glass, which is two frames ahead of it, rising 4px, a menu's items in turn, 24 ms from first to last. Leaving, all of it goes as one, words and glass, quicker than it came (0153): what hangs from its button slips 8px back in 120ms; a panel, a question, the palette and the bar for picked rows sink 40px in 180ms. A modal's page dims with `S4.transition.scrim(dialog, open)` | `S4.transition.emerge(el, { open, from })`: `from` is the element that caused it, or the edge it lives at (`'bottom'`, `'top'`, `'start'`, `'end'`). Tokens: `--s4-motion-emerge` (growing), `--s4-motion-emerge-calm` (leaving, 120ms), `--s4-motion-emerge-content` (the content's fade) |
| **Change view** | **Switch** | Sibling views: tabs, destinations, steps, a pane on a phone, the next month | The old view makes way at once and the new one comes in from the side you are heading, on the ink spring, fading in, so a tab's ink and the view it brings arrive together. The bar's title cross-fades with it, and Back and a phone's navigation bar fade in and out | `--s4-motion-switch` (the slide), `--s4-motion-switch-fade` (the fade in), `--s4-travel-switch`; `S4.transition.sharedAxis(from, to, dir)`; one view on its own: `S4.transition.enter(view, dir)`. While it runs the box the views switch in clips them sideways (`data-s4-switching`, set by the script; issue 192), so nothing slides out past its card or pane |
| **Wait** | **Loop** | Loading: skeleton wave, progress | The only motion that repeats. One slow cycle; still under reduced motion | `animation: <name> var(--s4-…-cycle) var(--s4-motion-loop) infinite`; an app's own loop uses `--s4-loop-cycle` |

A plain fade with no movement (`S4.transition.fade(el, open)`) is State applied to something that appears, such as
a scrim.

**Nothing re-wraps while it moves** (decision 0072, issue 190). Whatever changes size (a FAB's label unfolding, a rail's
edge, a section opening, a chip leaving) keeps its contents laid out at their end size and is clipped or faded by its
moving edge; its words never wrap to fit a box on its way. The FAB's label is a one-column grid at its full measured
width (`--_label-w`) inside the width that animates. The page checker freezes each motion at 25, 50 and 75% and fails a
word broken across lines or a text that has more lines mid-motion than before and after ([`tests/fixtures/bad-fab-fold.html`](https://github.com/4RK0S4H4/Orion/blob/main/tests/fixtures/bad-fab-fold.html)).
A control whose own script moves something (a step's Next) carries `data-s4-moves` so the checker presses it too.

**Words at once** (decision [0145](https://github.com/4RK0S4H4/Orion/blob/main/docs/decisions/0145-words-at-once.md)). In your own motion: swap first and animate what arrived; start
what brings words with `var(--s4-motion-lead)` as its delay; never chain an entrance after an exit; keep a stagger to 25 ms in all.
On a touch screen `S4.transition.sharedAxis` draws the pressed control first and swaps in the frame after, so the tap answers as
fast as before and the view's work does not hold it up. Its `onSwap` runs at that moment, and an app's own `s4-change` handler runs
before it: fill the view there and it is drawn once, with its content.

**Nothing just changes** (decision [0093](https://github.com/4RK0S4H4/Orion/blob/main/docs/decisions/0093-nothing-just-changes.md)). Every visible change on a person's
action names a pattern: words a control swaps in place cross-fade (State: `S4.transition.swap(el, text)`; the new words are
the element's text at once, the old ones fade out over them), an icon that changes state bends if it is a chevron
(`--s4-bend`) and otherwise cross-fades (`S4.icon.set` does it for an icon already drawn), and a number that changes in
place **rolls** per digit like an odometer: up when it rises, down when it falls, only the digits that changed. Rolling is
Switch at digit size, and calm (`S4.transition.roll(el, value)`, owner 2026-12-11): the fade leads and the travel is a
third of a line: each changed digit fades out on State moving a third of a line away, and its new digit fades in on
Switch's fade from the same third of a line on the side the value is heading, clipped to the digit's box, in tabular
figures; digits that did not change stay still; instant under reduced motion; the text is always the final value, so a
screen reader hears only that. Precise controls go by the finger (decision 0101): what picks a value or a place (slider, reorder landing, a committing swipe action) commits on where the finger is when it lets go, never on how fast it was going, and settles smoothly to the position the input chose; a gesture that opens or closes something may flick. Never under a finger: while a slider's thumb is held its number follows it directly (direct
manipulation, like the thumb); it rolls only for keys, an exact field or a change the app makes. Words that are not the same around new
numbers cross-fade instead. Instant on purpose: typing (and what each keystroke updates), reduced motion (except fades), a
page's first drawing and large data refreshes. A discrete slider (`data-stops`) glides its thumb, fill and gap to the nearest
stop on the ink spring (while a finger moves it the thumb, fill and gap are chased each frame, `S4.transition.chase`, on the follow spring, 140ms, 0096; drawn Magnetic: the finger's stop plus 30% of its offset, 0098), the one thing Orion animates under a finger (0093 amends 0052); a continuous slider stays under the
finger. A held slider thumb stays the solid bar; its glass value chip comes out of it by Emerge (0095). The page checker presses every toggle and fails one whose words or icon change with nothing moving (`swap.mjs`).

**Picking one:** did a control change (State, Ink, Morph, Bend)? Did something new show up (Reveal in the page, Emerge
if it floats over it, out of whatever caused it)? Did the view change (Switch)? Is the app
waiting (Loop)? Where new content should go is the placement ladder (decision 0047): in place first.

## In CSS

A pattern token is a `<duration> <easing>` pair:

```css
transition: transform var(--s4-motion-ink), background-color var(--s4-motion-state);
```

Each pattern only takes the properties it is for (State: colors, opacity, shadow; Ink: transform alone, for a fill, an
ink or a highlight that slides, which changes size as a moving window, decision 0126; Morph: corners, padding, width; Bend: transform; Emerge: transform and opacity, never a size). Never `transition: all`, never a raw duration,
`cubic-bezier()` or a spring token in a component. Don't add a reduced-motion query: the tokens handle it.

Every pattern has its tokens, so an app that draws its own surfaces without `orion.js` (React, a CSS-only page) can follow
them (GitHub #3, #14):

| Token | What it is |
|---|---|
| `--s4-motion-emerge`, `--s4-motion-emerge-calm` | Emerge's glass layer growing (ink spring), and the whole surface leaving (120ms, no overshoot) |
| `--s4-motion-emerge-content`, `--s4-motion-emerge-delay` | the content fading in with the glass, and when it starts (the lead below; an app that wants its content to wait sets a time, `80ms`) |
| `--s4-motion-lead` | how far in what brings words starts (-32ms, two frames), so the first frame drawn already has them: a delay for an animation, never a pattern |
| `--s4-motion-switch`, `--s4-motion-switch-fade` | Switch: the views sliding (ink spring) and fading in |
| `--s4-travel-emerge`, `--s4-travel-emerge-cross` | the scale the glass layer starts at along and across the axis it grows on (0.86 and 0.93 at standard energy) |
| `--s4-travel-emerge-content` | how far the content rises as it fades in (4px) |
| `--s4-travel-switch` | how far a view slides (30px) |
| `--s4-motion-hover-delay` | how long a pointer rests before a tooltip shows (350ms); an app's own hover hint waits the same (GitHub #16) |
| `--s4-motion-linger` | how long a scrollbar stays after its scroller stops scrolling before it fades out (700ms; app.js marks the scroller while it moves, decision 0134) |

The travel tokens follow `data-energy` (calm 0.6, lively 1.25 of the amount) and are "no movement" under reduced motion
(the system setting or `data-motion="reduced"`), so only the fades remain; the spatial springs take 0ms there too.

**Emerge without the script**, for a surface whose cause is on a known side (a menu under its button, a toast at the
bottom). Its glass is a layer of its own behind the content, Orion's glass for that layer alone
(`class="s4-glass" data-glass-scope="self"`, GitHub #15: tint, blur, edge line and every solid fallback, with nothing
inside remapped), and only that layer grows, from the side that touches the cause; the content never scales:

```html
<div class="my-menu" data-open>
  <span class="my-menu-glass s4-glass" data-glass-scope="self" aria-hidden="true"></span>
  …the items…
</div>
```

```css
.my-menu { position: fixed; isolation: isolate; }
.my-menu-glass { position: absolute; inset: 0; z-index: -1; border-radius: inherit; transform-origin: top; }
.my-menu[data-open] > .my-menu-glass { animation: my-emerge var(--s4-motion-emerge) calc(2 * var(--s4-motion-lead)) both; }
.my-menu[data-open] > :not(.my-menu-glass) {
  animation: my-emerge-content var(--s4-motion-emerge-content) var(--s4-motion-emerge-delay) both;
}
@keyframes my-emerge { from { transform: scale(var(--s4-travel-emerge-cross), var(--s4-travel-emerge)); opacity: 0; } }
@keyframes my-emerge-content { from { transform: translateY(var(--s4-travel-emerge-content)); opacity: 0; } }
```

From the start or end edge, swap the two scales (`scale(var(--s4-travel-emerge), var(--s4-travel-emerge-cross))`) and
set `transform-origin` to that side. Leaving, the whole surface goes
at once, words and glass on one animation (0153); hide it when that ends, and with less motion hide it straight away:

```css
.my-menu[data-leaving] { animation: my-leave var(--s4-motion-emerge-calm) both; }
@keyframes my-leave { to { opacity: 0; transform: translateY(calc(-1 * var(--s4-space-2))); } }
```

`--s4-motion-emerge-delay` starts the content two frames in, so it is there in the first frame. A surface that does not need Emerge
takes `class="s4-glass" data-glass-scope="self"` itself.

## In script

Components never call `element.animate()` or pick a spring. They call the pattern: `S4.transition.reveal`,
`S4.transition.emerge`, `S4.transition.scrim`, `S4.transition.sharedAxis`, `S4.transition.enter`, `S4.transition.move`,
`S4.transition.fade`, `S4.transition.swap` (State, words or an icon) and `S4.transition.roll` (Switch at digit size). Each but swap and roll returns a Promise (true when it finished, false when a newer transition replaced it); after
hiding something that closed, call `S4.transition.restore(el)`. The old names `follow`, `pop`, `rise` and `tip` are
gone in 2.1.0 (migrations/2.1.0.json: the upgrade renames them to `emerge`), as are `drop`, `slide`, `containerTransform`
and `unfold` (migrations/1.3.0.json).

**How Emerge grows glass without growing text.** While it runs, the surface hands its glass (the tint, blur and
one-device-pixel line it computes for itself) to a layer behind its content (`::after`, `[data-s4-emerge]` in
`motion.css`), and that layer grows by transform. When it lands the surface draws its own glass again, the same pixels,
so every glass rule (decision 0088, solid glass, the contrast guarantee) holds at rest exactly as before. A surface that
paints nothing (a chat message) only brings its content in.

## The springs underneath

Patterns are built from springs stored as physics (stiffness, damping, duration) in `tokens/src/motion.tokens.json`;
the build samples each into a CSS `linear()` easing (`--md-sys-motion-spring-*`, `--s4-motion-spring-*`). Spatial
springs may overshoot a little; effects springs never do, so a color never passes its target. Only
[`components/motion/`](https://github.com/4RK0S4H4/Orion/tree/main/components/motion) uses springs directly. To retune a pattern, change its line in [`components/motion/motion.css`](https://github.com/4RK0S4H4/Orion/blob/main/components/motion/motion.css) or
its function in `motion.js`: every component follows.

## Never

- Scale a surface's content, or the whole surface with its content, to make it appear: only the glass layer grows
  (Emerge); text never stretches.
- Grow glass from anywhere but its cause: the edge that touches its button, or the screen edge it lives at.
- Animate a surface's size (width, height, inset, padding) or clip-path, blur or backdrop-filter; clone an element to
  animate it. Reveal sizes a box in the page, never glass.
- Make a docked bar emerge: the tab bar, the top bar and the site header are always there.
- Slide anything in from a screen edge as a sheet, or dock it (decision 0043).
- Run two transitions on one element, or a transition longer than 300ms outside Loop.

## Led by the scroll (sites only, decision 0148)
A site with the scene pack may let the scroll itself move things: a picture that holds, words that arrive (`data-arrive`), a small drift (`data-drift`). These have no time of
their own, so they are not one of the eight patterns. Only [`components/scene/scene.css`](https://github.com/4RK0S4H4/Orion/blob/main/components/scene/scene.css) uses them, and only on transform and opacity (`npm run check:motion` reads the keyframes). The page is still and whole with less motion and in a browser
without scroll timelines, and nothing ever takes the scroll away from the person.

## Energy
`data-energy="calm|standard|lively"` on `<html>` or any container (or `S4.theme({ energy })`) changes the amounts of
the patterns, never the patterns, and the same for all of them alike. **Calm**: Ink, Emerge, Morph, Bend and Switch take
critically damped springs that are a little quicker (`*-calm`, no overshoot) and surfaces grow or travel 60% as far.
**Lively**: they take `*-lively` springs with a little more overshoot (7% at most) and grow or travel 25% further. State,
Reveal, Loop and the `-calm` patterns never change. Reduced motion still wins: every energy spring is 0ms under it.
CSS gets the energy through the pattern tokens (`motion.css`), script through `S4.transition.*` (`S4.transition.energy(el)`
reports it); `npm run check:motion` checks the bounds.
