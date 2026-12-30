# Media Overlay

A caption, an image counter and a play-and-scrub strip laid over a photo or video frame are glass (decision 0097): readable
on any picture without a dark scrim, text in `on-surface`, each at its own fixed size.

```html
<figure class="s4-media-overlay">
  <img src="harbour.jpg" alt="Boats in a harbour at dusk">
  <span class="s4-media-chip" data-place="top-end">2 / 8</span>
  <figcaption class="s4-media-chip" data-place="bottom-start">Harbour at Dusk</figcaption>
</figure>
<figure class="s4-media-overlay"><video …></video>
  <div class="s4-media-bar"><button class="s4-icon-button" type="button" aria-label="Play">…</button>
    <div class="s4-slider"><input type="range" aria-label="Position"></div><span class="s4-media-time">0:42</span></div>
</figure>
```

| Part | Meaning |
|---|---|
| `.s4-media-overlay` | the frame; clips its picture to the extra-large corner |
| `.s4-media-chip` + `data-place` | a glass caption or counter: `top-start`, `top-end`, `bottom-start`, `bottom-end` |
| `.s4-media-bar` | the glass play strip: icon button, a `.s4-slider`, `.s4-media-time` |

Figures are tabular, so a counter ("2 / 8") does not change width. Under forced colors the parts get a one-pixel border.
Pack `inputs`.

**Do:** keep it to a caption, a counter and one strip per frame (at most two layers of glass).
**Don't:** use a solid dark scrim chip, or put glass chips on content that is not a picture.
**Accessibility:** the picture has its own `alt`; the strip's controls are real buttons and a range; the counter is text.

<!-- sheet
<figure class="s4-media-overlay"><img src="harbour.jpg" alt="Boats at dusk"><figcaption class="s4-media-chip" data-place="bottom-start">Harbour</figcaption></figure>
~ `data-place` top-start, top-end, bottom-start, bottom-end · video controls: `.s4-media-bar`
-->
