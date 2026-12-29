/* Assistant (decision 0149): a conversation whose answers are written while the person reads. The chat's own parts (.s4-thread,
   .s4-message, .s4-composer) and what an answer needs beside them. Orion knows no service: the app hands in words, steps and sources.
     <section class="s4-assistant" id="helper" aria-label="Assistant">
       <ol class="s4-thread" aria-label="Conversation"></ol>
       <div class="s4-assistant-foot"><form class="s4-composer s4-glass">…text field… <button type="submit" …>send</button></form></div>
     </section>
     var chat = S4.assistant(el, { ask: function (question, answer) { … } });
   answer.write(text) as it arrives (Markdown), answer.step(label) -> { done, fail, say }, answer.source({ title, href }), answer.approve({ … })
   -> a promise of true or false, answer.from(stream), answer.done(), answer.fail(words), answer.signal (aborted by Stop).
   What a model wrote is never HTML here: read() makes a tree of a few known elements, build() makes those elements and text nodes.
   See README.md for all of it. */
(function () {
  var S4 = window.S4, chats = new WeakMap(), uid = 0;
  /* its words, by the names an app may give its own under (S4.assistant.words, options.words) */
  var WORDS = /* words */ {
    you: 'You', name: 'Assistant', stop: 'Stop', send: 'Send', wait: 'Working on it', again: 'Try Again', copy: 'Copy', copied: 'Answer copied', edit: 'Edit Question', ask: 'Ask Again', cancel: 'Cancel',
    latest: 'Latest', toLatest: 'Go to the Latest', sources: 'Sources', source: 'Source {n}: {name}', opens: '{name}, opens a new tab', running: 'Running', done: 'Done', failed: 'Failed', stopped: 'Stopped', steps: ['{n} step done', '{n} steps done'], some: '{n} failed',
    started: 'The answer is being written.', finished: 'End of the answer.', stoppedAt: 'The answer was stopped.', error: 'The answer could not be finished. Check your connection and try again.',
    needs: 'Needs your answer: {name}', waits: 'Waiting for your answer', early: 'That press did not count: the question had only just come. Press again to answer.', allowed: 'You chose “{name}” · {time}', left: 'Not answered. Nothing was done.', busy: 'An answer is being written. Stop it, or wait for its end.',
    earlier: 'Earlier Version', later: 'Later Version', of: '{i} of {n}', code: 'Code, {n} lines.', table: 'Table, {n} rows.', picture: 'Picture'
  };
  /* an app's own word that is only a word, where Orion's says what goes into it */
  var ROUND = { source: '* {n}: {name}', opens: '{name}, *', needs: '*{name}', allowed: '* “{name}” · {time}' };
  /* w(name, values) is the app's word for it, else Orion's in the language of el; w.to(node, attribute or '', name, values) writes one that follows the language */
  function words(el, own) {
    var W = S4.util.words(el), mine = function (k) { return own[k] || S4.assistant.words[k]; }, w = function (k, o) {
      var x = mine(k); if (!x) return W(WORDS[k], o); if (!x.trim) x = x[+(o.n > 1)];
      return (ROUND[k] && x.indexOf('{') < 0 ? ROUND[k].replace('*', x) : x).replace(/\{(\w+)\}/g, function (m, k) { return o[k]; });
    };
    w.to = function (e, a, k, o) { if (!mine(k)) W.to(e, a, WORDS[k], o); else if (a) e.setAttribute(a, w(k)); else e.textContent = w(k, o); return e; };
    return w;
  }

  /* ---------- reading what was written: text -> a tree of { t: tag, c: class, a: attributes, k: [children or strings] } ----------
     A small part of Markdown: headings, paragraphs, lists, quotes, tables, code, bold, italic, struck out, links. Nothing else becomes an
     element: a tag in the text is shown as text. live: more is coming, so what is half there is read as what it will be (**bol is bold
     already) or waits (half a word, half a link's address, a table before its second line), and nothing on the page has to change back. */
  var ITEM = /^( *)([-*+•]|\d{1,9}[.)])( +|$)/, FENCE = /^ {0,3}(`{3,}|~{3,}) *([^\s`]*)/, HEAD = /^ {0,3}(#{1,6}) +/, RULE = /^ {0,3}([-*_])( *\1){2,} *$/, LINE2 = /^ *\|?( *:?-+:? *\|)+ *(:?-+:? *)?$/, DEEP = 6, MAYBE = /^\s*([#>*+\-|`~•=]+|\d{1,9}[.)]?)\s*$/;
  function clean(s) { return s.replace(/\r\n?/g, '\n').replace(/[\0-\b\v\f\x0e-\x1f\u200b\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g, ''); }   /* no control characters, nor the ones that make text read backwards */
  function starts(l) { return FENCE.test(l) || HEAD.test(l) || RULE.test(l) || /^ {0,3}>/.test(l) || /^ {0,3}([-*+•]|1[.)]) +\S/.test(l); }
  function cells(l) {   /* a row's cells: | cuts, except \| and in `code` */
    var out = [], s = '', tick = false, i, c;
    for (i = 0, l = l.trim(); i < l.length; i++) { c = l[i]; if (c === '\\' && l[i + 1] === '|') { s += '|'; i++; } else if (c === '`') { tick = !tick; s += c; } else if (c === '|' && !tick) { out.push(s); s = ''; } else s += c; }
    out.push(s); if (!out[0].trim()) out.shift(); if (out.length && !out[out.length - 1].trim()) out.pop();
    return out.slice(0, 24).map(function (x) { return x.trim(); });
  }
  /* lines -> [{ n: node, s: the line it starts on }] */
  function blocks(L, live, ctx, deep) {
    var out = [], i = 0, n = L.length, from, put = function (node) { out.push({ n: node, s: from }); };
    while (i < n) {
      var l = L[i], m, body = []; from = i;
      if (!l.trim()) { i++; continue; }
      if ((m = FENCE.exec(l))) {
        var end = false, mark = m[1];
        for (i++; i < n; i++) { var x = L[i].trim(); if (x.length >= mark.length && x[0] === mark[0] && !x.split(mark[0]).join('')) { end = true; i++; break; } body.push(L[i]); }
        if (!end && !body[body.length - 1]) body.pop();   /* the line that has only begun */
        if (!end && live && /^\s*[`~]+$/.test(body[body.length - 1] || '')) body.pop();   /* the end of the code, half there */
        put(ctx.code(body.join('\n'), m[2].toLowerCase().replace(/[^\w+#-]/g, ''), live && !end)); continue;
      }
      var tail = live && i === n - 1;
      if (tail && MAYBE.test(l)) { put(null); break; }   /* a mark that may be anything yet */
      if (RULE.test(l)) { i++; put({ t: 'hr', k: [] }); continue; }
      if ((m = HEAD.exec(l))) {
        var h = l.slice(m[0].length).trimEnd(), j = h.length; while (h[j - 1] === '#') j--; if (!j || h[j - 1] === ' ') h = h.slice(0, j).trimEnd();
        i++; put({ t: 'h' + Math.min(6, m[1].length + 2), a: { dir: 'auto' }, k: inline(h, tail, ctx, 0) }); continue;   /* under the page's own h1 and h2 */
      }
      if (deep < DEEP && /^ {0,3}>/.test(l)) {
        for (; i < n && /^ {0,3}>/.test(L[i]); i++) body.push(L[i].replace(/^ {0,3}> ?/, ''));
        put({ t: 'blockquote', a: { dir: 'auto' }, k: nodes(blocks(body, live && i === n, ctx, deep + 1)) }); continue;
      }
      if (deep < DEEP && (m = ITEM.exec(l)) && (m[1].length < 4 || deep)) {
        var base = m[1].length, num = /\d/.test(m[2]), items = [], cur, first = parseInt(m[2], 10), gap = false;
        for (; i < n; i++) {
          var li = ITEM.exec(L[i]), pad = L[i].length - L[i].trimStart().length;
          if (!L[i].trim()) { gap = true; if (cur) cur.push(''); continue; }
          if (li && pad <= base + 1 && !RULE.test(L[i])) { if (/\d/.test(li[2]) !== num) break; items.push(cur = [L[i].slice(li[0].length)]); cur.pad = li[0].length; }
          else if (pad > base + 1 || (!gap && !starts(L[i]))) cur.push(L[i].slice(Math.min(pad, cur.pad)));
          else break;
          gap = false;
        }
        put({ t: num ? 'ol' : 'ul', a: num && first !== 1 ? { dir: 'auto', start: first } : { dir: 'auto' }, k: items.map(function (it, at) {
          var k = blocks(it, live && i === n && at === items.length - 1, ctx, deep + 1), p = k[0] && k[0].n; k = nodes(k);
          return { t: 'li', k: p && p.t === 'p' ? p.k.concat(k.slice(1)) : k };   /* its first words stand in the item itself, always, so an item that grows a second part keeps its place */
        }) }); continue;
      }
      if (l.indexOf('|') >= 0 && (i + 1 < n ? LINE2.test(L[i + 1]) || (live && i + 2 === n && /^[\s|:-]*$/.test(L[i + 1]) && /^\s*\|/.test(l)) : live && /^\s*\|/.test(l))) {
        if (!LINE2.test(L[i + 1] || '') || (live && i + 2 === n)) { put(null); break; }   /* a table shows once it is sure to be one */
        var top = cells(l), side = cells(L[i + 1]).map(function (c) { return /^:.*:$/.test(c) ? 'center' : /:$/.test(c) ? 'end' : null; }), rows = [];
        for (i += 2; i < n && L[i].trim() && L[i].indexOf('|') >= 0; i++) if (!live || i < n - 1) rows.push(cells(L[i]));   /* a row at a time */
        var row = function (r, tag) { return { t: 'tr', k: top.map(function (x, c) { return { t: tag, a: { dir: 'auto', 'data-align': side[c] || null, scope: tag === 'th' ? 'col' : null }, k: inline(r[c] || '', false, ctx, 0) }; }) }; };
        put({ t: 'div', c: 's4-assistant-table', a: { tabindex: '0', role: 'region', 'aria-label': top.join(', ').replace(/[*_`]/g, '').slice(0, 120), style: '--_cols:' + top.length }, k: [{ t: 'table', k: [{ t: 'thead', k: [row(top, 'th')] }, { t: 'tbody', k: rows.map(function (r) { return row(r, 'td'); }) }] }] }); continue;
      }
      for (body.push(l.trim()), i++; i < n && L[i].trim() && !starts(L[i]); i++) body.push(live && i === n - 1 && MAYBE.test(L[i]) ? '' : L[i].replace(/^ +/, ''));
      put({ t: 'p', a: { dir: 'auto' }, k: inline(body.join('\n'), live && i === n, ctx, 0) });
    }
    return out;
  }
  function nodes(list) { return list.map(function (b) { return b.n; }).filter(Boolean); }

  /* a link goes to the web or to an address for mail, never to a script, a file or a page of the app (unless the app says so: options.link).
     One whose words name another place than it goes to shows where it goes */
  function safe(u, ctx) {
    var own = ctx.link && ctx.link(u), x;
    try { x = own ? new URL(own, document.baseURI) : new URL(u); } catch (e) { return ''; }
    return (/^(https?|mailto):$/.test(x.protocol) || (own && x.protocol === 'tel:')) && !x.username && !x.password ? x.href : '';
  }
  function link(u, words, ctx, deep) {
    var href = safe(u, ctx), k = deep > 3 ? [words] : inline(words, false, ctx, deep + 1, true), said = /([\w\u0080-\uffff-]+\.)+[a-z\u0080-\uffff]{2,}/i.exec(words), host;
    if (!href) return k;
    host = new URL(href); host = host.host || host.pathname.replace(/^.*@/, '');
    if (said && ('.' + host.toLowerCase()).slice(-said[0].length - 1) !== '.' + said[0].toLowerCase()) k = [href.replace(/^mailto:/, '')];
    return [{ t: 'a', a: /^mailto:/.test(href) ? { href: href } : { href: href, target: '_blank', rel: 'noopener noreferrer nofollow' }, k: k }];
  }
  var MARK = { '**': 'strong', __: 'strong', '*': 'em', _: 'em', '~~': 's' };
  var TOKEN = /\\([!-\/:-@[-`{-~])|(`+)|(\*\*|__|~~|\*|_)|(!?)\[([^\[\]]{0,300})\]\(\s*<?([^\s()<>]*(?:\([^\s()<>]*\)[^\s()<>]*)*)>?(?:\s+"[^"\n]*")?\s*\)|\[(\d{1,3}(?: ?, ?\d{1,3}){0,9})\]|<br ?\/?>|\bhttps?:\/\/[^\s<>()\[\]"'`*|]+|( {2,})?\n/g;
  function inline(s, live, ctx, deep, plain) {
    if (live) {   /* what the last words may turn into */
      s = s.replace(/!?\[([^\[\]\n]{0,300})(?:\]|\]\(\S{0,2000}(?:\s+"[^"\n]{0,300}"?\)?)?)?$/, function (m, w) { return /^[\d, ]*$/.test(w) ? '' : w; }).replace(/[*_~`!\\<]+$/, '')
        .replace(/(^|\s)(?:https?:\/\/\S*|[\w'’.,:/-]{0,40})$/, '$1');
      if (s.slice(-1) === ' ') s = s.trimEnd() + ' ';
    }
    var out = [], stack = [], top = { k: out }, re = new RegExp(TOKEN.source, 'gi'), at = 0, m, gone = {};
    var put = function (x) { var k = top.k; if (typeof x === 'string') { if (x) { if (typeof k[k.length - 1] === 'string') k[k.length - 1] += x; else k.push(x); } } else k.push(x); };
    while ((m = re.exec(s))) {
      put(s.slice(at, m.index)); at = re.lastIndex;
      var c = m[0], before = s[m.index - 1] || ' ', after = s[at] || ' ';
      if (m[1]) put(m[1]);
      else if (m[2]) {   /* code: up to as many ` as began it */
        var e = gone[c] ? -1 : s.indexOf(c, at); while (e >= 0 && (s[e + c.length] === '`' || s[e - 1] === '`')) { var f = e; while (s[f] === '`') f++; e = s.indexOf(c, f); }
        if (e < 0 && !live) { gone[c] = 1; put(c); continue; }
        if (e < 0) e = s.length; put({ t: 'code', a: { dir: 'ltr' }, k: [s.slice(at, e).replace(/\n/g, ' ')] }); re.lastIndex = at = Math.min(s.length, e + c.length);
      } else if (m[3]) {
        var has = stack.map(function (x) { return x.m; }).lastIndexOf(c), word = /[\p{L}\p{N}]/u;
        if (has >= 0 && /\S/.test(before) && !(c[0] === '_' && word.test(after))) { while (stack.length > has + 1) shut(false); shut(true); }
        else if (has < 0 && stack.length < 8 && /\S/.test(after) && !(word.test(before) && (c[0] === '_' || c === '*' && word.test(after)))) { stack.push({ m: c, k: [], up: top }); top = stack[stack.length - 1]; }
        else put(c);
      } else if (m[6] != null) {
        if (plain) put(m[5]); else link(m[6], m[5].trim() || (m[4] ? ctx.words('picture') : m[6]), ctx, deep).forEach(put);   /* a picture is a link: loading one would tell its server what was asked */
      } else if (m[7]) { if (plain) put(c); else m[7].split(/ ?, ?/).forEach(function (x) { put(ctx.cite(+x)); }); }
      else if (c[0] === '<' || c === '  \n' || (m[8] && c.slice(-1) === '\n')) put({ t: 'br', k: [] });
      else if (c === '\n') put(' ');
      else {   /* an address as it stands, without the full stop after it */
        var u = c.replace(/[.,;:!?…]+$/, '');
        if (plain || !safe(u, ctx)) put(c); else { put({ t: 'a', a: { href: safe(u, ctx), target: '_blank', rel: 'noopener noreferrer nofollow' }, k: [u] }); put(c.slice(u.length)); }
      }
    }
    put(s.slice(at));
    while (stack.length) shut(live);
    return out;
    function shut(ok) { var x = stack.pop(); top = x.up; if (ok && x.k.length) put({ t: MARK[x.m], k: x.k }); else { put(x.m); x.k.forEach(put); } }
  }

  /* ---------- drawing the tree: only what is new is written, so a selection and what is read stay where they are ---------- */
  function build(v) {
    if (typeof v === 'string') return document.createTextNode(v);
    var e = document.createElement(v.t); if (v.c) e.className = v.c;
    v.k.forEach(function (k) { e.appendChild(build(k)); });
    for (var a in v.a) if (v.a[a] != null) e.setAttribute(a, v.a[a]);   /* after what it holds: with dir=auto first, every child would have the direction found again */
    return e;
  }
  function patch(e, k) {
    k.forEach(function (v, i) {
      var c = e.childNodes[i];
      if (!c) e.appendChild(build(v));
      else if (typeof v === 'string') { if (c.nodeType !== 3) e.replaceChild(build(v), c); else if (c.data !== v) { if (v.indexOf(c.data) === 0) c.appendData(v.slice(c.data.length)); else c.data = v; } }
      else if (c.localName !== v.t || c.className !== (v.c || '')) e.replaceChild(build(v), c);
      else { for (var a in v.a) if (v.a[a] != null && c.getAttribute(a) !== String(v.a[a])) c.setAttribute(a, v.a[a]); patch(c, v.k); }
    });
    while (e.childNodes.length > k.length) e.lastChild.remove();
  }
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function icon(name) { var i = h('span', 's4-icon'); i.setAttribute('data-icon', name); return i; }
  /* a button of the assistant's own (w and the name of its word), or with an app's label */
  function button(w, label, name, act) {
    var b = h('button', name ? 's4-icon-button' : 's4-button', w ? null : label); b.type = 'button'; b.setAttribute('data-s4-act', act);
    if (name) { b.setAttribute('data-size', 'xs'); w.to(b, 'aria-label', label); w.to(b, 'data-tooltip', label); b.append(icon(name)); } else if (w) w.to(b, '', label);
    return b;
  }
  function who(w, k) { var s = h('span', 's4-visually-hidden'); s.append(w.to(h('span'), '', k), ': '); return s; }

  /* ---------- one text of an answer: all of it is kept, only its last block is read again ---------- */
  function Text(answer) { this.a = answer; this.src = ''; this.at = 0; this.n = 0; this.told = 0; this.el = h('div', 's4-prose s4-assistant-text'); }
  Text.prototype = {
    draw: function (live) {
      var t = this, L = t.src.slice(t.at).split('\n'), list = blocks(L, live, t.a.ctx, 0), at = t.at, line = 0;
      list.forEach(function (b, i) {
        var old = t.el.children[t.n], open = live && i === list.length - 1;
        if (b.n) {
          if (old && old.localName === b.n.t && old.className === (b.n.c || '')) patch(old, b.n.k); else { var e = build(b.n); if (old) old.replaceWith(e); else t.el.append(e); old = e; }
          if (b.n.t === 'figure') { old.toggleAttribute('data-s4-skip', open); if (!open) S4.init(old); }   /* colors and Copy once it is all there */
        }
        for (; line < b.s; line++) at += L[line].length + 1;
        if (open) t.at = at; else if (b.n) t.n++;
      });
      if (!live) { t.at = t.src.length; while (t.el.children[t.n]) t.el.lastChild.remove(); }
    },
    /* what has not been said yet, in whole sentences (all of it at the end), code and tables as what they are */
    unsaid: function (all, w) {
      var s = this.src.slice(this.told), end = s.length, k;
      if (!all) {
        var fence = this.src.slice(0, this.told + end).split(/^ {0,3}```/m).length % 2 === 0;   /* in the middle of code: up to where it began */
        if (fence) end = Math.max(0, s.lastIndexOf('```'));
        k = 0; s.slice(0, end).replace(/[.!?:。！？…]["”’)*_]*(?=\s)|\n/g, function (m, i) { k = i + m.length; }); end = k;
      }
      this.told += end;
      return s.slice(0, end).replace(/^ {0,3}(`{3,}|~{3,}).*\n([\s\S]*?)(?:\n {0,3}\1.*|$(?![\s\S]))/gm, function (m, f, c) { return w('code', { n: c.split('\n').length }); })
        .replace(/(?:^ *\|.*(?:\n|$))+/gm, function (m) { return w('table', { n: Math.max(0, m.trim().split('\n').length - 2) }) + '\n'; })
        .replace(/!?\[([^\[\]]*)\]\([^)]*\)/g, '$1').replace(/ ?\[\d[\d, ]*\]/g, '').replace(/([^\s.!?:;,…*_])([*_]*)\s*\n(?=\s*\n| *([-*+#>]|\d+[.)]) )/g, '$1$2.\n').replace(/^ {0,3}(#+|>|[-*+]) +/gm, '').replace(/[*_`~]{1,3}(?=\S)|(\S)[*_`~]{1,3}/g, '$1').replace(/\s+/g, ' ').trim();
    }
  };

  /* ---------- an answer ---------- */
  function Answer(chat, turn) {
    var a = this, w = chat.words; a.chat = chat; a.state = 'running'; a.parts = []; a.sources = []; a.ctrl = new AbortController(); a.signal = a.ctrl.signal;
    a.li = h('li', 's4-message'); a.li.setAttribute('data-kind', 'answer'); a.li.append(who(w, 'name'));
    a.wait = h('p', 's4-assistant-wait'); a.wait.append(spin(w, 'wait'), w.to(h('span'), '', 'wait')); a.li.append(a.wait);
    a.ctx = {
      words: w, link: chat.opts.link,
      code: function (text, lang, open) {
        var v = { t: 'pre', a: { tabindex: '0', dir: 'ltr' }, k: [{ t: 'code', k: [text] }] }; if (!S4.code) return v;
        delete v.a.tabindex; return { t: 'figure', c: 's4-code', a: { 'data-lang': lang || 'text', dir: 'ltr' }, k: [{ t: 'figcaption', c: 's4-code-head', k: [{ t: 'span', c: 's4-code-file', k: [lang || 'text'] }] }, v] };
      },
      cite: function (n) { return a.mark(n); }
    };
    turn.answer = a; a.turn = turn; chat.of.set(a.li, turn);
  }
  function spin(w, label) { var p = h('span', 's4-progress'); p.setAttribute('data-type', 'circular'); return w.to(p, 'aria-label', label); }
  Answer.prototype = {
    live: function () { return this.state === 'running'; },
    put: function (part) { var last = this.parts[this.parts.length - 1]; if (last instanceof Text) { this.chat.due.delete(last); last.draw(false); }   /* what came before is whole: no word of it waits any more */
      this.parts.push(part); this.wait.before(part.el); this.rest(); return part; },
    /* the line that says it is at work: at the start, and again when nothing came for a while */
    rest: function () {
      var a = this; clearTimeout(a.idle); a.wait.hidden = !(a.live() && a.asking);   /* a question for the person: nothing runs, and the line says whose turn it is */
      if (!a.wait.hidden) return; if (a.live()) a.idle = setTimeout(function () { var p = a.parts[a.parts.length - 1]; if (a.live() && !(p && p.steps && p.steps.some(function (s) { return s.state === 'running'; }))) { a.wait.hidden = false; a.chat.follow.look(); } }, 1500);
    },
    write: function (text) {
      if (!this.live() || !text) return this;
      var p = this.parts[this.parts.length - 1]; if (!(p instanceof Text)) { if (!String(text).trim()) return this; p = this.put(new Text(this)); }
      p.src += clean(String(text)); this.rest(); this.chat.draw(this, p); return this;
    },
    text: function () { return this.parts.filter(function (p) { return p instanceof Text; }).map(function (p) { return p.src.trim(); }).join('\n\n'); },
    step: function (label, detail) {
      var a = this, p = a.parts[a.parts.length - 1], s = { label: String(label), state: 'running', detail: detail && String(detail) }, set;
      if (!a.live()) return { done: noop, fail: noop, say: noop }; if (!p || !p.steps) p = a.put(new Steps(a));
      p.steps.push(s); p.draw(); a.rest(); a.chat.follow.look();
      set = function (state) { return function (words, more) { if (!a.live() && s.state !== 'running') return; s.state = state; if (words) s.label = String(words); if (more != null) s.detail = String(more); p.draw(); a.rest(); a.chat.follow.look(); }; };
      return { done: set('done'), fail: set('failed'), say: set('running') };
    },
    source: function (s) {
      var a = this, n = a.sources.length + 1; a.sources.push(s);
      a.li.querySelectorAll('span[data-source="' + n + '"]').forEach(function (e) { e.replaceWith(build(a.mark(n))); });
      if (!a.live()) a.list(); return n;
    },
    /* a number in the text: a link or a button once its source is known, plain before */
    mark: function (n) {
      var s = this.sources[n - 1], w = this.chat.words, u = s && s.href && safe(s.href, { link: s.own }), at = { 'data-source': n };
      if (!s) return this.live() ? { t: 'span', c: 's4-assistant-cite', a: at, k: [String(n)] } : '[' + n + ']';
      at['aria-label'] = w('source', { n: n, name: s.title }); if (u) at['aria-label'] = w('opens', { name: at['aria-label'] }); at['data-tooltip'] = s.title;
      if (u) { at.href = u; at.target = '_blank'; at.rel = 'noopener noreferrer'; } else at.type = 'button';
      return { t: u ? 'a' : 'button', c: 's4-assistant-cite', a: at, k: [String(n)] };
    },
    list: function () {
      var a = this, w = a.chat.words, box = a.foot && a.foot.previousSibling, ol; if (box && box.matches('.s4-assistant-sources')) box.remove(); if (!a.sources.length || !a.foot) return;
      box = h('div', 's4-assistant-sources'); box.append(w.to(h('p'), '', 'sources')); ol = h('ol'); box.append(ol);
      a.sources.forEach(function (s, i) {
        var v = a.mark(i + 1), li = h('li'), b; v.c = 's4-assistant-source'; delete v.a['data-tooltip']; v.k = []; b = build(v); b.append(h('span', '', i + 1), h('span', '', s.title));
        if (s.note) b.append(h('span', '', s.note)); li.append(b); ol.append(li);
      });
      a.foot.before(box);
    },
    approve: function (o) {
      var a = this; if (!a.live()) return Promise.resolve(false);
      return new Promise(function (r) { a.put(new Ask(a, o, r)); a.waiting(true); a.chat.tell(a, true); a.chat.follow.look(); });
    },
    waiting: function (on) { this.wait.firstChild.hidden = on; this.chat.words.to(this.wait.lastChild, '', on ? 'waits' : 'wait'); this.chat.sync(); this.rest(); },
    /* a stream of the browser's (bytes or strings) or anything that can be looped over with for await; a piece is text or { text, source } */
    from: function (stream) {
      var a = this, bytes = new TextDecoder(), it = stream.getReader ? stream.getReader() : (stream[Symbol.asyncIterator] || stream[Symbol.iterator]).call(stream), quit = function () { var p = it.cancel ? it.cancel() : it.return && it.return(); if (p && p.catch) p.catch(noop); };
      a.signal.addEventListener('abort', quit, { once: true });
      return (function next() {
        return Promise.resolve(it.read ? it.read() : it.next()).then(function (x) {
          if (x.done || !a.live()) return; var v = x.value;
          if (v && v.source) a.source(v.source); a.write(typeof v === 'string' ? v : v && v.buffer ? bytes.decode(v, { stream: true }) : v && v.text);
          return next();
        });
      })();
    },
    done: function () { this.end('done'); }, stop: function () { this.end('stopped'); },
    /* a new message instead of an answer to its question: nothing is done, and the record says so */
    leave: function () { this.left = true; this.end('stopped'); },
    fail: function (words) { this.error = words && String(words); this.end('failed'); },
    end: function (state) {
      var a = this, chat = a.chat, w = chat.words; if (!a.live()) return;
      a.state = state; clearTimeout(a.idle); a.wait.remove(); a.li.setAttribute('data-state', state); if (state !== 'done') a.ctrl.abort();
      a.parts.forEach(function (p) { if (p instanceof Text) { p.src = p.src.replace(/(\s+[#>*+\-|`~•]+|\n\s*\d+[.)])?\s*$/, ''); p.draw(false); } else p.end(); });   /* cut off at a mark with nothing after it: the mark goes. A number is one only where a line begins: "There are 12." keeps it */
      a.li.querySelectorAll('span[data-source]').forEach(function (e) { e.replaceWith('[' + e.textContent + ']'); });
      a.foot = h('div', 's4-assistant-acts');
      if (state !== 'done' && !a.left) { var s = h('p', 's4-assistant-end'); if (state === 'failed') s.append(icon('error')); s.append(a.error && state === 'failed' ? a.error : w.to(h('span'), '', state === 'failed' ? 'error' : 'stopped')); a.foot.append(s, retry(w)); }
      if (a.text()) a.foot.append(button(w, 'copy', 'copy', 'copy')); if (state === 'done' || a.left) a.foot.append(button(w, 'again', 'refresh', 'again'));
      a.li.append(a.foot); a.list(); a.li.removeAttribute('aria-busy');
      chat.ended(a);
    }
  };
  function noop() {}
  function retry(w) { var b = button(w, 'again', null, 'again'); b.setAttribute('data-variant', 'tonal'); b.setAttribute('data-color', 'neutral'); b.setAttribute('data-size', 's'); return b; }

  /* ---------- what it did: one line that says what is happening now, and opens to every step ---------- */
  function Steps(a) {
    var p = this; p.a = a; p.steps = []; p.el = h('div', 's4-assistant-did');
    p.b = h('button', 's4-assistant-now'); p.b.type = 'button'; p.b.setAttribute('aria-expanded', 'false'); p.b.setAttribute('data-s4-act', 'steps');
    p.mark = h('span', 's4-assistant-mark'); p.words = h('span'); p.b.append(p.mark, p.words, icon('chevron-down'));
    p.list = h('ol', 's4-assistant-steps'); p.list.id = 's4-steps-' + (++uid); p.list.hidden = true; p.b.setAttribute('aria-controls', p.list.id); p.el.append(p.b, p.list); a.chat.of.set(p.b, p);
  }
  Steps.prototype = {
    end: function () { var s = this.a.state; this.steps.forEach(function (x) { if (x.state === 'running') x.state = s === 'done' ? 'done' : s; }); this.draw(); },
    draw: function () {
      var p = this, w = p.a.chat.words, by = function (k) { return p.steps.filter(function (s) { return s.state === k; }); }, now = by('running').pop(), bad = by('failed').length, ok = by('done').length;
      var state = now ? 'running' : bad ? 'failed' : by('stopped').length ? 'stopped' : 'done';
      var text = now ? now.label : p.steps.length === 1 ? p.steps[0].label + (state === 'done' ? '' : ' · ' + w(state)) : [ok && w('steps', { n: ok }), bad && w('some', { n: bad }), state === 'stopped' && w('stopped')].filter(Boolean).join(' · ');
      if (p.state !== state) { p.state = state; p.el.setAttribute('data-state', state); p.mark.replaceChildren(now ? spin(w, 'running') : icon(state === 'done' ? 'check' : state === 'failed' ? 'error' : 'stop')); }
      if (p.words.textContent !== text) S4.transition.swap(p.words, text);
      p.steps.forEach(function (s, i) {
        var li = p.list.children[i], key = s.state + s.label + s.detail; if (li && li._s4key === key) return;
        var e = h('li'); e._s4key = key; e.setAttribute('data-state', s.state); e.append(h('span', '', s.label), w.to(h('span'), '', s.state)); if (s.detail) e.append(h('p', '', s.detail));
        if (li) li.replaceWith(e); else p.list.append(e);
      });
    },
    open: function () {
      var p = this, on = p.b.getAttribute('aria-expanded') !== 'true'; p.b.setAttribute('aria-expanded', on);
      if (on) { p.list.hidden = false; S4.transition.reveal(p.list, { open: true }); }
      else S4.transition.reveal(p.list, { open: false }).then(function (ok) { if (ok && p.b.getAttribute('aria-expanded') !== 'true') { p.list.hidden = true; S4.transition.restore(p.list); } });
    }
  };

  /* ---------- a question before something that cannot be taken back: in the thread, with named answers, and it stays there ---------- */
  function Ask(a, o, answer) {
    var p = this, w = a.chat.words, id = 's4-ask-' + (++uid), t = h('p', 's4-card-title', o.title), body = h('div', 's4-card-body'), dl; p.a = a; p.o = o; p.answer = answer; a.asking = p;
    p.el = h('section', 's4-card s4-assistant-ask'); p.el.tabIndex = -1; p.el.setAttribute('aria-labelledby', id); t.id = id; body.append(t); if (o.text) body.append(h('p', 's4-assistant-what', o.text));
    if (o.facts) { dl = h('dl', 's4-dl'); (Array.isArray(o.facts) ? o.facts : Object.entries(o.facts)).forEach(function (f) { var r = h('div', 's4-dl-row'); r.append(h('dt', '', f[0]), h('dd', '', f[1])); dl.append(r); }); body.append(dl); }
    p.row = h('div', 's4-card-actions'); p.no = button(0, o.no, null, 'no'); p.no.setAttribute('data-variant', 'tonal'); p.no.setAttribute('data-color', 'neutral'); p.yes = button(0, o.yes, null, 'yes'); if (o.danger) p.yes.setAttribute('data-color', 'error');
    p.row.append(p.no, p.yes); p.el.append(body, p.row); a.chat.of.set(p.el, p); p.hold();
    if (!o.no || !o.yes) console.error('S4.assistant: approve() needs yes and no, the words of its two answers');
  }
  Ask.prototype = {
    /* no press of a pointer counts until the card has stood still for half a second, nor one that began before: it may have come, or moved,
       under a finger on its way to something else. It says so, where it waits and aloud. A key counts at once: the focus never goes to the
       card by itself, so whoever presses one there went to that button */
    hold: function () {
      var p = this; clearTimeout(p.soon); p.fresh = true; p.soon = setTimeout(function () { p.fresh = false; }, 500);
    },
    end: function () { this.settle(null); },
    press: function (ok, key) {
      var p = this, w = p.a.chat.words; if (!p.answer) return; if (key || !p.early) return p.settle(ok);
      p.early = false; S4.transition.swap(p.a.wait.lastChild, w('early')); S4.util.say(w('early'));
    },
    settle: function (ok) {
      var p = this, a = p.a, w = a.chat.words, s; if (!p.answer) return;
      clearTimeout(p.soon);
      s = h('p', 's4-assistant-end'); s.append(icon(ok ? 'check' : 'close'), w.to(h('span'), '', ok == null ? 'left' : 'allowed', { name: ok ? p.o.yes : p.o.no, time: S4.util.intl(p.el, 'DateTimeFormat', { hour: '2-digit', minute: '2-digit' }).format() }));
      p.state = ok == null ? 'left' : ok ? 'yes' : 'no'; p.el.setAttribute('data-state', p.state); S4.util.release(p.row, p.el); p.row.replaceWith(s); s.className += ' s4-card-actions';
      if (a.asking === p) a.asking = null; if (a.live()) a.waiting(false); var r = p.answer; p.answer = null; r(!!ok); if (ok != null) a.chat.follow.toEnd(), S4.util.emit(p.el, 's4-decide', { allowed: ok, title: p.o.title });
    }
  };

  /* ---------- the thread follows the answer while the person is at its end ---------- */
  function Follow(chat) { this.c = chat; this.on = true; this.top = 0; this.down = false; }
  Follow.prototype = {
    box: function () {
      for (var e = this.c.thread; e && e !== document.body && e !== document.documentElement; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowY)) return e;
      return document.scrollingElement;
    },
    /* how far the last words are below where the composer begins */
    gap: function () { var f = this.c.foot; return this.c.thread.getBoundingClientRect().bottom + parseFloat(getComputedStyle(f).marginBlockStart || 0) - f.getBoundingClientRect().top; },
    look: function () { var f = this; if (!f.raf) f.raf = requestAnimationFrame(function () { f.raf = 0; f.frame(); }); },
    frame: function () {
      var f = this, g, box = f.box(), step, p = f.c.running && f.c.running.asking, view; f.c.flush(); g = f.gap();
      if (p && f.on) {   /* a question is read from its start: one taller than the window stops with its first line at the top */
        view = box === document.scrollingElement ? 0 : box.getBoundingClientRect().top; step = p.el.getBoundingClientRect().top - view - (parseFloat(getComputedStyle(box).scrollPaddingTop) || 0) - 16; if (step < g) { g = Math.max(0, step); f.cap = true; }
      }
      if (f.on && !f.down && g > 0.5) {
        step = S4.motion.reduced() || g > box.clientHeight ? g : Math.max(1, g * 0.22); view = box.scrollTop; box.scrollTop = view + step; if (box.scrollTop !== view) { if (p) p.hold(); if (g - step > 0.5) f.look(); }   /* at the end of what scrolls: that is the end */
      }
      if (f.cap && f.on && g <= 0.5) f.on = false; f.cap = f.took = false; f.top = box.scrollTop; f.pill(f.gap());
    },
    pill: function (g) { var show = !this.on && g > 96; if (show !== this.shown && this.c.pill) { this.shown = show; if (!show) S4.util.release(this.c.pill, this.c.last()); S4.transition && pill(this.c.pill, show); } },
    /* the person scrolled: up lets go at once, back at the end takes hold again */
    scrolled: function (box) {
      var up = !this.took && box.scrollTop < this.top - 1, g;   /* just told to go to the end: what moved the page was the browser, as it got shorter */
      this.top = box.scrollTop; g = this.gap();
      if (up && g > 2) this.on = false; else if (g < 32 && !this.down) this.on = true;
      this.pill(g);
    },
    toEnd: function () { var f = this; f.on = f.took = true; f.down = false; f.look(); }
  };
  function pill(el, show) {
    if (show) { el.hidden = false; S4.transition.emerge(el, { from: 'bottom' }); }
    else S4.transition.emerge(el, { open: false }).then(function (done) { if (done) { el.hidden = true; S4.transition.restore(el); } });
  }

  /* ---------- the conversation ---------- */
  function Chat(el) {
    var c = this; c.el = el; c.opts = {}; c.own = {}; c.words = words(el, c.own); c.of = new WeakMap(); c.due = new Map();
    c.thread = el.querySelector('.s4-thread'); c.foot = el.querySelector('.s4-assistant-foot') || el.querySelector('.s4-composer'); c.form = el.querySelector('.s4-composer'); c.box = c.form && c.form.querySelector('textarea, input'); c.send = c.form && c.form.querySelector('[type="submit"]');
    c.thread.setAttribute('aria-live', 'off');   /* said in batches below, never as it is written */
    c.voice = S4.util.own(h('div', 's4-visually-hidden')); c.voice.setAttribute('aria-live', 'polite'); c.voice.setAttribute('aria-relevant', 'additions'); el.append(c.voice);
    c.pill = S4.util.own(h('button', 's4-jump-pill')); c.pill.type = 'button'; c.pill.hidden = true; c.pill.setAttribute('data-s4-act', 'end'); c.words.to(c.pill, 'aria-label', 'toLatest'); c.pill.append(icon('chevron-down'), c.words.to(h('span'), '', 'latest')); c.foot.prepend(c.pill);
    c.icon = c.send && c.send.querySelector('.s4-icon'); c.sends = c.icon && c.icon.dataset.icon;
    c.follow = new Follow(c);
  }
  Chat.prototype = {
    last: function () { var l = this.thread.lastElementChild; if (l && !l.hasAttribute('tabindex')) l.tabIndex = -1; return l; },
    /* ---------- drawing: once a frame, however often words come ---------- */
    draw: function (a, p) { this.due.set(p, a); this.follow.look(); if (!this.saying) this.tell(a); },
    flush: function () { this.due.forEach(function (a, p) { if (a.live()) p.draw(true); }); this.due.clear(); },
    /* ---------- saying: whole sentences, a few seconds apart; the end once ---------- */
    say: function (text) { if (!text) return; var v = this.voice; v.append(h('div', '', text)); while (v.children.length > 12) v.firstChild.remove(); },
    unsaid: function (a, all) { var w = this.words; return a.parts.map(function (p) { return p instanceof Text ? p.unsaid(all, w) : ''; }).filter(Boolean).join(' '); },
    tell: function (a, now) {
      var c = this; clearTimeout(c.saying); if (now) { c.say(c.unsaid(a, true)); if (a.asking) c.say(c.words('needs', { name: a.asking.o.title })); }
      c.saying = a.live() ? setTimeout(function () { if (!a.live()) return; c.say(c.unsaid(a)); c.tell(a); }, c.pace) : 0;
    },
    pace: 3000,
    /* ---------- turns ---------- */
    question: function (text) {
      var c = this, li = h('li', 's4-message'), p = h('p', '', text), b = button(c.words, 'edit', 'edit', 'edit'); li.setAttribute('data-from', 'me'); p.dir = 'auto'; li.append(who(c.words, 'you'), p, b);
      c.of.set(li, { from: 'me', text: text }); return li;
    },
    ask: function (text) {
      text = String(text || '').trim(); if (!text) return null; if (this.running) { if (!this.running.asking) return null; this.running.leave(); }
      var li = this.question(text); this.thread.append(li); this.begun(); S4.transition.fade(li); return this.reply(text);
    },
    /* what stands there before the first question (.s4-assistant-start) goes with it, and comes back when all is cleared */
    begun: function () {
      var s = this.el.querySelector('.s4-assistant-start'), on = !!this.thread.firstElementChild; if (!s || s.hidden === on) return;
      if (on) S4.util.release(s, this.last()); s.hidden = on;   /* the focus goes to the question, never into the field (0049) */
    },
    reply: function (text) {
      var c = this, a = new Answer(c, { from: 'answer' }), r; c.running = a; a.li.setAttribute('aria-busy', 'true'); c.thread.append(a.li); c.sync(); c.follow.toEnd(); c.say(c.words('started')); c.tell(a);
      S4.util.emit(c.el, 's4-ask', { question: text, answer: a });
      if (c.opts.ask) {
        try { r = c.opts.ask(text, a); } catch (e) { console.error(e); a.fail(); }
        if (r && (r.getReader || r[Symbol.asyncIterator])) r = a.from(r);
        if (r && r.then) r.then(function (s) { return s && (s.getReader || s[Symbol.asyncIterator]) ? a.from(s) : 0; }).then(function () { a.done(); }, function (e) { if (a.live()) { console.error(e); a.fail(); } });
      }
      return a;
    },
    ended: function (a) {
      var c = this, w = c.words; clearTimeout(c.saying); c.saying = 0; if (c.running === a) c.running = null;
      if (a.quiet) return; c.say(c.unsaid(a, true)); c.say(a.state === 'failed' && a.error || w(a.state === 'done' ? 'finished' : a.left ? 'left' : a.state === 'stopped' ? 'stoppedAt' : 'error'));
      c.sync(); c.follow.look(); S4.util.emit(c.el, 's4-answer', { state: a.state, answer: a });
    },
    stop: function () { if (this.running) this.running.stop(); },
    /* the send button: Stop while an answer runs, in the same place, so the finger and the focus are there already */
    sync: function () {
      var c = this, b = c.send, on = !!c.running; if (!b) return;
      c.el.toggleAttribute('data-running', on); if (on && c.running.asking) on = false;   /* it waits for the person: they may type, so Send is back */
      c.words.to(b, 'aria-label', on ? 'stop' : 'send'); if (b.dataset.tooltip) b.dataset.tooltip = b.getAttribute('aria-label'); if (c.icon) S4.icon.set(c.icon, on ? 'stop' : c.sends);
    },
    /* ---------- another try: what follows is kept as a version, and both can be read ---------- */
    fork: function (li, make) {
      var c = this, m = li.previousElementSibling, v; if (c.running) return;
      if (!m || !m.matches('.s4-assistant-fork')) { m = h('li', 's4-assistant-fork'); m._s4v = { all: [], at: 0 }; if (li.hasAttribute('data-from')) m.setAttribute('data-from', 'me'); m.append(button(c.words, 'earlier', 'chevron-left', 'earlier'), h('span'), button(c.words, 'later', 'chevron-right', 'later')); li.before(m); }
      v = m._s4v; v.all[v.at] = c.cut(m); v.at = v.all.length; v.all.push(null); c.versions(m); make(); c.versions(m);
    },
    cut: function (m) { var out = []; S4.util.release(this.thread, this.box && 0); while (m.nextElementSibling) { out.push(m.nextElementSibling); m.nextElementSibling.remove(); } return out; },
    turnTo: function (m, by) {
      var c = this, v = m._s4v, to = v.at + by; if (c.running || !v.all[to]) return;
      v.all[v.at] = c.cut(m); v.at = to; m.after.apply(m, v.all[to]); v.all[to] = null; c.versions(m); c.follow.on = false; c.follow.look();
      S4.util.speak();   /* its words were asked for before it went away: the language may have changed since */
    },
    versions: function (m) {
      var v = m._s4v, b = m.querySelectorAll('button'); S4.transition.swap(m.children[1], this.words('of', { i: v.at + 1, n: v.all.length }));
      b[0].setAttribute('aria-disabled', !v.at); b[1].setAttribute('aria-disabled', v.at === v.all.length - 1);
    },
    again: function (li) {
      var c = this, q = li; while (q && q.getAttribute('data-from') !== 'me') q = q.previousElementSibling;
      c.fork(li, function () { c.reply(q ? c.textOf(q) : ''); });
    },
    retry: function () { var l = this.thread.querySelectorAll('[data-kind="answer"]'); if (l.length) this.again(l[l.length - 1]); },
    textOf: function (li) { var t = this.of.get(li); return t && t.text || (li.querySelector('p') || li).textContent; },
    edit: function (li) {
      var c = this, w = c.words, old, f = h('form', 's4-assistant-edit'), t = h('div', 's4-text-field'), a = h('textarea'), row = h('div', 's4-card-actions'), no = button(w, 'cancel', null, 'back'), ok = button(w, 'ask'); if (c.running) return S4.util.say(w('busy'));
      w.to(a, 'aria-label', 'edit'); a.rows = 1; a.value = c.textOf(li); t.append(a); no.setAttribute('data-variant', 'text'); no.setAttribute('data-color', 'neutral'); ok.type = 'submit'; ok.removeAttribute('data-s4-act'); row.append(no, ok); f.append(t, row);
      old = [].slice.call(li.childNodes); li.setAttribute('data-editing', ''); li.replaceChildren(f); a.focus();   /* the person's own click on Edit put it there (0049) */
      var back = function () { li.removeAttribute('data-editing'); li.replaceChildren.apply(li, old); };
      li._s4back = function () { back(); li.querySelector('[data-s4-act="edit"]').focus(); };
      f.addEventListener('submit', function (e) {
        e.preventDefault(); var v = a.value.trim(); if (!v || c.running) return; if (c.box && matchMedia('(pointer: fine)').matches) c.box.focus({ preventScroll: true }); back();
        c.fork(li, function () { c.ask(v); });
      });
    },
    /* a conversation from before, drawn in one go: [{ from: 'me', text }, { text, steps, sources, state }] */
    add: function (list) {
      var c = this, all = document.createDocumentFragment(); if (c.running) return;
      [].concat(list).forEach(function (t) {
        if (t.from === 'me') return all.append(c.question(String(t.text)));
        var a = new Answer(c, { from: 'answer' }); a.quiet = true; a.sources = (t.sources || []).slice();
        (t.steps || []).forEach(function (s) { var p = a.parts[0] || a.put(new Steps(a)); p.steps.push({ label: s.label, state: s.state || 'done', detail: s.detail }); });
        if (t.text) a.write(t.text); a.error = t.error; a.end(t.state || 'done'); all.append(a.li);
      });
      c.due.clear(); clearTimeout(c.saying); c.saying = 0; c.thread.append(all); c.begun(); c.follow.toEnd();
    },
    turns: function () {
      var c = this; return S4.util.all(c.thread, ':scope > .s4-message').map(function (li) {
        var t = c.of.get(li), a = t && t.answer, o; if (!a) return { from: li.getAttribute('data-from') || 'answer', text: c.textOf(li) };
        o = { from: 'answer', text: a.text(), state: a.state }; if (a.sources.length) o.sources = a.sources.slice(); if (a.error) o.error = a.error;
        var s = [].concat.apply([], a.parts.map(function (p) { return p.steps || []; })); if (s.length) o.steps = s.map(function (x) { return Object.assign({}, x); }); return o;
      });
    },
    clear: function () { this.stop(); this.thread.replaceChildren(); this.begun(); this.follow.on = true; this.follow.look(); },
    toEnd: function () { this.follow.toEnd(); },
    /* another language: what is put together from several words, or drawn from the app's data, is put together again */
    reword: function () {
      var c = this, all = function (s, fn) { c.thread.querySelectorAll(s).forEach(function (e) { var o = c.of.get(e.closest('.s4-message')), a = o && o.answer; if (a) fn(e, a); }); };
      all('.s4-assistant-now', function (e) { c.of.get(e).draw(); });
      all('[data-source]', function (e, a) { var m = a.mark(+e.dataset.source).a; if (m && m['aria-label']) e.setAttribute('aria-label', m['aria-label']); });
      c.thread.querySelectorAll('.s4-assistant-fork').forEach(c.versions, c);
    }
  };

  S4.assistant = function (el, opts) {
    if (typeof el === 'string') el = document.querySelector(el); if (!chats.has(el)) S4.init(el);
    var c = chats.get(el); if (c && opts) { c.opts = opts; Object.assign(c.own, opts.words); if (opts.name) c.own.name = opts.name; } return c;
  };
  S4.assistant.words = {};   /* the app's own words for every assistant, by the names in WORDS; another language is S4.words' matter (decision 0150) */
  /* text -> elements, for an app that shows a written answer somewhere else: the same few elements, never HTML */
  S4.assistant.format = function (text, link) {
    var box = h('div'), ctx = { words: words(document.documentElement, {}), link: link, cite: function (n) { return '[' + n + ']'; }, code: function (t) { return { t: 'pre', a: { tabindex: '0', dir: 'ltr' }, k: [{ t: 'code', k: [t] }] }; } }, f = document.createDocumentFragment();
    patch(box, nodes(blocks(clean(String(text)).split('\n'), false, ctx, 0))); while (box.firstChild) f.append(box.firstChild); return f;
  };

  S4.register('assistant', '.s4-assistant', function (el, signal) {
    var c = chats.get(el), on = { signal: signal }, passive = { signal: signal, passive: true, capture: true }; if (!c) { if (!el.querySelector('.s4-thread')) return; chats.set(el, c = new Chat(el)); S4.util.words(el, function () { c.reword(); }); }
    var f = c.follow, mine = function (e) { var b = e.target === document ? document.scrollingElement : e.target; return b === f.box() ? b : null; };
    document.addEventListener('scroll', function (e) { var b = mine(e); if (b) f.scrolled(b); }, passive);
    document.addEventListener('wheel', function (e) { if (e.deltaY < 0 && el.contains(e.target)) { f.on = false; f.look(); } }, passive);
    /* while a finger or a button is down the page is the person's */
    c.thread.addEventListener('pointerdown', function (e) { var b = e.target.closest('.s4-assistant-ask [data-s4-act]'); if (b) { b = c.of.get(b.closest('.s4-assistant-ask')); b.early = b.fresh; } f.down = true; }, passive);
    ['pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, function (e) { if (f.down && !(n === 'pointercancel' && e.pointerType === 'touch')) { f.down = false; f.look(); } }, passive); });
    document.addEventListener('touchend', function (e) { if (f.down && !e.touches.length) { f.down = false; f.look(); } }, passive);
    /* the window, the pane or the composer took another size (the on-screen keyboard, a second line): the end stays in view */
    var sized = new ResizeObserver(function () { if (f.on) f.look(); }), box = f.box(); sized.observe(c.foot); if (box !== document.scrollingElement) sized.observe(box); addEventListener('resize', function () { if (f.on) f.look(); }, on);
    if (c.form) {
      c.form.addEventListener('submit', function (e) {
        e.preventDefault(); if (c.running && !c.running.asking) { if (e.submitter === c.send) c.stop(); else S4.util.say(c.words('busy')); return; }
        var v = c.box.value; if (!v.trim()) return; S4.util.put(c.box, ''); c.box.dispatchEvent(new Event('input', { bubbles: true })); c.ask(v);
      }, on);
      c.form.addEventListener('keydown', function (e) {
        if (e.target !== c.box || e.key !== 'Enter' || e.shiftKey || e.isComposing || e.keyCode === 229) return;   /* Enter that ends a word being composed (Japanese, Chinese) sends nothing */
        e.preventDefault(); if (c.running && !c.running.asking) S4.util.say(c.words('busy')); else c.form.requestSubmit(c.send);
      }, on);
    }
    el.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || e.defaultPrevented) return; var li = e.target.closest('[data-editing]');
      if (li) { e.preventDefault(); li._s4back(); } else if (c.running) { e.preventDefault(); c.stop(); }
    }, on);
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-s4-act], button[data-source], button[data-ask]'), li, act; if (!b || !el.contains(b) || b.getAttribute('aria-disabled') === 'true') return; li = b.closest('li.s4-message, .s4-assistant-fork'); act = b.getAttribute('data-s4-act');
      if (b.hasAttribute('data-ask')) c.ask(b.getAttribute('data-ask') || b.textContent);
      else if (act === 'end') { c.last().focus({ preventScroll: true }); f.toEnd(); }
      else if (act === 'steps') { c.of.get(b).open(); }
      else if (act === 'yes' || act === 'no') c.of.get(b.closest('.s4-assistant-ask')).press(act === 'yes', !e.detail);
      else if (act === 'edit') c.edit(li);
      else if (act === 'back') li._s4back();
      else if (act === 'again') c.again(li);
      else if (act === 'copy') S4.util.copy(c.of.get(li).answer.text(), { done: c.words('copied') });
      else if (act) c.turnTo(li, act === 'later' ? 1 : -1);
      else { var a = c.of.get(li).answer, n = +b.dataset.source; S4.util.emit(b, 's4-source', { source: a.sources[n - 1], n: n }); }
    }, on);
    return function () { sized.disconnect(); clearTimeout(c.saying); c.saying = 0; };
  });
})();
