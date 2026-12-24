const Z=[
 {id:'slack-water',n:'Slack Water',air:'Harbour green, darker where it pools.',shut:'Oxblood, white at the rims.',lead:'The copper one. It’s the reason we built a kiln with a damper, and the reason one of us still checks the gatepost.',body:'Three quick dips over a white body. Shut the damper at 900° and keep it shut for red; leave it alone for green. Expect it to surprise you on the first go and to apologise on the second.',f:[['Made from','Copper nails, tin, reed ash, oyster shell'],['Cone','9 to 10, 1,260° to 1,285°'],['Runs','A lot. Stop 8 mm above the foot'],['Left','23 of 60 jars']],p:{250:9,1000:28,5000:120}},
 {id:'reedbed',n:'Reedbed',air:'Honey, going to toffee in the grooves.',shut:'Celadon, like the sea on a flat day.',lead:'Two tonnes of reeds, eleven kilos of ash, one glaze that will not sit still.',body:'It gathers in rivulets, so throw it something to run down: ribs, combing, a good sharp shoulder. On a smooth cylinder it just looks like it’s been raining.',f:[['Made from','Reed ash, Cornish stone, 2% iron'],['Cone','8 to 10, 1,240° to 1,285°'],['Runs','Yes, in streams. Stop 6 mm above the foot'],['Left','41 of 80 jars']],p:{250:7,1000:22,5000:95},flip:1},
 {macro:'slack-water',alt:'Slack Water close up: glaze pooled dark in combed grooves, a bright bead where it stops, and drips running onto bare clay.',cap:'Slack Water at four times life size, where three dips met gravity.'},
 {id:'mudlark',n:'Mudlark',air:'Black treacle, rust at the edges.',shut:'Tenmoku black, breaking to orange.',lead:'It’s mud. We dig it, sieve it, add a fifth part of ash and put the lid on.',body:'The most forgiving glaze we make and the one we use on our own mugs. It hides fingerprints, tea and doubtful throwing. If you’re new to stoneware, begin here.',f:[['Made from','Creek mud, reed ash, nothing else'],['Cone','8 to 10, 1,240° to 1,285°'],['Runs','Hardly. Stop 3 mm above the foot'],['Left','112 of 150 jars']],p:{250:5,1000:14,5000:58}},
 {id:'oyster',n:'Oyster',air:'Cream, warm where it’s thin.',shut:'Chalk, freckled with iron.',lead:'A dry, stony white made with shells that were last opened in the reign of George VI.',body:'Matt, and properly so: it feels like the inside of a shell and holds a pencil line. Knives will mark it, so keep it for bowls, lamps and things you’d rather look at.',f:[['Made from','Burnt oyster shell, china clay, feldspar'],['Cone','9, 1,260°. Over that it turns glossy'],['Runs','No. Stop 2 mm above the foot'],['Left','67 of 80 jars']],p:{250:7,1000:20,5000:88},flip:1},
 {id:'sea-fret',n:'Sea Fret',air:'Oatmeal, streaked with straw.',shut:'Blue, the way fog is blue.',lead:'There’s no blue in it. The colour is only light, caught in the glass, and it won’t come out in a photograph or an electric kiln.',body:'Lay it on thick, then thicker. The bladderwrack makes it move and the rutile makes it cloud. Over Mudlark, with no air, it does something we don’t want to spoil for you.',f:[['Made from','Bladderwrack ash, rutile, feldspar'],['Cone','10, 1,285°. Needs the heat'],['Runs','Yes. Stop 8 mm above the foot'],['Left','9 of 60 jars']],p:{250:9,1000:26,5000:112}},
 {macro:'sea-fret',alt:'Sea Fret close up: streaks drifting down a combed surface like weather, over bare clay at the foot.',cap:'Sea Fret, up close. Same tile, same bucket, either side of a damper.'},
 {id:'buoy',n:'Buoy',air:'Blue.',shut:'Blue.',lead:'Cobalt doesn’t care what the weather’s doing. Every list needs one glaze like that.',body:'We buy the cobalt in, because the Wend has never offered us any. A quarter of one per cent is plenty. It’s the glaze to give someone whose kiln you’ve never met.',f:[['Made from','0.25% cobalt, whiting, feldspar, sand'],['Cone','6 to 10, 1,220° to 1,285°'],['Runs','A little. Stop 4 mm above the foot'],['Left','88 of 100 jars']],p:{250:8,1000:24,5000:102},flip:1},
];
export default ({weather,tile,damper})=>({title:'Winter Glazes · Tidewater',desc:'Six stoneware glazes made this winter from the mud, reeds, shells and copper of the Wend estuary. Each one fired with air and without.',
main:`  <section class="s4-site-section" data-space="compact" aria-labelledby="h">
    <div class="tw-shop-head">
      <div class="tw-stack">
        <h1 class="s4-hero-title" id="h">Winter Glazes</h1>
        <p class="s4-site-lead">Six stoneware glazes, dug, burnt and ground between October and the first week of December. When a batch is gone it’s gone: next winter’s mud will be different mud.</p>
      </div>
      <div class="tw-damper">
        ${damper('How the tiles were fired')}
        <p class="s4-body-medium tw-small tw-damper-words">Shut the damper to see the whole list as it comes out of a kiln with no air in it. It gets dark in there.</p>
      </div>
    </div>
  </section>
${Z.map(z=>z.macro?`
  <section class="s4-site-section" data-space="compact" aria-label="Close Up">
    <figure class="s4-figure"><div class="tw-close">${weather([`macro-${z.macro}-air`,`macro-${z.macro}-no-air`],z.alt,1800,774)}</div><figcaption>${z.cap}</figcaption></figure>
  </section>`:`
  <section class="s4-site-section" data-space="compact" aria-labelledby="${z.id}-h">
    <article class="tw-glaze" id="${z.id}"${z.flip?' data-flip':''} data-period-scope data-prices='${JSON.stringify(z.p)}'>
      <div class="tw-glaze-tiles">
        ${tile(z.id,`${z.n} test tile. With air: ${z.air} Without: ${z.shut}`)}
        <figure class="tw-other"><div class="tw-weather" role="img" aria-label="The same glaze, the other way."><img class="tw-in-air" src="img/tile-${z.id}-no-air.webp" alt="" width="760" height="950" loading="lazy"><img class="tw-no-air" src="img/tile-${z.id}-air.webp" alt="" width="760" height="950" loading="lazy"></div>
          <figcaption class="s4-body-small tw-small tw-swap"><span class="tw-cap-air">Without air</span><span class="tw-cap-shut">With air</span></figcaption></figure>
      </div>
      <div class="tw-glaze-words">
        <h2 class="s4-site-title tw-glaze-title" id="${z.id}-h">${z.n}</h2>
        <p class="tw-glaze-lead">${z.lead}</p>
        <p class="s4-body-large"><b>With air:</b> ${z.air} <b>Without:</b> ${z.shut} ${z.body}</p>
        <dl class="tw-facts s4-body-medium">${z.f.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
        <div class="tw-buy">
          <div class="s4-button-group" data-connected data-select="single" data-fit="content" aria-label="Size of the ${z.n} jar">
            <button class="s4-button" type="button" value="250">250 g</button><button class="s4-button" type="button" value="1000" aria-pressed="true">1 kg</button><button class="s4-button" type="button" value="5000">5 kg</button>
          </div>
          <span class="tw-price">£${z.p[1000]}</span>
          <button class="s4-button" data-variant="tonal" data-color="neutral" type="button" data-tw-add aria-label="Add ${z.n} to Crate">Add to Crate</button>
        </div>
      </div>
    </article>
  </section>`).join('\n')}

  <section class="s4-site-section" aria-labelledby="mix-h">
    <div class="s4-site-split">
      <div class="s4-site-section-head">
        <h2 class="s4-site-title" id="mix-h">What to Do with a Jar of Dust</h2>
        <p class="s4-site-lead">It all comes dry. Post is priced by weight and there’s plenty of water where you are.</p>
      </div>
      <div class="s4-prose">
        <p><strong>Water first, then glaze.</strong> A litre to the kilo, powder into water, never the other way. Leave it overnight. Put it through an 80-mesh sieve twice; the second time is the one that matters.</p>
        <p><strong>Aim for single cream.</strong> Dip a clean finger: if you can see the nail but not the lines on it, stop adding water.</p>
        <p><strong>Always fire a tile.</strong> Our kiln isn’t your kiln. The 250 g jar covers about nine tiles or one ambitious bowl, which is what it’s for.</p>
        <p><strong>Wear a mask.</strong> It’s ground rock. All six are lead-free, and all but Oyster have passed a leach test for food. Copper in vinegar is a bad idea with anybody’s glaze.</p>
      </div>
    </div>
  </section>

  <section class="s4-site-section" data-tone="low" id="crate" tabindex="-1" aria-labelledby="crate-h">
    <div class="s4-site-split">
      <div class="s4-site-section-head">
        <h2 class="s4-site-title" id="crate-h">Your Crate</h2>
        <p class="s4-site-lead">We pack on Fridays, if the road allows. Nothing is charged until we’ve written to say it’s in the van.</p>
      </div>
      <div>
        <div class="s4-empty" data-tw-empty>
          <span class="s4-empty-icon"><span class="s4-icon" data-icon="list"></span></span>
          <h3 class="s4-empty-title">Nothing in It Yet</h3>
          <p class="s4-empty-text">Jars you add show up here, and stay here until you come back.</p>
        </div>
        <div class="tw-crate" data-tw-full hidden>
          <ul class="tw-lines" data-tw-lines></ul>
          <p class="tw-total"><span class="s4-title-medium">Total, before Postage</span><span class="tw-price" data-tw-total>£0</span></p>
          <form class="tw-reserve" data-tw-reserve novalidate>
            <div class="s4-text-field"><input id="crate-email" type="email" autocomplete="email" required><label for="crate-email">Email</label></div>
            <button class="s4-button" data-size="m" type="submit">Reserve the Crate</button>
          </form>
        </div>
      </div>
    </div>
  </section>`});
