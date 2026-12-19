/* Memoized color engine for the contrast sweeps (round 126). check:accent, check:glass and check:charts ask Material Color
   Utilities for the same scheme and palettes again and again (one seed, variant and mode in several proofs); each scheme
   takes tens of milliseconds. memoColor(M3) returns the same engine with scheme() and palettes() remembered by their
   arguments. Both are pure, so every answer is the one the engine would give; each call still gets its own copy, so a
   caller that adds keys to a scheme (the color kit's tinted mode does) never changes what the next caller sees.
   The slow part can also run on worker threads first: prefill() (schemes a check will ask for) and kitSchemes() (the kit's
   schemes with their chart series). Each thread runs the very same engine source, so its answers are the same plain colors
   and numbers; the check reads them in its own order, unchanged.
   Only the checks use this: the build and the browser run the engine as it is. */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import vm from 'node:vm';

const key = (a) => a.join('\u0000');
export function memoColor(M3) {
  const schemes = new Map(), palettes = new Map();
  const copyPal = (p) => ({ ...p, tones: [...p.tones], rows: Object.fromEntries(Object.entries(p.rows).map(([k, v]) => [k, [...v]])) });
  return {
    ...M3,
    scheme(...a) { const k = key(a); if (!schemes.has(k)) schemes.set(k, M3.scheme(...a)); return { ...schemes.get(k) }; },
    palettes(...a) { const k = key(a); if (!palettes.has(k)) palettes.set(k, M3.palettes(...a)); return copyPal(palettes.get(k)); },
    /* source: the engine's script, exactly as the caller ran it; calls: the scheme() arguments, [[seed, variant, dark, contrast], ...] */
    async prefill(source, calls) {
      const todo = calls.filter((a) => !schemes.has(key(a)));
      const got = await onThreads({ task: 'scheme', source }, todo, (a) => a[0]);
      todo.forEach((a, i) => schemes.set(key(a), got[i]));
    },
  };
}

/* kit.schemeFor for many configs at once (check:charts asks for about 560 seeded schemes, each with its own series search;
   one after another they were most of the check). jobs: [[dark, contrast, cfg], ...]; each thread loads the kit exactly as
   loadKit(T, memoColor) does; the answers come back in the order of jobs. */
export const kitSchemes = (T, jobs) => onThreads({ task: 'kit', T }, jobs, (j) => j[2].seed);

/* items shared out over as many threads as the machine has, those with the same group (a seed) on one thread, where
   memoColor reuses what they share; the answers in the order of items */
async function onThreads(setup, items, group) {
  const n = Math.max(1, Math.min(availableParallelism(), items.length)), out = new Array(items.length);
  const groups = [...new Set(items.map(group))], bucket = items.map((it) => groups.indexOf(group(it)) % n);
  await Promise.all(Array.from({ length: n }, (_, b) => new Promise((ok, no) => {
    const mine = items.map((it, i) => i).filter((i) => bucket[i] === b);
    if (!mine.length) return ok();
    const w = new Worker(new URL(import.meta.url), { workerData: { colorMemo: true, ...setup, items: mine.map((i) => items[i]) } });
    w.once('message', (list) => { list.forEach((s, k) => { out[mine[k]] = s; }); ok(); });
    w.once('error', no);
    w.once('exit', (code) => { if (code) no(new Error(`a color worker stopped with code ${code}`)); });
  })));
  return out;
}
if (!isMainThread && workerData && workerData.colorMemo) {
  const { task, items } = workerData;
  if (task === 'kit') {
    const { loadKit } = await import('./build-series.mjs');
    const { kit } = loadKit(workerData.T, memoColor);
    parentPort.postMessage(items.map(([dark, c, cfg]) => kit.schemeFor(dark, c, cfg)));
  } else {
    const sb = { window: {} };
    vm.runInNewContext(workerData.source, sb);
    const M3 = memoColor(sb.window.M3Color);
    parentPort.postMessage(items.map((a) => M3.scheme(...a)));
  }
}
