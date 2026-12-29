/* Orion in React with no build step: h is React.createElement. JSX says the same: <button className="s4-button">Add</button>.
   React owns the markup and the state; Orion gives the look, the behaviour and the drawing. Nothing here is written by both. */
import { createElement as h, lazy, Suspense, useState, useCallback, useEffect } from 'react';
import { S4, useOrion, useS4, useDraw } from './orion.js';

/* a part that is loaded when it is needed (reminder.js); a server streams it after the rest of the page */
const Reminder = lazy(() => import('./reminder.js'));
const KINDS = ['Travel', 'Meals', 'Office'];
const FIRST = [
  { id: 1, what: 'Train to Leeds', kind: 'Travel', amount: 64 },
  { id: 2, what: 'Lunch with Mara', kind: 'Meals', amount: 31 },
  { id: 3, what: 'Printer paper', kind: 'Office', amount: 18 },
];
const money = (n) => new Intl.NumberFormat('en', { style: 'currency', currency: 'USD' }).format(n);
const Icon = ({ name }) => h('span', { className: 's4-icon', 'data-icon': name, 'aria-hidden': true });

/* a form of controlled fields: Orion draws a list for the select and buttons for the number, and React still hears every change */
function Add({ onAdd }) {
  const [what, setWhat] = useState(''), [kind, setKind] = useState('Travel'), [amount, setAmount] = useState('20'), [billable, setBillable] = useState(true);
  const form = useS4('s4-submit', (d, e) => {
    e.preventDefault();
    onAdd({ what, kind, amount: Number(amount), billable }); setWhat(''); setAmount('20');
  });
  return h('form', { className: 's4-form', id: 'add', ref: form, noValidate: true },
    h('div', { className: 's4-text-field' }, h('label', { htmlFor: 'what' }, 'What For'),
      h('input', { id: 'what', name: 'what', required: true, value: what, onChange: (e) => setWhat(e.target.value) })),
    h('div', { className: 's4-text-field' }, h('label', { htmlFor: 'kind' }, 'Kind'),
      h('select', { id: 'kind', name: 'kind', value: kind, onChange: (e) => setKind(e.target.value) }, KINDS.map((k) => h('option', { key: k }, k)))),
    h('div', { className: 's4-text-field' }, h('label', { htmlFor: 'amount' }, 'Amount'),
      h('input', { id: 'amount', name: 'amount', type: 'number', min: 1, value: amount, onChange: (e) => setAmount(e.target.value) })),
    h('label', { className: 's4-switch' }, h('input', { type: 'checkbox', role: 'switch', checked: billable, onChange: (e) => setBillable(e.target.checked) }), h('span', { className: 's4-switch-track' }, h('span', { className: 's4-switch-handle' })), 'Billable'),
    h('p', { id: 'echo' }, `${what || 'Nothing'}, ${kind}, ${amount || 'no amount'}, ${billable ? 'billable' : 'not billable'}`),
    h('div', { className: 's4-form-actions' }, h('button', { className: 's4-button', type: 'submit' }, 'Add Expense')));
}

/* rows that come and go are React's; their order, look and phone layout are the table's */
function Table({ rows, onRemove }) {
  return h('div', { className: 's4-table-wrap' }, h('table', { className: 's4-table', id: 'rows' },
    h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'What For'), h('th', { scope: 'col' }, 'Kind'), h('th', { scope: 'col', className: 's4-num' }, 'Amount'), h('th', { scope: 'col' }, h('span', { className: 's4-visually-hidden' }, 'Remove')))),
    h('tbody', null, rows.map((r) => h('tr', { key: r.id }, h('td', { 'data-label': 'What For' }, r.what), h('td', { 'data-label': 'Kind' }, r.kind), h('td', { 'data-label': 'Amount', className: 's4-num' }, money(r.amount)),
      h('td', null, h('button', { className: 's4-icon-button', type: 'button', 'aria-label': `Remove ${r.what}`, onClick: () => onRemove(r) }, h(Icon, { name: 'delete' }))))))));
}

