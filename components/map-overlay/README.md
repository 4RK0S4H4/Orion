# Map Overlays (pattern)

Orion has no map component. When an app puts a map or any canvas behind its controls, controls laid over it are glass
(decision 0097), at fixed sizes, so they read on any tiles:

- zoom in and out: one `.s4-glass` group of two `.s4-icon-button`s with a hairline between them;
- locate ("My Location"): a round `.s4-icon-button` on `.s4-glass`;
- "Search This Area": a [jump pill](../jump-pill/) (a glass pill, `data-contained`, `data-place="top"`).

Give each glass piece `data-glass-scope="self"` so only its own surface is glass and its contents keep their roles. Do not
stack more than two layers of glass. The map's own markers, labels and route are the map's, drawn with the chart or
category tokens in both color modes; Orion does not style them. See `map-overlay.html` for the recipe.

<!-- sheet
<div class="s4-glass">… what floats over your own map or drawing …</div>
~ the map itself is the app's (`patterns.md`, "Pieces an app makes")
-->
