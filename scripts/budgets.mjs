/* Orion's size budgets in one place (gzip level 9 KB, what a server sends; fonts as shipped). scripts/build.mjs holds the
   built files to them (npm run check), and tests/network.mjs holds every template's real network transfer to them, so a
   budget always describes what a page loads, not only what is on disk (issue 107). Raise one only with a decision. */
export const SITE_BUDGET = { css: 44, js: 30, font: 70, icons: 12, total: 150 };   /* icons: the site set (decision 0068; was the whole set, 37 KB, and a 180 total) */
/* the scene pack (decision 0148): beside the site bundle on a site that asks for it, so its room is its own and the site's stays.
   Sized to what it was when added plus 10%. character: one character's stylesheet; font: its one typeface. */
export const SCENE_BUDGET = { css: 3, js: 0.6, character: 6, font: 40 };
/* core js 38 -> 40 and data 42 -> 44 for the shared selection model and the keyboard of static tables (decision 0078) */
/* fit 1 and imagecolor 3.5: the fit pack (0.7 KB) and the color-from-a-picture pack (3.1 KB with its own loader for the color engine, which core has no room for) when they were added, plus 10% (decisions 0109, 0108) */
/* copy 8: the copy pack (decision 0099), 7.3 KB when it was added plus 10% */
/* decision 0140: charts 19.5 (18.5): the one drawer of every chart, where the data pack held a second (about 6 KB, gone with its room: data 44 -> 36, 34.1),
   grown by scatter, histogram, heat grid, time axis, reference lines and the rules for missing, thinned and folded values; spark
   1.5 and code 5 are parts that left the data and charts packs. The full
   bundle's limits did not move: charts is a pack it already held, so its new forms fit in what was there (css trimmed, js in the
   room 148's shorter names made) */
/* extras 9.4: the extras pack (decision 0122, GitHub #29), 8.5 KB when it was added plus 10%: rings, milestones, sliders,
   accordions, toolbars and rewards, moved out of core as they were (core js 39.9 -> 36.6 KB, css 44.0 -> 41.0; core's budgets unchanged) */
/* cells 13.2: the cells pack (decision 0146), 12.0 KB when it was added plus 10%: cell by cell work, paste, fill, dense rows and columns that fit */
/* icons: the app icon pack, icons-app.js (issue 109; apps loaded icons.js, every set, 103 KB) */
export const APP_BUDGET = { core: { css: 44, js: 40 }, packs: { data: 36, commands: 12, desktop: 13, direct: 10, inputs: 35, sitekit: 10, copy: 8, fit: 1, imagecolor: 3.5, charts: 19.5, spark: 1.5, code: 5, extras: 9.4, cells: 13.2, workspace: 13.6, assistant: 15, words: 1.2 }, leanTemplate: 170, icons: 28, font: 118 };   /* font: inter-app.woff2, the lean core's Inter subset (decision 0094; the full Inter was 161 KB) */
/* GitHub #6, #12: the tokens-and-base stylesheet for apps that draw their own elements (sized to it plus 10%), and the
   standalone input modality script (a few hundred bytes) */
export const TOKENS_BUDGET = { css: 17, input: 0.5 };   /* css: 15.6 KB at 1.3.0, plus 10% */
/* one language (orion.words.<lang>.min.js, decision 0150): a new kind of file that no bundle holds; a page loads the one it is written in, once */
export const WORDS_BUDGET = 12;
export const FULL_BUDGET = { css: 71.4, js: 168.9 };   /* js 168.5 -> 168.9: grown by what the words pack adds to it, 0.35 KB (decision 0150); that every component asks for its words fits in the room round 156 made in scripts/mangle.mjs; js 157.6 -> 168.5: grown by what the assistant pack adds to it, 10.9 KB (decision 0149); its css fits in what was there, in the room scripts/minify.mjs made; css 70.6 -> 71.4, js 147.5 -> 157.6: grown by the workspace pack's own size, 0.8 KB css and 10.1 KB js (decision 0147); css 69.3 -> 70.6, js 136.9 -> 147.5: grown by the cells pack's own size, 1.3 KB css and 10.6 KB js (decision 0146); css 68 -> 69.3, js 130 -> 136.9: grown by the charts pack's own size, 1.22 KB css and 6.85 KB js (decision 0118; 2.1.0 shipped at 67.3 css and 128.8 js); css 67 -> 68, js 127 -> 130: grown by two new packs' own sizes, fit 0.5 css + 0.2 js and imagecolor 0.5 css + 2.6 js (decisions 0108, 0109; 1.3.0 shipped at 66.97 css and 126.94 js); js 120 -> 124: selecting several with the keyboard and the mouse (decision 0078); css 66 -> 67, js 124 -> 127: grown by the copy pack's own size, a new component the full bundle holds (decision 0099). A new pack is the only reason the full budget may grow; core, each pack, lean pages and the site budgets are never raised to fit */
/* what a page fetches over the network, by kind (tests/network.mjs): a site page is held to the site total; a lean app page to
   its bundle (leanTemplate) plus the full Inter and the icons; a page on the full bundle (the Showcase, prototypes) to that */
export const NETWORK_BUDGET = {
  site: SITE_BUDGET.total,
  scene: SCENE_BUDGET.css + SCENE_BUDGET.js + SCENE_BUDGET.character + SCENE_BUDGET.font,   /* on top of the site total, only for a page that links the scene pack */
  lean: { bundle: APP_BUDGET.leanTemplate, font: APP_BUDGET.font, icons: APP_BUDGET.icons },   /* a lean page that fetched the full set as well would pass 28 */
  full: { bundle: 355, font: 170, icons: 66 },   /* 345 -> 355: grown by the charts pack's own size as written, 9.5 KB in orion.css and orion.js (343.7 KB at 2.1.0 -> 353.2; decision 0118); 340 -> 345: grown by the fit and imagecolor packs' own size, 4.4 KB in orion.css and orion.js (339.6 KB at 1.3.0 -> 344.0; decisions 0108, 0109, under 0099); the Showcase and the brand trial load orion.css and orion.js as written: 324.5 KB before the copy pack, 334.1 KB with it (the copy pack's css and js 9.3 KB in those files, the copy hooks in core.js and table.js 0.4 KB; nothing else grew), 335.1 KB with its rounded table shapes (round 0090), so 325 -> 340 (decision 0099). Round 115: the Showcase and the brand trial load orion.min.css and orion.min.js (the same code without comments; the Showcase's own copies demo/orion.min.*), 196.2 KB instead of 344.0; the budget stays, for a prototype that links orion.css and orion.js as written */
};
