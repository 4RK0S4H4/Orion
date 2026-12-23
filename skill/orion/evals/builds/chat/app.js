/* Huddle: team chat on Orion. Everything here is mocked: the data lives in localStorage and a teammate answers after a
   short wait. Orion wires the components (split, listbox, menus, panels, pages, states, snackbars); this file fills them. */
(function () {
  'use strict';

  var KEY = 'huddle-data', VERSION = 3;
  var app = document.querySelector('.s4-app');
  var $ = function (id) { return document.getElementById(id); };
  function esc(t) { var d = document.createElement('div'); d.textContent = t == null ? '' : String(t); return d.innerHTML; }
  function uid() { return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  /* ---------------- people and presence ---------------- */
  var PEOPLE = {
    me: { name: 'Sam Rivera', first: 'Sam', short: 'SR', status: 'online', role: 'Product Designer' },
    maya: { name: 'Maya Chen', first: 'Maya', short: 'MC', status: 'online', role: 'Engineering Lead' },
    jonas: { name: 'Jonas Weber', first: 'Jonas', short: 'JW', status: 'away', role: 'Backend Engineer' },
    priya: { name: 'Priya Nair', first: 'Priya', short: 'PN', status: 'busy', role: 'Product Manager' },
    leo: { name: 'Leo Martins', first: 'Leo', short: 'LM', status: 'online', role: 'Support' },
    ana: { name: 'Ana Ribeiro', first: 'Ana', short: 'AR', status: 'offline', role: 'Marketing' }
  };
  var STATUS_WORD = { online: 'Online', away: 'Away', busy: 'Busy', offline: 'Offline' };
  function avatar(pid, size) {
    var p = PEOPLE[pid] || { name: 'Someone', short: '?', status: 'offline' };
    var st = p.status !== 'offline' ? ' data-status="' + p.status + '"' : '';
    return '<span class="s4-avatar" role="img" data-person="' + pid + '" data-size="' + (size || 'm') + '"' + st + ' aria-label="' + esc(p.name + ', ' + STATUS_WORD[p.status].toLowerCase()) + '">' + esc(p.short) + '</span>';
  }

  /* ---------------- the conversations (a real app loads these) ---------------- */
  var MIN = 60000, now = Date.now();
  function ago(m) { return now - m * MIN; }
  function seed() {
    return [
      { id: 'general', kind: 'channel', name: 'general', topic: 'Company news and the weekly plan', members: ['me', 'maya', 'jonas', 'priya', 'leo', 'ana'], unread: 0, notify: { level: 'mentions', muted: false, sound: true, phone: true },
        messages: [
          { id: 'g1', from: 'priya', t: ago(60 * 26), text: 'Morning all. The plan for this week is pinned in #launch: beta invites go out Thursday.', reactions: { '👍': ['maya', 'leo'], '🎉': ['ana'] }, replies: [] },
          { id: 'g2', from: 'maya', t: ago(60 * 26 - 3), text: 'Thanks Priya. Engineering is on track; the last migration runs tonight.', reactions: {}, replies: [] },
          { id: 'g3', from: 'leo', t: ago(95), text: 'Support macros for the beta are drafted. Could someone from design give them a read?', reactions: {}, replies: [
            { id: 'g3r1', from: 'me', t: ago(80), text: 'On it after lunch.', reactions: {} },
            { id: 'g3r2', from: 'leo', t: ago(78), text: 'Thank you!', reactions: { '❤️': ['me'] } }
          ] },
          { id: 'g4', from: 'ana', t: ago(40), text: 'Launch post draft is in the shared folder.', files: [{ name: 'launch-post-draft.docx', size: 48200, kind: 'document' }], reactions: { '👀': ['priya'] }, replies: [] }
        ] },
      { id: 'design', kind: 'channel', name: 'design', topic: 'Reviews, critiques and the component backlog', members: ['me', 'maya', 'priya', 'ana'], unread: 3, notify: { level: 'all', muted: false, sound: true, phone: true },
        messages: [
          { id: 'd1', from: 'me', t: ago(60 * 3), text: 'New onboarding screens are up for review.', files: [{ name: 'onboarding-v4.fig', size: 2380000, kind: 'image' }], reactions: { '🔥': ['maya', 'priya'] }, replies: [
            { id: 'd1r1', from: 'priya', t: ago(60 * 3 - 10), text: 'Step two reads much better now.', reactions: {} }
          ] },
          { id: 'd2', from: 'maya', t: ago(22), text: 'Love the new empty states.', reactions: {}, replies: [] },
          { id: 'd3', from: 'maya', t: ago(21), text: 'One question: does the invite sheet need a second action, or is Cancel enough?', reactions: {}, replies: [] },
          { id: 'd4', from: 'priya', t: ago(8), text: 'Cancel is enough for me. Fewer buttons, fewer questions.', reactions: { '👍': ['maya'] }, replies: [] }
        ] },
      { id: 'launch', kind: 'channel', name: 'launch', topic: 'Everything for the beta on Thursday', members: ['me', 'maya', 'jonas', 'priya', 'leo', 'ana'], unread: 1, notify: { level: 'all', muted: false, sound: false, phone: true },
        messages: [
          { id: 'l1', from: 'jonas', t: ago(60 * 5), text: 'Staging is frozen. Anything that needs to ship Thursday has to be merged by Wednesday noon.', reactions: { '✅': ['maya', 'me'] }, replies: [] },
          { id: 'l2', from: 'priya', t: ago(14), text: 'Invite list is final: 420 people from the waitlist.', reactions: {}, replies: [] }
        ] },
      { id: 'random', kind: 'channel', name: 'random', topic: 'Lunch, links and dogs', members: ['me', 'maya', 'jonas', 'priya', 'leo', 'ana'], unread: 0, notify: { level: 'none', muted: true, sound: false, phone: false },
        messages: [
          { id: 'r1', from: 'leo', t: ago(60 * 30), text: 'Tacos on Friday?', reactions: { '🌮': ['maya', 'jonas', 'ana'] }, replies: [] }
        ] },
      { id: 'dm-maya', kind: 'dm', with: 'maya', members: ['me', 'maya'], unread: 0, notify: { level: 'all', muted: false, sound: true, phone: true },
        messages: [
          { id: 'mm1', from: 'maya', t: ago(60 * 2), text: 'Do you have ten minutes before standup tomorrow?', reactions: {}, replies: [] },
          { id: 'mm2', from: 'me', t: ago(60 * 2 - 4), text: 'Sure, 9:45 works.', reactions: { '👍': ['maya'] }, replies: [] }
        ] },
      { id: 'dm-jonas', kind: 'dm', with: 'jonas', members: ['me', 'jonas'], unread: 2, notify: { level: 'all', muted: false, sound: true, phone: true },
        messages: [
          { id: 'jj1', from: 'jonas', t: ago(35), text: 'The export endpoint is live on staging.', reactions: {}, replies: [] },
          { id: 'jj2', from: 'jonas', t: ago(34), text: 'Here are the sample files if you want to try the import screen with real data.', files: [{ name: 'sample-export.csv', size: 18400, kind: 'document' }, { name: 'sample-export-large.csv', size: 1240000, kind: 'document' }], reactions: {}, replies: [] }
        ] },
      { id: 'dm-priya', kind: 'dm', with: 'priya', members: ['me', 'priya'], unread: 0, notify: { level: 'all', muted: false, sound: true, phone: true }, messages: [] }
    ];
  }
  var convos;
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (d && d.v === VERSION && Array.isArray(d.convos)) return d.convos;
    } catch (e) { /* storage can be blocked: start fresh */ }
    return seed();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify({ v: VERSION, convos: convos })); } catch (e) { /* blocked: keep going in memory */ } }
  convos = load();
  function byId(id) { return convos.filter(function (c) { return c.id === id; })[0]; }
  function title(c) { return c.kind === 'channel' ? '#' + c.name : PEOPLE[c.with].name; }
  function findMsg(c, mid) {
    for (var i = 0; i < c.messages.length; i++) {
      var m = c.messages[i];
      if (m.id === mid) return { msg: m, list: c.messages, index: i, parent: null };
      for (var j = 0; j < (m.replies || []).length; j++) if (m.replies[j].id === mid) return { msg: m.replies[j], list: m.replies, index: j, parent: m };
    }
    return null;
  }

  /* ---------------- times and sizes ---------------- */
  function clock(t) { return new Date(t).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' }); }
  function dayName(t) {
    var d = new Date(t), today = new Date(); today.setHours(0, 0, 0, 0);
    var diff = Math.round((today - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
    if (diff <= 0) return 'Today';
    if (diff === 1) return 'Yesterday';
    return d.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' });
  }
  function when(t) { return dayName(t) === 'Today' ? clock(t) : dayName(t) === 'Yesterday' ? 'Yesterday' : new Date(t).toLocaleDateString('en', { day: 'numeric', month: 'short' }); }
  function size(b) { return b >= 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB'; }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  /* ---------------- the conversation list ---------------- */
  var list = $('hd-convos'), split = $('hd-split'), convoPane = $('hd-convo'), current = null;
  function lastLine(c) {
    var m = c.messages[c.messages.length - 1];
    if (!m) return 'No messages yet';
    var who = m.from === 'me' ? 'You' : PEOPLE[m.from].first;
    var body = m.text || (m.files && m.files.length ? plural(m.files.length, 'file', 'files') : '');
    return c.kind === 'dm' && m.from !== 'me' ? body : who + ': ' + body;
  }
  function row(c) {
    var lead = c.kind === 'channel'
      ? '<span class="s4-avatar" data-tone="neutral" aria-hidden="true"><span class="s4-icon" data-icon="chat"></span></span>'
      : avatar(c.with, 'm');
    var m = c.messages[c.messages.length - 1];
    var trail = '<span class="s4-label-small s4-num">' + (m ? esc(when(m.t)) : '') + '</span>';
    if (c.unread) trail += c.notify.muted ? '<span class="s4-badge" aria-hidden="true"></span>' : '<span class="s4-badge" aria-hidden="true">' + (c.unread > 99 ? '99+' : c.unread) + '</span>';
    else if (c.notify.muted) trail += '<span class="s4-status">Muted</span>';
    var unreadWords = c.unread ? '<span class="s4-visually-hidden">, ' + plural(c.unread, 'unread message', 'unread messages') + '</span>' : '';
    return '<li role="none"><div class="s4-list-item" role="option" aria-selected="' + (c.id === current) + '" data-value="' + esc(c.id) + '" data-split-open>' +
      '<span class="s4-list-leading">' + lead + '</span>' +
      '<span class="s4-list-content"><span class="s4-list-headline">' + esc(title(c)) + unreadWords + '</span><span class="s4-list-supporting">' + esc(lastLine(c)) + '</span></span>' +
      '<span class="s4-list-trailing">' + trail + '</span></div></li>';
  }
  function renderList() {
    var focused = document.activeElement && list.contains(document.activeElement) ? document.activeElement.dataset.value : null;
    var ch = convos.filter(function (c) { return c.kind === 'channel'; }), dm = convos.filter(function (c) { return c.kind === 'dm'; });
    list.innerHTML = '<li class="s4-list-subheader" role="presentation">Channels</li>' + ch.map(row).join('') +
      '<li class="s4-list-subheader" role="presentation">Direct Messages</li>' + dm.map(row).join('');
    if (focused) { var f = list.querySelector('[data-value="' + focused + '"]'); if (f) f.focus(); }
    var search = list.closest('.s4-split-pane').querySelector('.s4-search-input');
    if (search && search.value) search.dispatchEvent(new Event('input', { bubbles: true }));   /* patterns.md: re-run the filter after a re-render */
    renderTotal();
  }
  var lastTotal = -1;
  function renderTotal() {
    var n = convos.reduce(function (s, c) { return s + (c.notify.muted ? 0 : c.unread); }, 0);
    document.querySelectorAll('.hd-total').forEach(function (b) {
      b.hidden = !n;
      if (n && lastTotal > 0 && n !== lastTotal && S4.transition.roll) S4.transition.roll(b, n); else b.textContent = n > 99 ? '99+' : n;
    });
    document.querySelectorAll('.s4-nav-item[data-view="chats"]').forEach(function (a) { if (n) a.setAttribute('aria-label', 'Chats, ' + plural(n, 'unread message', 'unread messages')); else a.removeAttribute('aria-label'); });
    lastTotal = n;
  }

  /* ---------------- one conversation ---------------- */
  var threadEl = $('hd-thread'), threadStates = $('hd-thread-states');
  function bubbles(c, msgs, opts) {
    opts = opts || {};
    var out = '', prev = null, lastDay = null, all = '';
    msgs.forEach(function (m, k) {
      if (k === opts.from) { all = out; }   /* drawing only from message k on: what came before still sets the group and day */
      var day = dayName(m.t);
      if (!opts.noDays && day !== lastDay) { out += '<li class="s4-thread-day">' + esc(day) + '</li>'; prev = null; lastDay = day; }
      var mine = m.from === 'me', fresh = !prev || prev.from !== m.from || m.t - prev.t > 5 * MIN;
      if (fresh && !mine) {
        out += '<li class="hd-sender">' + avatar(m.from, 's') + '<span class="hd-sender-who"><span class="s4-label-large s4-emphasized">' + esc(PEOPLE[m.from].name) + '</span><span class="s4-label-small s4-on-surface-variant">' + esc(PEOPLE[m.from].role) + '</span></span></li>';
      }
      var indent = mine ? '' : ' hd-indent';
      var files = (m.files || []).length ? '<div class="hd-files">' + m.files.map(function (f) {
        return '<div class="hd-file"><span class="hd-file-icon"><span class="s4-icon" data-icon="' + (f.kind === 'image' ? 'image' : 'document') + '"></span></span><span><span class="hd-file-name s4-label-large s4-emphasized">' + esc(f.name) + '</span><span class="hd-file-size s4-label-small">' + esc(size(f.size)) + '</span></span></div>';
      }).join('') + '</div>' : '';
      var meta = clock(m.t) + (m.edited ? ' · Edited' : '');   /* the sender line above the group names who wrote it */
      out += '<li class="s4-message' + indent + '"' + (mine ? ' data-from="me"' : '') + ' id="msg-' + esc(m.id) + '" data-id="' + esc(m.id) + '" tabindex="-1">' +
        files + (m.text ? '<p class="hd-text">' + esc(m.text) + '</p>' : '') + '<span class="s4-message-meta">' + esc(meta) + '</span></li>';
      out += under(c, m, opts, indent);
      prev = m;
    });
    return opts.from != null ? out.slice(all.length) : out;
  }
  var EMOJI = [['👍', 'Thumbs Up'], ['❤️', 'Heart'], ['😂', 'Laughing'], ['🎉', 'Party'], ['🔥', 'Fire'], ['👀', 'Eyes'], ['✅', 'Done'], ['🙏', 'Thank You'],
    ['😊', 'Smile'], ['😮', 'Surprised'], ['😢', 'Sad'], ['🤔', 'Thinking'], ['💯', 'Hundred'], ['🚀', 'Rocket'], ['👏', 'Clap'], ['🌮', 'Taco']];
  var EMOJI_NAME = {}; EMOJI.forEach(function (e) { EMOJI_NAME[e[0]] = e[1]; });
  function under(c, m, opts, indent) {
    var chips = Object.keys(m.reactions || {}).filter(function (e) { return m.reactions[e].length; }).map(function (e) {
      var who = m.reactions[e], mineToo = who.indexOf('me') >= 0;
      var names = who.map(function (p) { return p === 'me' ? 'you' : PEOPLE[p].first; }).join(', ');
      return '<button class="s4-chip" data-type="filter" type="button" aria-pressed="' + mineToo + '" data-react="' + esc(e) + '" aria-label="' + esc((EMOJI_NAME[e] || e) + ', ' + who.length + ', from ' + names) + '" data-tooltip="' + esc(names.charAt(0).toUpperCase() + names.slice(1)) + '"><span class="hd-glyph" aria-hidden="true">' + e + '</span><span class="s4-num" aria-hidden="true">' + who.length + '</span></button>';
    }).join('');
    var replies = !opts.inThread && (m.replies || []).length
      ? '<button class="s4-button" data-variant="text" data-color="neutral" data-size="s" type="button" data-thread="' + esc(m.id) + '"><span class="s4-icon" data-icon="comment"></span>' + plural(m.replies.length, 'Reply', 'Replies') + '</button>' : '';
    return '<li class="hd-under' + indent + '"' + (m.from === 'me' ? ' data-from="me"' : '') + ' data-for="' + esc(m.id) + '">' +
      chips +
      '<button class="s4-icon-button" data-size="xs" type="button" data-add-react="' + esc(m.id) + '" aria-label="Add Reaction" data-tooltip="Add Reaction"><span class="s4-icon" data-icon="emoji"></span></button>' +
      replies +
      '<button class="s4-icon-button" data-size="xs" type="button" data-actions="' + esc(m.id) + '" aria-label="Message Actions" data-tooltip="Message Actions"><span class="s4-icon" data-icon="more"></span></button></li>';
  }
  function headFor(c) {
    $('hd-head-mark').innerHTML = c.kind === 'channel' ? '<span class="s4-avatar" data-tone="neutral" aria-hidden="true"><span class="s4-icon" data-icon="chat"></span></span>' : avatar(c.with, 'm');
    $('hd-head-title').textContent = title(c);
    $('hd-head-sub').textContent = c.kind === 'channel' ? c.topic + ' · ' + plural(c.members.length, 'member', 'members') : PEOPLE[c.with].role + ' · ' + STATUS_WORD[PEOPLE[c.with].status];
    $('hd-msg').setAttribute('aria-label', 'Message ' + title(c));
    $('hd-msg').placeholder = 'Message ' + title(c);
    $('hd-members-btn').hidden = c.kind !== 'channel';
  }
  function renderThread() {
    var c = byId(current); if (!c) return;
    threadEl.innerHTML = bubbles(c, c.messages);
    S4.states.set(threadStates, c.messages.length ? 'ready' : 'empty');
  }
  /* a new message is added at the end, never by drawing the thread again (focus, scroll and screen readers keep their place) */
  function appendMessage(c, m) {
    var k = c.messages.indexOf(m);
    if (k < 0 || threadStates.dataset.state !== 'ready') { renderThread(); return; }
    threadEl.insertAdjacentHTML('beforeend', bubbles(c, c.messages, { from: k }));
    if (m.from !== 'me') S4.util.say(PEOPLE[m.from].name + ': ' + (m.text || plural((m.files || []).length, 'file', 'files')));
  }
  function paneScrolls() { var s = getComputedStyle(convoPane); return /(auto|scroll)/.test(s.overflowY) && convoPane.scrollHeight > convoPane.clientHeight; }
  function toEnd() {
    if (paneScrolls()) convoPane.scrollTop = convoPane.scrollHeight;
    else window.scrollTo({ top: document.body.scrollHeight });
  }
  function viewing(id) {
    var view = document.querySelector('.s4-view[data-view="chats"]');
    return id === current && !view.hidden && convoPane.offsetParent !== null && !S4.pages.current(app) && document.visibilityState !== 'hidden';
  }
  function openConvo(id, opts) {
    var c = byId(id); if (!c) return;
    opts = opts || {};
    if (current !== id) { closeThread(); stopTyping(); }
    current = id;
    c.unread = 0; save();
    headFor(c);
    renderList();
    /* a real app fetches here and calls S4.states.load(threadStates, fetch…): the skeleton shows only past ~300ms, so the
       mock, which answers at once, goes straight to the messages */
    renderThread();
    split.dataset.detailTitle = title(c);
    requestAnimationFrame(function () { if (opts.msg) reveal(opts.msg); else toEnd(); });
  }
  list.addEventListener('s4-change', function () {
    var r = list.querySelector('[aria-selected="true"]'); if (!r) return;
    openConvo(r.dataset.value);
    S4.split.open(split, true);   /* keyboard Enter on a phone opens the conversation as a click does */
    /* the split reads data-detail-title when it opens, which a click may do before this listbox event: name it again */
    if (split.hasAttribute('data-open') && app.clientWidth < 840) document.querySelector('.s4-app-bar-title').textContent = title(byId(current));
  });

  /* show one message: scroll to it, focus it and say why (a word that answers an act, components.md Tooltips) */
  function reveal(mid) {
    var li = document.getElementById('msg-' + mid); if (!li) return;
    li.scrollIntoView({ block: 'center' });
    li.focus({ preventScroll: true });
    S4.tooltip.show(li, 'From your link', { icon: 'link' });
    S4.util.say('Showing the linked message');
  }

  /* ---------------- sending ---------------- */
  var box = $('hd-msg'), composer = $('hd-composer'), pending = [];
  function send(text) {
    var c = byId(current); if (!c) return;
    text = (text || '').trim();
    if (!text && !pending.length) return;
    var m = { id: uid(), from: 'me', t: Date.now(), text: text, files: pending.slice(), reactions: {}, replies: [] };
    c.messages.push(m); pending = []; renderPending(); save();
    if (c.messages.length === 1) renderThread(); else appendMessage(c, m);
    renderList();
    var li = document.getElementById('msg-' + m.id); if (li) S4.transition.emerge(li, { from: 'bottom' });
    toEnd();
    teammateAnswers(c, m);
  }
  composer.addEventListener('submit', function (e) { e.preventDefault(); send(box.value); box.value = ''; box.dispatchEvent(new Event('input')); });
  box.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); composer.requestSubmit(); } });

  /* attachments: chosen with the system picker, shown as input chips until sent */
  var fileInput = $('hd-file'), attachList = $('hd-attach-list');
  $('hd-attach-btn').addEventListener('click', function () { fileInput.click(); });
  fileInput.addEventListener('change', function () {
    [].forEach.call(fileInput.files, function (f) {
      if (pending.length >= 10) return;
      pending.push({ name: f.name, size: f.size, kind: /^image\//.test(f.type) ? 'image' : 'document' });
    });
    fileInput.value = '';
    renderPending();
    S4.util.say(plural(pending.length, 'file', 'files') + ' ready to send');
  });
  function renderPending() {
    attachList.hidden = !pending.length;
    attachList.innerHTML = pending.map(function (f, i) {
      return '<span class="s4-chip" data-type="input" data-i="' + i + '"><span class="s4-icon" data-icon="' + (f.kind === 'image' ? 'image' : 'document') + '"></span>' + esc(f.name) + '<button class="s4-chip-remove" type="button" aria-label="' + esc('Remove ' + f.name) + '"></button></span>';
    }).join('');
  }
  attachList.addEventListener('s4-remove', function (e) {
    var chip = e.detail && e.detail.chip, i = chip ? +chip.dataset.i : -1;
    if (i >= 0) pending.splice(i, 1);
    setTimeout(renderPending, 400);   /* after the chip's own collapse */
  });

  /* ---------------- the teammate (mocked) ---------------- */
  var ANSWERS = [
    [/\?\s*$/, ['Good question. Let me check and come back to you.', 'I think so, yes. I’ll confirm after standup.']],
    [/thank/i, ['Any time.', 'Happy to help.']],
    [/review|look|read/i, ['I’ll take a look this afternoon.', 'Looking now.']],
    [/lunch|taco|coffee/i, ['Count me in.']],
    [/./, ['Sounds good.', 'Got it, thanks.', 'Makes sense to me.', 'Nice, that works.']]
  ];
  function answerFor(text) {
    for (var i = 0; i < ANSWERS.length; i++) if (ANSWERS[i][0].test(text || 'file')) { var a = ANSWERS[i][1]; return a[Math.floor(Math.random() * a.length)]; }
    return 'Sounds good.';
  }
  var typingTimer = null, replyTimer = null;
  function showTyping(c, who) {
    if (c.id !== current) return;
    $('hd-typing-who').textContent = PEOPLE[who].first + ' is typing';
    $('hd-typing').hidden = false;
  }
  function stopTyping() { $('hd-typing').hidden = true; }
  function teammateAnswers(c, m, parent) {
    var others = c.members.filter(function (p) { return p !== 'me' && PEOPLE[p].status !== 'offline'; });
    if (!others.length) return;
    var who = c.kind === 'dm' ? c.with : (parent ? (parent.from !== 'me' ? parent.from : others[0]) : others[Math.floor(Math.random() * others.length)]);
    clearTimeout(typingTimer); clearTimeout(replyTimer);
    typingTimer = setTimeout(function () { if (!parent) showTyping(c, who); }, 700);
    replyTimer = setTimeout(function () {
      stopTyping();
      var r = { id: uid(), from: who, t: Date.now(), text: answerFor(m.text), reactions: {}, replies: [] };
      if (parent) { delete r.replies; parent.replies.push(r); } else c.messages.push(r);
      if (!viewing(c.id)) {
        c.unread++;
        S4.snackbar({ text: PEOPLE[who].first + ' replied in ' + title(c), action: 'Open', onAction: function () { goTo(c.id, r.id); } });
      }
      save(); renderList();
      if (c.id === current) {
        var atEnd = paneScrolls() ? convoPane.scrollHeight - convoPane.scrollTop - convoPane.clientHeight < 120 : innerHeight + scrollY >= document.body.scrollHeight - 120;
        if (parent) renderThread(); else appendMessage(c, r);
        var li = document.getElementById('msg-' + r.id); if (li && !parent) S4.transition.emerge(li, { from: 'bottom' });
        if (atEnd && !parent) toEnd();
      }
      if (parent && openThreadFor && openThreadFor.mid === parent.id) { renderThreadPanel(); S4.util.say(PEOPLE[who].name + ' replied in the thread: ' + r.text); }
    }, 1600 + Math.random() * 900);
  }

  /* someone writes in another conversation now and then, so unread counts move */
  setTimeout(function () {
    var c = byId('launch'); if (!c) return;
    var r = { id: uid(), from: 'maya', t: Date.now(), text: 'Migration finished. Staging has the new schema.', reactions: {}, replies: [] };
    c.messages.push(r);
    if (!viewing(c.id)) c.unread++;
    save(); renderList(); if (c.id === current) { appendMessage(c, r); toEnd(); }
  }, 25000);
  /* presence changes: Jonas comes back */
  function presence(pid, status) {
    PEOPLE[pid].status = status;
    /* every avatar of theirs changes in place, so nothing on screen is drawn again (focus and scroll stay) */
    document.querySelectorAll('.s4-avatar[data-person="' + pid + '"]').forEach(function (a) {
      if (status === 'offline') a.removeAttribute('data-status'); else a.setAttribute('data-status', status);
      a.setAttribute('aria-label', PEOPLE[pid].name + ', ' + STATUS_WORD[status].toLowerCase());
    });
    if (current && byId(current).with === pid) headFor(byId(current));
  }
  setTimeout(function () { presence('jonas', 'online'); }, 40000);

  /* ---------------- reactions ---------------- */
  function toggleReaction(c, mid, emoji) {
    var f = findMsg(c, mid); if (!f) return;
    var r = f.msg.reactions = f.msg.reactions || {};
    var who = r[emoji] = r[emoji] || [], i = who.indexOf('me');
    if (i >= 0) who.splice(i, 1); else who.push('me');
    if (!who.length) delete r[emoji];
    save();
  }
  function onThreadClick(e, inThread) {
    var c = byId(inThread ? openThreadFor.cid : current); if (!c) return;
    var chip = e.target.closest('[data-react]');
    if (chip) {
      var mid = chip.closest('[data-for]').dataset.for;
      toggleReaction(c, mid, chip.dataset.react);
      rerender(inThread);
      var again = document.querySelector((inThread ? '.hd-thread-slot ' : '#hd-thread ') + '[data-for="' + mid + '"] [data-react="' + chip.dataset.react + '"]') || document.querySelector('[data-add-react="' + mid + '"]');
      if (again) again.focus();
      return;
    }
    var add = e.target.closest('[data-add-react]');
    if (add) { picker(add, function (emoji) { toggleReaction(c, add.dataset.addReact, emoji); rerender(inThread); }); return; }
    var th = e.target.closest('[data-thread]');
    if (th) { openThread(c.id, th.dataset.thread, th); return; }
    var act = e.target.closest('[data-actions]');
    if (act) openActions(act, c.id, act.dataset.actions, inThread);
  }
  threadEl.addEventListener('click', function (e) { onThreadClick(e, false); });
  function rerender(inThread) { if (inThread) { renderThreadPanel(); renderThread(); } else { renderThread(); if (openThreadFor) renderThreadPanel(); } }

  /* ---------------- the emoji picker (app glass, Emerge from its button) ---------------- */
  var pop = $('hd-emoji'), grid = $('hd-emoji-grid'), onPick = null, popFrom = null, popKey = null;
  /* the button it came from, or the same button drawn again after a re-render */
  function backTo() {
    if (popFrom && document.contains(popFrom)) return popFrom;
    return popKey ? document.querySelector('[' + popKey[0] + '="' + popKey[1] + '"]') : null;
  }
  grid.innerHTML = EMOJI.map(function (e) { return '<button class="s4-icon-button" type="button" data-emoji="' + e[0] + '" aria-label="' + esc(e[1]) + '"><span class="hd-glyph" aria-hidden="true">' + e[0] + '</span></button>'; }).join('');
  function picker(anchor, fn) {
    onPick = fn; popFrom = anchor;
    var k = ['data-add-react', 'data-actions'].filter(function (a) { return anchor.hasAttribute(a); })[0];
    popKey = k ? [k, anchor.getAttribute(k)] : null;
    pop.showPopover();
    S4.position(pop, anchor, { align: 'end', gap: 8 });
    S4.transition.emerge(pop, { open: true, from: anchor });
    var first = grid.querySelector('button'); if (first) first.focus();
  }
  function closePicker(back) {
    var from = popFrom;
    S4.transition.emerge(pop, { open: false, from: from }).then(function () { if (pop.matches(':popover-open')) pop.hidePopover(); });
    if (back !== false && from && document.contains(from)) from.focus();
  }
  grid.addEventListener('click', function (e) {
    var b = e.target.closest('[data-emoji]'); if (!b) return;
    var fn = onPick; onPick = null;
    closePicker(false);
    if (fn) fn(b.dataset.emoji);
    var to = backTo(); if (to) to.focus();
  });
  grid.addEventListener('keydown', function (e) {   /* arrows move through the grid; Escape is the popover's own */
    var bs = [].slice.call(grid.querySelectorAll('button')), i = bs.indexOf(document.activeElement); if (i < 0) return;
    var cols = Math.max(1, Math.round(grid.clientWidth / bs[0].offsetWidth));
    var to = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols, Home: 0, End: bs.length - 1 }[e.key];
    if (to == null) return;
    e.preventDefault(); bs[Math.max(0, Math.min(bs.length - 1, to))].focus();
  });
  pop.addEventListener('toggle', function (e) { var to = backTo(); if (e.newState === 'closed' && to && document.activeElement === document.body) to.focus(); });
  $('hd-emoji-btn').addEventListener('click', function () {
    var start = box.selectionStart != null ? box.selectionStart : box.value.length, end = box.selectionEnd != null ? box.selectionEnd : start;
    picker(this, function (emoji) {
      box.value = box.value.slice(0, start) + emoji + box.value.slice(end);
      box.dispatchEvent(new Event('input'));
    });
  });

  /* ---------------- message actions: menu, edit in place, delete with Undo, copy link ---------------- */
  var menu = $('hd-msg-menu'), acting = null;
  function openActions(btn, cid, mid, inThread) {
    var f = findMsg(byId(cid), mid); if (!f) return;
    acting = { cid: cid, mid: mid, inThread: inThread, btn: btn };
    var mine = f.msg.from === 'me';
    menu.querySelectorAll('[data-mine]').forEach(function (el) { el.hidden = !mine; });
    menu.querySelector('[data-act="thread"]').hidden = !!(inThread || f.parent);
    S4.menu.open(menu, btn);
  }
  menu.addEventListener('click', function (e) {
    var item = e.target.closest('[data-act]'); if (!item || !acting) return;
    var a = acting, c = byId(a.cid), f = findMsg(c, a.mid); if (!f) return;
    var act = item.dataset.act;
    setTimeout(function () {   /* after the menu has given focus back to its button */
      if (act === 'react') picker(a.btn, function (emoji) { toggleReaction(c, a.mid, emoji); rerender(a.inThread); });
      else if (act === 'thread') openThread(c.id, a.mid, a.btn);
      else if (act === 'link') S4.util.copy(linkTo(c.id, a.mid), { done: 'Link copied' });
      else if (act === 'edit') startEdit(c, f, a);
      else if (act === 'delete') remove(c, f, a);
    });
  });
  $('hd-convo-menu').addEventListener('click', function (e) {
    var item = e.target.closest('[data-act]'); if (!item) return;
    var c = byId(current); if (!c) return;
    if (item.dataset.act === 'read') { c.unread = 0; save(); renderList(); S4.snackbar(title(c) + ' marked as read'); }
    if (item.dataset.act === 'link') S4.util.copy(linkTo(c.id), { done: 'Link copied' });
  });
  function linkTo(cid, mid) { return location.origin + location.pathname + '?c=' + encodeURIComponent(cid) + (mid ? '&m=' + encodeURIComponent(mid) : '') + '#chats'; }

  function startEdit(c, f, a) {
    var li = document.getElementById((a.inThread ? 'tmsg-' : 'msg-') + f.msg.id); if (!li) return;
    var ed = document.createElement('li');
    ed.className = 'hd-edit'; ed.tabIndex = -1;
    var fid = 'hd-edit-' + f.msg.id;
    ed.innerHTML = '<form class="s4-stack"><div class="s4-text-field"><textarea id="' + fid + '" rows="2"></textarea><label for="' + fid + '">Edit Message</label></div>' +
      '<div class="s4-row"><button class="s4-button" data-variant="text" type="button" data-cancel>Cancel</button><button class="s4-button" data-variant="tonal" type="submit">Save Changes</button></div></form>';
    ed.querySelector('textarea').value = f.msg.text || '';
    li.replaceWith(ed);
    var under = ed.parentNode.querySelector('[data-for="' + f.msg.id + '"]'); if (under) under.hidden = true;
    ed.focus();   /* the edit box itself, never the field (decision 0049): the person taps the field */
    var form = ed.querySelector('form'), ta = ed.querySelector('textarea');
    function done() { rerender(a.inThread); var b = document.querySelector('[data-actions="' + f.msg.id + '"]'); if (b) b.focus(); }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var before = f.msg.text, was = !!f.msg.edited, next = ta.value.trim();
      if (!next && !(f.msg.files || []).length) { ta.closest('.s4-text-field').dataset.error = 'Write a message, or delete it instead.'; return; }
      if (next !== before) {
        f.msg.text = next; f.msg.edited = true; save();
        S4.snackbar({ text: 'Message edited', action: 'Undo', onAction: function () { f.msg.text = before; f.msg.edited = was; save(); rerender(a.inThread); } });
      }
      done();
    });
    form.querySelector('[data-cancel]').addEventListener('click', done);
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); done(); }
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); }
    });
  }
  function remove(c, f, a) {
    var near = f.list[f.index + 1] || f.list[f.index - 1];
    var gone = f.list.splice(f.index, 1)[0], at = f.index, list0 = f.list;
    if (!f.parent && openThreadFor && openThreadFor.mid === gone.id) closeThread();
    save(); rerender(a.inThread); renderList();
    /* focus never falls to <body> (decision 0076), and never into a field (0049): the next message's actions, else the heading */
    var to = near && document.querySelector((a.inThread ? '.hd-thread-slot ' : '#hd-thread ') + '[data-actions="' + near.id + '"]');
    if (!to) { to = $('hd-head-title'); to.tabIndex = -1; }
    to.focus();
    S4.snackbar({ text: 'Message deleted', action: 'Undo', onAction: function () {
      list0.splice(Math.min(at, list0.length), 0, gone); save(); rerender(a.inThread); renderList();
    } });
  }

  /* ---------------- the thread: join pane from 1600, tool panel below ---------------- */
  var openThreadFor = null, joinSlot = $('hd-thread-join'), floatSlot = $('hd-thread-float'), sheet = $('hd-thread-sheet'), joinPane = $('hd-thread-pane');
  function joinShown() { return getComputedStyle(joinPane).display !== 'none'; }
  function threadEmpty() {
    delete joinSlot.dataset.mid;
    joinSlot.innerHTML = '<div class="s4-empty"><span class="s4-empty-icon"><span class="s4-icon" data-icon="comment"></span></span><h2 class="s4-empty-title">No Thread Open</h2><p class="s4-empty-text">Pick Reply in Thread on a message to answer it here without leaving the conversation.</p></div>';
  }
  function renderThreadPanel() {
    if (!openThreadFor) return;
    var c = byId(openThreadFor.cid), f = c && findMsg(c, openThreadFor.mid);
    if (!f) { closeThread(); return; }
    var inJoin = joinShown(), slot = inJoin ? joinSlot : floatSlot, parent = f.msg;
    var replies0 = parent.replies || [];
    /* the same thread again (a reply came, a reaction changed): only the messages are drawn again, so the reply box keeps
       what is typed in it and where the cursor is */
    if (slot.dataset.mid === parent.id && slot.querySelector('[data-thread-form]')) {
      slot.querySelector('.hd-thread-parent').innerHTML = bubbles(c, [parent], { inThread: true, noDays: true }).replace(/id="msg-/g, 'id="tmsg-');
      slot.querySelector('.hd-thread-count').textContent = replies0.length ? plural(replies0.length, 'reply', 'replies') : 'No replies yet';
      slot.querySelector('.hd-thread-replies').innerHTML = bubbles(c, replies0, { inThread: true, noDays: true }).replace(/id="msg-/g, 'id="tmsg-');
      return;
    }
    slot.dataset.mid = parent.id;
    var head = inJoin ? '<div class="hd-thread-head"><h2 class="s4-title-medium">Thread</h2><button class="s4-icon-button" type="button" data-close-thread aria-label="Close Thread" data-tooltip="Close Thread"><span class="s4-icon" data-icon="close"></span></button></div>' : '';
    var replies = parent.replies || [];
    slot.innerHTML = head +
      '<p class="s4-body-medium s4-on-surface-variant">In ' + esc(title(c)) + '</p>' +
      '<ol class="s4-thread hd-thread-parent" aria-label="Message">' + bubbles(c, [parent], { inThread: true, noDays: true }).replace(/id="msg-/g, 'id="tmsg-') + '</ol>' +
      '<p class="hd-thread-count s4-label-medium s4-on-surface-variant">' + (replies.length ? plural(replies.length, 'reply', 'replies') : 'No replies yet') + '</p>' +
      '<ol class="s4-thread hd-thread-replies" aria-label="Replies">' + bubbles(c, replies, { inThread: true, noDays: true }).replace(/id="msg-/g, 'id="tmsg-') + '</ol>' +
      '<form class="s4-composer' + (inJoin ? ' s4-glass' : '') + '" data-thread-form><div class="s4-text-field"><textarea rows="1" aria-label="Reply in Thread" placeholder="Reply"></textarea></div>' +
      '<button class="s4-icon-button" data-variant="tonal" type="submit" aria-label="Send Reply"><span class="s4-icon" data-icon="send"></span></button></form>';
  }
  function openThread(cid, mid, from) {
    openThreadFor = { cid: cid, mid: mid };
    renderThreadPanel();
    if (!joinShown()) { if (!sheet.open) S4.sheet.open(sheet, { anchor: from }); }
    else { var h = joinSlot.querySelector('.hd-thread-head h2'); if (h) { h.tabIndex = -1; h.focus(); } }
  }
  function closeThread() {
    openThreadFor = null;
    if (sheet.open) S4.sheet.close(sheet);
    floatSlot.innerHTML = ''; delete floatSlot.dataset.mid;
    threadEmpty();
  }
  sheet.addEventListener('s4-close', function () { if (!joinShown()) { openThreadFor = null; floatSlot.innerHTML = ''; delete floatSlot.dataset.mid; } });
  [joinSlot, floatSlot].forEach(function (slot) {
    slot.addEventListener('click', function (e) {
      if (e.target.closest('[data-close-thread]')) { var mid = openThreadFor && openThreadFor.mid; closeThread(); var b = document.querySelector('#hd-thread [data-thread="' + mid + '"], #hd-thread [data-actions="' + mid + '"]'); if (b) b.focus(); return; }
      if (openThreadFor) onThreadClick(e, true);
    });
    slot.addEventListener('submit', function (e) {
      var form = e.target.closest('[data-thread-form]'); if (!form) return;
      e.preventDefault();
      var ta = form.querySelector('textarea'), text = ta.value.trim(); if (!text || !openThreadFor) return;
      var c = byId(openThreadFor.cid), f = findMsg(c, openThreadFor.mid); if (!f) return;
      var r = { id: uid(), from: 'me', t: Date.now(), text: text, reactions: {} };
      f.msg.replies = f.msg.replies || []; f.msg.replies.push(r); save();
      ta.value = '';
      renderThreadPanel(); renderThread();   /* only the messages are drawn again: focus stays in the reply box they typed in */
      teammateAnswers(c, r, f.msg);
    });
    slot.addEventListener('keydown', function (e) {
      if (e.target.matches('[data-thread-form] textarea') && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); e.target.form.requestSubmit(); }
    });
  });
  /* a window that crosses 1600 moves an open thread to where it now belongs */
  var wasJoin = joinShown();
  new ResizeObserver(function () {
    if (!current && convos.length && app.clientWidth >= 840 && convoStates.dataset.state === 'ready') openConvo(convos[0].id);   /* grown past 840: fill the detail */
    var j = joinShown(); if (j === wasJoin) return; wasJoin = j;
    if (!openThreadFor) return;
    var keep = openThreadFor;
    if (j) { if (sheet.open) S4.sheet.close(sheet); floatSlot.innerHTML = ''; delete floatSlot.dataset.mid; openThreadFor = keep; renderThreadPanel(); }
    else { openThreadFor = keep; renderThreadPanel(); threadEmpty(); S4.sheet.open(sheet); }
  }).observe(app);

  /* ---------------- pages: members and notification settings ---------------- */
  $('hd-members-btn').addEventListener('click', function () { S4.pages.open(app, 'members', { id: current, title: 'Members' }); });
  $('hd-notify-btn').addEventListener('click', function () { S4.pages.open(app, 'notify', { id: current, title: 'Notifications' }); });
  document.querySelector('[data-page="members"]').addEventListener('s4-open', function (e) {
    var c = byId(e.detail.id); if (!c || c.kind !== 'channel') { e.preventDefault(); return; }
    $('hd-members-title').textContent = 'Members of ' + title(c);
    $('hd-members-count').textContent = plural(c.members.length, 'member', 'members');
    var order = { online: 0, busy: 1, away: 2, offline: 3 };
    var ms = c.members.slice().sort(function (a, b) { return order[PEOPLE[a].status] - order[PEOPLE[b].status] || PEOPLE[a].name.localeCompare(PEOPLE[b].name); });
    $('hd-members-list').innerHTML = ms.map(function (p) {
      var P = PEOPLE[p], tone = P.status === 'online' ? 'success' : '';   /* a plain fact; no state here needs action (decision 0065) */
      return '<li><div class="s4-list-item"><span class="s4-list-leading">' + avatar(p, 'm') + '</span><span class="s4-list-content"><span class="s4-list-headline">' + esc(P.name + (p === 'me' ? ' (You)' : '')) + '</span><span class="s4-list-supporting">' + esc(P.role) + '</span></span>' +
        '<span class="s4-list-trailing"><span class="s4-status"' + (tone ? ' data-tone="' + tone + '"' : '') + '>' + STATUS_WORD[P.status] + '</span></span></div></li>';
    }).join('');
    S4.states.set($('hd-members-states'), ms.length > 1 ? 'ready' : 'empty');
  });
  var notifyFor = null, notifyForm = $('hd-notify-form');
  document.querySelector('[data-page="notify"]').addEventListener('s4-open', function (e) {
    var c = byId(e.detail.id); if (!c) { e.preventDefault(); return; }
    notifyFor = c.id;
    $('hd-notify-title').textContent = 'Notifications for ' + title(c);
    notifyForm.querySelectorAll('[name="level"]').forEach(function (r) { r.checked = r.value === c.notify.level; });
    notifyForm.elements.muted.checked = !!c.notify.muted;
    notifyForm.elements.sound.checked = !!c.notify.sound;
    notifyForm.elements.phone.checked = !!c.notify.phone;
  });
  notifyForm.addEventListener('s4-save', function (e) {
    var c = byId(notifyFor); if (!c) { e.detail.done(false); return; }
    var lv = notifyForm.querySelector('[name="level"]:checked');
    c.notify = { level: lv ? lv.value : 'all', muted: notifyForm.elements.muted.checked, sound: notifyForm.elements.sound.checked, phone: notifyForm.elements.phone.checked };
    save(); renderList();
    e.detail.done(true);
  });

  /* ---------------- search across every conversation ---------------- */
  var sInput = $('hd-search-input'), sStates = $('hd-results-states'), sList = $('hd-results'), scope = $('hd-search-scope');
  function hits(q, where) {
    var words = q.toLowerCase().split(/\s+/).filter(Boolean), out = [];
    convos.forEach(function (c) {
      if (where === 'channels' && c.kind !== 'channel') return;
      if (where === 'dms' && c.kind !== 'dm') return;
      c.messages.forEach(function (m) {
        [m].concat(m.replies || []).forEach(function (x) {
          if (where === 'files' && !(x.files || []).length) return;
          var hay = ((x.text || '') + ' ' + (x.files || []).map(function (f) { return f.name; }).join(' ') + ' ' + PEOPLE[x.from].name).toLowerCase();
          if (words.every(function (w) { return hay.indexOf(w) >= 0; })) out.push({ c: c, m: x, parent: x === m ? null : m });
        });
      });
    });
    return out.sort(function (a, b) { return b.m.t - a.m.t; });
  }
  function mark(text, q) {
    var words = q.split(/\s+/).filter(Boolean).map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
    var safe = esc(text);
    if (!words.length) return safe;
    return safe.replace(new RegExp('(' + words.map(esc).join('|') + ')', 'gi'), '<mark class="hd-hit">$1</mark>');
  }
  function runSearch() {
    var q = sInput.value.trim(), pressed = scope.querySelector('[aria-pressed="true"]'), where = pressed ? pressed.value : '';
    if (!q && !where) { S4.states.set(sStates, 'start'); return; }
    var res = hits(q, where);
    $('hd-results-h').textContent = plural(res.length, 'Result', 'Results');
    sList.innerHTML = res.slice(0, 100).map(function (h) {
      var text = h.m.text || (h.m.files || []).map(function (f) { return f.name; }).join(', ');
      return '<li><button class="s4-list-item" type="button" data-c="' + esc(h.c.id) + '" data-m="' + esc(h.m.id) + '" data-p="' + esc(h.parent ? h.parent.id : '') + '">' +
        '<span class="s4-list-leading">' + avatar(h.m.from, 'm') + '</span>' +
        '<span class="s4-list-content"><span class="s4-list-overline">' + esc(title(h.c) + (h.parent ? ' · In a thread' : '')) + '</span><span class="s4-list-headline">' + esc(h.m.from === 'me' ? 'You' : PEOPLE[h.m.from].name) + '</span><span class="s4-list-supporting">' + mark(text, q) + '</span></span>' +
        '<span class="s4-list-trailing"><span class="s4-label-small s4-num">' + esc(when(h.m.t)) + '</span></span></button></li>';
    }).join('');
    $('hd-results-none').textContent = q ? 'Nothing matches “' + q + '”' + (where ? ' with this filter' : '') + '. Try another word.' : 'Nothing matches this filter yet.';
    S4.states.set(sStates, res.length ? 'ready' : 'empty');
  }
  $('hd-search').addEventListener('s4-change', runSearch);
  sInput.addEventListener('input', runSearch);
  scope.addEventListener('s4-change', function () { setTimeout(runSearch); });
  scope.addEventListener('click', function () { setTimeout(runSearch); });
  $('hd-search-clear').addEventListener('click', function () {
    sInput.value = ''; sInput.dispatchEvent(new Event('input', { bubbles: true }));
    scope.querySelectorAll('[aria-pressed="true"]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    runSearch();
    scope.querySelector('.s4-chip').focus();   /* the button they pressed is gone with its state; never into the field (decision 0049) */
  });
  sList.addEventListener('click', function (e) {
    var b = e.target.closest('[data-c]'); if (!b) return;
    goTo(b.dataset.c, b.dataset.m, b.dataset.p);
  });
  function goTo(cid, mid, parentId) {
    if (S4.pages.current(app)) S4.pages.home(app);
    S4.app.go(app, 'chats');
    openConvo(cid, { msg: parentId ? null : mid });
    S4.split.open(split, true);
    if (parentId) openThread(cid, parentId);
    requestAnimationFrame(function () {
      var li = document.getElementById((parentId ? 'tmsg-' : 'msg-') + mid); if (!li) return;
      li.scrollIntoView({ block: 'center' }); li.focus({ preventScroll: true });
      S4.tooltip.show(li, parentId ? 'Found in this thread' : 'Found it', { icon: 'search' });
    });
  }

  /* ---------------- new message: pick a teammate ---------------- */
  var newList = $('hd-new-list');
  newList.innerHTML = Object.keys(PEOPLE).filter(function (p) { return p !== 'me'; }).map(function (p) {
    var P = PEOPLE[p];
    return '<li><button class="s4-list-item" type="button" data-person="' + p + '"><span class="s4-list-leading">' + avatar(p, 'm') + '</span><span class="s4-list-content"><span class="s4-list-headline">' + esc(P.name) + '</span><span class="s4-list-supporting">' + esc(P.role + ' · ' + STATUS_WORD[P.status]) + '</span></span></button></li>';
  }).join('');
  newList.addEventListener('click', function (e) {
    var b = e.target.closest('[data-person]'); if (!b) return;
    var p = b.dataset.person, c = convos.filter(function (x) { return x.kind === 'dm' && x.with === p; })[0];
    if (!c) { c = { id: 'dm-' + p, kind: 'dm', with: p, members: ['me', p], unread: 0, notify: { level: 'all', muted: false, sound: true, phone: true }, messages: [] }; convos.push(c); save(); }
    S4.sheet.close('hd-new', 'pick');
    if (S4.pages.current(app)) S4.pages.home(app);
    S4.app.go(app, 'chats');
    openConvo(c.id); S4.split.open(split, true);
  });

  /* ---------------- start ---------------- */
  var convoStates = $('hd-convos-states');
  convoStates.addEventListener('s4-retry', function () { start(); });
  function start() {
    S4.states.load(convoStates, new Promise(function (ok) { setTimeout(function () { ok(convos.length ? convos : []); }, 350); })).then(function () {
      var q = new URLSearchParams(location.search), linked = q.get('c') && byId(q.get('c'));
      renderList();
      if (!convos.length) return;
      if (linked) { openConvo(linked.id, { msg: q.get('m') }); S4.split.open(split, true); }
      else if (app.clientWidth >= 840) openConvo(convos[0].id);   /* wide screens: the detail is never empty (components.md, Layout); a phone starts on the list */
    });
  }
  threadEmpty();
  renderList();
  start();
  addEventListener('storage', function (e) { if (e.key === KEY) { convos = load(); renderList(); if (current) renderThread(); } });
})();
