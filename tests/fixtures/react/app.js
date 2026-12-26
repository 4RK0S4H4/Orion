/* Orion under a framework that owns the page's nodes (tests/lifecycle.mjs): real React components in Orion's markup. Each case is
   drawn, changed from state (s), changed back and taken away; React throws, or its text stays old, when a script has moved, wrapped
   or replaced what React drew. No build step: h is React.createElement. */
(function () {
  var h = React.createElement, useState = React.useState, flush = React.flushSync, LOG = [], log = function (m) { LOG.push(m); };
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }, q = function (r, s) { return r.querySelector(s); }, no = function () {};
  function Icon(p) { return h('span', { className: 's4-icon', 'data-icon': p.n }); }
  function field(id, label, input, extra) { return h('div', Object.assign({ className: 's4-text-field' }, extra), h('label', { htmlFor: id }, label), input); }
  function group(a) { return h('div', { className: 's4-button-group', 'data-connected': '', 'aria-label': 'View' }, a); }
  function press(on, t, v) { return h('button', { key: t, value: v, 'aria-pressed': !!on }, t); }
  function table(rows, attr) { return h('table', { key: 't', className: 's4-table' }, h('caption', null, 'Bills'), h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'Payee'))), h('tbody', null, rows.map(function (r) { return h('tr', { key: r }, h('td', null, r)); }))); }
  /* name: [draw(s), look(root) -> what the page shows while s is on, what that must be] */
  var CASES = {
    'an icon changes': [function (s) { return h('button', { className: 's4-icon-button', 'aria-label': 'Go' }, h(Icon, { n: s ? 'close' : 'add' })); }, function (r) { var a = q(r, '.s4-icon').innerHTML, t = document.createElement('div'); t.innerHTML = '<span class="s4-icon" data-icon="close"></span>'; document.body.appendChild(t); return wait(60).then(function () { var b = t.firstChild.innerHTML; t.remove(); return a && a === b ? 'close' : 'old'; }); }, 'close'],
    'the words of a menu change': [function (s) { return h('div', { className: 's4-menu', id: 'mx' }, h('button', { className: 's4-menu-item' }, s ? 'Two' : 'One')); }, function (r) { return q(r, '.s4-menu-item').textContent; }, 'Two'],
    'a button group follows the state': [function (s) { return group([press(!s, 'Day', 'a'), press(s, s ? 'Weeks' : 'Week', 'b')]); }, function (r) { return Array.prototype.map.call(r.querySelectorAll('button'), function (b) { return b.textContent + b.getAttribute('aria-pressed'); }).join(); }, 'Dayfalse,Weekstrue'],
    'an option leaves a button group': [function (s) { return group([press(1, 'Day'), s ? null : press(0, 'Week'), press(0, 'Month')]); }, function (r) { return r.querySelectorAll('button').length; }, 2],
    'a tab leaves': [function (s) { return h('div', { className: 's4-tabs', role: 'tablist', 'aria-label': 'Bill' }, h('button', { className: 's4-tab', role: 'tab', 'aria-selected': true }, s ? 'All' : 'Details'), s ? null : h('button', { className: 's4-tab', role: 'tab', 'aria-selected': false }, 'Payments')); }, function (r) { return q(r, '.s4-tab').textContent; }, 'All'],
    'a field gets an error': [function (s) { return field('q', 'Name', h('input', { id: 'q', defaultValue: 'x' }), { 'data-error': s ? 'Too short.' : undefined }); }, function (r) { return r.textContent.indexOf('Too short.') >= 0; }, true],
    'the options of a select change': [function (s) { return field('sl', 'Pick', h('select', { id: 'sl', value: s ? 'c' : 'a', onChange: no }, (s ? ['a', 'c'] : ['a', 'b']).map(function (o) { return h('option', { key: o }, o); }))); }, function (r) { return q(r, '.s4-text-field-select').textContent.trim(); }, 'c'],
    'a select leaves': [function (s) { return h('div', null, h('p', null, 'k'), s ? null : field('s2', 'Pick', h('select', { id: 's2' }, h('option', null, 'a'))), h('p', null, 'z')); }],
    'a textarea leaves': [function (s) { return h('div', null, s ? null : field('ta', 'Note', h('textarea', { id: 'ta' })), h('p', null, 'z')); }],
    'a date field leaves': [function (s) { return h('div', null, s ? null : field('dt', 'Due', h('input', { type: 'date', id: 'dt' })), h('p', null, 'z')); }],
    'a bare table leaves': [function (s) { return h('div', null, s ? null : table(['One']), h('p', null, 'z')); }],
    'something comes before a bare table': [function (s) { return h('div', null, s ? h('p', { key: 'n' }, 'new') : null, table(['One'])); }, function (r) { return q(r, 'p') && q(r, 'p').nextElementSibling.tagName; }, 'TABLE'],
    'the rows of a table change': [function (s) { return h('div', { className: 's4-table-wrap' }, table(s ? ['Two', 'Three'] : ['One', 'Two'])); }, function (r) { return q(r, 'tbody').textContent; }, 'TwoThree'],
    'the words of an open dialog change': [function (s) { return h('dialog', { className: 's4-dialog', id: 'dg', 'aria-label': 'Question' }, s ? 'Two words' : 'One word', h('div', { className: 's4-dialog-actions' }, h('button', { className: 's4-button' }, 'OK'))); }, function (r) { return q(r, 'dialog').textContent; }, 'Two wordsOK', function () { S4.dialog.open(document.getElementById('dg')); }],
    'an open dialog leaves': [function (s) { return h('div', null, s ? null : h('dialog', { className: 's4-dialog', id: 'd2', 'aria-label': 'Question' }, h('p', null, 'x')), h('p', null, 'z')); }, function () { return document.documentElement.hasAttribute('data-s4-modal') || document.activeElement === document.body && 'body'; }, false, function () { S4.dialog.open(document.getElementById('d2')); }],
    'an open menu leaves': [function (s) { return h('div', null, h('button', { id: 'mb', className: 's4-button', 'data-menu': 'mo' }, 'More'), s ? null : h('div', { className: 's4-menu', id: 'mo' }, h('button', { className: 's4-menu-item' }, 'One'))); }, null, null, function () { document.getElementById('mb').click(); }],
    'a chart leaves': [function (s) { return h('div', null, s ? null : h('div', { className: 's4-chart', id: 'ch' }), h('p', null, 'z')); }, null, null, function () { S4.chart(document.getElementById('ch'), { labels: ['a'], series: [{ name: 'x', values: [1] }] }); }],
    'the title in the bar changes': [function (s) { return h('div', { className: 's4-app' }, h('header', { className: 's4-top-app-bar' }, h('h1', { className: 's4-app-bar-title' }, s ? 'Two' : 'One')), h('main', null, 'm')); }, function (r) { return q(r, '.s4-app-bar-title').textContent; }, 'Two'],
    'a chip leaves': [function (s) { return h('div', { className: 's4-chips' }, h('button', { className: 's4-chip', 'aria-pressed': false }, 'A'), s ? null : h('button', { className: 's4-chip', 'aria-pressed': true }, 'B')); }],
    'a number field follows the state': [function (s) { return field('nf', 'Copies', h('input', { id: 'nf', type: 'number', value: s ? 5 : 1, onChange: no })); }, function (r) { return q(r, 'input').value; }, '5'],
    'a slider follows the state': [function (s) { return h('div', { className: 's4-slider' }, h('input', { type: 'range', min: 0, max: 10, 'aria-label': 'Volume', value: s ? 9 : 1, onChange: no })); }, function (r) { return q(r, '.s4-slider').style.getPropertyValue('--_value') + ' ' + q(r, '.s4-slider-value').textContent; }, null]
  };
  function Catch() { React.Component.apply(this, arguments); this.state = {}; }
  Catch.prototype = Object.create(React.Component.prototype); Catch.prototype.constructor = Catch;
  Catch.getDerivedStateFromError = function () { return { e: 1 }; };
  Catch.prototype.componentDidCatch = function (e) { log(e.name + ': ' + e.message.slice(0, 160)); };
  Catch.prototype.render = function () { return this.state.e ? null : this.props.children; };

  /* -> { name: { log: what React said, shown, want, left: what stayed in the page } } */
  window.runCases = async function () {
    var out = {};
    for (var name of Object.keys(CASES)) {
      var c = CASES[name], host = document.createElement('div'), set, o = out[name] = { want: c[2] }; LOG = [];
      document.getElementById('root').appendChild(host);
      var root = React.createRoot(host, { onCaughtError: no, onUncaughtError: function (e) { log(e.message.slice(0, 160)); } });
      var One = function () { var x = useState(false); set = x[1]; return c[0](x[0]); };
      try {
        flush(function () { root.render(h(React.StrictMode, null, h(Catch, null, h(One)))); }); await wait(150);
        if (c[3]) { c[3](); await wait(400); }
        flush(function () { set(true); }); await wait(300);
        if (c[1]) o.shown = await c[1](host);
        flush(function () { set(false); }); await wait(200);
        flush(function () { root.unmount(); }); await wait(60);
      } catch (e) { log('threw ' + e.message.slice(0, 160)); }
      o.log = LOG; o.left = host.innerHTML.slice(0, 120); host.remove();
    }
    return out;
  };

  /* typing, picking and ticking reach React's own handlers, once each */
  window.Controls = function () {
    var a = useState('4'), b = useState({}), c = useState('a'), said = window.SAID = window.SAID || [];
    var tick = function (k) { return function (e) { said.push(k + e.target.checked); var n = Object.assign({}, b[0]); n[k] = e.target.checked; b[1](n); }; };
    return h('div', { id: 'controls' },
      field('n1', 'Copies', h('input', { id: 'n1', type: 'number', value: a[0], onChange: function (e) { said.push('n' + e.target.value); a[1](e.target.value); } })),
      field('s1', 'Pick', h('select', { id: 's1', value: c[0], onChange: function (e) { said.push('s' + e.target.value); c[1](e.target.value); } }, h('option', { value: 'a' }, 'Apple'), h('option', { value: 'b' }, 'Pear'))),
      h('div', { className: 's4-table-wrap' }, h('table', { className: 's4-table', id: 'pick' }, h('thead', null, h('tr', null, h('th', { 'data-check': '' }, h('label', { className: 's4-checkbox' }, h('input', { type: 'checkbox', 'aria-label': 'Select All', readOnly: true }), h('span', { className: 's4-checkbox-box' }))), h('th', { scope: 'col' }, 'Payee'))),
        h('tbody', null, ['x', 'y'].map(function (k) { return h('tr', { key: k }, h('td', { 'data-check': '' }, h('label', { className: 's4-checkbox' }, h('input', { type: 'checkbox', 'aria-label': 'Select ' + k, checked: !!b[0][k], onChange: tick(k) }), h('span', { className: 's4-checkbox-box' }))), h('td', null, k)); })))));
  };
  window.mountControls = function () { window.controls = React.createRoot(document.getElementById('root')); flush(function () { controls.render(h(React.StrictMode, null, h(window.Controls))); }); };

  /* a page a server wrote, taken over by React: Orion waits for it (data-s4-start="manual"), then S4.start() */
  window.hydrate = function () {
    var said = [];
    React.hydrateRoot(document.getElementById('ssr'), h('div', { className: 's4-app' }, h('header', { className: 's4-top-app-bar' }, h('h1', { className: 's4-app-bar-title' }, 'One')),
      h('nav', { className: 's4-nav-bar', 'aria-label': 'Main' }, h('a', { className: 's4-nav-item', href: '#a', 'aria-current': 'page' }, h(Icon, { n: 'home' }), h('span', { className: 's4-nav-label' }, 'A'))),
      h('main', null, field('hq', 'Name', h('input', { id: 'hq' })), group([press(1, 'Day')]))), { onRecoverableError: function (e) { said.push(e.message.slice(0, 160)); } });
    return wait(300).then(function () { S4.start(); return wait(200); }).then(function () { return said; });
  };
})();
