# Fast-Scroll Index

A rail of letters at the end of a long, sorted list. Drag along it and the list jumps; a glass bubble the shape of the slider's
value chip names the letter under the finger (decision 0097).

```html
<div class="s4-index" role="group" aria-label="Jump to Letter">
  <a class="s4-index-letter" href="#sec-a">A</a> <a class="s4-index-letter" href="#sec-b">B</a> …
  <span class="s4-index-bubble" aria-hidden="true"></span>
</div>
```

Put the rail in a positioned frame beside the scrolling list (it takes the room it is given). Each letter is a real link to its
section, so the keyboard and a tap work without script; `fast-index.js` adds the drag (instant while dragging, nothing
animates under the finger), says each letter through `S4.util.say`, and marks the letter `aria-current`. The bubble is glass at a
fixed size and emerges only while held. Pack `inputs`.

**Do:** leave out letters with no section; keep the list's sticky section headers.
**Don't:** make dragging the only way to reach a section.
**Tokens:** glass tokens, `--s4-motion-emerge`, `--s4-size-touch-target`.

<!-- sheet
<div class="s4-index" role="group" aria-label="Jump to Letter"><a class="s4-index-letter" href="#sec-a">A</a><span class="s4-index-bubble" aria-hidden="true"></span></div>
-->
