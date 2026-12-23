/* Larkspur Books: the brand and the page behaviours. Loaded with defer after Orion's runtime; forms are mocked (nothing is sent). */
addEventListener('DOMContentLoaded', function () {
  /* the shop's brand: an oxblood accent on pure grays, a book serif for headings set editorially, soft corners
     (the "editorial" pairing in dials.md: three dials beyond the accent). The same dials sit on <html> for the first paint. */
  S4.theme.restore('larkspur-theme', { mode: 'system', seed: '#7a2e2a', corners: 'soft', display: 'serif', headings: 'editorial' });

  /* ---------- newsletter sign-up (every page's band): novalidate, Orion's field error, a snackbar when done ---------- */
  document.querySelectorAll('form.bk-signup').forEach(function (form) {
    var input = form.querySelector('input[type="email"]'), field = input.closest('.s4-text-field');
    var msg = 'Enter an email address, like name@example.com.';
    function check() { var ok = input.value.trim() !== '' && input.checkValidity(); if (ok) field.removeAttribute('data-error'); else field.setAttribute('data-error', msg); return ok; }
    input.addEventListener('blur', function () { if (input.value.trim() !== '') check(); });
    input.addEventListener('input', function () { if (field.hasAttribute('data-error') && input.checkValidity()) field.removeAttribute('data-error'); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!check()) return;
      form.reset();
      S4.snackbar('You’re on the list. The next letter comes on the first Friday of the month.');
    });
  });

  /* ---------- books: search, genre and sort, all in place ---------- */
  var shelf = document.getElementById('shelf');
  if (shelf) {
    var q = document.getElementById('q'), sort = document.getElementById('sort'), genres = document.getElementById('genres');
    var states = document.getElementById('shelf-states'), count = document.getElementById('shelf-count');
    var items = Array.prototype.slice.call(shelf.children);
    var compare = {
      picks: function (a, b) { return a.dataset.rank - b.dataset.rank; },
      title: function (a, b) { return a.dataset.title.localeCompare(b.dataset.title); },
      author: function (a, b) { return a.dataset.surname.localeCompare(b.dataset.surname); },
      newest: function (a, b) { return b.dataset.year - a.dataset.year; },
      price: function (a, b) { return a.dataset.price - b.dataset.price; }
    };
    function apply() {
      var words = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      var chip = genres.querySelector('.s4-chip[aria-pressed="true"]'), genre = chip ? chip.value : null, shown = 0;
      items.sort(compare[sort.value] || compare.picks).forEach(function (li) {
        var hay = (li.dataset.title + ' ' + li.dataset.author + ' ' + li.dataset.genre).toLowerCase();
        var on = (!genre || li.dataset.genre === genre) && words.every(function (w) { return hay.indexOf(w) >= 0; });
        li.hidden = !on; if (on) shown++;
        shelf.appendChild(li);
      });
      count.textContent = shown === 1 ? '1 book' : shown + ' books';
      S4.states.set(states, shown ? 'ready' : 'empty');
    }
    q.addEventListener('input', apply);
    q.addEventListener('search', apply);
    sort.addEventListener('change', apply);
    genres.addEventListener('s4-change', apply);
    document.getElementById('shelf-clear').addEventListener('click', function () {
      q.value = '';
      genres.querySelectorAll('.s4-chip[aria-pressed="true"]').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
      apply();
    });
    /* a genre in the address (books.html?genre=fiction) presses its chip, so links from other pages land filtered */
    var want = new URLSearchParams(location.search).get('genre');
    var wantChip = want && genres.querySelector('.s4-chip[value="' + want.replace(/[^a-z-]/g, '') + '"]');
    if (wantChip) wantChip.setAttribute('aria-pressed', 'true');
    apply();
  }

  /* ---------- a mocked form that answers in place: the reserve form and the RSVP form ---------- */
  function mock(formId, doneId, say) {
    var form = document.getElementById(formId), done = document.getElementById(doneId);
    if (!form) return;
    form.addEventListener('s4-submit', function (e) {
      e.preventDefault();
      var v = (e.detail && e.detail.values) || S4.form.values(form);
      done.querySelector('[data-fill]').textContent = say(v, form);
      form.hidden = true; done.hidden = false;
      S4.snackbar(say(v, form, true));
    });
    var again = done.querySelector('[data-again]');
    if (again) again.addEventListener('click', function () { form.reset(); done.hidden = true; form.hidden = false; });
  }
  mock('reserve-form', 'reserve-done', function (v, form, short) {
    var day = form.querySelector('#r-day'), when = day.options[day.selectedIndex].getAttribute('data-say');
    return short ? 'Reserved for pickup ' + when : 'We’ll hold it at the front desk from ' + when + ' and email ' + form.querySelector('#r-email').value + ' when it’s on the hold shelf. Pay when you collect it.';
  });
  mock('rsvp-form', 'rsvp-done', function (v, form, short) {
    var ev = form.querySelector('#v-event'), name = ev.options[ev.selectedIndex].text;
    var guests = form.querySelector('#v-guests').value;
    return short ? 'Seats saved for ' + name : 'We’ve saved ' + (guests === '1' ? 'a seat' : guests + ' seats') + ' for ' + name + '. A reminder goes to ' + form.querySelector('#v-email').value + ' the day before.';
  });

  /* an event in the address (events.html?event=quill#rsvp, from the home page) is picked in the RSVP form */
  var pick = document.getElementById('v-event'), wantEvent = new URLSearchParams(location.search).get('event');
  if (pick && wantEvent && pick.querySelector('option[value="' + wantEvent.replace(/[^a-z-]/g, '') + '"]')) pick.value = wantEvent;

  /* RSVP buttons on the event cards pick the event in the form below */
  document.querySelectorAll('[data-rsvp]').forEach(function (a) {
    a.addEventListener('click', function () {
      var sel = document.getElementById('v-event'); if (!sel) return;
      sel.value = a.getAttribute('data-rsvp');   /* the select's picker follows (text-field.js) */
      var form = document.getElementById('rsvp-form'), done = document.getElementById('rsvp-done');
      if (form.hidden) { form.reset(); sel.value = a.getAttribute('data-rsvp'); done.hidden = true; form.hidden = false; }
    });
  });
});
