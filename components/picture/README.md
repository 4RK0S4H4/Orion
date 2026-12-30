# Picture (decision 0107)

A photo that may be missing or fail to load shows a quiet tile instead of a broken image or a gray box.

```html
<div class="s4-card-media" data-fallback>
  <img src="harbour.jpg" alt="The harbour at dusk">
  <span><span class="s4-icon" data-icon="image"></span><span class="s4-label-large">No Photo</span></span>
</div>
```

- `data-fallback` goes on the frame that already sizes the picture (a card's media, a list's leading slot, an app's own
  frame). It holds the `img` (optional) and one tile element; both fill the frame.
- The tile shows until the photo has loaded (`picture.js` marks it `data-loaded`, and the photo fades in with State), and
  stays if the photo fails or there is none.
- The tile is one quiet step above what it sits on (`on-surface` 8%), with `on-surface` icon and words
  (`on-surface-variant` fell under 4.5:1 on a tinted card). At thumbnail size, keep only the icon.
- Part of the inputs pack. The page checker fails a `data-fallback` frame with no tile, and warns on a photo that failed
  outside one.

<!-- sheet
<div class="s4-card-media" data-fallback><img src="harbour.jpg" alt="The harbour at dusk"><span><span class="s4-icon" data-icon="image"></span>No Photo</span></div>
-->
