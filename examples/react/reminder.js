/* A part that comes later. React takes it over from the server's page (or draws it) after Orion has started, so its outermost element carries
   ...later (orion.js): Orion leaves it alone until React has it. */
import { createElement as h, useState } from 'react';
import { later, useS4 } from './orion.js';

const DAYS = ['Monday', 'Wednesday', 'Friday'];
export default function Reminder() {
  const [on, setOn] = useState(false), [day, setDay] = useState('Friday');
  const toggle = useS4('s4-change', (d) => setOn(d.value));
  return h('section', { className: 's4-card', id: 'reminder', ...later }, h('div', { className: 's4-card-body' },
    h('button', { className: 's4-button', type: 'button', id: 'remind', ref: toggle, 'data-toggle': '', 'data-variant': 'tonal', 'aria-pressed': on }, h('span', { className: 's4-icon', 'data-icon': 'notifications', 'aria-hidden': true }), 'Remind Me'),
    /* drawn only sometimes: nothing more to do for it */
    on && h('div', { className: 's4-text-field' }, h('label', { htmlFor: 'day' }, 'Day'),
      h('select', { id: 'day', value: day, onChange: (e) => setDay(e.target.value) }, DAYS.map((d) => h('option', { key: d }, d)))),
    h('p', { id: 'reminds' }, on ? `Every ${day}` : 'No reminder')));
}
