/* Waiting for a page to hold still, on the page's own clock (issue #30, decision 0119). Shared by the page checker
   (check.mjs), its audits and every suite in tests/. Runs in Node with a Playwright page:

     await quiet(page);              // after an action: until nothing the action started is still on its way
     await until(page, fn, arg);     // a state check: until fn(arg) is true in the page (false after the limit, never throws)

   A fixed sleep is a guess about how fast the runner is: too short on a loaded runner (a race, a red run that is no bug),
   too long everywhere else. quiet() waits for what the page itself is doing instead:
     - no animation or transition is running or about to run (paused ones, as the scrubber and the mid-motion check hold
       them, and loops, which never end, do not count);
     - no timer the page set for a second or less is still to fire (Orion's motion ends by a timer at its end time, the rail's fallback looks again after its width; a timer of more than a
       second is a delay the person waits for, a snackbar's or a tooltip's, and is not waited on);
     - no clipboard write, fetch, or script or stylesheet the page added is on its way, and no font is loading;
     - and that held for `frames` frames in a row (what a click starts in the next frame, a ResizeObserver, a rAF, is seen).
   The timers are counted by a small wrapper round setTimeout and clearTimeout, put in by an init script on the page's
   context the first time quiet() runs (and into the page that is already open), so every later page of that context is
   counted from its first script. It changes nothing the page does: every call goes through to the browser's own timer
   (the mid-motion check alone holds the page's own time, q.pass below).
   The limit (`timeout`, 5s by default) is a ceiling, never a pause: quiet() returns as soon as the page holds still, and
   false if it never does (a page that keeps a short timer going for ever); the check that follows then reads what is there.
   S4_QUIET_DEBUG=1 prints each wait that hit its ceiling and what was still going. */

/* in the page: the timer count, and what is still on its way (installed once; a second install is a no-op) */
export function track() {
  if (window.__s4quiet && window.__s4quiet.busy) return;
  const q = window.__s4quiet = { timers: new Map(), n: 0 };
  const set = window.setTimeout, clear = window.clearTimeout, every = window.setInterval;
  /* the page's own time (round 162): a live log, a clock or a feed writes on while a motion's pictures are taken, and its new line read as
     something the motion dropped. pass(false) holds what was set going before it: an interval skips its turns, a timeout that comes due
     waits. What is set after it, by the press and the motion themselves, runs as always, so a fault of theirs still shows. */
  let born = 0, held = 0; const due = [];
  q.pass = function (on) { if (!on) held = ++born; else { held = 0; for (const f of due.splice(0)) if (!f.off) f(); } };
  window.setInterval = function (fn) {
    const args = [].slice.call(arguments), at = born;
    if (typeof fn === 'function') args[0] = function () { if (!(at < held)) return fn.apply(this, arguments); };
    return every.apply(window, args);
  };
  window.setTimeout = function (fn, ms) {
    const d = +ms || 0;
    if (typeof fn !== 'function') return set.apply(window, arguments);
    const args = [].slice.call(arguments, 2), at = born;
    const id = set.call(window, function () { q.timers.delete(id); const go = () => fn.apply(window, args); if (!(at < held)) return go(); go.id = id; due.push(go); }, ms);
    if (d <= 1000) q.timers.set(id, d);
    return id;
  };
  window.clearTimeout = function (id) { q.timers.delete(id); for (const f of due) if (f.id === id) f.off = true; return clear.apply(window, arguments); };
  /* work the page started that ends on its own: a clipboard write, a fetch, a script or stylesheet it added (the color engine
     a seed loads on demand), until each settles */
  q.work = new Map();   /* what, since when: anything older than 5s is not waited on (a load that never says it ended) */
  const wait = (p) => { if (p && p.then) { q.work.set(p, performance.now()); const done = () => q.work.delete(p); p.then(done, done); } return p; };
  try { const c = navigator.clipboard; if (c) for (const k of ['write', 'writeText']) if (typeof c[k] === 'function') { const f = c[k]; Object.defineProperty(c, k, { configurable: true, writable: true, value: function () { return wait(f.apply(c, arguments)); } }); } } catch (e) { /* no clipboard here */ }
  if (typeof window.fetch === 'function') { const f = window.fetch; window.fetch = function () { return wait(f.apply(window, arguments)); }; }
  const loading = (n) => {
    if (n.nodeType !== 1 || !(n.matches('script[src]') || n.matches('link[rel~="stylesheet"][href]'))) return;
    if (document.readyState === 'loading' || (n.tagName === 'LINK' && n.sheet)) return;   /* the page's own markup is the load event's */
    q.work.set(n, performance.now()); const done = () => q.work.delete(n); n.addEventListener('load', done, { once: true }); n.addEventListener('error', done, { once: true });
  };
  try { new MutationObserver((list) => { for (const m of list) for (const n of m.addedNodes) loading(n); }).observe(document, { childList: true, subtree: true }); } catch (e) { /* no document yet */ }
  /* null when nothing is on its way, else what is */
  q.busy = function () {
    for (const a of document.getAnimations()) {
      try {
        if (a.playState !== 'running' && !a.pending) continue;
        if (a.transitionProperty === '--_s4-bar') continue;   /* a scrollbar's paint fading (decision 0134): nothing waits on it */
        if (a.timeline && a.timeline !== document.timeline) continue;   /* led by the scroll (decision 0148): it stands still while nobody scrolls */
        const t = a.effect && a.effect.getComputedTiming();
        if (!t || t.endTime === Infinity || t.iterations === Infinity) continue;
        const e = a.effect.target, c = e && typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '';
        return `animation ${a.animationName || a.transitionProperty || a.id || 'by script'} on ${e ? e.tagName.toLowerCase() + c : 'nothing'}`;
      } catch (e) { /* gone */ }
    }
    if (q.timers.size) return `${q.timers.size} timer(s) of ${[...q.timers.values()].join('/')}ms`;
    const now = performance.now(), work = [...q.work.values()].filter((t) => now - t < 5000).length;
    if (work) return `${work} load(s) or write(s) on their way`;
    if (document.fonts && document.fonts.status === 'loading') return 'fonts loading';
    return null;
  };
  /* the same wait from inside the page (a check that runs in page.evaluate): resolves true once nothing has been on its way
     for `frames` frames in a row, false at the limit */
  q.idle = function (frames, max) {
    frames = frames || 2; max = max || 5000;
    return new Promise(function (r) {
      let n = 0; const t0 = performance.now();
      const f = function () { n = q.busy() ? 0 : n + 1; if (n >= frames) r(true); else if (performance.now() - t0 > max) r(false); else requestAnimationFrame(f); };
      requestAnimationFrame(f);
    });
  };
}
const INIT = `(${track})();`;
/* in the page: true once nothing has been on its way for `frames` frames in a row */
function calm(frames) {
  const q = window.__s4quiet;
  if (!q || !q.busy) return true;   /* not counted (a page that replaced the document): nothing to wait on */
  q.n = q.busy() ? 0 : q.n + 1;
  return q.n >= frames;
}
export function busy() { return window.__s4quiet && window.__s4quiet.busy ? window.__s4quiet.busy() : null; }

