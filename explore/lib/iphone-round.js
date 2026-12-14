/* The iPhone check of a round (explore/iphone-round.html): reads explore/rounds.json (written by hand each round), shows one
   card per change with what to touch, a Works / Looks Off pick and a notes box, and saves and copies like the labs
   (S4Review.page). Layout lives in device.css and iphone-round.css; looks come from Orion. */
(function () {
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function withVersion(href) {
    var v = (location.search.match(/[?&]v=([\w.-]+)/) || [])[1], i = href.indexOf('#');
    var path = i < 0 ? href : href.slice(0, i), hash = i < 0 ? '' : href.slice(i);
    return '../' + path + (v ? '?v=' + v : '') + hash;
  }
  var main = document.getElementById('dv');
  function fail(msg) { main.appendChild(el('p', 'dv-todo', msg)); }
  fetch('rounds.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(render).catch(function () {
    fail('rounds.json could not be read. Open this page from the Pages address (https://4rk0s4h4.github.io/Orion/), not from a file.');
  });

  function render(data) {
    var items = data.items || [], total = items.length, id = 'iphone-round';
    var demo = { id: id, title: 'iPhone Round ' + data.round, href: 'explore/iphone-round.html',
      questions: items.map(function (s) { return { id: s.id, label: s.title, options: [{ v: 'Works' }, { v: 'Looks Off' }] }; }) };
    window.S4_REVIEW_DEMOS = (window.S4_REVIEW_DEMOS || []).filter(function (d) { return d.id !== id; }); window.S4_REVIEW_DEMOS.push(demo);
    document.querySelector('.dv-bar h1').textContent = 'iPhone Check, Round ' + data.round;

    var intro = el('section', 'dv-intro'); intro.appendChild(el('p', null, data.intro || ''));
    var meter = el('div', 's4-meter'); meter.dataset.max = String(total); meter.dataset.steps = String(total); meter.dataset.value = '0';
    meter.innerHTML = '<div class="s4-meter-head"><span class="s4-meter-label">Progress</span><span class="s4-meter-value"></span></div><div class="s4-meter-track"><i class="s4-meter-fill"></i></div>';
    intro.appendChild(meter); main.appendChild(intro);

    var notes = {};
    items.forEach(function (s, i) {
      var sec = el('section', 'dv-step'); sec.id = 'item-' + s.id; sec.setAttribute('aria-labelledby', 'dv-h-' + s.id);
      var h = el('h2', null, (i + 1) + '. ' + s.title); h.id = 'dv-h-' + s.id; sec.appendChild(h);
      if (s.status) { var st = el('span', 's4-status', s.status); sec.appendChild(st); }
      var ul = el('ul', 'ir-touch'); (s.touch || []).forEach(function (t) { ul.appendChild(el('li', null, t)); }); sec.appendChild(ul);
      if (s.href) { var a = el('a', 's4-button', s.label || 'Open'); a.dataset.variant = 'tonal'; a.href = withVersion(s.href); var row = el('div', 'dv-open'); row.appendChild(a); sec.appendChild(row); }
      var g = el('div', 'rv-group dv-answers'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', s.title);
      g.appendChild(S4Review.card({ pick: s.id + ':Works', title: 'Works', desc: 'It did what it should.' }));
      g.appendChild(S4Review.card({ pick: s.id + ':Looks Off', title: 'Looks Off', desc: 'Something looked or felt wrong.' }));
      sec.appendChild(g);
      var f = el('div', 's4-text-field dv-note');
      f.innerHTML = '<textarea id="dv-note-' + s.id + '" rows="2"></textarea><label for="dv-note-' + s.id + '">Notes</label><div class="s4-text-field-supporting">Optional. Send a screenshot with your answers too.</div>';
      sec.appendChild(f); notes[s.id] = f; main.appendChild(sec);
    });

    var capture = {};
    items.forEach(function (s) { ['Works', 'Looks Off'].forEach(function (v) { capture[s.id + ':' + v] = function () { return notes[s.id].querySelector('textarea').value.trim(); }; }); });
    var api = S4Review.page(id, { capture: capture, change: function (answers) {
      var done = 0, off = 0;
      items.forEach(function (s) {
        var a = answers[s.id], ta = notes[s.id].querySelector('textarea');
        if (a) { done++; if (a.v === 'Looks Off') off++; }
        if (a && document.activeElement !== ta) ta.value = a.extra || '';
      });
      meter.dataset.value = String(done);
      meter.querySelector('.s4-meter-value').innerHTML = '<strong>' + done + '</strong> of ' + total + ' checked' + (off ? ', ' + off + ' Looks Off' : '');
    } });
    items.forEach(function (s) { notes[s.id].querySelector('textarea').addEventListener('input', function (e) { api.extra(s.id, e.target.value.trim()); }); });
  }
})();
