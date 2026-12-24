const G=[['slack-water','Slack Water','Green with air, red without','40px'],['reedbed','Reedbed','Honey with air, celadon without','88px'],['mudlark','Mudlark','Treacle with air, black without','28px'],['oyster','Oyster','Cream with air, chalk without','104px'],['sea-fret','Sea Fret','Oats with air, blue without','56px'],['buoy','Buoy','Blue, whatever you do','76px']];
const finds=[
 ['Creek Mud',1.6,.335,.60,'Mudlark','The bed of the side creek, scraped a hand deep and sieved. Nine per cent iron, no two bucketfuls quite alike.'],
 ['Oyster Shell',1.0,.60,.735,'Oyster','From the old layings, dead these eighty years. Burnt in a biscuit firing, then crushed. It’s the cleanest calcium we’ve found and it’s free.'],
 ['Reeds',4.4,.70,.44,'Reedbed','Cut in January when the sap is down, burnt on the quay on a still day. Two tonnes of reed make eleven kilos of ash.'],
 ['Bladderwrack',2.4,.235,.72,'Sea Fret','Forked off the groynes after a blow, rinsed and burnt. It brings the soda that makes a glaze run.'],
 ['Copper Nails',3.0,.455,.40,'Slack Water','Out of the barge rotting below the slip. We take only the ones that have already let go.'],
];
export default ({weather,tile,damper})=>({gl:true,title:'Tidewater · Glazes from the Wend Estuary',desc:'Tidewater is a small pottery on a tidal estuary. We make glazes in seasonal batches from mud, reed ash and oyster shell, and take in one resident potter at a time.',
main:`  <!-- the pot at the tide's edge: one glaze, two firings. The switch is the page's own light and dark -->
  <section class="s4-site-section tw-hero" data-space="none" aria-labelledby="hero-h">
    <h1 class="s4-hero-title tw-hero-title" id="hero-h">Glazes Made from What the Tide Leaves</h1>
    <div class="tw-hero-words">
      <p class="s4-site-lead">Mud, reed ash, oyster shell and the odd copper nail, gathered at low water on the Wend, ground in a mill that sounds like a train, and sold by the jar until the season’s batch runs out.</p>
      <div class="s4-site-actions-row">
        <a class="s4-button" data-size="m" href="winter-glazes.html">See the Winter Glazes</a>
        <a class="s4-button" data-variant="text" data-color="neutral" data-size="m" href="firing-212.html">Read About Firing 212</a>
      </div>
    </div>
    <div class="tw-hero-picture tw-weather" role="img" aria-label="A round-shouldered stoneware jar standing in shallow water at the edge of an estuary, its foot left bare. By day the glaze is sea green; by night, fired without air, the same glaze is oxblood red.">
      <picture class="tw-in-air"><source media="(width < 840px)" srcset="img/hero-m-air.webp" width="1000" height="1250"><img src="img/hero-air.webp" alt="" width="2200" height="1238" fetchpriority="high"></picture>
      <picture class="tw-no-air"><source media="(width < 840px)" srcset="img/hero-m-no-air.webp" width="1000" height="1250"><img src="img/hero-no-air.webp" alt="" width="2200" height="1238"></picture>
    </div>
    <div class="tw-hero-damper tw-damper">
        ${damper('How this pot was fired')}
        <p class="s4-body-medium tw-small tw-damper-words">One pot, one glaze, 0.8% copper. Give the kiln air and it comes out green. Shut the damper and it comes out red.</p>
    </div>
  </section>

  <!-- the six tiles -->
  <section class="s4-site-section" aria-labelledby="tiles-h">
    <div class="s4-site-section-head" data-layout="split">
      <h2 class="s4-site-title" id="tiles-h">Six Glazes for the Winter</h2>
      <p class="s4-site-lead">Every one has two colours in it. Which you get depends on whether your kiln is allowed to breathe, so we fire two of every tile. Shut the damper on the pot up there and the whole row changes with it.</p>
    </div>
    <ul class="tw-rail">
${G.map(([id,n,w,d])=>`      <li style="--drop: ${d}"><a class="tw-hang" href="winter-glazes.html#${id}">
        ${tile(id,`${n} test tile. ${w}.`)}
        <span><span class="s4-title-large tw-hang-name">${n}</span><span class="s4-body-medium tw-small">${w}</span></span>
      </a></li>`).join('\n')}
    </ul>
  </section>

  <!-- the story, at night -->
  <section class="s4-site-section" aria-labelledby="story-h">
    <div class="tw-night tw-teaser" data-theme="dark">
      <picture class="tw-teaser-picture"><source media="(width < 600px)" srcset="img/ports-m.webp" width="1000" height="1167"><img class="tw-flood-img" src="img/ports.webp" alt="Two arched burner ports at the foot of a brick kiln, full of flame, with black water standing on the floor one brick below them." width="2000" height="917" loading="lazy"></picture>
      <div class="tw-teaser-words">
        <h2 class="s4-site-title" id="story-h">The Night the Tide Got into the Kiln</h2>
        <div class="tw-stack">
          <p class="s4-body-large">Firing 212 was meant to be forty-one red pots. Then a north wind put half a metre on the midnight tide, the sea found the flue, and nine of them came out with a waterline.</p>
          <a class="s4-button" data-variant="tonal" data-color="neutral" data-size="m" href="firing-212.html">Read the Story</a>
        </div>
      </div>
    </div>
  </section>

  <!-- the estuary, with its tide on a slider -->
  <section class="s4-site-section" aria-labelledby="est-h">
    <div class="s4-site-section-head" data-layout="split">
      <h2 class="s4-site-title" id="est-h">Where It All Comes From</h2>
      <p class="s4-site-lead">The Wend has four metres between low water and high. What we can put in a glaze this week depends on how far out it goes.</p>
    </div>
    <div class="tw-estuary" data-tw-estuary>
      <figure class="tw-map">
        <div class="tw-map-box" role="img" aria-label="The Wend estuary from above: a channel opening to the sea on the right, a side creek running north, mudflats, saltmarsh and fields behind the sea wall. Five numbered places match the list.">
          ${weather(['map-low','map-low-night'],'',1200,900).replace(' role="img" aria-label=""','')}
          <canvas class="tw-canvas" aria-hidden="true"></canvas>
${finds.map((f,i)=>`          <span class="tw-pin s4-label-large" style="--x: ${f[2]}; --y: ${f[3]}" aria-hidden="true">${i+1}</span>`).join('\n')}
        </div>
        <div class="s4-slider" data-value="heading" data-suffix=" m">
          <label for="tide">Height of the Tide</label>
          <input type="range" id="tide" min="0.4" max="4.2" step="0.1" value="1.2">
        </div>
      </figure>
      <ol class="tw-finds">
${finds.map((f,i)=>`        <li class="tw-find" data-reach="${f[1]}"><span class="tw-find-n s4-label-large" aria-hidden="true">${i+1}</span><div>
          <div class="tw-find-head"><h3 class="s4-title-large">${f[0]}</h3><span class="s4-status" ${1.2>f[1]?'':'data-tone="primary"'}>${1.2>f[1]?'Under Water':'In Reach'}</span></div>
          <p class="s4-body-medium tw-small">${f[5]} Goes into ${f[4]}.</p>
        </div></li>`).join('\n')}
      </ol>
    </div>
  </section>

  <!-- residencies: one lunar month at a time -->
  <section class="s4-site-section" id="residencies" aria-labelledby="res-h">
    <div class="s4-site-split">
      <div class="s4-site-section-head">
        <h2 class="s4-site-title" id="res-h">Stay for a Moon</h2>
        <p class="s4-site-lead">A residency runs from one new moon to the next: twenty-nine days, two spring tides, two firings.</p>
        <p class="s4-body-large">You get the room over the boat store, a wheel, a share of the kiln, any glaze on the shelf and £600 towards food. You owe us one recipe, written down so that somebody else can follow it. There’s no fee, and we don’t mind if nothing you make survives.</p>
        <div class="s4-site-actions-row"><a class="s4-button" data-variant="tonal" data-color="neutral" data-size="m" href="mailto:stay@tidewater.example?subject=A%20moon%20at%20Tidewater">Ask for a Moon</a></div>
      </div>
      <ul class="tw-moons" aria-label="Residencies in 2027">
${[['8 March to 6 April','Taken','Oona Farrelly','Porcelain fired in saltmarsh hay, to see what the salt does.'],
   ['6 May to 4 June','Taken','Tobias Renn','Roof tiles from dredged mud. He’s bringing his own mould and, he says, his own tea.'],
   ['31 August to 30 September','Open','Two people asking so far','The driest month, best for digging and for anyone who hates cold water.'],
   ['29 October to 28 November','Open','Nobody yet','The biggest tides of the year. Read about Firing 212 before you choose this one.']].map(([d,s,w,t])=>`        <li class="tw-moon">
          <svg class="tw-moon-disc" viewBox="0 0 24 24" aria-hidden="true"><circle class="tw-moon-dark" cx="12" cy="12" r="12"/>${s==='Open'?'<circle class="tw-moon-lit" cx="12" cy="12" r="9.500"/>':''}</svg>
          <p class="s4-title-large tw-moon-dates">${d}</p>
          <p><span class="s4-status"${s==='Open'?' data-tone="primary"':''}>${s}</span></p>
          <div class="tw-moon-who"><p class="s4-title-medium tw-small">${w}</p><p class="s4-body-medium tw-small">${t}</p></div>
        </li>`).join('\n')}
      </ul>
    </div>
  </section>

  <!-- the road -->
  <section class="s4-site-section" id="road" aria-labelledby="road-h">
    <div class="tw-today" data-tw-today>
      <div class="s4-site-section-head" data-layout="split">
        <h2 class="s4-site-title" id="road-h">The Road Floods Twice a Day</h2>
        <p class="s4-site-lead" data-tw-road>The causeway goes under for about three hours around every high water.</p>
      </div>
      <figure class="tw-curve">
        <div class="tw-curve-box" role="img" aria-label="Today’s tide at Ropewalk Quay from midnight to midnight. The road is under water where the tide rises past 3.1 metres; the times are in the list below.">
          <svg class="tw-curve-svg" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path class="tw-water" d=""/><path class="tw-flood" d=""/><rect class="tw-road" x="0" width="1000"/></svg>
          <span class="tw-now"><span class="tw-now-word s4-label-large" data-tw-nowtime>Now</span></span>
        </div>
        <div class="tw-hours s4-body-small" aria-hidden="true"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span></div>
      </figure>
      <div class="tw-today-foot">
        <p class="s4-body-large tw-small">The dark line is the causeway, 3.1 metres up. Where the water stands above it, you can’t get here, and if you’re already here you’re staying for soup.</p>
        <dl class="tw-tides" data-tw-tides><div><dt class="s4-body-medium">High water</dt><dd class="s4-headline-small">Twice daily</dd></div></dl>
      </div>
    </div>
  </section>

  <!-- visit: the one accent band -->
  <section class="s4-site-section" data-tone="accent" id="visit" aria-labelledby="visit-h">
    <div class="tw-visit">
      <div class="tw-stack">
        <h2 class="s4-site-title" id="visit-h">Come When It’s Dry</h2>
        <p class="s4-site-lead">Thursday to Sunday, whenever the road is clear. Bring a pot that went wrong; we like those best. The dog is called Cobalt and isn’t for sale.</p>
      </div>
      <div class="tw-stack">
        <address class="s4-body-large">Tidewater, The Net Loft<br>Ropewalk Quay<br>Wend Hythe</address>
        <a class="s4-button" data-size="m" href="mailto:quay@tidewater.example">Write to the Studio</a>
      </div>
    </div>
  </section>`});
