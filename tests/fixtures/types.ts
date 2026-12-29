/* The types an app written in TypeScript leans on (tests/modules.mjs, decision 0151). A line under @ts-expect-error must be wrong. */
import { S4, type ChangeDetails, type FilterState, type S4Change, type Table, type TreeNode } from 'orion';
import again from 'orion/core';
import 'orion/packs/data';
import 'orion/words/de';
import 'orion/icons/app';

const el = document.querySelector('.s4-slider')!, form = document.querySelector('form')!;
S4.start().then((o) => o.version.split('.'));
S4.theme({ seed: '#0b57d0', mode: 'dark', corners: 'soft', contrast: 'high', save: 'my-app' });
S4.theme({ mode: 'dark' }, el);
const mode: 'system' | 'light' | 'dark' = S4.theme().mode;
// @ts-expect-error a mode that is not one
S4.theme({ mode: 'dim' });
// @ts-expect-error the page's contrast is not a region's
S4.theme({ contrast: 1 }, el);
S4.snackbar('Saved').dismiss(); S4.snackbar({ text: 'Archived', undo: () => {} });
// @ts-expect-error text is needed
S4.snackbar({ action: 'Undo' });

/* events: known on any element and on document */
el.addEventListener('s4-change', (e) => { const v: number = e.detail.value; void v; });
el.addEventListener('s4-change', ((e: S4Change<'slider'>) => { e.detail.value.toFixed(1); }) as EventListener);
document.addEventListener('s4-theme', (e) => e.detail.mode);
document.addEventListener('s4-command', (e) => { e.preventDefault(); void e.detail.command; });
const tabs = (d: ChangeDetails['tabs']) => d.panel?.id ?? d.value;
// @ts-expect-error a slider holds a number
const words: ChangeDetails['slider'] = { value: 'nine' };
const state = (d: ChangeDetails['filter']): FilterState => d.value;
form.addEventListener('s4-submit', (e) => { e.preventDefault(); void e.detail.values; });

const t: Table = S4.table(document.querySelector('table')!, { cell: { total: (v: number) => v.toFixed(2) } });
t.setRows([{ id: 1, total: 3 }]); t.sort('total', 'descending'); t.select('all'); const ids: string[] = t.selection();
const nodes: TreeNode[] = [{ label: 'Files', children: [{ label: 'a.txt' }] }]; S4.tree.render(el, nodes);
S4.chart(el, { labels: ['a'], series: [{ name: 'x', values: [1, null] }] });
S4.commands.add({ label: 'Save', shortcut: 'mod+s', run: () => {}, enabled: () => true });
S4.app.go(el, 'home').then((there) => there === true);
again.register('mine', '.mine', (node: HTMLElement, signal) => { document.addEventListener('scroll', () => {}, { signal }); });
S4.words('de', { 'Clear All': 'Alles verwerfen' }); S4.words({ '{n} Rows': { one: '{n} Zeile', other: '{n} Zeilen' } });
S4.util.words(el)('Remove {name}', { name: 'x' }).trim();
window.S4.dialog.open('ask', { from: el });
export { mode, tabs, words, state, ids };
