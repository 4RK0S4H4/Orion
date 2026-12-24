const entry=(time,read,title,body,o={})=>`<section class="tw-entry${o.cls||''}"${o.side?` data-side="${o.side}"`:''} aria-labelledby="${o.id}">
        <header class="tw-stamp"><p class="tw-stamp-time">${time}</p><p class="tw-stamp-read s4-body-medium">${read.map(r=>`<span>${r}</span>`).join('')}</p></header>
        <div class="s4-prose"><h2 class="tw-entry-title" id="${o.id}">${title}</h2>
          ${body.replace(/<p>/g,'<p class="tw-read">').replace('class="tw-first"','class="tw-read tw-first"')}
        </div>
      </section>`;
export default ({weather,tile})=>({gl:true,title:'The Night the Tide Got into the Kiln · Tidewater',desc:'Firing 212 was meant to be forty-one red pots. Then the midnight tide came in half a metre over the forecast and found the flue.',
main:`  <article>
  <section class="s4-site-section" data-space="compact" aria-labelledby="t">
    <header class="tw-open">
      <h1 class="s4-hero-title tw-open-title" id="t">The Night the Tide Got into the Kiln</h1>
      <div class="tw-open-words">
        <p class="s4-site-lead">Firing 212 was meant to be forty-one red pots. The forecast was 4.2 metres at twenty past midnight. Both turned out to be optimistic.</p>
        <p class="s4-body-medium tw-small">By Nell Pask, who should have been in bed</p>
      </div>
      <div class="tw-weather tw-open-pot" role="img" aria-label="A wide-shouldered jar standing in shallow water. The top half is oxblood red and the bottom half sea green, with a pale line wandering between them.">
        <picture class="tw-in-air"><source media="(width < 920px)" srcset="img/half.webp" width="1300" height="1300"><img src="img/open.webp" alt="" width="2200" height="1063" fetchpriority="high"></picture>
        <picture class="tw-no-air"><source media="(width < 920px)" srcset="img/half-night.webp" width="1300" height="1300"><img src="img/open-night.webp" alt="" width="2200" height="1063"></picture>
      </div>
      <dl class="tw-facts">
        <div><dt class="s4-body-medium">Lit</dt><dd class="s4-title-large">Tuesday 10 November, 06:10</dd></div>
        <div><dt class="s4-body-medium">Gas off</dt><dd class="s4-title-large">Wednesday, 02:40</dd></div>
        <div><dt class="s4-body-medium">Top heat</dt><dd class="s4-title-large">1,284°</dd></div>
        <div><dt class="s4-body-medium">Top water</dt><dd class="s4-title-large">4.83 m</dd></div>
      </dl>
    </header>
  </section>

  <section class="s4-site-section" aria-label="Tuesday">
    <div class="tw-story">
      ${entry('06:10',['Kiln 11°','Tide 0.5 m, turning'],'Lighting',`<p class="tw-first">We lit with the tide out and the creek down to a ribbon you could have stepped across. There were forty-one pots in the kiln, all of them in Slack Water, our copper glaze, and all of them were supposed to come out red.</p>
          <p>Copper does two things. Give it air while it melts and it goes green, the green of a church roof. Starve it and it hands its oxygen over to the flame and goes red: a wet, dark butcher’s red that potters have been trying to get on purpose for about six hundred years. It’s the same bucket of glaze. The only difference is whether you let the kiln breathe.</p>
          <p>Letting the kiln breathe is my job. Dougie Rudd built the kiln. Ama Owusu, our autumn resident, had eleven pots in it. So between us we had someone who knew the bricks, someone who knew the glaze, and someone with something to lose.</p>`,{id:'e1'})}
      ${entry('11:55',['Kiln 640°','Tide 4.2 m, high'],'The First One',`<p>The yard floods at four and a half metres. At noon the water came up the slip, stopped a hand’s width short of the gate and stood there for ten minutes looking at us. Then it went home.</p>
          <p>Dougie chalked a line on the gatepost where it had got to, and next to the line he wrote <em>fine</em>.</p>`,{id:'e2',side:'end'})}

      <!-- nightfall: from here to 02:40 the page is dark whatever the reader's setting -->
      <div class="tw-night tw-nightfall" data-theme="dark">
        <div class="tw-inset tw-dusk s4-body-medium"><p>Sunset 16:14</p><p>Wind north-east 3, backing north</p><p>New moon, one day old</p></div>
        <div class="tw-inset">${entry('17:40',['Kiln 905°','Tide 0.5 m, turning'],'Shutting It Down',`<p>At nine hundred degrees you close the damper. It’s a slab of old kiln shelf in a slot in the flue, and you push it in about as far as the length of a finger. The burners drop a note. The flame has been minding its own business indoors; now it runs out of air and comes looking for some, and a yellow tongue slides out of the top spyhole and licks the bricks.</p>
          <p>It smells like a struck match. From then on you’re not so much heating a kiln as holding its breath for it.</p>`,{id:'e3'})}</div>

        <figure class="tw-inset tw-hole" data-tw-spyhole aria-labelledby="hole-h">
          <div class="tw-hole-view" role="img" aria-label="The view through the kiln’s spyhole: a pot’s shoulder and three small clay cones on a shelf, glowing. As the night goes on they turn from red to yellow-white and the cones bend over one at a time."><img src="img/spyhole.webp" alt="" width="800" height="800" loading="lazy"><canvas class="tw-canvas" aria-hidden="true"></canvas></div>
          <figcaption class="tw-hole-side">
            <h2 class="s4-site-title" id="hole-h">Look Through the Spyhole</h2>
            <p class="s4-body-large tw-small">Three cones of clay, made to bend at 1,240°, 1,260° and 1,280° or thereabouts. They’re the only thing in the kiln we believe. Drag the night along.</p>
            <dl class="tw-gauges"><div><dt class="s4-body-medium">Time</dt><dd data-gauge="time">17:40</dd></div><div><dt class="s4-body-medium">Kiln</dt><dd data-gauge="heat">905°</dd></div><div><dt class="s4-body-medium">Tide</dt><dd data-gauge="tide">0.5 m</dd></div></dl>
            <div class="s4-slider"><input type="range" aria-label="Time of Night" min="0" max="540" step="5" value="345"></div>
            <p class="s4-body-large tw-hole-note">Cone eight is leaning. The wind has gone round to the north.</p>
          </figcaption>
        </figure>

        <div class="tw-inset">${entry('23:30',['Kiln 1,240°','Tide 4.4 m, rising'],'North',`<p>The wind went round at about nine. A north wind on this coast pushes the whole sea down into the narrow end, and we live in the narrow end. The harbour office had put the midnight tide up by thirty centimetres, then by fifty, and then they stopped answering the phone.</p>
          <p>Ama went out to look at the gatepost. She came back and said, quite calmly, that she couldn’t find it.</p>`,{id:'e4',side:'end'})}</div>

        <figure class="tw-flood-figure">
          <picture><source media="(width < 600px)" srcset="img/ports-m.webp" width="1000" height="1167"><img src="img/ports.webp" alt="Two arched burner ports full of flame at the foot of a brick kiln, with black water on the floor one brick below them, holding their reflections." width="2000" height="917" loading="lazy"></picture>
          <figcaption class="tw-inset"><p class="tw-caption s4-body-medium">The front burners at 00:20. The yard floor is thirty-three centimetres down.</p></figcaption>
        </figure>

        <div class="tw-inset">${entry('00:20',['Kiln 1,262°','Tide 4.83 m, high'],'High Water',`<p>It came in without a sound, across the concrete, carrying leaves and one flip-flop. By midnight we were standing in it to the shins, next to a lit kiln, with the gas on. The burner ports are five bricks up from the floor. Dougie counted the dry ones out loud. Four. Three. Two.</p>
          <p>The ports weren’t the problem. We’d all been so busy watching the front of the kiln that nobody had thought about the back of it.</p>`,{id:'e5'})}</div>

        <blockquote class="tw-inset"><p class="tw-said">“One brick,” said Dougie, and then nobody said anything for a while.</p></blockquote>

        <figure class="tw-inset tw-kiln">
          <svg class="tw-kiln-svg" viewBox="0 0 760 520" role="img" aria-label="A section through the kiln. Flame enters at the front, climbs to the arch, is pulled down through three shelves of pots and leaves through a hole at floor level into a brick channel under the yard, which leads to the chimney. The channel is full of sea water.">
            <clipPath id="kc"><rect x="180" y="270" width="220" height="30"/></clipPath>
            <rect class="tw-k-earth" x="0" y="396" width="760" height="124" rx="16"/>
            <!-- chimney -->
            <rect class="tw-k-brick" x="610" y="16" width="104" height="460" rx="6"/><rect class="tw-k-room" x="636" y="16" width="52" height="440"/>
            <!-- kiln shell and chamber -->
            <path class="tw-k-brick" d="M60 396V196C60 104 150 56 270 56s210 48 210 140v200z"/>
            <path class="tw-k-room" d="M100 396V206C100 136 176 94 270 94s170 42 170 112v190z"/>
            <!-- flue channel -->
            <rect class="tw-k-brick" x="376" y="396" width="338" height="84" rx="6"/><path class="tw-k-room" d="M396 396h40v24h200v-24h52v60H396z"/>
            <!-- the sea: in the channel, and on the yard in front -->
            <path class="tw-k-sea" d="M396 424q10-7 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 12-2v34H396z"/><path class="tw-k-sea" d="M0 374q10-7 20 0t20 0 20 0v22H0z"/><path class="tw-k-swell" d="M412 441q8-5 16 0t16 0M560 440q8-5 16 0t16 0 16 0M480 447q8-5 16 0t16 0M640 445q8-5 16 0t16 0"/>
            <!-- port and bag wall -->
            <rect class="tw-k-room" x="60" y="326" width="40" height="42"/><rect class="tw-k-brick" x="150" y="300" width="14" height="96" rx="2"/>
            <!-- shelves -->
            <rect class="tw-k-shelf" x="188" y="376" width="196" height="7" rx="3"/><rect class="tw-k-shelf" x="188" y="296" width="196" height="7" rx="3"/><rect class="tw-k-shelf" x="188" y="216" width="196" height="7" rx="3"/>
            <!-- top shelf: red -->
            <g class="tw-k-pot"><path id="kp" d="M209 216c-11-7-16-17-16-27 0-9 7-13 13-17 2-2 1-4-1-6h26c-2 2-3 4-1 6 6 4 13 8 13 17 0 10-5 20-16 27z"/><use href="#kp" x="58"/><use href="#kp" x="116"/></g>
            <!-- middle shelf: red above, green below -->
            <g class="tw-k-pot"><use href="#kp" y="80"/><use href="#kp" x="58" y="80"/><use href="#kp" x="116" y="80"/></g>
            <g data-theme="light"><g clip-path="url(#kc)"><use class="tw-k-pot" href="#kp" y="80"/><use class="tw-k-pot" href="#kp" x="58" y="80"/><use class="tw-k-pot" href="#kp" x="116" y="80"/></g>
            <!-- bottom shelf: green -->
            <use class="tw-k-pot" href="#kp" y="160"/><use class="tw-k-pot" href="#kp" x="58" y="160"/><use class="tw-k-pot" href="#kp" x="116" y="160"/></g>
            <!-- the way the flame goes -->
            <path class="tw-k-line" d="M20 347H112C126 347 128 340 128 326V220C128 150 190 122 270 122s146 34 146 94v156"/><path class="tw-k-head" d="M404 366h24l-12 22z"/>
            <g><circle class="tw-k-n" cx="128" cy="262" r="14"/><text class="tw-k-nt" x="128" y="267">1</text><circle class="tw-k-n" cx="416" cy="250" r="14"/><text class="tw-k-nt" x="416" y="255">2</text><circle class="tw-k-n" cx="540" cy="402" r="14"/><text class="tw-k-nt" x="540" y="407">3</text><circle class="tw-k-n" cx="662" cy="120" r="14"/><text class="tw-k-nt" x="662" y="125">4</text></g>
          </svg>
          <figcaption><ol class="tw-key s4-body-medium">
            <li><span class="tw-key-n s4-label-medium" aria-hidden="true">1</span><span>Flame comes in at the front and climbs the wall to the arch.</span></li>
            <li><span class="tw-key-n s4-label-medium" aria-hidden="true">2</span><span>It turns over and is pulled down through the shelves.</span></li>
            <li><span class="tw-key-n s4-label-medium" aria-hidden="true">3</span><span>It leaves by a hole in the floor and a brick channel under the yard. Under the yard.</span></li>
            <li><span class="tw-key-n s4-label-medium" aria-hidden="true">4</span><span>The chimney does the pulling, as long as nothing’s in the way.</span></li>
          </ol></figcaption>
        </figure>

        <div class="tw-inset">${entry('00:25',['Kiln 1,262°','Tide 4.83 m, standing'],'No Draught',`<p>At five past midnight the sea found the channel, and the kiln stopped pulling. It was like watching someone put a hand over its mouth. Flame came out of both spyholes, out of the cracks round the door, and out of a gap in the arch I’d been meaning to fill since March. The needle had been climbing all evening. It got to 1,262 and stayed there.</p>
          <p>There’s a sensible thing to do at this point, and it’s to turn off the gas. We turned down the front burners, left the back ones lit, and stood there. I’d like to call it judgement.</p>`,{id:'e6',side:'end'})}</div>

        <div class="tw-inset">${entry('01:10',['Kiln 1,258°','Tide 4.5 m, falling'],'The Breath',`<p>Tides turn. It’s the best thing about them. At ten past one the channel under the yard emptied all at once, with a noise like a bath, and the chimney, which was still hot, pulled.</p>
          <p>Everything that had been waiting went through together: steam, salt, and one enormous lungful of wet night air, in across the floor of the kiln and up as far as the middle shelf. I was at the spyhole. I watched the flame go from yellow to nothing. That’s air. Air is green. I thought: well, that’s forty-one green pots.</p>
          <p>Cone ten went over at twenty to three. We shut everything off, packed the ports with mud from the yard, of which there was now plenty, and went to bed in our coats.</p>`,{id:'e7'})}</div>
      </div>

      ${entry('Saturday',['Kiln 84°','Tide 0.9 m, low'],'Unbricking',`<p>You don’t open a kiln early. Cold air on hot pots sounds like somebody treading on light bulbs, and then you have no pots. We gave it three days. Dougie hosed the yard. Ama found the gatepost.</p>
          <p>On Saturday morning we took the door down a brick at a time. The top shelf was red, properly red, white at the rims where the glaze had thinned and nearly black where it had run. The bottom shelf was green. I’d expected one or the other, so I stood there being surprised by both, and it was Ama who said to look at the middle.</p>`,{id:'e8'})}
    </div>
  </section>

  <section class="s4-site-section" data-space="compact" aria-label="The Shelf">
  <figure class="tw-shelf">
    <div class="tw-shelf-picture">${weather(['shelf','shelf-night'],'Five pots standing in shallow water in a row. The two on the left are red, the two on the right green, and the one in the middle is red above and green below.',2200,846).replace('class="tw-weather "','class="tw-weather"')}</div>
    <figcaption><p class="tw-caption s4-body-medium">Top of the kiln to the bottom, left to right. Nineteen red, thirteen green, and nine like the one in the middle.</p></figcaption>
  </figure>
  </section>

  <section class="s4-site-section" aria-label="Afterwards">
    <div class="tw-story">
      <section class="tw-entry" data-side="end" aria-label="The Waterline">
        <header class="tw-stamp"><p class="tw-stamp-time">Noon</p><p class="tw-stamp-read s4-body-medium"><span>Kiln empty</span><span>Tide 2.6 m, rising</span></p></header>
        <div class="s4-prose">
          <p class="tw-read">Every pot on the middle shelf had a line round it. Red above, green below, and between them a finger’s width of pale grey, wandering a little, the way the wet mark wanders along a harbour wall. Dougie got the builder’s level out. Allowing for the wander, the line was flat: nine pots, one side of the kiln to the other, all marked at the same height by the same breath.</p>
          <p class="tw-read">People ask if we can do it again. We’ve tried twice, with a hosepipe. We can’t.</p>
          <p class="tw-read">Ama took three of them home on the train. The jar at the top of this page lives on the windowsill in the glaze room, and it isn’t for sale. The glaze is: it’s the first on this winter’s list, and which way it goes is between you and your damper.</p>
          <p class="tw-read">Dougie has raised the flue by six bricks. He’s left the chalk mark on the gatepost, though. It still says <em>fine</em>.</p>
        </div>
      </section>
      <div class="tw-next">
        <a class="tw-hang tw-next-tile" href="winter-glazes.html#slack-water" aria-hidden="true" tabindex="-1">${tile('slack-water','Slack Water test tile.')}</a>
        <div class="tw-stack">
          <h2 class="s4-site-title">Slack Water, by the Jar</h2>
          <p class="s4-body-large tw-small">Copper, reed ash, oyster shell. The same bucket as Firing 212, minus the sea.</p>
          <a class="s4-button" data-size="m" href="winter-glazes.html#slack-water">See the Glaze</a>
        </div>
      </div>
    </div>
  </section>
  </article>`});