export const stats = { waits: 0, ceilings: 0 };
const armed = new WeakSet();
/* the timer count on a context: from its next page on, and in this page now */
export async function arm(page) {
  const ctx = page.context();
  if (!armed.has(ctx)) { armed.add(ctx); await ctx.addInitScript(INIT).catch(() => {}); }
  await page.evaluate(track).catch(() => {});
}

export async function quiet(page, { timeout = 5000, frames = 2 } = {}) {
  stats.waits++;
  await arm(page);
  const ok = await page.evaluate(() => { if (window.__s4quiet) window.__s4quiet.n = 0; }).then(
    () => page.waitForFunction(calm, frames, { timeout, polling: 'raf' }).then(() => true, () => false), () => false);
  if (!ok) {
    stats.ceilings++;
    if (typeof process !== 'undefined' && process.env.S4_QUIET_DEBUG) console.error(`    (quiet: still going after ${timeout}ms: ${await page.evaluate(busy).catch(() => 'page gone')} on ${page.url()})`);
  }
  return ok;
}

/* a page just loaded: its fonts in, then quiet (what a fixed wait after goto guessed at) */
export async function ready(page, opts) {
  await page.evaluate(() => (document.fonts ? document.fonts.ready.then(() => 0) : 0)).catch(() => {});
  return quiet(page, opts);
}

/* a state check: true once fn(arg) holds in the page, false after the limit */
export function until(page, fn, arg, timeout = 5000) {
  return page.waitForFunction(fn, arg, { timeout }).then(() => true, () => false);
}

/* one painted frame (or two): what a held animation shows has reached the screen */
export function frame(page, n = 1) {
  return page.evaluate((n) => new Promise((r) => { const f = () => (--n <= 0 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
}

/* S4_QUIET_DEBUG: how many waits there were, and how many reached their limit, when the run ends */
if (typeof process !== 'undefined' && process.env && process.env.S4_QUIET_DEBUG) process.on('exit', () => { if (stats.waits) console.error(`(quiet: ${stats.waits} waits, ${stats.ceilings} reached their limit)`); });
