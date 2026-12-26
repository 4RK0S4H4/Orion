/* Board behaviour (decision 0063). For every .s4-board:
   - counts: each .s4-lane-count shows how many cards its lane holds ("4", or "4 / 3" when the lane has data-limit),
     the lane gets data-over past its limit, and the count's name is said in words. It follows every change.
   - add in place: a [data-lane-add] button at a lane's foot opens a draft (a field, Add and Cancel) in its place; Add
     fires s4-lane-add { value, lane, list } on the lane and the app makes the card. The field is not focused (0049):
     the draft itself takes the focus (a named group, so the next Tab reaches the field and nothing drops to <body>),
     and the person taps or tabs into the field. Escape or Cancel closes the draft and gives the button back; after Add
     the button has the focus again for the next card.
   - keyboard: with focus on anything in a card, Alt+Up and Alt+Down move the card in its lane, Alt+Left and Alt+Right
     to the lane before or after (S4.reorder.move, so the app hears s4-reorder as for a drag). Dragging is
     components/direct (data-reorder, data-reorder-group). Each move is announced. */
(function () {
  var S4 = window.S4;
  function cards(list) { return [].filter.call(list.children, function (c) { return !c.hidden && !c.matches('[data-reorder-fixed], [data-lane-draft], .s4-reorder-gap'); }); }
  function count(W, lane) {
    var list = lane.querySelector('.s4-lane-items'), out = lane.querySelector('.s4-lane-count'); if (!list) return;
    var n = cards(list).length, limit = parseInt(lane.dataset.limit, 10), has = !isNaN(limit);
    lane.toggleAttribute('data-over', has && n > limit);
    if (!out) return;
    var o = { n: n, limit: limit }, text = W(has ? '{n} / {limit}' : '{n}', o);
    if (out.textContent !== text) S4.transition.roll(out, text);
    out.setAttribute('aria-label', W(!has ? ['{n} card', '{n} cards'] : n > limit ? ['{n} card, limit {limit}, over the limit', '{n} cards, limit {limit}, over the limit'] : ['{n} card, limit {limit}', '{n} cards, limit {limit}'], o));
  }
  S4.register('board', '.s4-board', function (board) {
    var lanes = function () { return [].slice.call(board.querySelectorAll('.s4-lane')); };
    var W = S4.util.words(board), counts = function () { lanes().forEach(count.bind(0, W)); };
    S4.util.words(board, counts);
    var queued = false;
    new MutationObserver(function () {
      if (queued) return; queued = true;
      Promise.resolve().then(function () { queued = false; counts(); });
    }).observe(board, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-limit', 'hidden'] });

    /* add in place */
    board.addEventListener('click', function (e) {
      var add = e.target.closest('[data-lane-add]'); if (!add || !board.contains(add)) return;
      var lane = add.closest('.s4-lane'), list = lane && lane.querySelector('.s4-lane-items'); if (!list) return;
      var title = lane.querySelector('.s4-lane-title'), what = (add.textContent || '').trim() || W('Add');
      var li = document.createElement('li'); li.setAttribute('data-lane-draft', ''); li.setAttribute('data-reorder-fixed', '');
      var id = 's4-lane-draft-' + Math.random().toString(36).slice(2, 8);
      li.innerHTML = '<form class="s4-lane-draft" tabindex="-1" role="group"><div class="s4-text-field"><input id="' + id + '" name="title" autocomplete="off" required></div>' +
        '<div class="s4-row"><button class="s4-button" data-variant="text" data-size="s" type="button" data-lane-cancel></button><button class="s4-button" data-variant="filled" data-size="s" type="submit"></button></div></form>';
      var input = li.querySelector('input');
      input.setAttribute('aria-label', title ? W('{action} to {lane}', { action: what, lane: title.textContent.trim() }) : what);
      W.to(li.querySelector('[data-lane-cancel]'), '', 'Cancel'); W.to(li.querySelector('[type="submit"]'), '', 'Add');
      input.placeholder = add.getAttribute('data-lane-add') || W('Title');
      var form = li.querySelector('form');
      form.setAttribute('aria-label', input.getAttribute('aria-label'));
      input.addEventListener('input', function () { input.parentElement.removeAttribute('data-error'); });
      list.appendChild(li); add.hidden = true;
      /* the button just went away: hold the focus on the draft (never on the field, decision 0049) */
      form.focus({ preventScroll: true }); li.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      var close = function () { li.remove(); add.hidden = false; add.focus(); };
      li.querySelector('[data-lane-cancel]').addEventListener('click', close);
      li.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); close(); } });
      li.querySelector('form').addEventListener('submit', function (ev) {
        ev.preventDefault();
        var v = input.value.trim();
        if (!v) { input.parentElement.setAttribute('data-error', W('Enter a title, or press Escape to cancel.')); return; }   /* an empty draft says so, never nothing (decision 0076) */
        li.remove(); add.hidden = false; add.focus({ preventScroll: true });
        S4.util.emit(lane, 's4-lane-add', { value: v, lane: lane, list: list });
        S4.util.say(title ? W('{lane}: added {name}', { lane: title.textContent.trim(), name: v }) : W('added {name}', { name: v }));
      });
    });

    /* keyboard: Alt and the arrow keys move the card that holds the focus */
    board.addEventListener('keydown', function (e) {
      if (!e.altKey || e.ctrlKey || e.metaKey || !/^Arrow(Up|Down|Left|Right)$/.test(e.key) || !S4.reorder) return;
      var list = e.target.closest('.s4-lane-items'); if (!list || !board.contains(list)) return;
      var item = e.target; while (item && item.parentElement !== list) item = item.parentElement;
      if (!item || item.matches('[data-reorder-fixed], [data-lane-draft]')) return;
      if (e.target.matches('input, textarea, select, [contenteditable]')) return;
      var lists = lanes().map(function (l) { return l.querySelector('.s4-lane-items'); }).filter(Boolean);
      var rtl = S4.util.rtl(board), li = lists.indexOf(list), i = cards(list).indexOf(item), to = null, toList = list;
      var back = rtl ? 'ArrowRight' : 'ArrowLeft', fwd = rtl ? 'ArrowLeft' : 'ArrowRight';
      if (e.key === 'ArrowUp' && i > 0) to = i - 1;
      else if (e.key === 'ArrowDown' && i < cards(list).length - 1) to = i + 1;
      else if (e.key === back && li > 0) { toList = lists[li - 1]; to = Math.min(i, cards(toList).length); }
      else if (e.key === fwd && li < lists.length - 1) { toList = lists[li + 1]; to = Math.min(i, cards(toList).length); }
      e.preventDefault();
      if (to == null) return;
      var focus = e.target, at = S4.reorder.move(item, to, toList);
      if (document.activeElement !== focus) focus.focus({ preventScroll: true });
      focus.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      var name = toList.getAttribute('aria-label') || '', head = item.querySelector('[data-reorder-label], .s4-card-title') || item;
      S4.util.say(W(toList !== list && name ? '{name}, {lane}, position {i} of {total}' : '{name}, position {i} of {total}', { name: head.textContent.replace(/\s+/g, ' ').trim().slice(0, 60), lane: name, i: at + 1, total: cards(toList).length }));
    });
  });
})();
