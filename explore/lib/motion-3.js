/* The lab "How Things Close" (round 161, issue 226): the scenes and option cards of motion-3.html, on the live bundle. How each one
   leaves is the data-leave on its surface; the drafts are in leaving.js. */
(function () {
  var icon = function (n) { return '<span class="s4-icon" data-icon="' + n + '"></span>'; };
  var TRIPS = [['Lisbon', 'May 4 to 9, two people', '$1,240'], ['Kyoto', 'October 12 to 24', '$3,980'], ['Oslo', 'December 1 to 4', '$860'], ['Turin', 'January 18 to 21', '$540']];
  var row = function (r, lead) { return (lead || '') + '<span class="s4-list-content"><span class="s4-list-headline">' + r[0] + '</span><span class="s4-list-supporting">' + r[1] + '</span></span><span class="s4-list-trailing s4-num">' + r[2] + '</span>'; };
  var rows = function (n) { return '<ul class="s4-list" data-style="segmented">' + TRIPS.slice(0, n).map(function (r) { return '<li><div class="s4-list-item">' + row(r) + '</div></li>'; }).join('') + '</ul>'; };

  var SCENE = {
    menu: function (k, leave) {
      return '<div class="mo-scene mo-menu"><div class="s4-row"><button class="s4-button" data-variant="tonal" type="button" data-menu="' + k + '">' + icon('sort') + 'Sort By</button></div>' + rows(3) + '</div>' +
        '<div class="s4-menu" id="' + k + '" aria-label="Sort by" data-leave="' + leave + '"><div class="s4-menu-label">Sort By</div>' +
        [['calendar', 'Date'], ['wallet', 'Price'], ['person', 'People']].map(function (m, i) { return '<button class="s4-menu-item" type="button" role="menuitemradio" aria-checked="' + !i + '">' + icon(m[0]) + m[1] + '</button>'; }).join('') + '</div>';
    },
    panel: function (k, leave) {
      return '<div class="mo-scene"><div class="s4-row"><button class="s4-button" data-variant="tonal" type="button" data-sheet="' + k + '">' + icon('filter') + 'Filters</button></div>' + rows(2) + '</div>' +
        '<dialog class="s4-side-sheet" id="' + k + '" aria-labelledby="' + k + '-h" data-leave="' + leave + '"><div class="s4-sheet-header"><h2 class="s4-sheet-title" id="' + k + '-h">Filters</h2><button class="s4-icon-button" data-close aria-label="Close" type="button">' + icon('close') + '</button></div>' +
        '<div class="s4-sheet-content"><p class="s4-body-large">Show only the trips you want to see.</p>' + ['With Other People', 'Not Paid Yet', 'This Year'].map(function (t) { return '<label class="s4-checkbox"><input type="checkbox"><span class="s4-checkbox-box"></span>' + t + '</label>'; }).join('') + '</div>' +
        '<div class="s4-sheet-actions"><button class="s4-button" data-close="show" type="button">Show Trips</button></div></dialog>';
    },
    ask: function (k, leave) {
      return '<div class="mo-scene">' + rows(1) + '<div class="s4-row"><button class="s4-button" data-variant="tonal" data-color="error" type="button" data-dialog="' + k + '">' + icon('delete') + 'Delete Trip</button></div></div>' +
        '<dialog class="s4-dialog" id="' + k + '" aria-labelledby="' + k + '-h" data-leave="' + leave + '"><h2 class="s4-dialog-headline" id="' + k + '-h">Delete this trip?</h2><div class="s4-dialog-content">Lisbon goes from every device. Nothing is deleted in this example.</div>' +
        '<div class="s4-dialog-actions"><button class="s4-button" data-variant="tonal" data-color="neutral" data-close="cancel" type="button">Cancel</button><button class="s4-button" data-color="error" data-close="delete" type="button">Delete</button></div></dialog>';
    },
    bar: function (k, leave) {
      return '<div class="mo-app"><div class="s4-app"><div class="s4-app-body"><div class="s4-content"><ul class="s4-list" id="' + k + '-list" data-selectable data-selection-bar="#' + k + '" aria-label="Trips">' +
        TRIPS.map(function (r) { return '<li><button class="s4-list-item" type="button">' + row(r, '<span class="s4-list-leading" data-select-toggle><span class="s4-avatar">' + r[0].slice(0, 2).toUpperCase() + '</span></span>') + '</button></li>'; }).join('') + '</ul></div>' +
        '<div class="s4-selection-bar" id="' + k + '" data-leave="' + leave + '" hidden><button class="s4-icon-button" type="button" aria-label="Clear Selection" data-selection-clear>' + icon('close') + '</button><span class="s4-selection-count" data-selection-count>0 Selected</span>' +
        '<button class="s4-icon-button" type="button" aria-label="Archive Selected">' + icon('archive') + '</button></div></div></div></div>';
    }
  };
  /* A is the one recommended; the last is as it is today */
  var OPTIONS = {
    menu: [
      ['slip', 'Slips Back as One', 'Words and glass fade together, moving a touch toward the button. The quickest.'],
      ['fold', 'Folds Up Into Its Button', 'The glass shortens toward the button, the rows ride along, and all of it fades together. You see more of where it goes, and it takes a little longer.'],
      ['today', 'Words First, Then the Glass, as Today', 'The words are gone in the first third. The empty glass takes the rest.']
    ],
    panel: [
      ['sink', 'Sinks and Fades as One', 'The whole panel moves a little way back to where it came from and fades, and the page brightens in step.'],
      ['out', 'Slides Out Past the Edge', 'The whole panel stays solid and leaves the screen: down on a phone, to the side on a computer. Bigger, and new for Orion, where nothing crosses the edge today.'],
      ['today', 'Words First, Then the Glass, as Today', 'The page is bright again while the empty panel still stands on it.']
    ],
    ask: [
      ['answer', 'Sinks, and the Button Lights Up', 'The question goes back down as one, like the panel. The button that asked lights up for a moment, so your eye lands on it.'],
      ['toward', 'Steps Toward the Button', 'The whole question moves a little way toward the button that asked, and fades. On a phone that is usually up, although it came from below.'],
      ['today', 'Words First, Then the Glass, as Today', 'Nothing points back to the button.']
    ],
    bar: [
      ['sink', 'Sinks and Fades as One', 'Back down the way it came, like the panel in 2A.'],
      ['out', 'Slides Out Past the Edge', 'Solid until it is out of sight, like the panel in 2B.'],
      ['today', 'Gone at Once, as Today', 'There, and in the next moment not.']
    ]
  };
  Object.keys(OPTIONS).forEach(function (q) {
    OPTIONS[q].forEach(function (o, i) {
      var v = 'ABC'.charAt(i), k = 'mo-' + q + '-' + v.toLowerCase(), el = document.createElement('div');
      el.className = 'mo-preview' + (q === 'bar' ? ' mo-flush' : ''); el.innerHTML = SCENE[q](k, o[0]);
      document.getElementById('g-' + q).appendChild(S4Review.card({ pick: q + ':' + v, letter: v, title: o[1], desc: o[2], recommended: !i, preview: el }));
      if (q === 'bar') S4Leaving.bar(document.getElementById(k + '-list'), document.getElementById(k));
    });
  });
  S4Review.page('motion-3');
  document.querySelector('.lab').setAttribute('data-ready', '');

  /* the scrubber above everything, also above a panel that makes the rest of the page inert (it listens on the window) */
  function raise() {
    var bar = document.querySelector('.rv-scrub'); if (!bar || !bar.showPopover) return;
    bar.setAttribute('popover', 'manual');
    try { bar.hidePopover(); } catch (e) { /* not shown yet */ }
    try { bar.showPopover(); } catch (e) { /* it stays where the stylesheet puts it */ }
  }
  raise(); document.addEventListener('s4-open', raise);
})();