/* Orion draws the chart inside a figure whose own children never change */
function Chart({ rows }) {
  const totals = KINDS.map((k) => rows.filter((r) => r.kind === k).reduce((sum, r) => sum + r.amount, 0));
  const ref = useDraw((el) => { S4.chart(el, { labels: KINDS, series: [{ name: 'Spending', values: totals }] }); }, [totals.join()]);
  return h('figure', { className: 's4-chart', id: 'chart', ref, 'data-type': 'column', 'data-format': 'currency:USD', 'data-name': 'Spending' }, h('figcaption', { className: 's4-chart-title' }, 'Spending by Kind'));
}

/* a dialog is drawn while it is asked for: it opens as it comes, and says which answer closed it */
function Ask({ row, onAnswer }) {
  const closed = useS4('s4-close', (d) => onAnswer(d.value === 'remove'));
  const ref = useCallback((el) => { closed(el); if (el && !el.open) S4.dialog.open(el); }, [closed]);
  return h('dialog', { className: 's4-dialog', id: 'ask', ref, 'aria-labelledby': 'ask-title' },
    h('h2', { className: 's4-dialog-headline', id: 'ask-title' }, `Remove ${row.what}?`),
    h('div', { className: 's4-dialog-content' }, h('p', null, `${money(row.amount)} leaves this month's report.`)),
    h('div', { className: 's4-dialog-actions' },
      h('button', { className: 's4-button', type: 'button', 'data-variant': 'tonal', 'data-close': 'keep' }, 'Keep Expense'),
      h('button', { className: 's4-button', type: 'button', 'data-color': 'error', 'data-close': 'remove' }, 'Remove Expense')));
}

/* the theme is Orion's own state: the switch says what the person chose, and Orion does the rest */
function Mode() {
  const [mode, setMode] = useState('system');
  const ref = useS4('s4-change', (d) => { setMode(d.value); S4.theme({ mode: d.value }); });
  return h('div', { className: 's4-button-group', id: 'mode', ref, 'data-connected': '', 'data-select': 'single', role: 'group', 'aria-label': 'Theme' },
    [['system', 'System'], ['light', 'Light'], ['dark', 'Dark']].map(([value, label]) => h('button', { key: value, type: 'button', className: 's4-button', value, 'aria-pressed': mode === value }, label)));
}

export function App() {
  useOrion();
  const [rows, setRows] = useState(FIRST), [asked, setAsked] = useState(null), [charted, setCharted] = useState(true);
  const chart = useS4('s4-change', (d) => setCharted(d.value));
  /* the button that asked went with its row: the keyboard goes to the page's main part, never to nowhere */
  useEffect(() => { if (document.activeElement === document.body && asked === null && rows !== FIRST) S4.util.land(); }, [asked, rows]);
  return h('main', { className: 'page' },
    h('header', { className: 'top' }, h('h1', { className: 's4-headline-medium' }, 'Expenses'), h(Mode)),
    h('section', { className: 's4-card' }, h('div', { className: 's4-card-body' }, h(Add, { onAdd: (r) => setRows((all) => [...all, { ...r, id: Date.now() }]) }))),
    h('section', { className: 's4-card' }, h('div', { className: 's4-card-body' }, h('p', { id: 'count' }, `${rows.length} expenses`), h(Table, { rows, onRemove: setAsked }))),
    h('button', { className: 's4-button', type: 'button', id: 'charted', ref: chart, 'data-toggle': '', 'data-variant': 'tonal', 'aria-pressed': charted }, 'Show Chart'),
    charted && h('section', { className: 's4-card' }, h('div', { className: 's4-card-body' }, h(Chart, { rows }))),
    h(Suspense, { fallback: h('p', { id: 'waiting' }, 'Loading…') }, h(Reminder)),
    asked && h(Ask, { row: asked, onAnswer: (yes) => { if (yes) setRows((all) => all.filter((r) => r !== asked)); setAsked(null); } }));
}
