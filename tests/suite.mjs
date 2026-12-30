#!/usr/bin/env node
/* Orion production suite (issue 41): every component page, every template, the showcase, the hub and the tokens
   page, in Chromium and WebKit, as a 390px dark phone and a 1280px light desktop (plus one reduced-motion pass); Chromium's
   1280 light desktop shows the classic scrollbars a Windows or Linux desktop draws (decision 0127).
   On each page it checks:
     load      no script errors, console errors or failed requests; no sideways scroll; every icon drawn; no link in the
               browser's own blue (decision 0127); no duplicate
               ids; every control has a name; every field has a label
     focus     no focus ring is cut off by a bar, a scrolling pane or the edge of the screen (issue 42)
     touch     at 390, nothing you tap is smaller than 24px (WCAG 2.2)
     use       it then uses the page: opens and closes every dialog, panel, menu, expand, page, inline confirm, accordion,
               tab, date picker and select, visits every view, hovers a tooltip. Each overlay must fit the screen, close
               with Escape and give focus back; nothing may be left open, stuck mid-animation or throw.
   Usage: node tests/suite.mjs [--browser=chromium|webkit|firefox] [--only=text] [--shots] [--workers=4] [--dials-only --dial-modes=phone-dark]
   Without --browser both run; a browser that is not installed fails the run in CI and is skipped (loudly) elsewhere.
   Playwright is the only dependency (npm i -D playwright && npx playwright install chromium webkit). */
import { readFileSync, readdirSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
import { sliderAudit } from '../skill/orion/scripts/slider.mjs';
import { switchAudit } from '../skill/orion/scripts/switch.mjs';
import { floatAudit } from '../skill/orion/scripts/floating.mjs';
import { knownClasses, silentAudit, windowAudit, edgeAudit, ringAudit } from '../skill/orion/scripts/silent.mjs';
import { linkAudit } from '../skill/orion/scripts/native.mjs';
import { midMotion, launchOptions, tapRing, fabRest } from '../skill/orion/scripts/midmotion.mjs';
import { quiet, ready, arm, frame, until as untilIn, stats as quietStats } from '../skill/orion/scripts/quiet.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.split('=')[1] : d; };
const ONLY = arg('only', ''), WORKERS = +arg('workers', 4), SHOTS = process.argv.includes('--shots');
const CI = !!process.env.CI;
/* --shard=i/n runs every n-th unit of work (a page run, a dial-preset run, a one-off check), counted in one fixed order, so n
   machines together run exactly the whole suite once (round 0084). --list prints the units a shard would run, one per line,
   and runs nothing: tests/shard.mjs proves the shards cover the whole list with no gap and no duplicate. */
const SHARD = (arg('shard', '1/1').match(/^(\d+)\/(\d+)$/) || []).slice(1).map(Number);
if (SHARD.length !== 2 || SHARD[0] < 1 || SHARD[0] > SHARD[1]) { console.error('--shard=i/n: i from 1 to n, e.g. --shard=2/4'); process.exit(2); }
const LIST = process.argv.includes('--list'), listed = [];
let unitNo = 0;
const mine = (label) => { const m = unitNo++ % SHARD[1] === SHARD[0] - 1; if (m && LIST) listed.push(label); return m && !LIST; };
const fakeBrowser = { close() {} };   /* --list walks the same code with nothing to launch */

let pw;
try { pw = await import('playwright'); } catch { try { pw = createRequire(resolve('x.js'))('playwright'); } catch { try { pw = createRequire(import.meta.url)('playwright'); } catch {} } }
if (!pw && !LIST) { console.error('Playwright is not installed: npm i -D playwright && npx playwright install chromium webkit'); process.exit(2); }

/* ---------- pages ---------- */
const pages = ['index.html', 'tokens/index.html', 'components/index.html', 'demo/index.html'];
for (const d of readdirSync(join(root, 'components'))) {
  const f = `components/${d}/${d}.html`;
  if (existsSync(join(root, f))) pages.push(f);
}
pages.push('components/base/themes.html');   /* themes on any container (issue 52) */
for (const f of readdirSync(join(root, 'templates'))) if (f.endsWith('.html')) pages.push('templates/' + f);
pages.push('explore/ideas.html', 'explore/degree-tracker.html');   /* the current quiz, in the Orion quiz UI (decision 0048) */
const DIALS_ONLY = process.argv.includes('--dials-only');
const targets = DIALS_ONLY ? [] : pages.filter((p) => !ONLY || p.includes(ONLY));

/* ---------- static server ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = join(root, p);
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
  res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = 'http://127.0.0.1:' + server.address().port;

/* ---------- checks that run inside the page ---------- */
function audit(opts) {
  const out = [];
  const vis = (el) => { if (!el.isConnected) return false; const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('[hidden], [inert]'); };
  const name = (el) => (el.getAttribute('aria-label') || '').trim() || (el.getAttribute('aria-labelledby') || '').split(/\s+/).map((id) => (document.getElementById(id) || {}).textContent || '').join(' ').trim() || (el.textContent || '').trim() || (el.getAttribute('title') || '').trim() || (el.querySelector && el.querySelector('img[alt]') ? el.querySelector('img[alt]').alt : '');
  const tag = (el) => { let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id; else if (el.className && typeof el.className === 'string') s += '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.'); const t = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24); return t ? `${s} "${t}"` : s; };
  const inPreview = (el) => !!el.closest('[data-s4-skip], iframe');

  /* sideways scroll */
  const ov = document.documentElement.scrollWidth - window.innerWidth;
  if (ov > 1) {
    const wide = [...document.querySelectorAll('body *')].filter((e) => vis(e) && e.getBoundingClientRect().right > window.innerWidth + 1 && !e.closest('[data-scroll], .s4-table-wrap, [style*="overflow"]')).slice(0, 3).map(tag);
    out.push(`sideways scroll: page is ${ov}px wider than the screen (${wide.join(', ')})`);
  }
  /* decision 0083: a table that hides columns to one side says so (the scroll-edge cue fades that side) */
  document.querySelectorAll('.s4-table-wrap').forEach((w) => {
    if (!vis(w) || inPreview(w) || w.scrollWidth - w.clientWidth <= 1 + Math.max(0, w.offsetWidth - w.clientWidth - 2 * w.clientLeft)) return;   /* within a reserved scrollbar gutter (table.js) */
    const side = Math.abs(w.scrollLeft) < 1 ? 'end' : 'start', cue = w.querySelector(`:scope > .s4-table-cue > [data-side="${side}"]`);
    const r = cue && cue.getBoundingClientRect();
    if (!cue || +getComputedStyle(cue).opacity < 0.5 || r.width < 8 || r.height < 8) out.push(`table ${tag(w)} hides ${w.scrollWidth - w.clientWidth}px of columns to its ${side} with no scroll-edge cue (decision 0083)`);
  });
  /* icons */
  document.querySelectorAll('.s4-icon[data-icon]').forEach((i) => { if (!i.querySelector('svg') && !inPreview(i)) out.push(`icon not drawn: "${i.dataset.icon}"`); });
  /* decision 0059: a button group sets a value or changes how the same thing is shown; tabs swap panels */
  const gname = (e) => (e.getAttribute('aria-label') || e.id || '').trim();
  document.querySelectorAll('.s4-button-group').forEach((g) => {
    if (inPreview(g)) return;
    const targets = new Set(); let why = g.matches('[role="tablist"]') ? 'it is a tablist' : '';
    [...g.children].filter((b) => b.matches('.s4-button, .s4-icon-button')).forEach((b) => {
      if (b.matches('[role="tab"]')) why = 'its options are tabs';
      if (b.matches('[data-view], [data-page-open]')) why = 'an option opens a view or a page';
      (b.getAttribute('aria-controls') || '').split(/\s+/).filter(Boolean).forEach((id) => {
        const t = document.getElementById(id); if (!t) return; targets.add(t);
        if (t.matches('[role="tabpanel"], .s4-tab-panel, .s4-view, .s4-subpage') || (t.hidden && !b.hasAttribute('aria-expanded'))) why = `an option controls the panel #${id}`;
      });
    });
    if (!why && targets.size > 1) why = `its options control ${targets.size} different regions`;
    if (why) out.push(`button group "${gname(g)}" swaps panels (${why}): if it swaps what is on the screen, it is tabs`);
  });
  document.querySelectorAll('.s4-tabs').forEach((l) => {
    if (inPreview(l)) return;
    const tabs = [...l.querySelectorAll('.s4-tab')], bare = tabs.filter((t) => { const id = t.getAttribute('aria-controls'); return !id || !document.getElementById(id); });
    if (tabs.length && bare.length) out.push(`tabs "${gname(l)}" without panels (${bare.length} of ${tabs.length}): if it changes a value or how the same thing is shown, it is a button group`);
  });
  /* decision 0064: a dialog asks a question the app cannot go on without. One with a single answer is something to read
     (a page, 0050) or a notice (a snackbar); one that holds a form is a task (in place, a floating panel or a page),
     unless its answer is destructive (typing a name to confirm a delete) */
  document.querySelectorAll('dialog.s4-dialog:not(.s4-palette)').forEach((d) => {
    const answers = new Set([...d.querySelectorAll('[data-close]')].map((b) => b.getAttribute('data-close')));
    if (answers.size < 2) out.push(`dialog "${d.id}" has ${answers.size ? 'one answer' : 'no answer'}: a dialog asks a question; something to read is a page, a notice is a snackbar (decisions 0050, 0064)`);
    const field = d.querySelector('input:not([type="checkbox"], [type="radio"], [type="hidden"]), textarea, select, [contenteditable="true"]');
    if (field && !d.querySelector('[data-close][data-color="error"]')) out.push(`dialog "${d.id}" holds a form: a task goes in place (.s4-expand), in a floating panel or on a page; a dialog only asks (decisions 0047, 0064)`);
  });
  /* duplicate ids */
  const seen = new Map();
  document.querySelectorAll('[id]').forEach((e) => { if (e.id && !e.closest('svg')) seen.set(e.id, (seen.get(e.id) || 0) + 1); });
  for (const [id, n] of seen) if (n > 1) out.push(`duplicate id "${id}" (${n} times)`);
  /* names and labels */
  document.querySelectorAll('button, a[href], [role="button"], [role="tab"], [role="menuitem"], summary').forEach((el) => { if (vis(el) && !name(el)) out.push(`control without a name: ${tag(el)}`); });
  document.querySelectorAll('input:not([type="hidden"]), select, textarea').forEach((el) => {
    if (el.getAttribute('aria-hidden') === 'true' || el.hasAttribute('data-s4-native')) return;   /* replaced by a labelled Orion control */
    if (!vis(el) && !el.closest('label')) return;
    const labelled = el.labels && el.labels.length || el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title') || el.getAttribute('placeholder');
    if (!labelled && !el.closest('[hidden]')) out.push(`field without a label: ${tag(el)}`);
  });
  /* touch targets on a phone: the tappable box, counting an enlarged ::after hit area */
  if (opts.phone) {
    /* decision 0063: a dense map of real things (seats, keys, calendar cells) marked data-dense is held to WCAG 2.5.8's
       spacing rule instead: each target drawn at least 18px, and 24px or more from the centre of its nearest neighbour */
    const dense = new Map();
    document.querySelectorAll('[data-dense]').forEach((map) => {
      const ts = [...map.querySelectorAll('button, a[href], input, [role="button"], [role="gridcell"][tabindex], [role="option"]')].filter((el) => vis(el) && !el.disabled && el.getAttribute('aria-disabled') !== 'true');
      ts.forEach((el) => dense.set(el, map));
      const c = ts.map((el) => { const r = el.getBoundingClientRect(); return { el, x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; });
      let small = 0, close = 0, worst = Infinity, tiny = Infinity;
      c.forEach((a) => {
        if (a.w < 18 || a.h < 18) { small++; tiny = Math.min(tiny, a.w, a.h); }
        const d = Math.min(...c.filter((b) => b !== a).map((b) => Math.hypot(a.x - b.x, a.y - b.y)));
        if (d < 24) { close++; worst = Math.min(worst, d); }
      });
      if (small) out.push(`dense map ${tag(map)}: ${small} target(s) drawn under 18px (${Math.round(tiny)}px)`);
      if (close) out.push(`dense map ${tag(map)}: ${close} target(s) closer than 24px to the next (${Math.round(worst)}px between centres)`);
    });
    document.querySelectorAll('button, a[href], input, select, summary, [role="button"], [role="tab"]').forEach((el) => {
      if (dense.has(el)) return;
      if (!vis(el) || el.disabled || el.getAttribute('aria-disabled') === 'true' || el.tabIndex < 0 && el.tagName !== 'INPUT') return;
      if (el.closest('.ex-foot, .s4-prose, p, footer, li > a:only-child') && el.tagName === 'A') return;                    /* links inside text follow the text */
      let r = el.getBoundingClientRect(), w = r.width, h = r.height;
      if (el.tagName === 'INPUT' && el.closest('label, .s4-switch, .s4-checkbox, .s4-radio, .s4-slider, .s4-text-field, .s4-search')) { r = el.closest('label, .s4-switch, .s4-checkbox, .s4-radio, .s4-slider, .s4-text-field, .s4-search').getBoundingClientRect(); w = r.width; h = r.height; }
      for (const ps of ['::after', '::before']) { const cs = getComputedStyle(el, ps); if (cs.content !== 'none' && cs.position === 'absolute') { w = Math.max(w, parseFloat(cs.width) || 0); h = Math.max(h, parseFloat(cs.height) || 0); } }
      if (w < 24 || h < 24) out.push(`touch target ${Math.round(w)}x${Math.round(h)} is under 24px: ${tag(el)}`);
    });
  }
  return out;
}

/* nested corners (decision 0052): a rounded thing that sits tight in the corner of a rounded container must be
   concentric with it: its radius is the container's radius minus the gap (or it is a full pill). A squarer inner
   corner inside a rounder outer one is the mismatch people see at once. */
function nestAudit(minR) {
  const out = [];
  minR = typeof minR === 'number' ? minR : 12;      /* the dial presets pass 8: a firm container's corner is 10 */
  const px = (v) => (/%/.test(v) ? 0 : parseFloat(v) || 0);
  const solid = (cs) => { const c = cs.backgroundColor; return c && c !== 'transparent' && !/^rgba\([^)]*,\s*0\)$|\/\s*0\)$/.test(c) || cs.backgroundImage !== 'none' || cs.backdropFilter && cs.backdropFilter !== 'none'; };
  const tag = (el) => { let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id; else if (el.className && typeof el.className === 'string') s += '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.'); return s; };
  const seen = new Set();
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (r.width < 24 || r.height < 24 || cs.visibility === 'hidden' || cs.display === 'none' || el.closest('[hidden], svg, iframe, .rv-preview, [data-s4-skip]')) continue;
    if (!solid(cs)) continue;
    const mine = { tl: px(cs.borderTopLeftRadius), tr: px(cs.borderTopRightRadius), bl: px(cs.borderBottomLeftRadius), br: px(cs.borderBottomRightRadius) };
    const pill = Math.min(r.width, r.height) / 2 - 1;
    /* the nearest rounded surface it sits in */
    let p = el.parentElement, host = null, hcs = null;
    for (; p && p !== document.body; p = p.parentElement) { const c = getComputedStyle(p); if (px(c.borderTopLeftRadius) >= minR && (solid(c) || /hidden|clip/.test(c.overflow))) { host = p; hcs = c; break; } if (solid(c) && px(c.borderTopLeftRadius) < minR) break; }
    if (!host) continue;
    /* a native scrollbar (decision 0127: Chromium's 1280 pass shows them) takes its strip of the container: the gaps are
       measured to the area the content scrolls in, so a cell flush against the scrollbar is flush, not 7px inside the corner
       (where the scrollbar's own track meets the round corner is the scrollbar look's, GitHub #37) */
    const hb = host.getBoundingClientRect(), sx = Math.max(0, host.offsetWidth - host.clientWidth - px(hcs.borderLeftWidth) - px(hcs.borderRightWidth)), sy = Math.max(0, host.offsetHeight - host.clientHeight - px(hcs.borderTopWidth) - px(hcs.borderBottomWidth));
    const rtlHost = hcs.direction === 'rtl', h = { left: hb.left + (rtlHost ? sx : 0), right: hb.right - (rtlHost ? 0 : sx), top: hb.top, bottom: hb.bottom - sy, width: hb.width, height: hb.height };
    const corners = [['tl', r.left - h.left, r.top - h.top, px(hcs.borderTopLeftRadius)], ['tr', h.right - r.right, r.top - h.top, px(hcs.borderTopRightRadius)], ['bl', r.left - h.left, h.bottom - r.bottom, px(hcs.borderBottomLeftRadius)], ['br', h.right - r.right, h.bottom - r.bottom, px(hcs.borderBottomRightRadius)]];
    for (const [k, gx, gy, R] of corners) {
      if (R < minR || gx < 0 || gy < 0 || gx > 14 || gy > 14 || Math.abs(gx - gy) > 6) continue;   /* only a corner tucked tight into a corner */
      if (R >= Math.min(h.width, h.height) / 2 - 1) continue;                                   /* the container is a pill */
      if ((gx + gy) / 2 < 3 && /hidden|clip|auto|scroll/.test(hcs.overflowX + hcs.overflowY)) continue;   /* flush against a container that clips it: the container's corner is the one you see */
      const want = Math.max(0, R - (gx + gy) / 2), have = mine[k];
      if (have >= pill || have >= want - 3) continue;
      const key = tag(el) + ' in ' + tag(host);
      if (seen.has(key)) continue; seen.add(key);
      out.push(`corner mismatch: ${tag(el)} has a ${Math.round(have)}px corner ${Math.round((gx + gy) / 2)}px inside ${tag(host)}'s ${Math.round(R)}px corner (concentric would be ${Math.round(want)}px)`);
    }
  }
  return out;
}

/* focus rings: focus each control the keyboard can reach and see whether its ring is cut off */
function focusAudit() {
  const out = [];
  const vis = (el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !el.closest('[hidden], [inert]'); };
  const tag = (el) => { let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id; else if (el.className && typeof el.className === 'string') s += '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.'); const t = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24); return t ? `${s} "${t}"` : s; };
  const els = [...document.querySelectorAll('button, a[href], input:not([type="hidden"]), select, textarea, summary, [tabindex]:not([tabindex="-1"])')].filter((e) => vis(e) && !e.disabled).slice(0, 120);
  const before = document.activeElement, sx = window.scrollX, sy = window.scrollY;
  for (const el of els) {
    try { el.focus({ preventScroll: true }); } catch (e) { continue; }
    if (document.activeElement !== el) continue;
    document.getAnimations().forEach((a) => { if (/^s4-focus-in/.test(a.animationName || '')) a.finish(); });   /* the ring as it lands: it fades in with State (decision 0110) */
    /* the ring may be drawn on the control or on its visual box (checkbox, switch, field) */
    const boxes = [el, ...[el.parentElement, el.parentElement && el.parentElement.parentElement].filter(Boolean), ...el.parentElement.querySelectorAll(':scope > *')];
    let ring = null;
    for (const b of boxes) {
      const cs = getComputedStyle(b), w = parseFloat(cs.outlineWidth) || 0;
      if (cs.outlineStyle !== 'none' && w >= 1 && cs.outlineColor !== 'rgba(0, 0, 0, 0)' && cs.outlineColor !== 'transparent') {
        const r = b.getBoundingClientRect(), g = w + (parseFloat(cs.outlineOffset) || 0);   /* a negative offset draws the ring inside */
        if (r.width && r.height) { ring = { el: b, l: r.left - g, t: r.top - g, r: r.right + g, b: r.bottom + g, box: r }; break; }
      }
    }
    if (!ring) continue;
    /* an ancestor that clips: only a problem when the control itself is fully inside it but its ring is not */
    for (let p = ring.el.parentElement; p && p !== document.documentElement; p = p.parentElement) {
      const cs = getComputedStyle(p);
      const cx = /hidden|clip|auto|scroll/.test(cs.overflowX), cy = /hidden|clip|auto|scroll/.test(cs.overflowY);
      if (!cx && !cy) continue;
      const c = p.getBoundingClientRect(), pad = 0.75;
      const inX = ring.box.left >= c.left - pad && ring.box.right <= c.right + pad, inY = ring.box.top >= c.top - pad && ring.box.bottom <= c.bottom + pad;
      const cut = [];
      if (cx && inX && inY) { if (ring.l < c.left - pad) cut.push('left'); if (ring.r > c.right + pad) cut.push('right'); }
      if (cy && inX && inY) { if (ring.t < c.top - pad) cut.push('top'); if (ring.b > c.bottom + pad) cut.push('bottom'); }
      /* a scrolling box can scroll the ring into view unless the control sits at its very start or end */
      const scrolls = (cx && p.scrollWidth > p.clientWidth + 1) || (cy && p.scrollHeight > p.clientHeight + 1);
      if (cut.length && !(scrolls && /auto|scroll/.test(cs.overflowX + cs.overflowY) && cut.every((s) => (s === 'top' && p.scrollTop > 0) || (s === 'bottom' && p.scrollTop + p.clientHeight < p.scrollHeight - 1) || (s === 'left' && p.scrollLeft > 0) || (s === 'right' && p.scrollLeft + p.clientWidth < p.scrollWidth - 1)))) {
        out.push(`focus ring cut off at the ${cut.join(' and ')} by ${tag(p)}: ${tag(el)}`); break;
      }
    }
    if (ring.box.left >= 0 && ring.box.right <= window.innerWidth && (ring.l < -0.75 || ring.r > window.innerWidth + 0.75)) out.push(`focus ring runs off the side of the screen: ${tag(el)}`);
  }
  if (before && before.focus) try { before.focus({ preventScroll: true }); } catch (e) {} else if (document.activeElement) document.activeElement.blur();
  window.scrollTo(sx, sy);
  return [...new Set(out)];
}

/* ---------- brand dial presets (decision 0055, round 0056) ---------- */
/* what the corner dial must reach, what must stay round under every dial (switches, radios, checkbox layers, sliders,
   progress, avatars, badges, date-picker discs, status dots) is listed in EXEMPT */
function dialAudit(opts) {
  const out = [];
  const tag = (el) => { let s = el.tagName.toLowerCase(); if (el.className && typeof el.className === 'string') s += '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.'); const t = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 22); return t ? `${s} "${t}"` : s; };
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;left:0;top:0;width:400px;height:400px;visibility:hidden;border-radius:var(--s4-shape-control)';
  document.body.appendChild(probe);
  const dial = Math.min(200, parseFloat(getComputedStyle(probe).borderTopLeftRadius) || 0);
  probe.remove();
  const rad = (cs) => Math.min(...['TopLeft', 'TopRight', 'BottomLeft', 'BottomRight'].map((k) => parseFloat(cs['border' + k + 'Radius']) || 0));
  const shown = (el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width >= 8 && r.height >= 8 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0 && !el.closest('[hidden], [inert], [data-s4-skip], svg'); };
  const winBox = (() => { const w = (el) => { const r = el.getBoundingClientRect(); if (!el.classList.contains('s4-win')) return r; let l = r.left, t = r.top, R = r.right, B = r.bottom; for (const n of el.querySelectorAll('s4-w1, s4-w2, s4-w3')) { const q = n.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom); } return new DOMRect(l, t, R - l, B - t); }; return w; })();
  /* (a) corners: everything you click that is meant to follow the dial must not be a pill when the dial is not round */
  if (opts.dial) {
    const FOLLOW = '.s4-menubar-item, .s4-doc-tab, .s4-statusbar-item, .s4-tree-row, .s4-button, .s4-icon-button, .s4-chip, .s4-tab, .s4-nav-item, .s4-nav-indicator, .s4-nav-pill, .s4-menu-item, .s4-pagination a, .s4-pagination button, .s4-pagination li, .s4-breadcrumbs a, .s4-breadcrumbs [aria-current], .s4-fab, .s4-segment, .s4-button-group > :not(.s4-button-group-ink), .s4-status, .s4-tooltip, .s4-list-item, .s4-tabs-indicator, .s4-select-option, .s4-color-field-swatch, .s4-rating-star';
    const EXEMPT = '.s4-badge, .s4-avatar, .s4-chip-avatar, .s4-switch *, .s4-radio *, .s4-checkbox *, .s4-slider *, .s4-progress *, .s4-date-picker-day, .s4-status-dot, .s4-chip-remove, [data-shape="circle"]';
    const seen = new Set();
    for (const el of document.querySelectorAll(FOLLOW)) {
      if (!shown(el) || el.matches(EXEMPT)) continue;
      const r = winBox(el), cs = getComputedStyle(el), have = rad(cs);   /* a moving window: the box it shows (decision 0126) */
      const sq = Math.abs(r.width - r.height) < 2;           /* a round icon button is allowed to be a circle only when the dial is round */
      if (have > dial + 0.5 && have >= Math.min(r.width, r.height) / 2 - 1) { const k = tag(el).replace(/ ".*/, ''); if (!seen.has(k)) { seen.add(k); out.push(`corners ${dial}px: ${tag(el)} is still a pill (${Math.round(have)}px${sq ? ', square box' : ''}); route its radius through --s4-shape-control`); } }
    }
  }
  /* (b) under every corner dial a checkbox stays a rounded square: never a circle (it would read as a radio), never sharp,
     and no rounder than the controls' own corner (GitHub #8) */
  for (const el of document.querySelectorAll('.s4-checkbox-box')) {
    if (!el.offsetWidth || el.closest('[hidden], [inert], [data-s4-skip]')) continue;
    const size = Math.min(el.offsetWidth, el.offsetHeight), have = rad(getComputedStyle(el));
    if (have >= size * 0.4 || have < 1 || have > dial + 0.5) { out.push(`corners ${dial}px: checkbox ${tag(el.closest('.s4-checkbox') || el)} has a ${have.toFixed(1)}px corner on a ${size}px box (a rounded square, under 40% of its size, never sharp, no rounder than --s4-shape-control)`); break; }
  }
  /* (d) a label must not be clipped or run past its control */
  const LABELS = '.s4-button, .s4-chip, .s4-tab, .s4-nav-label, .s4-menu-item, .s4-segment, .s4-pagination a, .s4-breadcrumbs a, .s4-app-bar-title, .s4-card-title, .s4-dialog-title, .s4-stat-value';
  const seenL = new Set();
  for (const el of document.querySelectorAll(LABELS)) {
    if (!shown(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.textOverflow === 'ellipsis' || /auto|scroll/.test(cs.overflowX)) continue;
    const clipX = /hidden|clip/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1;
    const clipY = /hidden|clip/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 2;
    if (clipX || clipY) { const k = tag(el).replace(/ ".*/, '') + (clipX ? 'x' : 'y'); if (!seenL.has(k)) { seenL.add(k); out.push(`clipped label (${clipX ? 'sideways' : 'height'}): ${tag(el)}`); } }
  }
  return out;
}

/* (c) text contrast as rendered, AA: 4.5, or 3 for large text; text on glass is checked against the worst backdrop
   after the glass's own filter and tint (the same method as skill/orion/scripts/check.mjs) */
function contrastAudit() {
  const out = [];      /* no exemptions: FABs and the vibrant toolbar are proven with or without a seed (decisions 0060 and 0063: their tint rises only as far as the label needs) */
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const parse = (c) => {
    let m = c.match(/^rgba?\(([^)]+)\)/);
    if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p[3] == null ? 1 : p[3]]; }
    m = c.match(/^color\(srgb ([^)]+)\)/);
    if (m) { const p = m[1].split(/[\s/]+/).filter(Boolean).map(Number); return [p[0] * 255, p[1] * 255, p[2] * 255, p[3] == null ? 1 : p[3]]; }
    if (!c || c === 'transparent') return null;
    cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1);
    const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255];
  };
  const over = (top, bot) => { const a = top[3]; return [0, 1, 2].map((i) => top[i] * a + bot[i] * (1 - a)).concat(1); };
  const lum = (c) => { const v = c.slice(0, 3).map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const filterOf = (f) => { const c = /contrast\(([\d.]+)\)/.exec(f), b = /brightness\(([\d.]+)\)/.exec(f); return (v) => Math.min(255, Math.max(0, ((v - 127.5) * (c ? +c[1] : 1) + 127.5) * (b ? +b[1] : 1))); };
  const off = (e) => e.closest('[hidden],[inert],[aria-hidden="true"],.s4-visually-hidden,[disabled],[aria-disabled="true"],:disabled,[data-s4-skip]') || ['label', '.s4-text-field', '.s4-list-item'].some((q) => { const c = e.closest(q); return c && c.querySelector('input:disabled, select:disabled, textarea:disabled'); });
  const path = (e) => { const b = []; for (let n = e; n && n !== document.body && b.length < 3; n = n.parentElement) { let s = n.tagName.toLowerCase(); if (n.id) s += '#' + n.id; else if (n.classList.length) s += '.' + [...n.classList].slice(0, 2).join('.'); b.unshift(s); } return b.join(' > '); };
  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.nodeValue.trim() ? 1 : 2 });
  for (let t; (t = walker.nextNode());) {
    const el = t.parentElement; if (!el || seen.has(el) || off(el) || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|OPTION)$/.test(el.tagName)) continue;
    seen.add(el);
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (!r.width || !r.height || cs.visibility !== 'visible' || +cs.opacity === 0) continue;
    const fg = parse(cs.color); if (!fg) continue;
    const layers = []; let glass = null, opacity = 1, unknown = false;
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n); opacity *= +s.opacity;
      const bg = parse(s.backgroundColor), bf = s.backdropFilter || s.webkitBackdropFilter;
      if (bf && bf !== 'none' && bg && bg[3] < 1) { glass = { tint: bg, f: filterOf(bf) }; break; }
      if (s.backgroundImage !== 'none') unknown = true;
      if (bg && bg[3] > 0) { layers.push(bg); if (bg[3] >= 1) break; }
      if (n.matches('.s4-tab[aria-selected="true"], .s4-nav-item[aria-current]:not([aria-current="false"])')) { const pill = n.parentElement && n.parentElement.querySelector(':scope > .s4-tabs-indicator, :scope > .s4-nav-pill:empty'); const pb = pill && parse(getComputedStyle(pill.querySelector(':scope > s4-w1 > s4-w2 > s4-w3') || pill).backgroundColor);   /* a moving window's fill (decision 0126) */ if (pb && pb[3] > 0) layers.push(pb);
        /* no sliding highlight (a rail's footer): an indicator that dissolves into the row paints its pill under the label (decision 0113) */
        const ind = !pill && n.querySelector(':scope > .s4-nav-indicator'), ia = ind && getComputedStyle(ind).display === 'contents' && getComputedStyle(ind, '::after'), ib = ia && ia.display !== 'none' && +ia.opacity >= 1 && parse(ia.backgroundColor); if (ib && ib[3] > 0) layers.push(ib); }
      if (n.matches('.s4-month-day')) { const d = parse(getComputedStyle(n, '::after').backgroundColor); if (d && d[3] > 0) { layers.push(d); if (d[3] >= 1) break; } }   /* a day sits on its disc, drawn by its ::after (today, a flag, the picked day; decision 0107) */
    }
    if (unknown || opacity < 0.99) continue;
    const size = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700, large = size >= 24 || (bold && size >= 18.66), need = large ? 3 : 4.5;
    const bases = glass ? [0, 255].map((v) => { const x = glass.f(v); return over(glass.tint, [x, x, x, 1]); }) : [[255, 255, 255, 1]];
    let worst = Infinity;
    for (let base of bases) { for (let i = layers.length - 1; i >= 0; i--) base = over(layers[i], base); worst = Math.min(worst, ratio(over(fg, base), base)); }
    if (worst < need) out.push(`contrast ${worst.toFixed(2)}:1 (needs ${need}) ${glass ? 'on glass ' : ''}"${t.nodeValue.trim().slice(0, 30)}" in ${path(el)}`);
  }
  return out;
}

/* ---------- using the page ---------- */
async function use(page, add, phone) {
  /* wait for motion to end rather than for a fixed time: a slow machine must not look like a bug. quiet() waits until no
     animation is on its way and no short timer of the page's is still to fire (Orion's motion ends by one), for two frames
     in a row (issue #30); the number each call names is what the old fixed wait was, kept only as a note */
  const settle = (ms) => quiet(page);
  const until = (fn, argv) => untilIn(page, fn, argv, 5000);
  const visible = async (sel) => { const all = await page.locator(sel).all(); const out = []; for (const l of all) if (await l.isVisible().catch(() => false)) out.push(l); return out; };
  const fits = (id) => page.evaluate((id) => { const d = document.getElementById(id); if (!d) return 'missing'; const r = d.getBoundingClientRect(); if (!r.width || !r.height) return 'not shown'; return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 ? `does not fit the screen (${Math.round(r.left)},${Math.round(r.top)} to ${Math.round(r.right)},${Math.round(r.bottom)} in ${innerWidth}x${innerHeight})` : ''; }, id);
  /* Firefox's driver now and then delivers a click's press and never its release (round 136: the page heard pointerdown,
     mousedown and the focus, then no pointerup, mouseup or click, while the click call returned; nothing in a page can stop a
     mouseup before the document hears it). The page is left with the button held and nothing clicked, so the press is
     released here, once, where the click left it; a click whose release arrived is untouched. */
  const firefox = page.context().browser().browserType().name() === 'firefox';
  const released = async () => {
    if (!firefox || await untilIn(page, () => !window.__suitePress || window.__suitePress.up, undefined, 1000)) return;
    const on = await page.evaluate(() => window.__suitePress && !window.__suitePress.up ? window.__suitePress.on : '').catch(() => '');   /* a click that left the page holds nothing */
    if (!on) return;
    console.error(`firefox: a click's release never reached the page (pressed on ${on}); releasing it again`);
    await page.mouse.up();
  };
  const click = async (l, what) => { try { await l.scrollIntoViewIfNeeded({ timeout: 5000 }); await l.click({ timeout: 5000 }); await released(); return true; } catch (e) { add(`${what}: could not be clicked (${String(e.message).split('\n')[0].slice(0, 90)})`); return false; } };
  const closeAll = async () => { for (let i = 0; i < 3; i++) { const open = await page.evaluate(() => document.querySelectorAll('dialog[open], .s4-menu:popover-open, [popover]:popover-open').length).catch(() => 0); if (!open) return; await page.keyboard.press('Escape'); await settle(350); } };

  /* every view of an app shell, then the checks inside each */
  const views = [...new Set(await page.evaluate(() => [...document.querySelectorAll('.s4-nav-item[data-view]')].map((a) => a.dataset.view)))];
  const rounds = views.length ? views : [null];
  for (const view of rounds) {
    if (view) {
      const nav = (await visible(`.s4-nav-item[data-view="${view}"]`))[0];
      if (!nav) { add(`view "${view}" has no visible navigation item`); continue; }
      await page.evaluate(() => { if (window.__navlog) return; window.__navlog = []; for (const t of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'hashchange', 'popstate', 's4-change', 's4-close']) window.addEventListener(t, (e) => { const n = e.target; window.__navlog.push(Math.round(performance.now()) + ' ' + t + ' ' + (n.closest && n.closest('[data-view]') ? n.closest('[data-view]').className.slice(0, 14) + ':' + n.closest('[data-view]').dataset.view : n.id || n.nodeName || 'window') + ' ' + location.hash + (e.isTrusted ? '' : ' by script')); }, true); });
      if (!(await click(nav, `navigation to "${view}"`))) continue;
      /* the page must not get wider than the screen even while the views switch */
      /* every frame of the switch, until the page holds still (not eight looks 30ms apart: a slow runner's switch outlasted them) */
      const peak = await page.evaluate(async () => { let p = 0; const q = window.__s4quiet; for (let i = 0; i < 600; i++) { p = Math.max(p, document.documentElement.scrollWidth - innerWidth); await new Promise((r) => requestAnimationFrame(r)); if (i >= 2 && q && q.busy && !q.busy()) break; } return p; });
      if (peak > 1) add(`view "${view}": the page is ${peak}px too wide while the views switch`);
      await settle(520);
      const shown = await until((v) => { const s = document.querySelector(`.s4-view[data-view="${v}"]`); return !s || !s.hidden; }, view);
      await settle();
      if (!shown) add(`view "${view}" did not show after its navigation item was clicked`);
      if (!shown) console.log('NAVLOG ' + view + ' ' + JSON.stringify(await page.evaluate(() => ({ now: Math.round(performance.now()), hash: location.hash, state: history.state, shown: [...document.querySelectorAll('.s4-view:not([hidden])')].map((x) => x.dataset.view), open: [...document.querySelectorAll('dialog[open], :popover-open')].map((x) => x.id || x.className), log: (window.__navlog || []).slice(-40) }))));
      const ov = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (ov > 1) add(`view "${view}": sideways scroll (${ov}px)`);
    }
    /* dialogs and panels */
    const openers = await page.evaluate(() => { const seen = new Set(), out = []; document.querySelectorAll('[data-dialog], [data-sheet]').forEach((b) => { const id = b.dataset.dialog || b.dataset.sheet; if (seen.has(id)) return; const r = b.getBoundingClientRect(); if (r.width && !b.closest('[hidden]') && getComputedStyle(b).visibility !== 'hidden') { seen.add(id); out.push(id); } }); return out; });
    for (const id of openers) {
      const b = (await visible(`[data-dialog="${id}"], [data-sheet="${id}"]`))[0]; if (!b) continue;
      if (!(await click(b, `opener of "${id}"`))) continue;
      await settle(520);
      /* the real condition, not one look after a fixed wait: a loaded runner's click can land after it (issue #30) */
      const isOpen = await until((id) => { const d = document.getElementById(id); return !!d && d.open; }, id);
      if (isOpen) await settle();
      if (!isOpen) { add(`dialog "${id}" did not open`); continue; }
      const f = await fits(id); if (f) add(`dialog "${id}" ${f}`);
      (await page.evaluate(nestAudit)).forEach(add);
      (await page.evaluate(windowAudit)).forEach(add);                    /* window controls are full cells (decision 0072) */
      (await page.evaluate(edgeAudit)).forEach(add);                      /* decision 0088 */
      /* decision 0090: a question hangs from the button that asked it (from 600 wide), never centred */
      const hang = await page.evaluate(([id, open]) => { const d = document.getElementById(id), btn = document.querySelector(open); if (!d.matches('.s4-dialog:not(.s4-palette, [data-fullscreen])') || !btn) return ''; const q = d.getBoundingClientRect(), r = btn.getBoundingClientRect();
        if (Math.abs((q.left + q.right) / 2 - innerWidth / 2) < 24 && Math.abs((q.top + q.bottom) / 2 - innerHeight / 2) < 24 && q.bottom < innerHeight - 48) return 'is centred in the window (decision 0090: a question hangs from its button, or is the bottom card)';
        if (innerWidth < 600 || !r.width) return ''; const dx = Math.max(0, r.left - q.right, q.left - r.right), dy = Math.max(0, r.top - q.bottom, q.top - r.bottom);
        return Math.min(dx ? 1e9 : dy, dy ? 1e9 : dx) > 24 ? `sits ${Math.round(Math.max(dx, dy))}px from the button that opened it (decision 0090: from 600 wide a question hangs from its button)` : ''; }, [id, `[data-dialog="${id}"]`]);
      if (hang) add(`dialog "${id}" ${hang}`);
      const fieldFocused = await page.evaluate((id) => { const a = document.activeElement, d = document.getElementById(id); return d.contains(a) && a.matches('input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, select, [contenteditable]'); }, id);
      if (fieldFocused) add(`dialog "${id}" put the cursor in a text field when it opened (decision 0049)`);
      /* decision 0064: on a phone a dialog or panel sits in the bottom of the screen, in reach of the thumb, and a swipe
         down puts it away (a persistent one settles back) */
      let how = 'Escape', swiped = null;
      if (phone) {
        const low = await page.evaluate((id) => { const d = document.getElementById(id); if (d.matches('.s4-palette, [data-fullscreen]')) return ''; const r = d.getBoundingClientRect(); return r.bottom < innerHeight - 64 ? `sits ${Math.round(innerHeight - r.bottom)}px above the bottom of a phone screen (decision 0064: a dialog or panel sits in reach of the thumb)` : ''; }, id);
        if (low) add(`dialog "${id}" ${low}`);
        swiped = await page.evaluate(async (id) => {
          const d = document.getElementById(id);
          if (typeof Touch === 'undefined' || typeof TouchEvent === 'undefined' || d.matches('.s4-palette, [data-fullscreen]')) return null;
          const t = d.querySelector('.s4-dialog-headline, .s4-sheet-title') || d, r = t.getBoundingClientRect(), x = r.left + 4, y0 = r.top + r.height / 2;
          /* WebKit has Touch and TouchEvent but no public constructor for them ("Illegal constructor"): there the same
             event is an Event carrying the same touch lists, which is all the swipe reads (touches, target, timeStamp) */
          let real = true; try { new Touch({ identifier: 1, target: t, clientX: 0, clientY: 0 }); } catch (e) { real = false; }
          const fire = (type, y) => {
            const touch = real ? new Touch({ identifier: 1, target: t, clientX: x, clientY: y }) : { identifier: 1, target: t, clientX: x, clientY: y, pageX: x, pageY: y, screenX: x, screenY: y };
            const now = type === 'touchend' ? [] : [touch], lists = { touches: now, targetTouches: now, changedTouches: [touch] };
            let ev; if (real) ev = new TouchEvent(type, { bubbles: true, cancelable: true, ...lists });
            else { ev = new Event(type, { bubbles: true, cancelable: true }); for (const k in lists) Object.defineProperty(ev, k, { value: lists[k] }); }
            t.dispatchEvent(ev);
          };
          fire('touchstart', y0);
          for (let i = 1; i <= 8; i++) { fire('touchmove', y0 + i * 40); await new Promise((f) => requestAnimationFrame(f)); }
          fire('touchend', y0 + 320);
          return d.hasAttribute('data-persistent') ? 'stays' : 'closes';
        }, id);
        await settle(520);
        if (swiped === 'stays') {
          const ok = await page.evaluate((id) => { const d = document.getElementById(id); return d.open && !d.style.transform; }, id);
          if (!ok) add(`persistent dialog "${id}" did not settle back after a swipe down`);
        } else if (swiped === 'closes') how = 'a swipe down';
      }
      if (how === 'Escape') { await page.keyboard.press('Escape'); await settle(520); }
      const still = !(await until((id) => !document.getElementById(id).open, id));
      if (still) { add(`dialog "${id}" did not close with ${how}`); await closeAll(); continue; }
      const back = await page.evaluate((id) => { const a = document.activeElement; return !!a && (a.dataset.dialog === id || a.dataset.sheet === id); }, id);
      if (!back) add(`dialog "${id}" did not give focus back to its opener`);
    }
    /* menus */
    const menus = await page.evaluate(() => { const seen = new Set(), out = []; document.querySelectorAll('[data-menu]').forEach((b) => { const id = b.dataset.menu; const r = b.getBoundingClientRect(); if (!seen.has(id) && r.width && !b.closest('[hidden], dialog:not([open])')) { seen.add(id); out.push(id); } }); return out; });
    for (const id of menus) {
      const b = (await visible(`[data-menu="${id}"]`))[0]; if (!b) continue;
      /* no menu still open or on its way out: in a menu bar, pointing at another item while one is open switches to its menu,
         and the click would then close it again (Firefox, CI 2026-12-19: "not shown") */
      await until(() => ![...document.querySelectorAll('.s4-menu')].some((m) => m.matches(':popover-open') || m.hasAttribute('data-open') || m._s4closing));
      await page.evaluate((id) => { const m = document.getElementById(id); if (m) { m._suiteSeen = []; for (const t of ['toggle', 'beforetoggle']) m.addEventListener(t, (e) => m._suiteSeen.push(`${e.type} ${e.newState}`)); } }, id).catch(() => {});
      if (!(await click(b, `menu button for "${id}"`))) continue;
      await settle(480);
      await until((id) => { const m = document.getElementById(id), r = m && m.getBoundingClientRect(); return !!r && r.width > 0 && r.height > 0; }, id);
      const f = await fits(id);
      /* a menu that did not show says what it went through (Firefox, CI 2026-12-19, a menu bar's third menu, twice in five runs) */
      if (f) add(`menu "${id}" ${f}${f === 'not shown' ? ` (${await page.evaluate((id) => { const m = document.getElementById(id), b = document.querySelector(`[data-menu="${id}"]`); return `events: ${(m._suiteSeen || []).join(', ') || 'none'}; open ${m.matches(':popover-open')}, data-open ${m.hasAttribute('data-open')}, closing ${!!m._s4closing}; button aria-expanded ${b && b.getAttribute('aria-expanded')}; other menus open: ${[...document.querySelectorAll('.s4-menu')].filter((x) => x !== m && x.matches(':popover-open')).map((x) => x.id).join(' ') || 'none'}`; }, id).catch(() => '?')})` : ''}`);
      (await page.evaluate(nestAudit)).forEach(add);
      (await page.evaluate(edgeAudit)).forEach(add);                      /* decision 0088 */
      await page.keyboard.press('Escape'); await settle(380);
      const gone = await until((id) => { const m = document.getElementById(id); if (!m) return true; const r = m.getBoundingClientRect(); return !(r.width > 0 && getComputedStyle(m).visibility !== 'hidden' && getComputedStyle(m).display !== 'none'); }, id);
      if (!gone) { add(`menu "${id}" did not close with Escape`); await page.mouse.click(2, 2); await settle(300); }
      else if (await page.evaluate(() => !document.activeElement || document.activeElement === document.body)) add(`menu "${id}": Escape left focus on <body> (it goes back to the menu's button)`);
    }
    /* website kit: the phone menu and other site panels open as floating glass, close with Escape and give focus back */
    const sitePanels = await visible('.s4-site-menu-button, [data-site-panel]');
    for (const b of sitePanels) {
      const what = await b.evaluate((x) => x.getAttribute('aria-label') || x.textContent.trim());
      if (!(await click(b, `site panel button "${what}"`))) continue;
      await settle(480);
      await until((x) => { const p = document.getElementById(x.getAttribute('aria-controls') || ''); return !p || p.hasAttribute('data-open'); }, await b.elementHandle()); await settle();
      const st = await b.evaluate((x) => { const p = document.getElementById(x.getAttribute('aria-controls') || ''); if (!p) return { missing: true }; const r = p.getBoundingClientRect(), a = document.activeElement; return { exp: x.getAttribute('aria-expanded'), shown: p.hasAttribute('data-open') && r.width > 0 && r.height > 0, id: p.id, field: !!a && p.contains(a) && a.matches('input:not([type="checkbox"]):not([type="radio"]), textarea, select'), glass: getComputedStyle(p).backdropFilter !== 'none' || getComputedStyle(p).webkitBackdropFilter !== 'none' }; });
      if (st.missing) { add(`site panel "${what}" has no panel (aria-controls)`); continue; }
      if (st.exp !== 'true' || !st.shown) { add(`site panel "${what}" did not open`); continue; }
      const f = await fits(st.id); if (f) add(`site panel "${what}" ${f}`);
      if (st.field) add(`site panel "${what}" put the cursor in a text field (decision 0049)`);
      if (!st.glass) add(`site panel "${what}" is not glass`);
      await page.keyboard.press('Escape'); await settle(420);
      const closed = await until((id) => !document.getElementById(id).hasAttribute('data-open'), st.id);
      if (!closed) { add(`site panel "${what}" did not close with Escape`); continue; }
      if (!(await b.evaluate((x) => document.activeElement === x))) add(`site panel "${what}" did not give focus back to its button`);
    }
    /* website kit: the pricing period switch changes the prices; the comparison picker changes the column */
    for (const g of await visible('[data-period]')) {
      const off = g.locator('button[value]:not([aria-pressed="true"])').first();
      /* the switch's own values (monthly/yearly, a pack, a layer): whatever it names, its texts must change */
      const sel = await g.evaluate((x) => [...x.querySelectorAll('button[value]')].map((b) => '[data-period-' + b.value + ']').join(', '));
      const before = await page.evaluate((sel) => [...document.querySelectorAll(sel)].map((e) => e.textContent).join('|'), sel);
      if (!(await click(off, 'pricing period switch'))) continue;
      await settle(300);
      /* the click can reach a busy page after the motion check looks (Firefox under load, CI 2026-12-17): wait for the texts */
      const changed = await until(([sel, before]) => [...document.querySelectorAll(sel)].map((e) => e.textContent).join('|') !== before, [sel, before]);
      if (!changed) add('period switch ([data-period]) did not change its texts');
    }
    for (const c of await visible('.s4-compare > .s4-button-group')) {
      const off = c.locator('button[value]:not([aria-pressed="true"])').first();
      const v = await off.getAttribute('value');
      if (!(await click(off, 'comparison plan picker'))) continue;
      await settle(200);
      if ((await c.evaluate((x) => x.parentElement.dataset.show)) !== v) add('comparison plan picker did not change the column shown');
    }
    if (await page.locator('.s4-toc').isVisible().catch(() => false)) {
      const ok = await page.evaluate(async () => { const links = [...document.querySelectorAll('.s4-toc a[href^="#"]')]; const last = document.getElementById(links.at(-1).hash.slice(1)); window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }); for (let t = performance.now(); performance.now() - t < 3000 && links.at(-1).getAttribute('aria-current') !== 'location';) await new Promise((r) => requestAnimationFrame(r)); const on = links.filter((a) => a.getAttribute('aria-current') === 'location'); window.scrollTo({ top: 0, behavior: 'instant' }); return !!last && on.length === 1 && on[0] === links.at(-1); });
      if (!ok) add('on-this-page contents did not mark the last section when scrolled to the end');
      await settle(200);
    }
    /* expand in place */
    const expands = await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-expand]:not(.s4-nav-rail)')].filter((b) => b.getBoundingClientRect().width && !b.closest('[hidden]')).map((b) => b.dataset.expand))]);
    for (const id of expands) {
      const b = (await visible(`[data-expand="${id}"]`))[0]; if (!b) continue;
      const shownView = () => page.evaluate(() => { const v = document.querySelector('.s4-view:not([hidden])'); return v ? v.dataset.view : ''; });
      const before = await page.evaluate(() => document.documentElement.scrollHeight), viewBefore = await shownView();
      if (!(await click(b, `opener of expand "${id}"`))) continue;
      await settle(650);
      if (await until((id) => { const x = document.getElementById(id); return !!x && !x.hidden && x.getBoundingClientRect().height >= 8; }, id)) await settle();
      const st = await page.evaluate((id) => { const x = document.getElementById(id); return { hidden: x.hidden, h: x.getBoundingClientRect().height, exp: [...document.querySelectorAll(`[data-expand="${id}"]`)].every((o) => o.getAttribute('aria-expanded') === 'true'), inline: x.style.height || x.style.overflow }; }, id);
      if (st.hidden || st.h < 8) { add(`expand "${id}" did not open`); continue; }
      if (!st.exp) add(`expand "${id}": its opener does not say aria-expanded="true"`);
      if (await page.evaluate(() => { const a = document.activeElement; return !!a && a.matches('input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, select, [contenteditable]'); })) add(`expand "${id}" put the cursor in a text field when it opened (decision 0049)`);
      if (st.inline) add(`expand "${id}" kept a leftover inline style after opening (${st.inline})`);
      const ov = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (ov > 1) add(`expand "${id}" causes sideways scroll (${ov}px)`);
      await page.keyboard.press('Escape'); await settle(650);
      const closed = await until((id) => document.getElementById(id).hidden, id);
      if (!closed) add(`expand "${id}" did not close with Escape`);
      else if (await page.evaluate(() => !document.activeElement || document.activeElement === document.body)) add(`expand "${id}": Escape left focus on <body>`);
      const after = await page.evaluate(() => document.documentElement.scrollHeight);
      if (closed && (await shownView()) === viewBefore && Math.abs(after - before) > 2) add(`expand "${id}" left the page ${after - before}px taller after closing`);
    }
    /* pages: going in shows the page with Back in the bar, never a focused field; Back returns to where you were */
    const pageOpeners = await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-page-open]')].filter((b) => b.getBoundingClientRect().width && !b.closest('[hidden]')).map((b) => b.dataset.pageOpen))]);
    for (const name of pageOpeners) {
      const b = (await visible(`[data-page-open="${name}"]`))[0]; if (!b) continue;
      const depth0 = await page.evaluate(() => +(document.querySelector('.s4-app').dataset.sub || 0));
      /* put the opener low on the screen, so the view has a scroll position worth keeping (Back must restore it) */
      await b.evaluate((x) => x.scrollIntoView({ block: 'end', behavior: 'instant' })); await settle(200);
      await b.evaluate((x) => { const app = x.closest('.s4-app'), body = app && app.hasAttribute('data-window') ? app.querySelector(':scope > .s4-app-body') : null; window.__s4opener = x; const y = () => (body ? body.scrollTop : window.scrollY); window.__s4where = y(); addEventListener('pointerdown', () => { window.__s4where = y(); }, { capture: true, once: true }); return y(); });
      if (!(await click(b, `opener of page "${name}"`))) continue;
      const whereAt = await page.evaluate(() => window.__s4where);   /* where the view was when it was tapped (a click may scroll first) */
      await until((n) => { const p = document.querySelector(`.s4-subpage[data-page="${n}"]`); return !!p && !p.hidden; }, name);
      await settle(600);
      const st = await page.evaluate((n) => { const p = document.querySelector(`.s4-subpage[data-page="${n}"]`), k = document.querySelector('.s4-app-bar-back'), a = document.activeElement; return { shown: !!p && !p.hidden, back: !!k && !k.hidden, field: !!a && a.matches('input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, select'), wide: document.documentElement.scrollWidth - innerWidth, hash: location.hash }; }, name);
      if (!st.shown) { add(`page "${name}" did not open`); await page.evaluate(() => { const a = document.querySelector('.s4-app'); if (a && window.S4 && S4.pages) S4.pages.reset(a); }); continue; }
      if (!st.back) add(`page "${name}": the top app bar shows no Back button`);
      if (st.field) add(`page "${name}" put the cursor in a text field when it opened (decision 0049)`);
      if (st.wide > 1) add(`page "${name}": sideways scroll (${st.wide}px)`);
      if (!st.hash.includes('/' + name)) add(`page "${name}" did not get its own URL (${st.hash})`);
      await page.goBack(); await settle(600);
      const out = await until((a) => +(document.querySelector('.s4-app').dataset.sub || 0) === a[0] && document.querySelector(`.s4-subpage[data-page="${a[1]}"]`).hidden, [depth0, name]);
      if (!out) { add(`page "${name}" did not close with the browser's Back`); await page.evaluate(() => S4.pages.reset(document.querySelector('.s4-app'))); }
      else {
        /* Back keeps your place: the view's scroll comes back and focus returns to what opened the page, never <body> */
        const kept = await page.evaluate(() => { const o = window.__s4opener, a = document.activeElement, app = document.querySelector('.s4-app'), body = app && app.hasAttribute('data-window') ? app.querySelector(':scope > .s4-app-body') : null; const y = body ? body.scrollTop : window.scrollY; const same = !!a && !!o && (a === o || a.contains(o) || o.contains(a) || (o.dataset.pageId != null && a.dataset && a.dataset.pageId === o.dataset.pageId)); window.__s4opener = null; return { y, body: !a || a === document.body, same, at: a ? a.tagName.toLowerCase() + (a.className && typeof a.className === 'string' ? '.' + a.className.trim().split(/\s+/)[0] : '') : '' }; });
        if (Math.abs(kept.y - whereAt) > 4) add(`page "${name}": Back did not restore the view's scroll (${Math.round(whereAt)}px before, ${Math.round(kept.y)}px after)`);
        if (kept.body) add(`page "${name}": Back left focus on <body> (focus returns to the item that opened the page)`);
        else if (!kept.same) add(`page "${name}": Back put focus on ${kept.at}, not on the item that opened the page`);
      }
    }
    /* the command palette: its search button puts the cursor in the box (decision 0087: the person's own click on a search
       button), corners nest, Escape closes; opened by a script it does not (0049) */
    const pal = (await visible('[data-palette]'))[0];
    if (pal && await click(pal, 'command palette button')) {
      await settle(520);
      const ps = await page.evaluate(() => { const d = document.querySelector('.s4-palette'); return { open: !!d && d.open, field: !!document.activeElement && document.activeElement.matches('input, textarea'), rows: d ? d.querySelectorAll('[data-i]').length : 0 }; });
      if (!ps.open) add(`the command palette did not open (the last press the page heard: ${await page.evaluate(() => { const x = window.__suitePress, d = document.querySelector('.s4-palette'); return (x ? `on ${x.on}, ${x.up ? 'released' : 'not released'}` : 'none recorded') + `; palette ${d ? 'built' : 'not built'}; page has focus ${document.hasFocus()}`; })})`); else {
        if (!ps.field) add('the search button opened the command palette without the cursor in its box (decision 0087: a click on a search button puts it there)');
        if (!ps.rows) add('the command palette has no commands');
        (await page.evaluate(nestAudit)).forEach(add);
        await page.keyboard.press('Escape'); await settle(420);
        if (!(await until(() => !document.querySelector('.s4-palette').open))) add('the command palette did not close with Escape');
        /* decisions 0067 and 0087: a script may put the cursor in a field only for the person's own act, their shortcut or
           their click on a search button. Opened by a script (S4.palette.open()) the box does not get it; by mod+K it does. */
        await page.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
        await page.evaluate(() => S4.palette.open()); await settle(520);
        if (await page.evaluate(() => { const d = document.querySelector('.s4-palette'); return !!d && d.open && d.contains(document.activeElement) && document.activeElement.matches('input'); })) add('the command palette opened by a script put the cursor in its box (decision 0049: only the person\'s own shortcut or search button does)');
        await page.keyboard.press('Escape'); await settle(420);
        await until(() => !document.querySelector('.s4-palette').open);
        await page.evaluate(() => document.activeElement && document.activeElement.blur && document.activeElement.blur());
        await page.keyboard.press('Control+k'); await settle(520);
        const ks = await page.evaluate(() => { const d = document.querySelector('.s4-palette'); return { open: !!d && d.open, inBox: !!d && d.contains(document.activeElement) && document.activeElement.matches('input') }; });
        if (!ks.open) add('the command palette did not open with mod+K');
        else {
          if (!ks.inBox) add('the command palette opened by mod+K did not put the cursor in its box (decision 0067: a shortcut the person typed is their own action)');
          await page.keyboard.press('Escape'); await settle(420);
          /* the close finishes (and focus lands) in a promise after the pop; on a loaded machine the fixed wait can end first, so read focus only once the palette is closed, as the first close above does */
          if (!(await until(() => !document.querySelector('.s4-palette').open))) add('the command palette opened by mod+K did not close with Escape');
          await settle();
          /* decision 0069: opened with nothing focused, there is no opener to go back to; focus lands on the main landmark, never <body> */
          const fb = await page.evaluate(() => { const a = document.activeElement, m = [...document.querySelectorAll('main, [role="main"]')].find((x) => x.getClientRects().length && !x.closest('[hidden]')); return { body: !a || a === document.body, hasMain: !!m, inMain: !!m && !!a && m.contains(a), at: a ? a.tagName.toLowerCase() + (typeof a.className === 'string' && a.className ? '.' + a.className.trim().split(/\s+/)[0] : '') + (a.id ? '#' + a.id : '') : '', open: !!document.querySelector('.s4-palette').open }; });
          if (fb.body) add('the command palette opened by mod+K with nothing focused left focus on <body> after Escape (decision 0069: focus goes to the main landmark)');
          else if (fb.hasMain && !fb.inMain) add('the command palette opened by mod+K with nothing focused did not return focus to the main landmark after Escape (decision 0069; focus is on ' + fb.at + ', palette ' + (fb.open ? 'still open' : 'closed') + ')');
        }
      }
    }
    /* inline confirm */
    for (const b of await visible('[data-confirm]')) {
      const id = await b.getAttribute('data-confirm');
      if (!(await click(b, `confirm button for "${id}"`))) continue;
      await settle(350);
      if (await page.evaluate((id) => document.getElementById(id).hidden, id)) { add(`inline confirm "${id}" did not show`); continue; }
      await page.keyboard.press('Escape'); await settle(350);
      if (!(await page.evaluate((id) => document.getElementById(id).hidden, id))) add(`inline confirm "${id}" did not close with Escape`);
      if (!(await b.isVisible())) add(`inline confirm "${id}" did not bring its button back`);
    }
    /* tabs */
    for (const t of (await page.$$('.s4-tab[aria-selected="false"]')).slice(0, 6)) {
      if (!(await t.isVisible())) continue;
      const panel = await t.getAttribute('aria-controls'), label = ((await t.textContent()) || '').trim();
      try { await t.scrollIntoViewIfNeeded({ timeout: 1500 }); } catch (e) {}
      const lefts = () => t.evaluate((x) => [...x.closest('.s4-tabs').querySelectorAll('.s4-tab')].map((y) => Math.round(y.getBoundingClientRect().left - x.closest('.s4-tabs').getBoundingClientRect().left + x.closest('.s4-tabs').scrollLeft)).join(','));
      const before = await lefts();
      try { await t.click({ timeout: 2500 }); } catch (e) { add(`tab "${label}" could not be clicked`); continue; }
      await settle(460);
      if ((await t.getAttribute('aria-selected')) !== 'true') add(`tab "${label}" did not become selected`);
      if ((await lefts()) !== before) add(`tab "${label}": selecting it moved the other tabs (the heavier label must keep its width)`);
      const pill = await t.evaluate((x) => { const ind = x.parentElement.querySelector(':scope > .s4-tabs-indicator'); if (!ind) return ''; const a = (() => { const w = (el) => { const r = el.getBoundingClientRect(); if (!el.classList.contains('s4-win')) return r; let l = r.left, t = r.top, R = r.right, B = r.bottom; for (const n of el.querySelectorAll('s4-w1, s4-w2, s4-w3')) { const q = n.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom); } return new DOMRect(l, t, R - l, B - t); }; return w; })()(ind), b = x.getBoundingClientRect(); return Math.abs(a.left - b.left) > 1.5 || Math.abs(a.width - b.width) > 1.5 || Math.abs(a.top - b.top) > 1.5 || Math.abs(a.height - b.height) > 1.5 ? `${Math.round(a.left)},${Math.round(a.width)} vs ${Math.round(b.left)},${Math.round(b.width)}` : ''; });
      if (pill) add(`tab "${label}": the indicator did not land on it (${pill})`);
      if (panel && await page.evaluate((id) => { const p = document.getElementById(id); return !!p && p.hidden; }, panel)) add(`tab panel "${panel}" stayed hidden`);
    }
    /* connected button groups (the Ink Track, decision 0059): the ink lands on the option you pick */
    for (const g of (await visible('.s4-button-group[data-connected][data-select="single"]:not([data-brand-dial], [data-theme-mode], [data-theme-contrast], #mode, #contrast, #icon-set, .ex-bar *)')).slice(0, 4)) {
      const pick = await g.evaluate((x) => { const b = [...x.children].find((c) => c.matches('.s4-button, .s4-icon-button') && c.getAttribute('aria-pressed') === 'false' && !c.disabled); if (!b) return ''; const k = 'ink' + Math.random().toString(36).slice(2); b.setAttribute('data-ink-probe', k); return k; });
      if (!pick) continue;
      const off = page.locator(`[data-ink-probe="${pick}"]`);
      const what = (await g.getAttribute('aria-label')) || 'button group';
      if (!(await click(off, `option of "${what}"`))) continue;
      await settle(460);
      if ((await off.getAttribute('aria-pressed')) !== 'true') { add(`button group "${what}": the option did not become selected`); continue; }
      const miss = await off.evaluate((b) => {
        const g = b.parentElement, ink = g.querySelector(':scope > .s4-button-group-ink');
        if (!g.hasAttribute('data-s4-ink') || !ink || ink.hidden) return 'no ink';
        const pe = (() => { const w = (el) => { const r = el.getBoundingClientRect(); if (!el.classList.contains('s4-win')) return r; let l = r.left, t = r.top, R = r.right, B = r.bottom; for (const n of el.querySelectorAll('s4-w1, s4-w2, s4-w3')) { const q = n.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom); } return new DOMRect(l, t, R - l, B - t); }; return w; })()(ink.lastElementChild), br = b.getBoundingClientRect();   /* the front pill: a moving window (decision 0126) */
        const x = pe.left, y = pe.top, w = pe.width, h = pe.height;
        return Math.abs(x - br.left) > 1.5 || Math.abs(y - br.top) > 1.5 || Math.abs(w - br.width) > 1.5 || Math.abs(h - br.height) > 1.5 ? `ink at ${Math.round(x)},${Math.round(w)}, option at ${Math.round(br.left)},${Math.round(br.width)}` : '';
      });
      if (miss) add(`button group "${what}": the ink did not land on the selected option (${miss})`);
    }
    /* brand dial groups (data-brand-dial): picking an option sets that key of S4.theme, and the group follows it back */
    for (const g of (await visible('.s4-button-group[data-brand-dial]')).slice(0, 2)) {
      const key = await g.getAttribute('data-brand-dial');
      const vals = await g.evaluate((x) => ({ was: (x.querySelector('[aria-pressed="true"]') || {}).value, to: (x.querySelector('[value][aria-pressed="false"]:not(:disabled)') || {}).value }));
      if (!vals.to || !vals.was) continue;
      if (!(await click(g.locator(`[value="${vals.to}"]`), `brand dial "${key}"`))) continue;
      await settle(300);
      const now = await page.evaluate((k) => String(S4.theme()[k]), key);
      if (now !== vals.to) add(`brand dial "${key}": picking ${vals.to} left S4.theme().${key} at ${now}`);
      await page.evaluate(([k, v]) => { const o = {}; o[k] = v; S4.theme(o); }, [key, vals.was]);
      await settle(300);
      if ((await g.locator(`[value="${vals.was}"]`).getAttribute('aria-pressed')) !== 'true') add(`brand dial "${key}": the group did not follow S4.theme() back to ${vals.was}`);
    }
    /* accordions */
    for (const s of (await page.$$('.s4-accordion-item:not([open]) > summary')).slice(0, 4)) {
      if (!(await s.isVisible())) continue;
      const label = ((await s.textContent()) || '').trim().slice(0, 30);
      try { await s.scrollIntoViewIfNeeded({ timeout: 1500 }); await s.click({ timeout: 2500 }); } catch (e) { add(`accordion "${label}" could not be clicked`); continue; }
      await settle(560);
      const st = await s.evaluate((x) => ({ open: x.parentElement.open, h: (x.parentElement.querySelector('.s4-accordion-body') || x).getBoundingClientRect().height }));
      if (!st.open || st.h < 4) add(`accordion "${label}" did not open`);
    }
    /* rich inputs (issue 59): every interaction they add, with the cursor left where the person put it (decision 0049) */
    const listFits = () => page.evaluate(() => { const p = [...document.querySelectorAll('.s4-combobox-menu')].find((x) => x.matches(':popover-open')); if (!p) return 'none'; const r = p.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1 ? 'off' : 'ok'; });
    for (const f of (await visible('.s4-combobox:not([data-s4-async]):not(:has(> input:disabled))')).slice(0, 2)) {
      const inp = f.locator(':scope > input[role="combobox"]');
      if (!(await click(inp, 'combobox'))) continue;
      await page.keyboard.press('ArrowDown'); await settle(420);
      const st = await inp.evaluate((i) => { const l = document.getElementById(i.getAttribute('aria-controls') || ''), a = document.getElementById(i.getAttribute('aria-activedescendant') || ''); return { exp: i.getAttribute('aria-expanded'), n: l ? l.querySelectorAll('[role="option"]').length : 0, active: !!a && a.getAttribute('role') === 'option', kept: document.activeElement === i }; });
      if (st.exp !== 'true' || !st.n) add('combobox: Down did not open its list of options');
      else {
        if (!st.active) add('combobox: Down did not make an option active (aria-activedescendant)');
        if (!st.kept) add('combobox: the cursor left the field while moving through the options');
        if ((await listFits()) === 'off') add('combobox list does not fit the screen');
        (await page.evaluate(nestAudit)).forEach(add);
      }
      await page.keyboard.press('Escape'); await settle(380);
      if ((await inp.getAttribute('aria-expanded')) !== 'false') add('combobox: Escape did not close its list');
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
    }
    for (const f of (await visible('.s4-tag-input:not([data-s4-async]):not([data-full]):not(:has(input:disabled))')).slice(0, 1)) {
      const inp = f.locator('.s4-tag-input-row > input');
      const count = () => f.evaluate((x) => x.querySelectorAll('.s4-chip:not([data-leaving])').length);
      if (!(await click(inp, 'tag input'))) continue;
      const n = await count(), create = await f.evaluate((x) => x.hasAttribute('data-create'));
      if (create) { await page.keyboard.type('Zebra Crossing'); await page.keyboard.press('Enter'); }
      else { await page.keyboard.press('ArrowDown'); await settle(300); await page.keyboard.press('Enter'); }
      await settle(300);
      if ((await count()) !== n + 1) add('tag input: Enter did not add a chip');
      if (!(await inp.evaluate((i) => document.activeElement === i))) add('tag input: the cursor left the field after adding');
      await page.keyboard.press('Backspace'); await settle(420);
      if ((await count()) !== n) add('tag input: Backspace in the empty field did not remove the last chip');
      await page.keyboard.press('Escape');
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
    }
    for (const f of (await visible('.s4-number-field:not(:has(input:disabled))')).slice(0, 1)) {
      const val = () => f.evaluate((x) => S4.numberField.value(x));
      const plus = f.locator('.s4-number-field-step[data-dir="1"]'), minus = f.locator('.s4-number-field-step[data-dir="-1"]');
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
      const v0 = await val(), up = !(await plus.isDisabled()), stp = await f.evaluate((x) => { const i = x.querySelector(':scope > input'); return parseFloat(i.dataset.step || i.step) || 1; });   /* data-step is the field's own */
      /* how long the press was, as the page got it: held 450ms the stepper repeats (by design), which a loaded runner's late
         pointerup can make of a click (Firefox, CI 2026-12-17: 15 -> 17), so a tap steps exactly once and a hold at least once */
      await (up ? plus : minus).evaluate((b) => { b._suiteHeld = null; b.addEventListener('pointerdown', (e) => { b._suiteDown = e.timeStamp; }, { once: true }); b.addEventListener('pointerup', (e) => { b._suiteHeld = e.timeStamp - b._suiteDown; }, { once: true }); });
      if (!(await click(up ? plus : minus, 'number field stepper'))) continue;
      const v1 = await val(), held = await (up ? plus : minus).evaluate((b) => b._suiteHeld);
      if (up ? !(v1 > v0) : !(v1 < v0)) add(`number field: ${up ? 'plus' : 'minus'} did not step the value (${v0} -> ${v1})`);
      else if (held != null && held < 400 && Math.abs(Math.abs(v1 - v0) - stp) > 1e-9) add(`number field: a tap on ${up ? 'plus' : 'minus'} (${Math.round(held)}ms) stepped ${v0} -> ${v1}, not once (step ${stp})`);
      if (await f.evaluate((x) => x.contains(document.activeElement) && document.activeElement.tagName === 'INPUT')) add('number field: a stepper put the cursor in the field (decision 0049)');
      if (!(await click(f.locator(':scope > input'), 'number field'))) continue;
      await page.keyboard.press(up ? 'ArrowDown' : 'ArrowUp');
      const v2 = await val(), want = Math.round((v1 + (up ? -stp : stp)) * 1e9) / 1e9;
      if (Math.abs(v2 - want) > 1e-9) add(`number field: the arrow key did not step back (${v1} -> ${v2}, expected ${want})`);
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
    }
    for (const f of (await visible('.s4-code-field:not(:has(input:disabled))')).slice(0, 1)) {
      const inp = f.locator(':scope > input');
      if (!(await click(inp, 'one-time code'))) continue;
      await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace');
      await f.evaluate((x) => { x._suiteDone = ''; x.addEventListener('s4-complete', (e) => { x._suiteDone = e.detail.value; }, { once: true }); });
      await page.keyboard.type('12');
      const st = await f.evaluate((x) => ({ filled: x.querySelectorAll('.s4-code-field-slot[data-filled]').length, active: [...x.querySelectorAll('.s4-code-field-slot')].findIndex((s) => s.hasAttribute('data-active')) }));
      if (st.filled !== 2 || st.active !== 2) add(`one-time code: typing did not fill the boxes in order (${st.filled} filled, box ${st.active} active)`);
      const n = await f.evaluate((x) => x.querySelectorAll('.s4-code-field-slot').length);
      await page.keyboard.insertText(' 3-4 5 6 7 8 9 0');
      const st2 = await f.evaluate((x) => ({ v: x.querySelector(':scope > input').value, done: x._suiteDone }));
      if (st2.v.length !== n || !/^\d+$/.test(st2.v)) add(`one-time code: a pasted code with spaces and dashes did not fill every box ("${st2.v}")`);
      if (st2.done !== st2.v) add('one-time code: s4-complete did not fire when the last box filled');
      await page.keyboard.press('Control+A'); await page.keyboard.press('Backspace');
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
    }
    for (const f of (await visible('.s4-upload:not([data-variant]):not([data-disabled])')).slice(0, 1)) {
      const zone = f.locator('.s4-upload-zone');
      /* the zone is a real button that opens the file chooser (never drag-only) */
      try {
        if (!(await zone.evaluate((z) => z.tagName === 'BUTTON' && !z.disabled && z.tabIndex >= 0))) add('upload: the drop zone is not a real button in the Tab order');
        await zone.scrollIntoViewIfNeeded({ timeout: 8000 });   /* generous: parallel workers on a loaded machine made 2 to 3 seconds too tight */
        const [chooser] = await Promise.all([page.waitForEvent('filechooser', { timeout: 15000 }), zone.click({ timeout: 10000 })]);
        await chooser.setFiles({ name: 'suite-receipt.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 suite') });
      } catch (e) { add('upload: the drop zone did not open the file chooser (' + String(e.message).split('\n')[0].slice(0, 80) + ')'); continue; }
      await settle(400);
      const st = await f.evaluate((x) => { const l = S4.upload.files(x); const last = l[l.length - 1]; return { name: last && last.file.name, id: last && last.id, rows: x.querySelectorAll('.s4-upload-item:not([data-leaving])').length }; });
      if (st.name !== 'suite-receipt.pdf') { add('upload: a chosen file was not added'); continue; }
      const row = f.locator(`.s4-upload-item[data-id="${st.id}"]`);
      /* set and read in one go: the reference page pretends to upload the file and reports its own progress every 350ms (a
         timer quiet() does not wait on), so a read in a second round trip could see the page's next value, not this one
         (Firefox, about one run in four) */
      const moved = await f.evaluate((x, id) => { S4.upload.progress(x, id, 0.5); const b = x.querySelector(`.s4-upload-item[data-id="${id}"] .s4-upload-progress`); return { v: b && b.getAttribute('data-value'), shown: !!b && !b.hidden }; }, st.id);
      if (moved.v !== '0.5' || !moved.shown) add(`upload: S4.upload.progress did not move the bar (data-value ${moved.v}, shown ${moved.shown})`);
      await f.evaluate((x, id) => S4.upload.fail(x, id, 'Couldn’t upload.'), st.id);
      const retry = row.locator('.s4-upload-retry');
      if (!(await retry.isVisible())) add('upload: a failed file shows no Try Again');
      else {
        await f.evaluate((x) => { x._suiteRetry = 0; x.addEventListener('s4-retry', () => { x._suiteRetry++; }, { once: true }); });
        await retry.click();
        if (!(await f.evaluate((x) => x._suiteRetry))) add('upload: Try Again did not fire s4-retry');
      }
      await row.locator('.s4-upload-remove').click(); await settle(450);
      if (await f.evaluate((x, id) => S4.upload.files(x).some((e) => e.id === id), st.id)) add('upload: Remove did not remove the file');
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
    }
    for (const f of (await visible('.s4-time-field:not([data-error]):not([data-range-start]):not(:has(input:disabled))')).slice(0, 1)) {
      const inp = f.locator(':scope > input:not([type="hidden"])');
      if (!(await click(inp, 'time field'))) continue;
      await settle(420);
      const n = await inp.evaluate((i) => { const l = document.getElementById(i.getAttribute('aria-controls') || ''); return i.getAttribute('aria-expanded') === 'true' && l ? l.querySelectorAll('[role="option"]').length : 0; });
      if (!n) add('time field: a tap did not open its list of times');
      else if ((await listFits()) === 'off') add('time field list does not fit the screen');
      await page.keyboard.press('Escape'); await settle(300);
      await page.keyboard.press('Control+A'); await page.keyboard.type('545p');
      await page.evaluate(() => document.activeElement && document.activeElement.blur()); await settle(200);
      const v = await f.evaluate((x) => S4.timeField.value(x));
      if (v !== 17 * 60 + 45) add(`time field: "545p" was not read as 5:45 PM (got ${v})`);
    }
    for (const r of (await visible('.s4-rating:not([data-input])')).slice(0, 1)) {
      const st = await r.evaluate((x) => ({ label: x.getAttribute('aria-label') || '', num: (x.querySelector('.s4-rating-value') || {}).textContent || '' }));
      if (!/out of/.test(st.label) || !st.num.trim()) add('rating: a display has no number beside it or no spoken value');
    }
    for (const r of (await visible('.s4-rating[data-input]:not(:has(input:disabled))')).slice(0, 1)) {
      const stars = r.locator('.s4-rating-star');
      if (!(await click(stars.nth(2), 'rating star'))) continue;
      const v = await r.evaluate((x) => { const c = x.querySelector('input:checked'); return c ? +c.value : 0; });
      if (v !== 3) add(`rating: tapping the third star chose ${v}`);
      await page.keyboard.press('ArrowRight');
      const v2 = await r.evaluate((x) => ({ v: (x.querySelector('input:checked') || {}).value, on: x.querySelectorAll('.s4-rating-star[data-on]').length }));
      if (v2.v !== '4' || v2.on !== 4) add(`rating: the arrow key did not move to four stars (${v2.v}, ${v2.on} lit)`);
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
    }
    for (const f of (await visible('.s4-color-field:not([data-theme-seed]):not(:has(input:disabled))')).slice(0, 1)) {
      const sw = f.locator('.s4-color-field-swatch');
      if (!(await click(sw, 'color swatch'))) continue;
      await settle(420);
      const st = await sw.evaluate((b) => { const p = document.getElementById(b.getAttribute('aria-controls')); const a = document.activeElement; const r = p.getBoundingClientRect(); return { open: p.matches(':popover-open'), exp: b.getAttribute('aria-expanded'), inside: p.contains(a) && a.classList.contains('s4-swatch'), fits: r.left >= -1 && r.right <= innerWidth + 1 && r.top >= -1 && r.bottom <= innerHeight + 1 }; });
      if (!st.open || st.exp !== 'true') { add('color field: the swatch did not open its panel'); continue; }
      if (!st.inside) add('color field: focus did not go to the chosen accent');
      if (!st.fits) add('color field panel does not fit the screen');
      const before = await f.evaluate((x) => S4.colorField.value(x));
      await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter'); await settle(200);
      if ((await f.evaluate((x) => S4.colorField.value(x))) === before) add('color field: choosing another accent with the keyboard did not change the value');
      /* its popover closes by a timer once it has left: wait for that, as the menus do */
      await page.keyboard.press('Escape'); await settle(380);
      await until((id) => !document.getElementById(id).matches(':popover-open'), await sw.getAttribute('aria-controls'));
      const back = await sw.evaluate((b) => ({ shut: !document.getElementById(b.getAttribute('aria-controls')).matches(':popover-open'), focus: document.activeElement === b }));
      if (!back.shut) add('color field: Escape did not close the panel'); else if (!back.focus) add('color field: focus did not return to the swatch');
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
    }
    for (const f of (await visible('.s4-password:not(:has(input:disabled))')).slice(0, 1)) {
      const t = f.locator('.s4-password-toggle'), inp = f.locator(':scope > input');
      await page.evaluate(() => document.activeElement && document.activeElement.blur());
      if (!(await click(t, 'show password'))) continue;
      const st = await f.evaluate((x) => ({ type: x.querySelector(':scope > input').type, pressed: x.querySelector('.s4-password-toggle').getAttribute('aria-pressed'), field: document.activeElement === x.querySelector(':scope > input') }));
      if (st.type !== 'text' || st.pressed !== 'true') add('password: Show Password did not show the text and set aria-pressed');
      if (st.field) add('password: Show Password put the cursor in the field (decision 0049)');
      await t.click();
      if ((await inp.getAttribute('type')) !== 'password' || (await t.getAttribute('aria-pressed')) !== 'false') add('password: a second press did not hide it again');
    }
    for (const f of (await visible('.s4-password[data-strength]:not(:has(input:disabled))')).slice(0, 1)) {
      /* an empty field hides its meter: type a password the way a person would, read the words, then put it back */
      const inp = f.locator(':scope > input'), was = await inp.inputValue();
      if (!was) { try { await inp.fill('maple7'); } catch (e) { add('password: could not type into the strength field'); continue; } await settle(120); }
      const w = await f.evaluate((x) => { const m = x.querySelector('.s4-password-strength'); return m && !m.hidden ? m.textContent : 'none'; });
      if (!/Strength: /.test(w)) add('password: the strength meter has no words');
      if (!was) { await inp.fill(''); await page.evaluate(() => document.activeElement && document.activeElement.blur()); }
    }
    for (const el of (await visible('.s4-inline-edit:not(:has(input:disabled))')).slice(0, 1)) {
      const inp = el.locator(':scope > input');
      const before = await inp.inputValue();
      await el.evaluate((x) => { x._suiteChange = null; x.addEventListener('s4-change', (e) => { x._suiteChange = e.detail; }, { once: true }); });
      if (!(await click(inp, 'inline edit'))) continue;
      await page.keyboard.press('End'); await page.keyboard.type(' X'); await page.keyboard.press('Escape'); await settle(200);
      if ((await inp.inputValue()) !== before) add('inline edit: Escape did not put the saved value back');
      await inp.click(); await page.keyboard.press('End'); await page.keyboard.type(' X'); await page.keyboard.press('Enter'); await settle(300);
      const ch = await el.evaluate((x) => x._suiteChange);
      if (!ch || ch.previous !== before) add('inline edit: Enter did not save (no s4-change with the previous value)');
      const undo = page.locator('.s4-snackbar button', { hasText: 'Undo' }).first();
      if (await undo.isVisible().catch(() => false)) { await undo.click(); await settle(300); if ((await inp.inputValue()) !== before) add('inline edit: Undo did not put the previous value back'); }
      else add('inline edit: saving offered no Undo');
    }
    /* date fields and selects open their glass popup */
    for (const d of (await visible('.s4-date-picker-field')).slice(0, 2)) {
      if (!(await click(d, 'date field'))) continue;
      await settle(480);
      const pop = await page.evaluate(() => { const p = document.querySelector('.s4-date-picker:popover-open, .s4-date-picker[open], .s4-date-picker:not([hidden])'); if (!p) return 'none'; const r = p.getBoundingClientRect(); return r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1 ? 'off' : 'ok'; });
      if (pop === 'off') add('date picker does not fit the screen');
      await page.keyboard.press('Escape'); await settle(380);
    }
    /* tooltips (pointer devices) */
    if (!phone) {
      const tip = (await visible('[data-tooltip]'))[0];
      if (tip) { try { await tip.scrollIntoViewIfNeeded({ timeout: 1000 }); await tip.hover({ timeout: 1500 }); await settle(700); (await page.evaluate(edgeAudit)).forEach(add); await page.mouse.move(1, 1); await settle(300); } catch (e) {} }
    }
    /* data at scale (issue 59, round 0056): data tables, filters and views, code blocks, chart ranges and legends */
    for (const t of (await visible('table.s4-table[data-s4-cols]')).slice(0, 1)) {
      const info = await t.evaluate((x) => { const c = x._s4data; if (!c || !c.loaded) return null; const rows = [...x.tBodies[0].rows].filter((r) => !r.classList.contains('s4-table-spacer')); return { items: c.items.length, total: c.rows.length, count: +x.getAttribute('aria-rowcount'), foot: x.tFoot ? 1 : 0, drawn: rows.length, indexed: rows.every((r) => +r.getAttribute('aria-rowindex') >= 2) }; });
      if (!info) continue;
      if (info.count !== info.items + 1 + info.foot) add(`data table: aria-rowcount is ${info.count}, the rows are ${info.items + 1 + info.foot}`);
      if (!info.indexed) add('data table: a drawn row has no aria-rowindex');
      if (info.total > 200 && info.drawn > 120) add(`data table: ${info.drawn} rows are in the page for ${info.total} (rows off screen must not be drawn)`);
      /* scrolling far keeps the page small and the row numbers right */
      if (info.total > 200) {
        const far = await t.evaluate(async (x) => { const w = x.closest('.s4-table-wrap'); w.scrollTop = w.scrollHeight / 2; x._s4data.paint(); await new Promise((r) => requestAnimationFrame(r)); const rows = [...x.tBodies[0].rows].filter((r) => !r.classList.contains('s4-table-spacer')); const out = { drawn: rows.length, first: +rows[0].getAttribute('aria-rowindex') }; w.scrollTop = 0; x._s4data.paint(); return out; });
        if (far.drawn > 120 || far.first < 20) add(`data table: after scrolling halfway ${far.drawn} rows are drawn, the first is row ${far.first}`);
      }
      /* sort from the header */
      const sortBtn = t.locator('thead .s4-table-sort').first();
      if (await sortBtn.isVisible().catch(() => false) && await click(sortBtn, 'data table sort')) {
        await settle(200);
        const st = await t.evaluate((x) => { const th = x.querySelector('thead .s4-table-sort').closest('th'), c = x._s4data, f = c.sortBy && c.sortBy.field, v = c.view.map((i) => c.rows[i][f]); return { aria: th.getAttribute('aria-sort'), ok: !!f && v.every((a, i) => i === 0 || a == null || v[i - 1] == null || (typeof a === 'number' ? a >= v[i - 1] : String(a).localeCompare(String(v[i - 1]), undefined, { numeric: true, sensitivity: 'base' }) >= 0)) }; });
        if (st.aria !== 'ascending' || !st.ok) add(`data table: sorting did not order the rows (aria-sort ${st.aria})`);
        await t.evaluate((x) => x._s4data.sort(null));
      }
      /* the keyboard: one row in the Tab order, arrows move, Space picks, Escape clears */
      const row0 = t.locator('tbody tr[tabindex="0"]').first();
      if (await row0.isVisible().catch(() => false)) {
        await row0.focus(); const i0 = +(await row0.getAttribute('aria-rowindex'));
        await page.keyboard.press('ArrowDown');
        const i1 = await page.evaluate(() => +(document.activeElement.getAttribute('aria-rowindex') || 0));
        if (i1 !== i0 + 1) add(`data table: ArrowDown moved from row ${i0} to ${i1}`);
        if (await t.evaluate((x) => !!x.querySelector('thead [data-check]'))) {
          await page.keyboard.press(' ');
          const n = await t.evaluate((x) => x._s4data.selected.size);
          if (n !== 1) add(`data table: Space on a row picked ${n} rows`);
          const bar = await t.evaluate((x) => { const b = x.getAttribute('data-selection-bar') && document.querySelector(x.getAttribute('data-selection-bar')); return b ? !b.hidden : null; });
          if (bar === false) add('data table: the selection bar did not show when a row was picked');
          await page.keyboard.press('Escape'); await settle(200);
          if (await t.evaluate((x) => x._s4data.selected.size)) add('data table: Escape did not clear the picked rows');
        }
        /* Right moves into the row's cells; Enter on a cell that edits puts the cursor in it (a key press), Escape puts it back */
        if (await t.evaluate((x) => !!x.querySelector('tbody td[data-edit]'))) {
          let hops = 0, onEdit = false;
          while (hops++ < 12 && !(onEdit = await page.evaluate(() => document.activeElement.matches('td[data-edit]')))) await page.keyboard.press('ArrowRight');
          if (!onEdit) add('data table: Right never reached a cell that edits');
          else {
            await page.keyboard.press('Enter');
            const typing = await page.evaluate(() => document.activeElement.matches('.s4-table-input'));
            if (!typing) add('data table: Enter on a cell that edits did not start editing');
            const before = await page.evaluate(() => document.activeElement.value);
            await page.keyboard.type('9'); await page.keyboard.press('Escape');
            const back = await page.evaluate(() => ({ cell: document.activeElement.matches('td[data-edit]'), value: document.activeElement.querySelector('input') && document.activeElement.querySelector('input').value }));
            if (!back.cell || back.value !== before) add('data table: Escape did not cancel the edit and return to the cell');
            await page.keyboard.press('Enter'); await page.keyboard.type('7'); await page.keyboard.press('Enter'); await settle(300);
            const saved = await page.evaluate(() => ({ snack: !!document.querySelector('.s4-snackbar'), undo: [...document.querySelectorAll('.s4-snackbar button')].some((b) => /undo/i.test(b.textContent)) }));
            if (!saved.undo) add('data table: saving an edit offered no Undo');
            else { await page.locator('.s4-snackbar button', { hasText: 'Undo' }).first().click().catch(() => {}); await settle(300); }
          }
        }
      }
      /* details in place */
      const ex = t.locator('tbody .s4-table-expand').first();
      if (await ex.isVisible().catch(() => false) && await click(ex, 'row details')) {
        await settle(500);
        const open = await t.evaluate((x) => { const b = x.querySelector('tbody .s4-table-expand[aria-expanded="true"]'); return !!b && !!document.getElementById(b.getAttribute('aria-controls')); });
        if (!open) add('data table: the details button did not open the row details in place');
        await click(t.locator('tbody .s4-table-expand[aria-expanded="true"]').first(), 'row details (close)'); await settle(500);
      }
      /* a column grip: in a data table's header the arrows move along it, so Shift with the arrows widens */
      const grip = t.locator('thead .s4-table-grip').first();
      if (await grip.isVisible().catch(() => false)) {
        await grip.focus(); const w0 = +(await grip.getAttribute('aria-valuenow'));
        await page.keyboard.press('Shift+ArrowRight');
        const w1 = +(await grip.getAttribute('aria-valuenow'));
        if (!(w1 !== w0)) add('data table: a column grip did not resize with Shift and the arrow keys');
        await page.keyboard.press('Shift+ArrowLeft');
      }
      /* the grid pattern (decision 0065): one Tab stop for the header and one for the body, arrows move along the header,
         Home and End within a row, Up from the first row to the header, Tab leaves the table, the same header order */
      const grid = await t.evaluate((x) => {
        const o = [], vis = (e) => e.getClientRects().length && !e.closest('[hidden]');
        const stops = (root) => [...root.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')].filter((e) => vis(e) && !e.disabled && e.tabIndex >= 0);
        if (x.tHead && stops(x.tHead).length !== 1) o.push(`data table: the header has ${stops(x.tHead).length} Tab stops (one, the arrows move along it)`);
        if (stops(x.tBodies[0]).length !== 1) o.push(`data table: the body has ${stops(x.tBodies[0]).length} Tab stops (one, the current row)`);
        x.querySelectorAll('thead th').forEach((th) => {
          const s = th.querySelector('.s4-table-sort'), m = th.querySelector('.s4-table-col-menu'), g = th.querySelector('.s4-table-grip');
          const before = (a, b) => !a || !b || !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
          if (!before(s, m) || !before(m, g) || !before(s, g)) o.push(`data table: the "${(th.textContent || '').trim()}" header puts its controls in another order (name, options, grip in every column)`);
        });
        return o;
      });
      grid.forEach(add);
      /* decision 0069: a toolbar button that opens a table's column menu belongs to the toolbar, never to the grid (its header holds the per-column controls only) */
      (await page.evaluate(() => [...document.querySelectorAll('[data-table-columns]')].flatMap((m) => [...document.querySelectorAll(`[data-menu="${m.id}"]`)].filter((b) => b.closest('table, [role="grid"], [role="table"], [role="treegrid"]')).map(() => `data table: the toolbar button for "${m.id}" sits inside the table (a grid holds rows and cells only)`)))).forEach(add);
      const headStop = await t.evaluate((x) => { const e = x.tHead && [...x.tHead.querySelectorAll('[tabindex="0"], button, input')].find((b) => b.tabIndex === 0 && b.getClientRects().length); if (!e) return false; e.setAttribute('data-kt-head', ''); return true; });
      if (headStop) {
        await t.locator('[data-kt-head]').focus();
        await page.keyboard.press('ArrowRight');
        if (await page.evaluate(() => document.activeElement.hasAttribute('data-kt-head') || !document.activeElement.closest('thead'))) add('data table: Right did not move along the header');
        if (await t.evaluate((x) => [...x.tHead.querySelectorAll('button, input, .s4-table-grip')].filter((b) => b.tabIndex === 0).length !== 1)) add('data table: moving along the header left more than one Tab stop');
        await page.keyboard.press('ArrowDown');
        /* the current row, or in a table worked in cell by cell (data-cells, decision 0146) the current cell of it */
        const onRow = (n = '') => page.evaluate((n) => { const a = document.activeElement, tr = a.closest('tbody tr[data-n]'); return !!tr && (!n || tr.dataset.n === n) && (a === tr || !!a.closest('table[data-cells]')); }, n);
        if (!(await onRow())) add('data table: Down from the header did not go to the current row');
        else {
          await t.evaluate((x) => x._s4data.go(0));
          await page.keyboard.press('End');
          const end = await page.evaluate(() => { const a = document.activeElement; return { body: a === document.body, inRow: !!a.closest('tbody tr[data-n="0"]'), row: a.matches('tr') }; });
          if (end.body || !end.inRow) add('data table: End in a row left the row' + (end.body ? ' (focus on <body>)' : ''));
          else if (end.row && await t.evaluate((x) => x.querySelectorAll('tbody tr[data-n="0"] button, tbody tr[data-n="0"] input').length)) add('data table: End did not move to the end of the row');
          await page.keyboard.press('Home');
          if (!(await onRow('0'))) add('data table: Home did not return to the start of the row');
          await page.keyboard.press('ArrowUp');
          if (await page.evaluate(() => !document.activeElement.closest('thead'))) add('data table: Up from the first row did not go to the header');
          /* Tab leaves the table for the next control, never <body>; Shift+Tab from the body reaches the header in one step */
          await t.evaluate((x) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'After'; b.setAttribute('data-kt-after', ''); (x.closest('.s4-table-wrap') || x).after(b); x._s4data.go(0); });
          await page.keyboard.press('Tab');
          if (await page.evaluate(() => !document.activeElement.hasAttribute('data-kt-after'))) add(`data table: Tab from a row did not leave the table for the next control (focus on ${await page.evaluate(() => document.activeElement === document.body ? '<body>' : document.activeElement.tagName.toLowerCase())})`);
          await t.evaluate((x) => x._s4data.go(0));
          await page.keyboard.press('Shift+Tab');
          if (await page.evaluate(() => !document.activeElement.closest('thead'))) add('data table: Shift+Tab from the body did not reach the header in one step');
          await page.evaluate(() => document.querySelectorAll('[data-kt-after]').forEach((b) => b.remove()));
        }
        await page.evaluate(() => document.querySelectorAll('[data-kt-head]').forEach((b) => b.removeAttribute('data-kt-head')));
      }
    }
    for (const f of (await visible('.s4-filter')).slice(0, 1)) {
      const search = f.locator('.s4-filter-bar input[type="search"]').first();
      const has = await f.evaluate((x) => !!x._s4filter && !!x._s4filter.target);
      if (!has) continue;
      if (await search.isVisible().catch(() => false)) {
        const before = await f.evaluate((x) => x._s4filter.target.view.length);
        await search.fill('zzzz-nothing'); await settle(500);
        const st = await f.evaluate((x) => ({ n: x._s4filter.target.view.length, chip: !!x.querySelector('.s4-filter-active .s4-chip'), url: location.search }));
        if (st.n !== 0) add('filter: a search that matches nothing left rows showing');
        if (!st.chip) add('filter: the search did not show as a chip among the filters in force');
        if (f.evaluate && await f.evaluate((x) => x.hasAttribute('data-url')) && !/q=/.test(st.url)) add('filter: the search is not in the address');
        await search.fill(''); await settle(500);
        const after = await f.evaluate((x) => x._s4filter.target.view.length);
        if (after !== before) add(`filter: clearing the search left ${after} of ${before} rows`);
      }
      const views = await f.locator('.s4-filter-views .s4-chip[aria-pressed="false"]').all();
      if (views.length) {
        const want = await views[0].getAttribute('data-view');
        if (await click(views[0], 'saved view')) {
          await settle(300);
          const got = await f.evaluate((x) => { const c = x.querySelector('.s4-filter-views .s4-chip[aria-pressed="true"]'); return c ? c.dataset.view : null; });
          if (got !== want) add(`filter: choosing a saved view did not select it (pressed: ${got})`);
          await click(f.locator('.s4-filter-views .s4-chip').first(), 'first saved view'); await settle(300);
        }
      }
    }
    for (const c of (await visible('.s4-code .s4-code-actions')).slice(0, 1)) {
      const wrap = c.locator('button[aria-pressed]').first();
      if (await click(wrap, 'code Wrap')) {
        const on = await c.evaluate((x) => x.closest('.s4-code').hasAttribute('data-wrap'));
        const pressed = await wrap.getAttribute('aria-pressed');
        await click(wrap, 'code Wrap again');
        if (on !== (pressed === 'true')) add('code: the Wrap button and the block disagree');
      }
    }
    for (const lg of (await visible('.s4-chart-legend[data-toggle]')).slice(0, 1)) {
      const b = lg.locator('.s4-chart-series').first();
      const marks = () => b.evaluate((x) => x.closest('.s4-chart').querySelectorAll('.s4-chart-line, .s4-chart-mark').length);
      const m0 = await marks();
      if (await click(b, 'chart legend')) {
        await settle(200);
        const st = { pressed: await lg.locator('.s4-chart-series').first().getAttribute('aria-pressed'), m: await marks() };
        if (st.pressed !== 'false' || !(st.m < m0)) add('chart: switching a series off in the legend did not hide it');
        await click(lg.locator('.s4-chart-series').first(), 'chart legend again'); await settle(200);
      }
    }
    for (const r of (await visible('.s4-chart-range')).slice(0, 1)) {
      const off = r.locator('.s4-button-group button:not([aria-pressed="true"]):not([value="custom"])').first();
      await r.evaluate((x) => { x._s4got = null; x.addEventListener('s4-range', (e) => { x._s4got = e.detail; }, { once: true }); });
      if (await click(off, 'chart range')) { await settle(200); if (!(await r.evaluate((x) => !!x._s4got && !!x._s4got.from))) add('chart: choosing a range sent no s4-range'); }
    }
    await closeAll();
  }
  /* nothing may be left open or stuck mid-animation */
  await settle(700);
  const left = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll('dialog[open]').forEach((d) => out.push(`dialog "${d.id}" was left open`));
    const stuck = document.getAnimations().filter((a) => { try { const t = a.effect.getComputedTiming(); return a.playState === 'running' && t.iterations !== Infinity && (a.currentTime || 0) > 1500; } catch (e) { return false; } });
    if (stuck.length) out.push(`${stuck.length} animation(s) still running long after they should have ended`);
    return out;
  }).catch(() => []);
  left.forEach(add);
}

/* ---------- desktop anatomy by keyboard (issue 60): menu bar, submenus, tree, document tabs, context menus ---------- */
async function desktopKeys(page, add) {
  const ev = (fn, a) => page.evaluate(fn, a);
  const openMenus = () => ev(() => [...document.querySelectorAll('.s4-menu')].filter((m) => m.matches(':popover-open') && !m._s4closing).map((m) => m.id));
  const active = () => ev(() => { const a = document.activeElement; return { menubar: !!(a && a.closest && a.closest('.s4-menubar')), inMenu: !!(a && a.closest && a.closest('.s4-menu')), text: a ? (a.textContent || '').trim().slice(0, 30) : '', sub: !!(a && a.dataset && a.dataset.submenu) }; });
  const settle = () => quiet(page);   /* was a fixed 260ms (issue #30) */
  const mod = await ev(() => (window.S4 && S4.desktop && /mac|ios/.test(S4.desktop.platform)) ? 'Meta' : 'Control');
  /* menu bar */
  if (await ev(() => [...document.querySelectorAll('.s4-menubar')].some((b) => b.getClientRects().length && b.querySelector('.s4-menubar-item')))) {
    /* start from a control in the window, so the second Escape has somewhere to give focus back to */
    await ev(() => { const bar = [...document.querySelectorAll('.s4-menubar')].find((b) => b.getClientRects().length), host = (bar && bar.closest('.s4-app, .s4-example, section')) || document; const c = [...host.querySelectorAll('button:not([disabled]), a[href]')].find((x) => x.getClientRects().length && !x.closest('.s4-menubar, .s4-menu, [hidden], [inert], dialog')); if (c) { c.setAttribute('data-kt-start', ''); c.focus(); } else if (document.activeElement) document.activeElement.blur(); });
    await page.keyboard.press('F10'); await settle();
    let a = await active();
    if (!a.menubar) add('menu bar: F10 did not move focus to the bar');
    else {
      const first = a.text;
      await page.keyboard.press('ArrowRight'); await settle(); a = await active();
      if (!a.menubar || a.text === first) add('menu bar: Right did not move along the bar');
      await page.keyboard.press('ArrowDown'); await settle();
      const m1 = await openMenus(); a = await active();
      if (!m1.length || !a.inMenu) add('menu bar: Down did not open a menu with focus in it');
      if (!a.sub) { await page.keyboard.press('ArrowRight'); await settle(); const m2 = await openMenus(); if (!m2.length || m2.join() === m1.join()) add('menu bar: Right inside a menu did not move to the next menu'); }
      await page.keyboard.press('Escape'); await settle(); a = await active();
      if ((await openMenus()).length || !a.menubar) add('menu bar: Escape did not close the menu and return to the bar');
      await page.keyboard.press('Escape'); await settle(); a = await active();
      if (a.menubar) add('menu bar: Escape on the bar did not give focus back');
      else if (await ev(() => !!document.querySelector('[data-kt-start]') && !(document.activeElement && document.activeElement.hasAttribute('data-kt-start')))) add('menu bar: the second Escape did not give focus back to where it was before F10');
    }
    /* opened with a click: Escape twice returns to where focus was, never <body> */
    if (await ev(() => !!document.querySelector('[data-kt-start]'))) {
      await ev(() => document.querySelector('[data-kt-start]').focus());
      const item = page.locator('.s4-menubar-item').filter({ visible: true }).first();
      await item.click(); await settle();
      await page.keyboard.press('Escape'); await settle(); await page.keyboard.press('Escape'); await settle();
      const at = await ev(() => { const a = document.activeElement; return !a || a === document.body ? 'body' : a.hasAttribute('data-kt-start') ? 'start' : (a.className || a.tagName); });
      if (at === 'body') add('menu bar: after a click and two Escapes, focus dropped to <body>');
      else if (at !== 'start') add(`menu bar: after a click and two Escapes, focus went to ${at}, not back to where it was`);
    }
    await ev(() => document.querySelectorAll('[data-kt-start]').forEach((x) => x.removeAttribute('data-kt-start')));
    /* a submenu: Right opens it, Left closes it */
    const sub = await ev(() => { for (const b of document.querySelectorAll('.s4-menubar-item')) { const m = document.getElementById(b.dataset.menu); if (m && m.querySelector('[data-submenu]') && b.getClientRects().length) { b.setAttribute('data-kt-sub', ''); return m.querySelector('[data-submenu]').textContent.trim(); } } return ''; });
    if (sub) {
      await page.click('[data-kt-sub]'); await settle();
      const ok = await ev(() => { const it = [...document.querySelectorAll('.s4-menu:popover-open [data-submenu]')][0]; if (!it) return false; it.focus(); return true; });
      if (ok) {
        await page.keyboard.press('ArrowRight'); await settle();
        const n = (await openMenus()).length; a = await active();
        if (n < 2 || !a.inMenu || a.sub) add(`menu bar: Right on "${sub}" did not open its submenu`);
        await page.keyboard.press('ArrowLeft'); await settle(); a = await active();
        if ((await openMenus()).length !== 1 || !a.sub) add(`menu bar: Left did not close the submenu of "${sub}" and return to it`);
      }
      await page.keyboard.press('Escape'); await settle(); await page.keyboard.press('Escape'); await settle();
      await ev(() => document.querySelectorAll('[data-kt-sub]').forEach((x) => x.removeAttribute('data-kt-sub')));
    }
  }
  /* tree */
  const hasTree = await ev(() => { const t = [...document.querySelectorAll('.s4-tree')].find((x) => x.getClientRects().length && x.querySelector('[role="treeitem"]')); if (!t) return false; t.setAttribute('data-kt-tree', ''); const it = t.querySelector('[role="treeitem"][tabindex="0"]'); if (!it) return 'none'; it.focus(); return true; });
  if (hasTree === 'none') add('tree: no item is in the tab order');
  else if (hasTree) {
    const st = () => ev(() => { const a = document.activeElement; return { item: !!(a && a.matches('[role="treeitem"]')), label: a && a.querySelector ? (a.querySelector(':scope > .s4-tree-row .s4-tree-label') || {}).textContent : '', exp: a && a.getAttribute && a.getAttribute('aria-expanded') }; });
    const s0 = await st();
    await page.keyboard.press('ArrowDown'); await settle(); const s1 = await st();
    if (!s1.item || s1.label === s0.label) add('tree: Down did not move to the next item');
    await page.keyboard.press('Home'); await settle(); const s2 = await st();
    if (!s2.item) add('tree: Home lost focus');
    /* a closed folder opens with Right and closes with Left */
    const folder = await ev(() => { const t = document.querySelector('[data-kt-tree]'); const f = [...t.querySelectorAll('[role="treeitem"][aria-expanded="false"]')].find((x) => x.getClientRects().length && !x.hasAttribute('data-lazy')); if (!f) return false; t.querySelectorAll('[role="treeitem"]').forEach((x) => { x.tabIndex = x === f ? 0 : -1; }); f.focus(); return true; });
    if (folder) {
      await page.keyboard.press('ArrowRight'); await settle();
      if (!(await untilIn(page, () => { const a = document.activeElement; return !!a && a.getAttribute('aria-expanded') === 'true'; }))) add('tree: Right did not open a closed folder');
      await page.keyboard.press('ArrowLeft'); await settle();
      if (!(await untilIn(page, () => { const a = document.activeElement; return !!a && a.getAttribute('aria-expanded') === 'false'; }))) add('tree: Left did not close the open folder');
    }
    await ev(() => document.querySelectorAll('[data-kt-tree]').forEach((x) => x.removeAttribute('data-kt-tree')));
  }
  /* document tabs */
  const dt = await ev(() => { const b = [...document.querySelectorAll('.s4-doc-tabs')].find((x) => x.getClientRects().length && x.querySelectorAll('.s4-doc-tab').length > 1); if (!b) return false; b.setAttribute('data-kt-tabs', ''); b.querySelector('.s4-doc-tab-label[aria-selected="true"]').focus(); return true; });
  if (dt) {
    const st = () => ev(() => { const b = document.querySelector('[data-kt-tabs]'); return { n: b.querySelectorAll('.s4-doc-tab').length, sel: (b.querySelector('.s4-doc-tab-label[aria-selected="true"]') || {}).textContent, focus: !!(document.activeElement && document.activeElement.matches('.s4-doc-tab-label')) }; });
    const t0 = await st();
    await page.keyboard.press('ArrowRight'); await settle(); const t1 = await st();
    if (t1.sel === t0.sel || !t1.focus) add('document tabs: Right did not select the next tab');
    await page.keyboard.press('Delete'); await settle(); const t2 = await st();
    const kept = t2.n === t1.n;   /* an app may keep a tab open (its s4-close was cancelled) */
    if (!kept) {
      if (t2.n !== t1.n - 1 || !t2.focus) add('document tabs: Delete did not close the tab and keep focus in the row');
      await page.keyboard.press(`${mod}+Shift+KeyT`); await settle(); const t3 = await st();
      if (t3.n !== t1.n) add('document tabs: mod+Shift+T did not reopen the closed tab');
    }
    await ev(() => document.querySelectorAll('[data-kt-tabs]').forEach((x) => x.removeAttribute('data-kt-tabs')));
    await page.keyboard.press('Escape');
  }
  /* mod+comma (Settings, decision 0062): focus lands in the settings view, never on <body> */
  const hasSettings = await ev(() => !!(window.S4 && S4.commands && S4.commands.list().some((c) => c.shortcut === 'mod+comma')));
  if (hasSettings) {
    const startView = await ev(() => { const v = document.querySelector('.s4-view:not([hidden])'); return v ? v.dataset.view : ''; });
    await page.keyboard.press(`${mod}+Comma`); await settle();
    await untilIn(page, (v) => { const a = document.activeElement, w = document.querySelector('.s4-view:not([hidden])'); return !!a && a !== document.body && !!w && w.dataset.view !== v && w.contains(a); }, startView, 3000);
    const st = await ev(() => { const a = document.activeElement, v = document.querySelector('.s4-view:not([hidden])'); return { body: !a || a === document.body, inView: !!(v && a && v.contains(a)), view: v ? v.dataset.view : '' }; });
    if (st.body) add('mod+comma: focus dropped to <body> (it lands in the settings view)');
    else if (!st.inView) add(`mod+comma: focus did not move into the "${st.view}" view`);
    if (startView && startView !== st.view) await ev((v) => { const app = document.querySelector('.s4-app'); if (app && S4.app) S4.app.go(app, v); }, startView);
    await settle();
  }
  /* a right-click menu from the keyboard */
  const host = await ev(() => { const h = [...document.querySelectorAll('[data-context-menu]')].find((x) => x.getClientRects().length && (x.tabIndex >= 0 || x.matches('[role="treeitem"], [role="option"]')) && !x.closest('[hidden]')); if (!h) return false; h.focus(); return document.activeElement === h; });
  if (host) {
    await page.keyboard.press('Shift+F10'); await settle();
    if (!(await openMenus()).length) add('context menu: Shift+F10 did not open the menu of the focused element');
    await page.keyboard.press('Escape'); await settle();
  }
  await ev(() => { document.querySelectorAll('.s4-menu').forEach((m) => { if (m.matches(':popover-open') && window.S4 && S4.menu) S4.menu.close(m, false); }); if (document.activeElement) document.activeElement.blur(); });
}

/* ---------- run ---------- */
/* ---------- script APIs that follow the page (decision 0060) ----------
   run once per page that has them: a seed's default variant, restore keeping a fixed brand, data-accent set by
   setAttribute, S4.buttonGroup.set moving the ink, and a select changed from script redrawing its picker */

/* Escape closes every opener's popup and leaves focus on the opener (decision 0073, issue 73): any button that has
   aria-haspopup, or controls a popover, dialog, listbox, menu or expand, is clicked; if something opened, Escape must close it
   and focus must be on the button. The combobox's Show Options toggle did not (Escape was handled on the input only). */
async function openerAudit(page, add) {
  const n = await page.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden], [inert], dialog:not([open]), [popover]:not(:popover-open), [aria-hidden="true"], [data-s4-skip]'); };
    const popupish = (e) => {
      const hp = e.getAttribute('aria-haspopup'); if (hp && hp !== 'false') return true;
      const t = document.getElementById((e.getAttribute('aria-controls') || '').split(' ')[0]);
      return !!t && (t.matches('[popover], dialog, [role="listbox"], [role="menu"], [role="dialog"], .s4-expand') || !!t.closest('[popover]'));
    };
    let i = 0;
    document.querySelectorAll('button, [role="button"], a[href], input[role="combobox"]').forEach((e) => { e.removeAttribute('data-qa-opener'); if (i < 8 && !e.disabled && e.getAttribute('aria-disabled') !== 'true' && vis(e) && (e.hasAttribute('aria-haspopup') || e.hasAttribute('aria-expanded')) && popupish(e)) e.setAttribute('data-qa-opener', String(i++)); });
    return i;
  });
  const state = () => page.evaluate(() => ({ popups: document.querySelectorAll('[popover]:popover-open, dialog[open]').length, expanded: [...document.querySelectorAll('[data-qa-opener]')].map((e) => e.getAttribute('aria-expanded')) }));
  for (let i = 0; i < n; i++) {
    const l = page.locator(`[data-qa-opener="${i}"]`);
    if (!(await l.count())) continue;
    const name = await l.evaluate((e) => (e.getAttribute('aria-label') || e.textContent || e.id || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 30)).catch(() => '?');
    try { await l.scrollIntoViewIfNeeded({ timeout: 2000 }); await page.keyboard.press('Escape'); await quiet(page); } catch (e) { continue; }
    const before = await state();
    try { await l.click({ timeout: 2500 }); } catch (e) { continue; }
    await quiet(page);
    const opened = await l.evaluate((e, b) => e.getAttribute('aria-expanded') === 'true' || document.querySelectorAll('[popover]:popover-open, dialog[open]').length > b, before.popups);
    if (!opened) { await page.keyboard.press('Escape'); await quiet(page); continue; }
    await page.keyboard.press('Escape');
    /* wait for what Escape promises (the opener says closed, the popup has gone) rather than a fixed time: the popup leaves on
       its exit motion, which a loaded WebKit runner stretched past 650ms (issue 210); 2s is the limit, not the wait */
    await page.waitForFunction(([k, b]) => { const e = document.querySelector(`[data-qa-opener="${k}"]`); return !e || (e.getAttribute('aria-expanded') !== 'true' && document.querySelectorAll('[popover]:popover-open, dialog[open]').length <= b); }, [i, before.popups], { timeout: 2000, polling: 50 }).catch(() => {});
    const after = await l.evaluate((e, b) => ({ expanded: e.getAttribute('aria-expanded'), popups: document.querySelectorAll('[popover]:popover-open, dialog[open]').length, focus: document.activeElement === e || e.contains(document.activeElement), body: document.activeElement === document.body }), before.popups);
    if (after.expanded === 'true' || after.popups > before.popups) { add(`opener "${name}": Escape did not close what it opened (decision 0073)`); await page.mouse.click(2, 2).catch(() => {}); await quiet(page); }
    else if (!after.focus) add(`opener "${name}": after Escape focus is ${after.body ? 'on <body>' : 'not on the button'} (it goes back to the opener; decision 0073)`);
  }
}

/* A copy or share button, with the clipboard refusing (the init script in runPage): no script error, and a message that says it
   could not, never "copied" (decision 0073, issue 74). */
async function copyAudit(page, add) {
  const names = await page.evaluate(() => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('[hidden], [inert], dialog:not([open]), [popover]:not(:popover-open), [data-s4-skip]'); };
    let i = 0;
    document.querySelectorAll('[data-qa-copy]').forEach((e) => e.removeAttribute('data-qa-copy'));
    document.querySelectorAll('button, [role="button"]').forEach((e) => { const t = (e.getAttribute('aria-label') || e.textContent || '').trim(); if (i < 3 && !e.disabled && /^(copy|share)\b|\bcopy (code|link|key|recipe|settings|answers)\b/i.test(t) && vis(e)) { e.setAttribute('data-qa-copy', String(i++)); } });
    return i;
  });
  for (let i = 0; i < names; i++) {
    const l = page.locator(`[data-qa-copy="${i}"]`); if (!(await l.count())) continue;
    const name = await l.evaluate((e) => (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 30));
    const tries = (await page.evaluate(() => {   /* all that is said from the press on: a snackbar stays four seconds, and a slow machine may look later than that */
      window.__said = []; if (!window.__hears) (window.__hears = new MutationObserver((l) => l.forEach((m) => { const box = m.target.nodeType === 1 && m.target.closest('.s4-snackbar, [role="status"], [role="alert"]'); if (box) m.addedNodes.forEach((n) => window.__said.push(n.textContent.trim())); }))).observe(document.body, { childList: true, subtree: true });
      return window.__copyTries || 0;
    }));
    try { await l.scrollIntoViewIfNeeded({ timeout: 2000 }); await l.click({ timeout: 2500 }); } catch (e) { continue; }
    await quiet(page);
    if (!(await page.evaluate((t) => (window.__copyTries || 0) > t, tries))) continue;   /* a demo button called Share that copies nothing is not a copy button */
    const said = await page.evaluate(() => [...document.querySelectorAll('.s4-snackbar, [role="status"], [role="alert"]')].map((e) => e.textContent.trim()).concat(window.__said).filter(Boolean).join(' | '));
    if (!/could ?n.t|could not|can.t|unable|copy it yourself|select/i.test(said)) add(`"${name}" with the clipboard refusing says ${said ? `"${said.slice(0, 50)}"` : 'nothing'} (it must say it could not copy; S4.util.copy, decision 0073)`);
    await page.keyboard.press('Escape'); await quiet(page);
  }
}

async function apiAudit(page, add) {
  const out = await page.evaluate(async () => {
    const o = [], wait = () => (window.__s4quiet && window.__s4quiet.idle ? window.__s4quiet.idle() : new Promise((r) => setTimeout(r, 500)));   /* until the page holds still (issue #30) */
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    /* S4.util.copy (decision 0073): a promise that never rejects; false when the browser refuses (this page's clipboard does), true when it writes */
    if (window.S4 && S4.util && S4.util.copy) {
      try {
        const refused = await S4.util.copy('x', { silent: true });
        if (refused !== false) o.push('S4.util.copy resolved ' + refused + ' although the clipboard refused');
        const said = []; const real = S4.snackbar; if (real) S4.snackbar = (m) => { said.push(typeof m === 'string' ? m : m && m.text); };
        await S4.util.copy('x'); await S4.util.copy('x', { fail: 'No luck' });
        const failMsgs = said.slice();
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.resolve() } });
        const ok = await S4.util.copy('x', { done: 'Link copied' }); await S4.util.copy('x');
        if (real) S4.snackbar = real;
        if (ok !== true) o.push('S4.util.copy resolved ' + ok + ' when the clipboard accepted the text');
        if (real && (!/copy it yourself/.test(failMsgs[0] || '') || failMsgs[1] !== 'No luck')) o.push('S4.util.copy did not say it could not copy: ' + JSON.stringify(failMsgs));
        if (real && (said[2] !== 'Link copied' || said[3] !== 'Copied')) o.push('S4.util.copy did not say Copied on success: ' + JSON.stringify(said.slice(2)));
      } catch (e) { o.push('S4.util.copy threw: ' + e.message); }
    } else if (window.S4 && S4.util) o.push('S4.util.copy is missing (decision 0073)');
    if (document.querySelector('.th-brand, [data-api-probe="theme"]') || location.pathname.endsWith('/components/base/themes.html')) {
      const keep = S4.theme(), key = S4.theme.key, only = S4.theme.only;
      try {
        S4.theme.key = null;
        S4.theme({ seed: '#6e2a5e' }); await wait();
        if (S4.theme().variant !== 'auto') o.push(`S4.theme({ seed }) reports variant ${S4.theme().variant}, not auto`);
        if (S4.util.css('--md-sys-color-primary-container').toLowerCase() !== '#6e2a5e') o.push('a muted seed without a variant did not keep its own color (fidelity)');
        if (S4.theme.variantFor('#0b57d0') !== 'vibrant' || S4.theme.variantFor('#1f4e66') !== 'fidelity') o.push('S4.theme.variantFor picks the wrong variant');
        localStorage.setItem('s4-suite-api', JSON.stringify({ mode: 'dark', seed: '#ff0000', corners: 'firm' }));
        S4.theme.restore('s4-suite-api', { mode: 'system', seed: '#1f4e66', corners: 'soft' }, { only: ['mode'] }); await wait();
        const t = S4.theme();
        if (t.mode !== 'dark' || t.seed !== '#1f4e66' || t.corners !== 'soft') o.push(`restore with only: got mode ${t.mode}, seed ${t.seed}, corners ${t.corners} (wanted the saved mode and the fixed brand)`);
        S4.theme({ mode: 'light' });
        const saved = JSON.parse(localStorage.getItem('s4-suite-api'));
        if (saved.mode !== 'light' || saved.seed !== '#ff0000' || saved.corners !== 'firm') o.push('restore with only saved more than the visitor\'s keys');
        const d = document.createElement('div'); document.body.appendChild(d); await frame();
        d.setAttribute('data-accent', '#c62828'); await wait();
        const a = getComputedStyle(d).getPropertyValue('--md-sys-color-primary');
        d.setAttribute('data-accent', '#0b57d0'); await wait();
        if (!a || a === getComputedStyle(d).getPropertyValue('--md-sys-color-primary')) o.push('data-accent changed with setAttribute did not recolor its element');
        d.remove();
      } finally {
        localStorage.removeItem('s4-suite-api');
        S4.theme.key = null; S4.theme.only = null;
        S4.theme({ seed: keep.seed, variant: keep.variant, surfaces: keep.surfaces, mode: keep.mode || 'system', corners: keep.corners });
        S4.theme.key = key; S4.theme.only = only;
      }
    }
    const g = [...document.querySelectorAll('.s4-button-group[data-connected][data-select="single"]')].find((x) => x.offsetWidth && x.querySelectorAll('[aria-pressed="false"]').length);
    if (g) {
      if (!S4.buttonGroup || !S4.buttonGroup.set) o.push('S4.buttonGroup.set is missing');
      else {
        const b = g.querySelector('[aria-pressed="false"]'), v = b.value || b.getAttribute('value') || b.textContent.trim();
        let fired = false; const h = () => { fired = true; }; g.addEventListener('s4-change', h);
        S4.buttonGroup.set(g, v); await wait();
        g.removeEventListener('s4-change', h);
        if (b.getAttribute('aria-pressed') !== 'true' || g.querySelectorAll('[aria-pressed="true"]').length !== 1) o.push('S4.buttonGroup.set did not press exactly that option');
        if (fired) o.push('S4.buttonGroup.set fired s4-change');
        if (S4.buttonGroup.value(g) !== v) o.push('S4.buttonGroup.value did not read the set value');
        const ink = g.querySelector(':scope > .s4-button-group-ink');
        if (ink && !ink.hidden) {   /* the ink's front pill, a moving window (decision 0126), once its slide has landed */
          ink.getAnimations({ subtree: true }).forEach((a) => { try { a.finish(); } catch (e) { /* gone */ } });
          const p = (() => { const w = (el) => { const r = el.getBoundingClientRect(); if (!el.classList.contains('s4-win')) return r; let l = r.left, t = r.top, R = r.right, B = r.bottom; for (const n of el.querySelectorAll('s4-w1, s4-w2, s4-w3')) { const q = n.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); R = Math.min(R, q.right); B = Math.min(B, q.bottom); } return new DOMRect(l, t, R - l, B - t); }; return w; })()(ink.lastElementChild), r = b.getBoundingClientRect();
          if (!(Math.abs(p.left - r.left) <= 2 && Math.abs(p.width - r.width) <= 2)) o.push('the ink did not follow S4.buttonGroup.set');
        }
      }
    }
    /* the meter (decision 0063): a reading set from script redraws its fill and its reading for screen readers */
    const mt = [...document.querySelectorAll('.s4-meter[data-value]:not([data-segmented])')].find((x) => x.offsetWidth && x.querySelectorAll('.s4-meter-fill').length === 1);
    if (mt) {
      const was = mt.dataset.value, max = +(mt.dataset.max || 100), min = +(mt.dataset.min || 0), f = mt.querySelector('.s4-meter-fill');
      if (mt.getAttribute('role') !== 'meter' || !mt.hasAttribute('aria-valuenow') || !(mt.getAttribute('aria-label') || mt.getAttribute('aria-labelledby'))) o.push('a meter has no role="meter", reading or name');
      const half = min + (max - min) / 2; mt.dataset.value = half; await frame(); await wait();
      if (+mt.getAttribute('aria-valuenow') !== half) o.push('a meter set from script did not update aria-valuenow');
      const tr = mt.querySelector('.s4-meter-track').getBoundingClientRect(), fr = f.getBoundingClientRect();
      if (Math.abs(fr.width - tr.width / 2) > Math.max(4, tr.width * 0.03) + parseFloat(getComputedStyle(mt).getPropertyValue('--_inset') || 0) * 2) o.push(`a meter at half its range drew ${Math.round(fr.width)} of ${Math.round(tr.width)}px`);
      mt.dataset.value = was; await frame();
    }
    /* the board (decision 0063): counts follow the cards, Alt and the arrow keys move a card between lanes (never
       drag-only), and the add-in-place draft opens without putting the cursor in its field (0049) */
    const bd = [...document.querySelectorAll('.s4-board')].find((x) => x.offsetWidth);
    if (bd) {
      const lists = [...bd.querySelectorAll('.s4-lane-items')], from = lists.find((l, i) => i < lists.length - 1 && l.querySelector(':scope > :not([data-reorder-fixed]) :is(button, a[href], [tabindex])'));
      const cnt = (l) => (l.closest('.s4-lane').querySelector('.s4-lane-count') || {}).textContent || '';
      const n = (l) => [...l.children].filter((c) => !c.matches('[data-reorder-fixed], [data-lane-draft]')).length;
      if (lists.some((l) => l.closest('.s4-lane').querySelector('.s4-lane-count') && !cnt(l).startsWith(String(n(l))))) o.push('a lane count does not match its cards');
      if (from) {
        const to = lists[lists.indexOf(from) + 1], card = [...from.children].find((c) => !c.matches('[data-reorder-fixed]')), target = card.querySelector('button, a[href], [tabindex]');
        const key = (k) => target.dispatchEvent(new KeyboardEvent('keydown', { key: k, altKey: true, bubbles: true, cancelable: true }));
        target.focus(); const before = n(to); let heard = 0; const h = () => heard++; bd.addEventListener('s4-reorder', h);
        key(document.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight'); await wait();
        if (card.parentElement !== to) o.push('Alt+Arrow did not move a card to the next lane');
        else { if (!cnt(to).startsWith(String(before + 1))) o.push('a lane count did not follow a card moved with the keyboard'); if (!heard) o.push('a card moved with the keyboard did not fire s4-reorder'); if (document.activeElement !== target) o.push('the moved card lost the focus'); }
        key(document.dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft'); await wait();
        bd.removeEventListener('s4-reorder', h);
        if (card.parentElement !== from) o.push('Alt+Arrow did not move the card back');
      }
      const add = [...bd.querySelectorAll('[data-lane-add]')].find((x) => x.offsetWidth);
      if (add) {
        add.click(); await frame();
        const draft = add.closest('.s4-lane').querySelector('[data-lane-draft]'), input = draft && draft.querySelector('input');
        if (!input) o.push('[data-lane-add] did not open a draft with a field');
        else {
          if (document.activeElement === input) o.push('the add-in-place draft put the cursor in its field (decision 0049)');
          else if (!draft.contains(document.activeElement)) o.push(`the add-in-place draft left focus on ${document.activeElement === document.body ? '<body>' : document.activeElement.tagName.toLowerCase()} (it holds the focus on the draft, so the next Tab reaches the field)`);
          else { const f = [...draft.querySelectorAll('input, button, [tabindex]:not([tabindex="-1"])')].filter((x) => !x.disabled && x.getClientRects().length && (document.activeElement.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING || document.activeElement.contains(x)) && x !== document.activeElement); if (f[0] !== input) o.push('the next Tab from the add-in-place draft does not reach its field'); }
          let got = null; const h = (e) => { got = e.detail; e.stopImmediatePropagation(); }; add.closest('.s4-lane').addEventListener('s4-lane-add', h, true);
          input.value = 'Suite Probe'; draft.querySelector('form').requestSubmit(); await frame();
          add.closest('.s4-lane').removeEventListener('s4-lane-add', h, true);
          if (!got || got.value !== 'Suite Probe') o.push('the draft did not fire s4-lane-add with its value');
          if (add.hidden || add.closest('.s4-lane').querySelector('[data-lane-draft]')) o.push('the draft did not give the add button back');
          else if (document.activeElement !== add) o.push('after Add, focus did not return to the lane\'s add button');
        }
      }
    }
    const sel = [...document.querySelectorAll('.s4-text-field > select[data-s4-native]')].find((x) => !x.disabled && x.options.length > 1 && x.closest('.s4-text-field').offsetWidth);
    if (sel) {
      const btn = sel.parentElement.querySelector(':scope > .s4-text-field-select'), was = sel.value;
      const opt = document.createElement('option'); opt.value = 's4-suite-probe'; opt.textContent = 'Suite Probe'; sel.appendChild(opt); await frame();
      sel.value = 's4-suite-probe'; await frame();
      if (!btn || btn.textContent.trim() !== 'Suite Probe') o.push('a select set from script did not redraw its button');
      const menu = document.getElementById(btn.getAttribute('aria-controls') || '') || [...document.querySelectorAll('.s4-menu[data-field-menu]')].find((m) => m.textContent.includes('Suite Probe'));
      if (!menu) o.push('an option added from script is not in the select\'s picker');
      opt.remove(); sel.value = was; await frame();
    }
    return o;
  });
  out.forEach(add);
}

/* QA pass 2 (decision 0076): the flows pass 1 did not exercise, on a fresh copy of the page so nothing `use` left behind matters.
   Focus never falls to <body> after a commit, a cancel, an Undo or a command; every swipe action takes Tab; a grip's whole box is
   its own; a number cell refuses garbage out loud; Undo puts rows back where they were and several Undos each stay undoable;
   Reset clears errors; the palette's list follows its box; a select trigger opens on Down; a code takes a paste; the contrast
   dial's values are what S4.theme accepts; a deep link to an id that is not there leaves no lying URL. Chromium, 1280 wide. */
async function qa2Audit(ctx, rel, add) {
  const p = await ctx.newPage();
  p.on('pageerror', (e) => add('script error: ' + String(e.message).split('\n')[0]));
  const at = () => p.evaluate(() => { const a = document.activeElement; return !a || a === document.body ? 'BODY' : a.tagName.toLowerCase() + (typeof a.className === 'string' && a.className ? '.' + a.className.trim().split(/\s+/)[0] : ''); });
  const notBody = async (what) => { const a = await at(); if (a === 'BODY') add(`${what}: focus fell to <body> (decision 0076: no flow leaves focus on <body>)`); };
  const flow = async (name, fn) => { try { await fn(); } catch (e) { add(`${name}: could not finish: ${String(e.message).split('\n')[0].slice(0, 120)}`); } };
  try {
    await p.goto(ORIGIN + '/' + rel, { waitUntil: 'load', timeout: 30000 });
    await quiet(p);
    const has = (sel) => p.evaluate((s) => [...document.querySelectorAll(s)].some((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && !e.closest('[hidden], dialog:not([open])'); }), sel);

    /* swipe actions are reachable with the keyboard; grips are hit at their middle and quarters */
    (await p.evaluate(() => {
      const o = [];
      document.querySelectorAll('[data-swipe]').forEach((r) => {
        if (!r.getClientRects().length) return;
        const b = r.querySelector(':scope > .s4-swipe-actions button, :scope > .s4-swipe-actions a[href]'); if (!b) return;
        b.focus({ preventScroll: true });
        if (document.activeElement !== b) o.push(`a swipe action "${(b.getAttribute('aria-label') || b.textContent).trim()}" cannot take focus: no keyboard path to it (decision 0051: nothing is gesture-only; decision 0076)`);
        b.blur();
      });
      document.querySelectorAll('.s4-table-grip').forEach((g) => {
        const wrap = g.closest('.s4-table-wrap'), was = wrap ? wrap.scrollLeft : 0;   /* a grip scrolled under a pinned column is reachable by scrolling: centre it first */
        if (wrap && wrap.scrollWidth > wrap.clientWidth) { const a = g.getBoundingClientRect(), w = wrap.getBoundingClientRect(); wrap.scrollLeft += (a.left + a.width / 2) - (w.left + w.width / 2); }
        const r = g.getBoundingClientRect(); if (!r.width || !r.height) { if (wrap) wrap.scrollLeft = was; return; }
        for (const f of [0.5, 0.25, 0.75]) {
          const x = r.left + r.width * f, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
          const t = document.elementFromPoint(x, y);
          if (t !== g && !g.contains(t)) { o.push(`a column grip is covered at ${Math.round(f * 100)}% of its width by ${t ? t.tagName.toLowerCase() + '.' + String(t.className).split(' ')[0] : 'nothing'}: grabbing the border hits the neighbour (decision 0076)`); break; }
        }
        if (wrap) wrap.scrollLeft = was;
      });
      return o;
    })).forEach(add);

    /* snackbar: Undo keeps focus, and two pending Undos are both undoable */
    if (await p.evaluate(() => !!(window.S4 && S4.snackbar))) await flow('snackbar', async () => {
      const r = await p.evaluate(async () => {
        const o = [], log = [], wait = () => (window.__s4quiet && window.__s4quiet.idle ? window.__s4quiet.idle() : new Promise((x) => setTimeout(x, 300)));   /* until the page holds still (issue #30) */
        const probe = document.createElement('button'); probe.textContent = 'probe'; probe.style.cssText = 'position:fixed;inset-block-start:0;inset-inline-start:0'; document.body.appendChild(probe); probe.focus();
        S4.snackbar({ text: 'one', action: 'Undo', onAction: () => log.push('one') });
        S4.snackbar({ text: 'two', action: 'Undo', onAction: () => log.push('two') });
        await wait();
        const first = document.querySelector('.s4-snackbar-action'); if (!first) { probe.remove(); return ['no Undo showed']; }
        first.click(); await wait();
        if (document.activeElement === document.body) o.push('after Undo focus is on <body>');
        const again = document.querySelector('.s4-snackbar-action'), text = document.querySelector('.s4-snackbar-text');
        if (!again || !text || text.textContent !== 'one') o.push('the first Undo was lost when a second snackbar replaced it (it must come back once the newer one is undone)'); else again.click();
        await wait();
        if (log.join() !== 'two,one') o.push('Undo ran ' + JSON.stringify(log) + ', not newest then oldest');
        if (document.activeElement === document.body) o.push('after the last Undo focus is on <body>');
        probe.remove(); document.querySelectorAll('.s4-snackbar').forEach((e) => e.remove());
        return o;
      });
      r.forEach((m) => add(`snackbar: ${m} (decision 0076)`));
      /* its glass draws one even line all round (decision 0088) */
      await p.evaluate(() => S4.snackbar({ text: 'Edge', duration: 60000 }));
      await quiet(p);
      (await p.evaluate(edgeAudit)).forEach((m) => add(`snackbar: ${m}`));
      await p.evaluate(() => document.querySelectorAll('.s4-snackbar').forEach((e) => e.remove()));
    });

    /* inline edit: Enter and Escape keep focus; an empty required value says so */
    if (await has('.s4-inline-edit input')) await flow('inline edit', async () => {
      const inp = p.locator('.s4-inline-edit input[required]:visible').first();
      if (!(await inp.count())) return;
      const keep = await inp.inputValue();
      await inp.click(); await p.keyboard.press('End'); await p.keyboard.type('x'); await p.keyboard.press('Enter'); await quiet(p);
      await notBody('inline edit, Enter'); await p.keyboard.press('Escape'); await quiet(p);
      await inp.click(); await p.keyboard.press('Control+a'); await p.keyboard.type('y'); await p.keyboard.press('Escape'); await quiet(p);
      await notBody('inline edit, Escape');
      await inp.click(); await p.keyboard.press('Control+a'); await p.keyboard.press('Backspace'); await p.keyboard.press('Enter'); await quiet(p);
      const bad = await inp.evaluate((e) => ({ inv: e.getAttribute('aria-invalid'), msg: e.closest('.s4-inline-edit').querySelector('.s4-inline-edit-message').textContent.trim() }));
      if (bad.inv !== 'true' || !bad.msg) add('inline edit: an empty required value is refused with no aria-invalid or no message (decision 0065: silent failures)');
      await notBody('inline edit, a refused value');
      await p.evaluate((v) => { const e = document.querySelector('.s4-inline-edit input[required]'); e.value = v; }, keep);
    });

    /* data tables: a number cell refuses garbage; commits and Undo keep focus; Undo of a removal restores the place */
    if (await has('table.s4-table td[data-edit]')) await flow('table edit', async () => {
      const info = await p.evaluate(() => {
        const th = [...document.querySelectorAll('table.s4-table th[data-edit="number"]')].find((t) => t.getClientRects().length); if (!th) return null;
        const table = th.closest('table'), idx = [...th.parentElement.children].indexOf(th);
        const tr = [...table.tBodies[0].querySelectorAll('tr[data-n]')].find((r) => r.cells[idx] && r.cells[idx].querySelector('input')); if (!tr) return null;
        tr.cells[idx].setAttribute('data-qa-cell', ''); return { before: tr.cells[idx].querySelector('input').value, required: th.hasAttribute('data-required'), integer: th.dataset.format === 'integer' };
      });
      if (!info) return;
      const cell = p.locator('[data-qa-cell]');
      await cell.scrollIntoViewIfNeeded(); await cell.focus();
      for (const [typed, why] of [['abc', 'text'], ['1e3', 'an exponent'], ['3.7', 'a fraction in a whole-number column'], ['', 'nothing (a required column)']]) {
        if ((typed === '' && !info.required) || (typed === '3.7' && !info.integer)) continue;   /* a blank is a legal value in a column that is not required (and re-renders the cell); a fraction is legal outside whole-number columns */
        await p.keyboard.press('Enter'); await p.keyboard.press('Control+a'); if (typed) await p.keyboard.type(typed); else await p.keyboard.press('Backspace'); await p.keyboard.press('Enter'); await quiet(p);
        const s = await p.evaluate(() => { const c = document.querySelector('[data-qa-cell]'), i = c && c.querySelector('input'); return i ? { v: i.value, inv: i.getAttribute('aria-invalid') } : null; });
        if (!s) { add(`a number cell was rebuilt after ${why} (${JSON.stringify(typed)}): the edit was taken as a value (it must keep "${info.before}" and say so; decision 0076)`); return; }
        if (s.v !== info.before || s.inv !== 'true') add(`a number cell took ${why} (${JSON.stringify(typed)}): value now "${s.v}", aria-invalid ${s.inv} (it must keep "${info.before}" and say so; decision 0076)`);
        await notBody(`a number cell after ${why}`);
      }
      await p.keyboard.press('Enter'); await p.keyboard.press('Control+a'); await p.keyboard.type(info.before === '7' ? '8' : '7'); await p.keyboard.press('Enter'); await quiet(p);
      await notBody('a table cell after a committed edit');
      await p.keyboard.press('ArrowDown'); await notBody('arrow keys after a committed cell edit');
      const undo = p.locator('.s4-snackbar-action'); if (await undo.count()) { await undo.first().click(); await quiet(p); await notBody('a table edit after Undo'); }
    });
    (await p.evaluate(() => {
      const o = [];
      document.querySelectorAll('table.s4-table').forEach((t) => {
        const d = t._s4data; if (!d || !d.rows || d.rows.length < 4 || !d.restore) return;
        const before = d.rows.slice(), ids = [d.id(before[0], 0), d.id(before[2], 2)];
        const gone = d.remove(ids); d.restore(gone);
        if (d.rows.length !== before.length || d.rows.some((r, i) => r !== before[i])) o.push('a table removed two rows and restored them in another order (Undo puts a row back where it was; decision 0076)');
      });
      return o;
    })).forEach(add);

    /* a command from the keyboard that removes what had focus (Parley's Close File) */
    if (await p.evaluate(() => !!(window.S4 && S4.commands && S4.commands.get('file.close') && S4.docTabs))) await flow('Close File', async () => {
      await p.evaluate(() => { const b = document.querySelector('.s4-doc-tab-panel:not([hidden]) input, .s4-doc-tab-panel:not([hidden]) button'); if (b) b.focus(); });
      await p.keyboard.press('Control+w'); await quiet(p); await notBody('Ctrl+W (Close File)');
      await p.evaluate(() => { if (document.activeElement) document.activeElement.blur(); });
      await p.keyboard.press('Control+w'); await quiet(p); await notBody('Ctrl+W with nothing focused');
    });

    /* the palette: the list follows its box; End and PageDown move; Enter with nothing found says so */
    if (await p.evaluate(() => !!(window.S4 && S4.palette && S4.commands && S4.commands.list().length > 3))) await flow('palette', async () => {
      await p.keyboard.press('Control+k'); await quiet(p);
      const count = () => p.evaluate(() => document.querySelectorAll('.s4-palette [data-i]').length);
      const all = await count(); await p.keyboard.type('zz'); await p.keyboard.press('Escape'); await quiet(p);
      if ((await count()) !== all) add(`palette: Escape cleared the box but left ${await count()} of ${all} commands listed (the list follows the box; decision 0076)`);
      await p.keyboard.press('End'); await p.keyboard.press('PageDown'); await quiet(p);
      if (!(await p.evaluate(() => !!document.querySelector('.s4-palette [aria-selected="true"]')))) add('palette: End or PageDown left no active option (decision 0076)');
      await p.keyboard.type('zzzzq'); await p.keyboard.press('Enter'); await quiet(p);
      const said = await p.evaluate(() => ({ open: document.querySelector('.s4-palette').open, inv: document.querySelector('.s4-palette input').getAttribute('aria-invalid'), msg: !document.querySelector('.s4-palette-empty').hidden }));
      if (!said.open || said.inv !== 'true' || !said.msg) add('palette: Enter with no match must stay open and say so (decision 0076)');
      await p.keyboard.press('Escape'); await p.keyboard.press('Escape'); await quiet(p); await notBody('the palette closed');
    });

    /* Reset puts a form back, errors included */
    if (await has('form.s4-form [required]')) await flow('form reset', async () => {
      const r = await p.evaluate(async () => {
        const f = [...document.querySelectorAll('form.s4-form')].find((x) => x.querySelector('[required]') && x.getClientRects().length); if (!f) return null;
        f.addEventListener('submit', (e) => e.preventDefault(), true);   /* a valid template form with no handler would navigate; only its marks matter here */
        f.requestSubmit(); if (window.__s4quiet) await window.__s4quiet.idle();
        const had = f.querySelectorAll('[data-error], [aria-invalid="true"]').length;
        f.reset(); if (window.__s4quiet) await window.__s4quiet.idle();
        return { had, left: f.querySelectorAll('[data-error], [aria-invalid="true"], [data-valid]').length };
      });
      if (r && r.had && r.left) add(`form reset left ${r.left} error or valid marks on the fields (decision 0076)`);
    });

    /* a code takes a paste over a full code; a select trigger opens on Down */
    if (await has('.s4-code-field input')) await flow('code field', async () => {
      const r = await p.evaluate(() => {
        const i = document.querySelector('.s4-code-field input'), n = +i.closest('.s4-code-field').style.getPropertyValue('--_n') || 6;
        i.value = '1'.repeat(n); i.dispatchEvent(new Event('input', { bubbles: true }));
        const dt = new DataTransfer(); dt.setData('text', '9'.repeat(n));
        i.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }));
        return { v: i.value, want: '9'.repeat(n) };
      });
      if (r.v !== r.want) add(`a code pasted over a full code left "${r.v}", not "${r.want}" (decision 0076)`);
    });
    if (await has('.s4-text-field-select')) await flow('select keys', async () => {
      const t = p.locator('.s4-text-field-select:visible').first(); await t.scrollIntoViewIfNeeded(); await t.focus(); await p.keyboard.press('ArrowDown'); await quiet(p);
      const open = await t.evaluate((e) => e.getAttribute('aria-expanded'));
      if (open !== 'true') add('a closed select trigger ignores ArrowDown (the select-only combobox opens on it; decision 0076)');
      await p.keyboard.press('Escape'); await quiet(p);
    });
    if (await has('.s4-number-field input')) (await p.evaluate(() => {
      const o = [], f = [...document.querySelectorAll('.s4-number-field')].find((x) => x.getClientRects().length), i = f && f.querySelector('input'); if (!i) return o;
      const mx = i.getAttribute('aria-valuemax'); i.focus(); i.value = '1,5'; i.dispatchEvent(new Event('input', { bubbles: true })); i.blur();
      if (i.validity.valid) o.push('a number field read "1,5" as a valid number (the comma is a group mark only between groups of three; decision 0076)');
      if (mx !== null) { i.focus(); i.value = String(+mx + 1000); i.dispatchEvent(new Event('input', { bubbles: true })); i.blur(); const vn = i.getAttribute('aria-valuenow'); if (vn !== null && +vn > +mx) o.push(`a number field says aria-valuenow ${vn} beyond its aria-valuemax ${mx} (decision 0076)`); }
      return o;
    })).forEach(add);

    /* the contrast dial's listed values are what S4.theme accepts (decision 0067 says the list is the contract) */
    (await p.evaluate(() => {
      if (!window.S4 || !S4.theme || !S4.theme.dials) return [];
      const warns = [], real = console.warn; console.warn = (m) => warns.push(String(m));
      const list = S4.theme.dials['data-contrast'] || [];
      list.forEach((v) => S4.theme({ contrast: v }));
      console.warn = real;
      return warns.filter((w) => /contrast/.test(w)).map((w) => `S4.theme.dials lists a contrast value that S4.theme refuses: ${w.slice(0, 100)} (decision 0076)`);
    })).forEach(add);

    /* a deep link to a page id that is not there: no page under a lying URL (or a visible not-found state) */
    /* only a page that is opened with an id (an opener names data-page-id) has an id that can be missing; a page with none (a library, a customer) ignores the id */
    const names = await p.evaluate(() => [...document.querySelectorAll('.s4-subpage[data-page]')].map((e) => e.dataset.page).filter((n) => document.querySelector(`[data-page-open="${n}"][data-page-id]`)));
    const view = await p.evaluate(() => { const v = document.querySelector('.s4-view[data-view]'); return v ? v.dataset.view : ''; });
    if (names.length && view) for (const name of names.slice(0, 2)) await flow('deep link', async () => {
      const q = await ctx.newPage(); q.on('pageerror', () => {});
      await arm(q); await q.goto(`${ORIGIN}/${rel}#${view}/${name}/zz-not-here-9999`, { waitUntil: 'load', timeout: 30000 }); await ready(q);
      const r = await q.evaluate(() => ({ hash: location.hash, text: document.body.innerText.slice(0, 20000) }));
      if (r.hash.includes('zz-not-here-9999') && !/not found|isn.t here|no longer|couldn.t find/i.test(r.text)) add(`a deep link to #${view}/${name}/<an id that is not there> leaves the URL naming it, with no not-found state (decision 0076)`);
      await q.close();
    });
  } catch (e) { add('qa2 audit could not finish: ' + String(e.message).split('\n')[0].slice(0, 140)); }
  await p.close();
}

/* decision 0078: every collection that selects several takes the desktop selection model, with the mouse and the keyboard.
   Each one (a table with a select column, a multi-select tree or listbox, a data-selectable list) on a fresh copy of the
   page: click, Shift+click, Shift+click back (the range is replaced), Ctrl+click, Shift+Up, Ctrl+Down (focus only), Space,
   Escape, Ctrl+A (every row the filter shows, drawn or not), Shift+Space from no anchor, Shift+Home, Shift+PageDown; the
   selected set and the focused item are checked after each, and the change is said. A select-several list opens its item on
   a plain click, so it starts with Ctrl+click. A single-select listbox or tree ignores the range keys. */
const SEL_KIT = `window.__qs = (() => {
  const vis = (e) => e.getClientRects().length && !e.closest('[hidden], dialog:not([open])');
  const kind = (c) => c.matches('table.s4-table') ? 'table' : c.matches('.s4-tree') ? 'tree' : c.matches('[role="listbox"]') ? 'listbox' : 'direct';
  const find = () => [...document.querySelectorAll('table.s4-table, .s4-tree[aria-multiselectable="true"], [role="listbox"][aria-multiselectable="true"], [data-selectable]')]
    .filter((c) => (!c.matches('table.s4-table') || (c.querySelector('thead [data-check]') && !c.matches('[data-cells]')))   /* data-cells: a click and Shift pick cells there, rows by their checkbox (decision 0146; tests/working-table.mjs parts 1, 5 and 6) */
      && !c.closest('.s4-combobox-menu'));   /* a combobox's popup: typing and Enter pick */
  const items = (c) => { const k = kind(c);
    if (k === 'table') return [...c.tBodies[0].rows].filter((r) => r.querySelector(':scope > [data-check] input[type="checkbox"]') && vis(r));
    if (k === 'tree') return [...c.querySelectorAll('.s4-tree-item')].filter((x) => vis(x));
    if (k === 'listbox') return [...c.querySelectorAll('[role="option"]')].filter((x) => vis(x) && x.getAttribute('aria-disabled') !== 'true');
    return [...c.children].filter((x) => (x.matches('li, [data-select-item], tr') && !x.matches('.s4-list-subheader')) && vis(x)); };
  const on = (c, x) => { const k = kind(c); return k === 'table' ? x.querySelector(':scope > [data-check] input').checked : k === 'direct' ? x.hasAttribute('data-picked') : x.getAttribute('aria-selected') === 'true'; };
  const total = (c) => c._s4data ? c._s4data.selected.size : items(c).filter((x) => on(c, x)).length;
  const every = (c) => c._s4data ? c._s4data.view.length : items(c).length;
  const at = (c, xs, a) => { const k = kind(c), own = k === 'tree' ? a.closest('.s4-tree-item') : k === 'listbox' ? a.closest('[role="option"]') : null; return own ? xs.indexOf(own) : xs.findIndex((x) => x.contains(a)); };
  /* tiles in a grid (more than one on the first line): the audit moves along a line with Left and Right */
  const grid = (c) => { const xs = items(c); return xs.length > 1 && Math.abs(xs[0].getBoundingClientRect().top - xs[1].getBoundingClientRect().top) < 2; };
  const state = (c) => { const xs = items(c), a = document.activeElement; return { sel: xs.map((x, i) => on(c, x) ? i : -1).filter((i) => i >= 0), total: total(c), every: every(c), focus: at(c, xs, a), n: xs.length, text: (getSelection() + '').length,
    said: [...document.querySelectorAll('[role="status"], [aria-live]')].map((e) => e.textContent).join(' | ') }; };
  /* where to click an item: a cell or a part that is not a control of its own (a table cell with no button or link) */
  const hit = (c, i) => { const k = kind(c), x = items(c)[i]; let t = x;
    /* decision 0099: in a table whose cells copy (data-copy-cells, data-copy-range) a click on a value cell copies it and
       selects nothing, so the row is selected through its check cell */
    if (k === 'table' && c.matches('[data-copy-cells], [data-copy-range]')) t = x.querySelector(':scope > [data-check]') || x;
    else if (k === 'table') t = [...x.cells].find((td) => !td.matches('[data-check], [data-row-expand], [data-row-actions], [data-edit]') && !td.querySelector('a, button, input, select, textarea') && td.getBoundingClientRect().width > 24) || x;
    else if (k === 'tree') t = x.querySelector(':scope > .s4-tree-row .s4-tree-label') || x;
    else if (k === 'direct') t = x.querySelector('.s4-list-headline, .s4-list-content') || x.querySelector('button, a[href]') || x;
    t.scrollIntoView({ block: 'center' });
    const r = t.getBoundingClientRect(); return { x: r.left + Math.min(r.width / 2, 40), y: r.top + r.height / 2 }; };
  return { find, items, state, hit, kind, vis, grid };
})();`;
async function selectAudit(ctx, rel, add) {
  const probe = await ctx.newPage();
  probe.on('pageerror', () => {});
  let count = 0;
  try {
    await arm(probe); await probe.goto(ORIGIN + '/' + rel, { waitUntil: 'load', timeout: 30000 }); await ready(probe);
    await probe.evaluate(SEL_KIT);
    count = await probe.evaluate(() => __qs.find().length);
    /* single select ignores the range keys: Shift+Down on a single-select listbox or tree selects one at most */
    const singles = await probe.evaluate(() => [...document.querySelectorAll('[role="listbox"]:not([aria-multiselectable="true"]), .s4-tree:not([aria-multiselectable="true"])')].map((c, i) => { c.setAttribute('data-qs-single', i); const o = c.querySelector('[role="option"][tabindex="0"], .s4-tree-item[tabindex="0"]'); return o && __qs.vis(o) ? i : -1; }).filter((i) => i >= 0));
    for (const i of singles) {
      const what = await probe.evaluate((i) => { const c = document.querySelector(`[data-qs-single="${i}"]`), o = c && c.querySelector('[role="option"][tabindex="0"], .s4-tree-item[tabindex="0"]'); if (!o) return null; o.focus({ preventScroll: true }); return document.activeElement === o ? (c.getAttribute('role') || 'tree') + ' "' + (c.getAttribute('aria-label') || c.id) + '"' : null; }, i);
      if (!what) continue;
      await probe.keyboard.press('Shift+ArrowDown'); await probe.keyboard.press('Shift+ArrowDown');
      const n = await probe.evaluate((i) => document.querySelector(`[data-qs-single="${i}"]`).querySelectorAll('[aria-selected="true"]').length, i);
      if (n > 1) add(`selection: the single-select ${what} on ${rel} selected ${n} items with Shift+Down (single select ignores the range keys; decision 0078)`);
    }
  } catch (e) { add('selection audit could not open the page: ' + String(e.message).split('\n')[0].slice(0, 120)); }
  await probe.close();
  for (let ci = 0; ci < count; ci++) {
    const p = await ctx.newPage(); p.on('pageerror', () => {});
    const name = `${rel} collection ${ci + 1}`;
    try {
      await arm(p); await p.goto(ORIGIN + '/' + rel, { waitUntil: 'load', timeout: 30000 }); await ready(p);
      await p.evaluate(SEL_KIT);
      /* a collection in a view that is not open: open that view */
      const info = await p.evaluate(async (ci) => {
        const c = __qs.find()[ci]; c.setAttribute('data-qs', '');
        const v = c.closest('.s4-view[data-view][hidden]'), app = c.closest('.s4-app');
        if (v && app && window.S4 && S4.app) { S4.app.go(app, v.dataset.view); await (window.__s4quiet ? window.__s4quiet.idle() : new Promise((r) => setTimeout(r, 900))); }
        for (let t = performance.now(); c._s4data && !c._s4data.loaded && performance.now() - t < 5000;) await new Promise((r) => requestAnimationFrame(r));   /* until the rows are in (was a fixed 900ms) */
        return { kind: __qs.kind(c), n: __qs.items(c).length, grid: __qs.grid(c), label: c.getAttribute('aria-label') || c.id || c.className.split(' ')[0], multi: c.getAttribute('aria-multiselectable') };
      }, ci);
      if (info.n < 4) { await p.close(); continue; }
      const where = `selection (${info.kind} "${info.label}" on ${rel})`;
      if (process.env.SUITE_PROGRESS) console.error('select ' + where + (info.grid ? ' (a grid)' : ''));
      const st = () => p.evaluate(() => __qs.state(document.querySelector('[data-qs]')));
      const click = async (i, mods = []) => { const h = await p.evaluate((i) => __qs.hit(document.querySelector('[data-qs]'), i), i); for (const m of mods) await p.keyboard.down(m); await p.mouse.click(h.x, h.y); for (const m of mods.slice().reverse()) await p.keyboard.up(m); await quiet(p); };
      const key = async (k) => { if (info.grid) k = k.replace('ArrowUp', 'ArrowLeft').replace('ArrowDown', 'ArrowRight'); await p.keyboard.press(k); await quiet(p); };
      const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
      let bad = 0;
      const expect = async (step, sel, focus) => {
        const s = await st();
        if (bad > 2) return s;
        if (sel && !same(s.sel, sel)) { bad++; add(`${where}: after ${step} the selected items are [${s.sel}], not [${sel}] (decision 0078)`); }
        if (focus != null && s.focus !== focus) { bad++; add(`${where}: after ${step} focus is on item ${s.focus}, not ${focus} (decision 0078)`); }
        return s;
      };
      if (info.kind !== 'direct' && info.multi !== 'true') add(`${where}: the collection selects several but does not say aria-multiselectable="true" (decision 0078)`);
      /* 1. click, Shift+click, Shift+click back over the anchor, Ctrl+click */
      if (info.kind === 'direct') await click(1, ['Control']); else await click(1);
      await expect(info.kind === 'direct' ? 'Ctrl+click on item 1' : 'a click on item 1', [1], 1);
      await click(3, ['Shift']);
      let s = await expect('Shift+click on item 3', [1, 2, 3], 3);
      if (s.text) add(`${where}: Shift+click selected ${s.text} characters of text (decision 0078: a range click selects rows, not text)`);
      await quiet(p);
      if (!/\b3 selected\b/i.test((await st()).said)) add(`${where}: nothing said "3 selected" in a live region after a range (decision 0078)`);
      await click(0, ['Shift']); await expect('Shift+click on item 0 (the range from the anchor is replaced)', [0, 1], 0);
      await click(3, ['Control']); await expect('Ctrl+click on item 3', [0, 1, 3], 3);
      /* 2. the keyboard */
      await key('Shift+ArrowUp'); await expect('Shift+Up from item 3', [0, 1, 2, 3], 2);
      await key('Control+ArrowDown'); await expect('Ctrl+Down (moves without selecting)', [0, 1, 2, 3], 3);
      await key('Space'); await expect('Space on item 3', [0, 1, 2], 3);
      await key('Escape'); s = await expect('Escape', [], 3);
      if (s.total) add(`${where}: Escape left ${s.total} selected (decision 0078)`);
      await key('Control+a'); s = await st();
      if (s.total !== s.every) add(`${where}: Ctrl+A selected ${s.total} of the ${s.every} items shown (it selects every item the filter shows, drawn or not; decision 0078)`);
      await key('Escape');
      await key('Shift+Space'); await expect('Shift+Space with nothing selected', [3], 3);
      await key('Shift+ArrowUp'); await expect('Shift+Up', [2, 3], 2);
      await key('Shift+Home'); await expect('Shift+Home', [0, 1, 2, 3], 0);
      await key('Shift+PageDown'); s = await st();
      const lo = Math.min(3, s.focus), hi = Math.max(3, s.focus), want = []; for (let i = lo; i <= hi; i++) want.push(i);
      if (s.focus <= 0 || !same(s.sel, want) || (s.total !== want.length && s.focus < s.n - 1)) add(`${where}: Shift+PageDown left focus on ${s.focus} and [${s.sel.slice(0, 12)}${s.sel.length > 12 ? '…' : ''}] selected (${s.total} in all), not the range from the anchor (item 3) to the focus (decision 0078)`);
      if (info.kind !== 'direct') {
        const aria = await p.evaluate(() => { const c = document.querySelector('[data-qs]'), xs = __qs.items(c); return xs.filter((x) => { const on = c.matches('table') ? x.querySelector('[data-check] input').checked : x.getAttribute('aria-selected') === 'true'; return on !== (x.getAttribute('aria-selected') === 'true'); }).length; });
        if (aria) add(`${where}: ${aria} items whose aria-selected does not match their selection (decision 0078)`);
      }
    } catch (e) { add(`selection audit (${name}) could not finish: ${String(e.message).split('\n')[0].slice(0, 120)}`); }
    await p.close();
  }
}

const MODES = [
  { key: 'phone-dark', viewport: { width: 390, height: 844 }, colorScheme: 'dark', phone: true },
  { key: 'desktop-light', viewport: { width: 1280, height: 800 }, colorScheme: 'light', phone: false },
];
const QUIET = [/favicon\.ico/, /Download the React DevTools/];
const failures = [];
let ran = 0, skipped = [];

/* how long each unit took, and the slowest printed at the end, so the shards can be balanced on what costs time (round 0120) */
const took = [];
process.on('exit', () => { if (took.length) console.error(`slowest units (of ${took.length}, ${Math.round(took.reduce((n, t) => n + t[0], 0) / 1000)}s in all):\n` + took.sort((a, b) => b[0] - a[0]).slice(0, 12).map(([ms, l]) => `  ${(ms / 1000).toFixed(1)}s  ${l}`).join('\n')); });
async function runPage(browser, bname, rel, mode, reduced) {
  const label = `${bname} ${reduced ? 'reduced-motion' : mode.key}  ${rel}`, t0 = Date.now();
  if (process.env.SUITE_PROGRESS) console.error('run ' + label);
  const ctx = await browser.newContext({ viewport: mode.viewport, colorScheme: mode.colorScheme, reducedMotion: reduced ? 'reduce' : 'no-preference', hasTouch: mode.phone && bname !== 'firefox', deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await arm(page);   /* the page's short timers are counted from its first script, so settle() can wait on them (issue #30) */
  /* every mouse press and whether its release followed, for the suite's click helper (round 136, Firefox) */
  if (bname === 'firefox') await page.addInitScript(() => {
    addEventListener('pointerdown', (e) => { if (e.isTrusted && e.pointerType === 'mouse') window.__suitePress = { up: false, on: (e.target.tagName || '').toLowerCase() + (e.target.classList && e.target.classList[0] ? '.' + e.target.classList[0] : '') }; }, true);
    addEventListener('pointerup', (e) => { if (e.isTrusted && window.__suitePress) window.__suitePress.up = true; }, true);
  });
  const found = new Set(), add = (m) => found.add(m);
  page.on('pageerror', (e) => add('script error: ' + String(e.message).split('\n')[0]));
  /* decision 0073: every page runs with the clipboard refusing writes (headless, an insecure origin, an iframe): a button that
     calls writeText bare is an uncaught rejection (a script error above), and one that says "copied" anyway fails copyAudit */
  await page.addInitScript(() => { try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => { window.__copyTries = (window.__copyTries || 0) + 1; return Promise.reject(new DOMException('Write permission denied', 'NotAllowedError')); }, readText: () => Promise.reject(new DOMException('Read permission denied', 'NotAllowedError')) } }); } catch (e) { /* already fixed */ } });
  page.on('console', (m) => { if (m.type() === 'error' && !QUIET.some((q) => q.test(m.text()))) add('console error: ' + m.text().slice(0, 160)); });
  page.on('requestfailed', (r) => { if (!QUIET.some((q) => q.test(r.url())) && !/ERR_ABORTED|cancelled|Load cannot follow/.test(r.failure() ? r.failure().errorText : '')) add('request failed: ' + r.url().replace(ORIGIN, '')); });
  page.on('response', (r) => { if (r.status() >= 400 && !QUIET.some((q) => q.test(r.url()))) add(`request ${r.status()}: ` + r.url().replace(ORIGIN, '')); });
  try {
    await page.goto(ORIGIN + '/' + rel, { waitUntil: 'load', timeout: 30000 });
    await quiet(page);
    /* the scroll-edge cue is measured where it settles: its observers lay the table out in one frame and set the cue in a
       later one, so wait until every wrap's cue state has held for three frames (at most about 60), then let its State fade
       end (on a loaded CI runner the 450ms above could end before the cue was set, or mid-fade, read as no cue) */
    await page.evaluate(() => new Promise((done) => {
      const state = () => [...document.querySelectorAll('.s4-table-wrap')].map((w) => [w.scrollWidth, w.clientWidth, w.hasAttribute('data-scrolled-start'), w.hasAttribute('data-scrolled-end')].join()).join('|');
      let last = state(), same = 0, frames = 0;
      const tick = () => {
        const now = state(); same = now === last ? same + 1 : 0; last = now;
        if (same < 3 && ++frames < 60) return requestAnimationFrame(tick);
        Promise.all([...document.querySelectorAll('.s4-table-cue > span')].flatMap((c) => c.getAnimations().map((a) => a.finished.catch(() => {})))).then(done);
      };
      requestAnimationFrame(tick);
    })).catch(() => {});
    if (!reduced) {
      (await page.evaluate(audit, { phone: mode.phone })).forEach(add);
      (await page.evaluate(linkAudit)).forEach(add);   /* no link in the browser's own blue (decision 0127) */
      /* silent failures (decision 0065): unknown s4- classes, words split across lines, parts outside their component */
      await page.evaluate(knownClasses);
      const silent = await page.evaluate(silentAudit);
      silent.unknown.forEach((x) => add(`unknown class ${x}`));
      silent.broken.forEach((x) => add(x));
      silent.container.forEach((x) => add(x));
      silent.loud.forEach((x) => add(`${x} (decision 0065: a status is a tint)`));
      (silent.chip || []).forEach((x) => add(x));
      (silent.overfull || []).forEach((x) => add(`control content outside its box: ${x} (decision 0073)`));
      (silent.shape || []).forEach((x) => add(`${x} (GitHub #8)`));
      (silent.sharp || []).forEach((x) => add(`${x} (decision 0025, issue 118: no sharp corner on a hover or press layer)`));
      (silent.nav || []).forEach((x) => add(`${x} (round 0061: the highlight holds icon and label)`));
      (silent.select || []).forEach((x) => add(`${x} (decision 0078)`));
      (silent.copy || []).forEach((x) => add(`${x} (decision 0099)`));
      (await page.evaluate(edgeAudit)).forEach(add);                       /* flat glass: one even line (decision 0088) */
      (await sliderAudit(page)).forEach(add);                              /* the held slider thumb (decision 0093) */
      (await page.evaluate(nestAudit)).forEach(add);
      await page.keyboard.press('Tab');                                   /* keyboard modality, so rings show */
      (await page.evaluate(focusAudit)).forEach(add);
      if (!mode.phone) (await page.evaluate(ringAudit)).forEach(add);     /* a focused table row's ring shows on every side (issue 113) */
      await page.evaluate(() => { if (document.activeElement) document.activeElement.blur(); window.scrollTo(0, 0); });
      /* mid-motion (issue 70): rail, dialog, panel, menu, expand, accordion and page frozen at 25, 50 and 75%. The pointer starts
         from the same neutral corner on every page: the slider audit above leaves it over a slider, and a hover it leaves behind
         must never be what the first motion's picture before and its first frame differ by (rounds 83 and 88, Firefox) */
      await page.mouse.move(1, 1); await quiet(page);
      (await midMotion(page)).forEach(add);
      (await page.evaluate(fabRest)).forEach((x) => add(`${x} (issue 200)`));   /* after midMotion folded and unfolded every extended FAB */
      /* after the mid-motion pass: the held-knob audit presses with the mouse and leaves it parked, which the motion pass must not see */
      (await floatAudit(page)).forEach(add);                               /* what lies over content is glass; the selection bar floats (decision 0097) */
      (await switchAudit(page)).forEach(add);                              /* the held switch knob (decision 0097) */
      /* real taps where the engine has touch: WebKit draws :focus-visible for script focus after one (issue 201). On a page of
         its own, so what the taps pick or toggle never reaches the audits below */
      if (mode.phone) { const tp = await ctx.newPage(); try { await arm(tp); await tp.goto(ORIGIN + '/' + rel, { waitUntil: 'load', timeout: 30000 }); await ready(tp); (await tapRing(tp)).forEach((x) => add(`${x} (issue 201)`)); } finally { await tp.close(); } }
      await page.evaluate(() => { if (document.activeElement) document.activeElement.blur(); window.scrollTo(0, 0); });
    }
    await use(page, add, mode.phone);
    if (!reduced) { await openerAudit(page, add); if (!rel.startsWith('explore/')) await copyAudit(page, add); }   /* labs bring their own copy fallback and are not part of the system */
    if (!reduced && mode === MODES[0]) await apiAudit(page, add);
    if (!reduced && !mode.phone) await desktopKeys(page, add);
    if (!reduced && !mode.phone && bname === 'chromium' && !rel.startsWith('explore/')) await qa2Audit(ctx, rel, add);
    if (!reduced && !mode.phone && bname === 'chromium' && !rel.startsWith('explore/')) await selectAudit(ctx, rel, add);
    if (!reduced) (await page.evaluate(audit, { phone: false })).filter((m) => /sideways|icon not drawn|duplicate id/.test(m)).forEach((m) => add('after use: ' + m));
  } catch (e) { add('suite could not finish: ' + String(e.message).split('\n')[0].slice(0, 160)); if (process.env.SUITE_DEBUG) console.error(`${label}: ${e.stack || e.message}`); }
  if (found.size && SHOTS) { mkdirSync(join(root, 'tests/out'), { recursive: true }); await page.screenshot({ path: join(root, 'tests/out', label.replace(/[^\w.-]+/g, '_') + '.png') }).catch(() => {}); }
  await ctx.close();
  ran++; took.push([Date.now() - t0, label]);
  if (found.size) failures.push({ label, list: [...found] });
}

const want = arg('browser', 'chromium,webkit').split(',');
/* the dial presets run in Chromium with the rest; with --dials-only they run in the browser named (E1, round 0068: WebKit at
   390 dark in CI, --dial-modes=phone-dark) */
const DIAL_BROWSER = want.includes('chromium') ? 'chromium' : DIALS_ONLY ? want[0] : null;
const DIAL_MODES = MODES.filter((m) => !arg('dial-modes', '') || arg('dial-modes', '').split(',').includes(m.key));
for (const b of want) if (!['chromium', 'webkit', 'firefox'].includes(b)) { console.error(`--browser=${b}: use chromium, webkit or firefox (comma-separated)`); process.exit(2); }
for (const bname of want) {
  const jobs = [];
  for (const rel of targets) { for (const mode of MODES) jobs.push([rel, mode, false]); if (/^(demo|templates)\//.test(rel)) jobs.push([rel, MODES[0], true]); }
  jobs.splice(0, jobs.length, ...jobs.filter(([rel, mode, reduced]) => mine(`${bname} ${reduced ? 'reduced-motion' : mode.key}  ${rel}`)));
  if (LIST || !jobs.length) continue;
  let browser, bars = null;   /* Chromium's 1280 light pass runs in a second browser that shows the desktop's scrollbars (decision 0127) */
  try { browser = await pw[bname].launch(launchOptions(bname)); if (bname === 'chromium') bars = await pw[bname].launch(launchOptions(bname, { scrollbars: true })); }
  catch (e) {
    const msg = `${bname} is not installed here (npx playwright install ${bname})`;
    if (CI) { failures.push({ label: bname, list: [msg] }); } else { skipped.push(msg); }
    continue;
  }   /* reduced motion in every engine (Safari's setting is the one most people turn on) */
  let i = 0;
  /* a browser that dies mid-run (a renderer or GPU crash, seen once after about 3 minutes of contexts) is relaunched and the page
     it was on is run again; a page that kills the browser twice is a failure, not a hang or a crash of the suite */
  let relaunching = null;
  const revive = async (dead) => {
    if (browser !== dead && bars !== dead) return;
    const isBars = bars === dead;
    relaunching = relaunching || (async () => { try { await dead.close(); } catch (e) {} const b = await pw[bname].launch(launchOptions(bname, { scrollbars: isBars })); if (isBars) bars = b; else browser = b; relaunching = null; })();
    await relaunching;
  };
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    while (i < jobs.length) {
      const [rel, mode, reduced] = jobs[i++];
      for (let attempt = 1; ; attempt++) {
        const b = bars && mode.key === 'desktop-light' && !reduced ? bars : browser;
        try { await runPage(b, bname, rel, mode, reduced); break; }
        catch (e) {
          if (b.isConnected() && !/closed|crash/i.test(String(e.message))) throw e;
          if (attempt >= 2) { failures.push({ label: `${bname} ${mode.key}  ${rel}`, list: ['the browser died twice on this page: ' + String(e.message).split('\n')[0]] }); break; }
          console.error(`browser died on ${rel} (${mode.key}); relaunching and running it again`);
          await revive(b);
        }
      }
    }
  }));
  await browser.close(); if (bars) await bars.close();
}

/* ---------- dial presets pass ---------- */
const PRESETS = [
  ...(arg('preset', '') === 'baseline' ? [{ key: 'baseline', theme: {}, dial: true }] : []),
  { key: 'corners-soft', theme: { corners: 'soft' }, dial: true },
  { key: 'corners-firm', theme: { corners: 'firm' }, dial: true },
  { key: 'gray-warm', theme: { gray: 'warm' } },
  { key: 'gray-cool', theme: { gray: 'cool' } },
  { key: 'page-soft', theme: { page: 'soft' }, modes: ['desktop-light'] },   /* the soft page is a light-mode tone */
  { key: 'type-serif-rounded', theme: { display: 'serif', text: 'rounded' }, modes: ['phone-dark'] },   /* faces change widths, not colors: the phone is the tight case */
  { key: 'type-mono', theme: { display: 'mono', text: 'mono' }, modes: ['phone-dark'] },
  { key: 'type-geometric-humanist', theme: { display: 'geometric', text: 'humanist', displayWeight: 'regular' }, modes: ['phone-dark'] },   /* decision 0060 */
  { key: 'seed-muted', theme: { seed: '#6e2a5e' } },   /* a muted brand seed: 'auto' picks fidelity; every FAB label still reads (decision 0060) */
  { key: 'scale-compact-headings-tight', theme: { scale: 'compact', headings: 'tight' }, modes: ['phone-dark'] },   /* decision 0066: smaller type and spacing on the tight case */
  { key: 'scale-large-headings-editorial', theme: { scale: 'large', headings: 'editorial', display: 'serif' } },   /* decision 0066: larger type must not overflow */
  { key: 'combo-firm-cool-soft-mono', theme: { corners: 'firm', gray: 'cool', page: 'soft', display: 'mono' }, dial: true },
  { key: 'combo-tinted-blue', theme: { seed: '#0b57d0', surfaces: 'tinted', corners: 'soft', gray: 'warm', page: 'soft' }, dial: true },
];
/* every template, the showcase in each of its views, and the component pages that hold controls and their containers */
const DIAL_COMPONENTS = 'button button-group chip tabs menu dialog sheet snackbar toolbar nav-rail nav-bar text-field search list pagination breadcrumbs fab date-picker menubar doc-tabs statusbar tree desktop combobox tag-input number-field code-field upload time-field rating color-field password table filter code chart meter board'.split(' ');
const dialPages = ['demo/index.html', ...pages.filter((p) => p.startsWith('templates/') && p !== 'templates/index.html')   /* the templates hub sets its own theme */, ...DIAL_COMPONENTS.map((d) => `components/${d}/${d}.html`)].filter((p) => existsSync(join(root, p)) && (!ONLY || p.includes(ONLY)));

/* the pressed shape must never be rounder than the resting one (decision 0055: the morph goes toward square) */
async function pressAudit(page, add) {
  const picks = await page.evaluate(() => {
    const seen = new Set(), out = [];
    document.querySelectorAll('.s4-button, .s4-icon-button, .s4-chip, .s4-fab, .s4-segment, .s4-button-group > :not(.s4-button-group-ink)').forEach((b, i) => {
      const r = b.getBoundingClientRect(); if (!r.width || b.disabled || b.closest('[hidden], dialog:not([open]), [data-s4-skip]')) return;
      if (r.bottom < 0 || r.top > innerHeight) return;
      const k = b.className + '|' + (b.dataset.variant || ''); if (seen.has(k) || out.length >= 5) return; seen.add(k);
      b.setAttribute('data-press-probe', String(i)); out.push(String(i));
    });
    return out;
  });
  const rad = (sel) => page.evaluate((sel) => { const cs = getComputedStyle(document.querySelector(sel)); return Math.min(...['TopLeft', 'TopRight', 'BottomLeft', 'BottomRight'].map((k) => parseFloat(cs['border' + k + 'Radius']) || 0)); }, sel);
  for (const i of picks) {
    const sel = `[data-press-probe="${i}"]`, loc = page.locator(sel);
    try {
      await page.mouse.move(1, 1); await quiet(page);
      const rest = await rad(sel), box = await loc.boundingBox(); if (!box) continue;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.waitForTimeout(300);
      const pressed = await rad(sel), name = await loc.evaluate((e) => e.tagName.toLowerCase() + '.' + [...e.classList].slice(0, 2).join('.') + (e.dataset.variant ? '[' + e.dataset.variant + ']' : ''));
      await page.mouse.up(); await page.mouse.move(1, 1);
      if (pressed > rest + 0.5) add(`pressed shape is rounder than at rest (${rest.toFixed(1)}px -> ${pressed.toFixed(1)}px): ${name}`);
    } catch (e) { try { await page.mouse.up(); } catch (x) {} }
  }
}

async function runDialPage(browser, preset, rel, mode) {
  const label = `${DIAL_BROWSER} dials ${preset.key} ${mode.key}  ${rel}`, t0 = Date.now();
  if (process.env.SUITE_PROGRESS) console.error('run ' + label);
  const ctx = await browser.newContext({ viewport: mode.viewport, colorScheme: mode.colorScheme, hasTouch: false, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await arm(page);   /* the page's short timers are counted from its first script, so settle() can wait on them (issue #30) */
  /* every mouse press and whether its release followed, for the suite's click helper (round 136, Firefox) */
  if (DIAL_BROWSER === 'firefox') await page.addInitScript(() => {
    addEventListener('pointerdown', (e) => { if (e.isTrusted && e.pointerType === 'mouse') window.__suitePress = { up: false, on: (e.target.tagName || '').toLowerCase() + (e.target.classList && e.target.classList[0] ? '.' + e.target.classList[0] : '') }; }, true);
    addEventListener('pointerup', (e) => { if (e.isTrusted && window.__suitePress) window.__suitePress.up = true; }, true);
  });
  const found = new Set(), add = (m) => found.add(m);
  page.on('pageerror', (e) => add('script error: ' + String(e.message).split('\n')[0]));
  page.on('console', (m) => { if (m.type() === 'error' && !QUIET.some((q) => q.test(m.text()))) add('console error: ' + m.text().slice(0, 160)); });
  try {
    await page.goto(ORIGIN + '/' + rel, { waitUntil: 'load', timeout: 30000 });
    await quiet(page);
    const ok = await page.evaluate((t) => { if (!window.S4 || !S4.theme) return false; S4.theme.key = null; S4.theme(t); return true; }, preset.theme);
    if (!ok) add('S4.theme is not available on this page');
    await quiet(page);
    /* colors transition when a dial changes: measure after they have arrived */
    await page.waitForFunction(() => !document.getAnimations().some((a) => { try { return (a.playState === 'running' || a.pending) && a.effect.getComputedTiming().iterations !== Infinity; } catch (e) { return false; } }), null, { timeout: 4000 }).catch(() => {});
    const views = await page.evaluate(() => [...new Set([...document.querySelectorAll('.s4-nav-item[data-view]')].map((a) => a.dataset.view))]);
    const checks = async (where) => {
      const tagw = (m) => (where ? `[${where}] ` : '') + m;
      (await page.evaluate(audit, { phone: false })).filter((m) => /sideways|icon not drawn/.test(m)).forEach((m) => add(tagw(m)));
      (await page.evaluate(dialAudit, { dial: !!preset.dial })).forEach((m) => add(tagw(m)));
      (await page.evaluate(contrastAudit)).forEach((m) => add(tagw(m)));
      if (preset.dial) (await page.evaluate(nestAudit, 8)).forEach((m) => add(tagw(m)));
    };
    if (views.length) {
      for (const v of views) {
        await page.evaluate((v) => { const a = document.querySelector('.s4-app'); if (window.S4 && S4.app && a) S4.app.go(a, v); }, v);
        await quiet(page);
        /* switching views can step the rail's action down or up (decision 0070), a State crossfade of its fill and its label:
           measured mid-crossfade under load, "New Note" read 2.67:1 (round 0067). Measure once every finite motion has arrived. */
        await page.waitForFunction(() => !document.getAnimations().some((a) => { try { return (a.playState === 'running' || a.pending) && a.effect.getComputedTiming().iterations !== Infinity; } catch (e) { return false; } }), null, { timeout: 4000 }).catch(() => {});
        await checks(`view ${v}`);
        if (preset.dial && (v === 'controls' || v === 'home')) await pressAudit(page, add);
      }
    } else { await checks(''); if (preset.dial) await pressAudit(page, add); }
    /* open each menu and dialog once: the containers of controls are where concentric corners show */
    if (preset.dial) {
      for (const sel of ['[data-menu]', '[data-dialog]', '[data-sheet]']) {
        const b = (await page.locator(sel).all()).slice(0, 3);
        for (const l of b) {
          if (!(await l.isVisible().catch(() => false))) continue;
          try { await l.scrollIntoViewIfNeeded({ timeout: 1000 }); await l.click({ timeout: 1500 }); await quiet(page); } catch (e) { continue; }
          await page.waitForFunction(() => !document.getAnimations().some((a) => { try { return (a.playState === 'running' || a.pending) && a.effect.getComputedTiming().iterations !== Infinity; } catch (e) { return false; } }), null, { timeout: 4000 }).catch(() => {});
          (await page.evaluate(nestAudit, 8)).forEach((m) => add('open overlay: ' + m));
          (await page.evaluate(dialAudit, { dial: true })).forEach((m) => add('open overlay: ' + m));
          (await page.evaluate(contrastAudit)).forEach((m) => add('open overlay: ' + m));
          await page.keyboard.press('Escape'); await quiet(page);
          await page.mouse.click(2, 2).catch(() => {});
        }
      }
    }
  } catch (e) { add('suite could not finish: ' + String(e.message).split('\n')[0].slice(0, 160)); if (process.env.SUITE_DEBUG) console.error(`${label}: ${e.stack || e.message}`); }
  if (found.size && SHOTS) { mkdirSync(join(root, 'tests/out'), { recursive: true }); await page.screenshot({ path: join(root, 'tests/out', label.replace(/[^\w.-]+/g, '_') + '.png') }).catch(() => {}); }
  await ctx.close();
  ran++; took.push([Date.now() - t0, label]);
  if (found.size) failures.push({ label, list: [...found] });
}
if (!process.argv.includes('--no-dials') && DIAL_BROWSER) {
  let b2;
  const jobs = [];
  for (const preset of PRESETS) if (!arg('preset', '') || preset.key.includes(arg('preset', ''))) for (const rel of dialPages) for (const mode of DIAL_MODES) if (!preset.modes || preset.modes.includes(mode.key)) if (mine(`${DIAL_BROWSER} dials ${preset.key} ${mode.key}  ${rel}`)) jobs.push([preset, rel, mode]);
  if (!LIST && jobs.length) try { b2 = await pw[DIAL_BROWSER].launch(launchOptions(DIAL_BROWSER)); } catch (e) { b2 = null; if (DIALS_ONLY) failures.push({ label: DIAL_BROWSER + ' dials', list: ['the browser would not start: ' + String(e.message).split('\n')[0]] }); }
  if (b2) {
    let i = 0;
    await Promise.all(Array.from({ length: WORKERS }, async () => { while (i < jobs.length) { const [pr, rel, mode] = jobs[i++]; await runDialPage(b2, pr, rel, mode); } }));
    await b2.close();
  }
}
/* decision 0069: a touch screen with a keyboard. The grid-keys hint stays collapsed on a coarse pointer until the first
   navigation key is pressed inside the table, then shows like anywhere else. */
if (want.includes('chromium') && !arg('preset', '') && targets.includes('templates/data-table.html') && (mine('touch keyboard  templates/data-table.html') || LIST)) {
  let b3 = null; if (!LIST) try { b3 = await pw.chromium.launch(); } catch (e) {}
  if (b3) {
    const ctx = await b3.newContext({ viewport: { width: 820, height: 1000 }, hasTouch: true, isMobile: true, colorScheme: 'light' }), page = await ctx.newPage(), add = (m) => failures.push({ label: 'touch keyboard  templates/data-table.html', list: [m] });
    try {
      await arm(page); await page.goto(ORIGIN + '/templates/data-table.html', { waitUntil: 'load', timeout: 30000 }); await ready(page);
      const probe = () => page.evaluate(() => { const h = document.querySelector('.s4-table-hint'); if (!h) return null; const r = h.getBoundingClientRect(); return { coarse: matchMedia('(pointer: coarse)').matches, h: Math.round(r.height), op: +getComputedStyle(h).opacity, keys: h.hasAttribute('data-keys') }; });
      const a = await probe();
      if (!a) add('the data table has no keyboard hint');
      else if (!a.coarse) add('could not emulate a coarse pointer for the touch keyboard check');
      else {
        if (a.h > 1) add(`the grid-keys hint takes ${a.h}px on a touch screen before any key is pressed (it stays collapsed until a keyboard is used)`);
        await page.evaluate(() => document.querySelector('.s4-table tbody tr[data-n]').focus());
        await page.keyboard.press('ArrowDown'); await quiet(page);
        const b = await probe();
        if (!b.keys || b.h < 8 || b.op < 0.99) add(`the grid-keys hint did not appear on a touch screen after a key was used in the table (data-keys ${b.keys}, height ${b.h}px, opacity ${b.op})`);
      }
    } catch (e) { add('touch keyboard check could not finish: ' + String(e.message).split('\n')[0].slice(0, 140)); }
    await ctx.close(); await b3.close(); ran++;
  }
}
/* decision 0127: a modal locks the page behind it (core.js writes data-s4-modal on html): the wheel over the scrim moves nothing and the page keeps
   its place; on a phone the panel still closes with a swipe down (its own touch drag, which the root's overflow must not
   stop: Safari's engine is the one that matters), and the page scrolls again once it has closed. Each engine, 390 wide. */
for (const bname of want) {
  if (arg('preset', '') || !mine(`modal lock  ${bname}`)) continue;
  const label = `modal lock  ${bname}  components/sheet/sheet.html`, add = (m) => failures.push({ label, list: [m] });
  let b7 = null; try { b7 = await pw[bname].launch(launchOptions(bname)); } catch (e) { add('the browser would not start'); continue; }
  const ctx = await b7.newContext({ viewport: { width: 390, height: 844 }, hasTouch: bname !== 'firefox', colorScheme: 'dark' }), page = await ctx.newPage();
  try {
    await arm(page); await page.goto(ORIGIN + '/components/sheet/sheet.html', { waitUntil: 'load', timeout: 30000 }); await ready(page);
    await page.evaluate(() => { const d = document.createElement('div'); d.style.blockSize = '3000px'; document.body.appendChild(d); document.scrollingElement.scrollTop = 240; });
    const state = () => page.evaluate(() => { const d = document.getElementById('s-add'); return { open: !!d && d.open, overflow: getComputedStyle(document.documentElement).overflowY, y: Math.round(document.scrollingElement.scrollTop) }; });
    await page.evaluate(() => document.querySelector('[data-sheet="s-add"]').click()); await quiet(page);
    const a = await state();
    if (!a.open) add('the Add Expense panel did not open');
    else {
      if (a.overflow !== 'hidden' || a.y !== 240) add(`with a modal panel open the page is not locked (root overflow ${a.overflow}, scrolled to ${a.y}px from 240)`);
      await page.mouse.move(195, 40); await page.mouse.wheel(0, 500); await frame(page, 15);
      const b = await state();
      if (b.y !== 240) add(`the page behind the modal panel scrolled on the wheel (240 -> ${b.y}px)`);
      /* a swipe down on the panel (touch events, as a finger sends them) closes it */
      const swiped = await page.evaluate(async () => {
        const d = document.getElementById('s-add'), r = d.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + 16;
        /* an event of each touch type carrying the finger's place, as dialog.js reads it (not every engine lets a page build a Touch) */
        const send = (type, cy) => { const t = [{ identifier: 1, target: d, clientX: x, clientY: cy, pageX: x, pageY: cy }], e = new Event(type, { bubbles: true, cancelable: true }); Object.defineProperty(e, 'touches', { value: type === 'touchend' ? [] : t }); Object.defineProperty(e, 'changedTouches', { value: t }); d.dispatchEvent(e); };
        send('touchstart', y); for (let k = 1; k <= 8; k++) { await new Promise((f) => requestAnimationFrame(f)); send('touchmove', y + k * 60); } send('touchend', y + 480);
        return 'sent';
      });
      if (swiped === 'sent') {
        await quiet(page);
        const c = await state();
        if (c.open) add('a swipe down on the modal panel did not close it with the page locked (the root\'s overflow stopped the panel\'s drag?)');
        else if (c.overflow === 'hidden' || c.y !== 240) add(`after the panel closed the page is still locked or moved (root overflow ${c.overflow}, scrolled to ${c.y}px from 240)`);
      } else add(`could not swipe the panel: ${swiped}`);
    }
  } catch (e) { add('modal lock check could not finish: ' + String(e.message).split('\n')[0].slice(0, 140)); }
  await ctx.close(); await b7.close(); ran++;
}
/* round 136: a collapsed rail's tooltip (its item's label, decision 0127) shows on the rail's own page and sits beside the rail,
   past its edge (right in ltr, left in rtl), centred on the item, over no other item of the rail. Each engine, 1000 wide (a
   rail expands by itself from 1200). */
for (const bname of want) {
  if (arg('preset', '') || !targets.includes('components/nav-rail/nav-rail.html') || !mine(`rail tooltip  ${bname}`)) continue;
  const label = `rail tooltip  ${bname}  components/nav-rail/nav-rail.html`, add = (m) => failures.push({ label, list: [m] });
  let b8 = null; try { b8 = await pw[bname].launch(launchOptions(bname)); } catch (e) { add('the browser would not start'); continue; }
  const ctx = await b8.newContext({ viewport: { width: 1000, height: 800 }, colorScheme: 'light' }), page = await ctx.newPage();
  try {
    await arm(page); await page.goto(ORIGIN + '/components/nav-rail/nav-rail.html', { waitUntil: 'load', timeout: 30000 }); await ready(page);
    for (const dir of ['ltr', 'rtl']) {
      await page.evaluate((d) => { document.querySelector('.s4-nav-rail:not([data-expanded])').closest('.demo-window').dir = d; }, dir); await quiet(page);
      const item = page.locator('.s4-nav-rail:not([data-expanded]) .s4-nav-item[data-tooltip]').nth(1);
      await page.mouse.move(1, 1); await item.hover(); await untilIn(page, () => { const t = document.getElementById('s4-tooltip'); return !!t && !t.hidden; }); await quiet(page);
      const m = await item.evaluate((el) => {
        const t = document.getElementById('s4-tooltip'), rail = el.closest('.s4-nav-rail'), box = (e) => e.getBoundingClientRect();
        if (!t || t.hidden) return null;
        const r = box(t), a = box(el), b = box(rail), round = (x) => Math.round(x * 10) / 10;
        const over = [...rail.querySelectorAll('.s4-nav-item, .s4-icon-button, .s4-fab, .s4-nav-rail-title')].filter((o) => o !== el && o.getClientRects().length).filter((o) => { const q = box(o); return q.right > r.left + 0.5 && q.left < r.right - 0.5 && q.bottom > r.top + 0.5 && q.top < r.bottom - 0.5; }).map((o) => (o.getAttribute('aria-label') || o.textContent).trim().slice(0, 20));
        return { words: t.textContent.trim(), name: el.getAttribute('data-tooltip'), tip: [round(r.left), round(r.top), round(r.right), round(r.bottom)], rail: [round(b.left), round(b.right)], dy: round(r.top + r.height / 2 - (a.top + a.height / 2)), over };
      });
      if (!m) { add(`${dir}: hovering a collapsed rail's item showed no tooltip (is tooltip.js on the page?)`); continue; }
      console.log(`  rail tooltip ${bname} ${dir}: tip ${m.tip.join(',')} rail ${m.rail.join(',')} centre offset ${m.dy}px`);
      if (m.words !== m.name) add(`${dir}: the tooltip says "${m.words}", the item's label is "${m.name}"`);
      const beside = dir === 'ltr' ? m.tip[0] >= m.rail[1] - 0.5 : m.tip[2] <= m.rail[0] + 0.5;
      if (!beside) add(`${dir}: the tooltip (${m.tip[0]} to ${m.tip[2]}px) is not beside the rail (${m.rail[0]} to ${m.rail[1]}px): it must sit past the rail's ${dir === 'ltr' ? 'right' : 'left'} edge`);
      if (Math.abs(m.dy) > 1.5) add(`${dir}: the tooltip's middle is ${m.dy}px from its item's middle (centred on the item)`);
      if (m.over.length) add(`${dir}: the tooltip covers other rail items: ${m.over.join(', ')}`);
    }
  } catch (e) { add('rail tooltip check could not finish: ' + String(e.message).split('\n')[0].slice(0, 140)); }
  await ctx.close(); await b8.close(); ran++;
}
/* round 148: what the shell says about itself reaches the part that reads it, in every engine. The top bar's
   content follows the width of the view, said in a property the shell hands to one part; Safari kept the old value when the
   property was a registered one that does not inherit. And the rail's action is neutral, whatever the view shows (0143; it
   stepped down from the accent while the view had a filled action, 0070). */
for (const bname of want) {
  if (arg('preset', '') || !targets.includes('templates/calendar.html') || !mine(`shell to part  ${bname}`)) continue;
  const label = `shell to part  ${bname}  templates/calendar.html`, add = (m) => failures.push({ label, list: [m] });
  let b9 = null; try { b9 = await pw[bname].launch(launchOptions(bname)); } catch (e) { add('the browser would not start'); continue; }
  const ctx = await b9.newContext({ viewport: { width: 1600, height: 900 }, colorScheme: 'light' }), page = await ctx.newPage();
  try {
    await arm(page); await page.goto(ORIGIN + '/templates/calendar.html', { waitUntil: 'load', timeout: 30000 }); await ready(page); await quiet(page);
    const fill = () => page.evaluate(() => getComputedStyle(document.querySelector('.s4-nav-rail .s4-fab')).backgroundColor);
    const rest = await fill(); await page.click('#mr-book'); await quiet(page);
    const stepped = await fill(); await page.click('#new-booking [data-expand-close]'); await quiet(page);
    const back = await fill();
    if (stepped !== rest) add(`the rail's action turns ${stepped} from ${rest} while the view shows a filled action of its own: it is neutral on every view (decision 0143)`);
    const accent = await page.evaluate(() => { const d = document.createElement('i'); d.style.background = 'var(--md-sys-color-primary)'; document.body.append(d); const c = getComputedStyle(d).backgroundColor; d.remove(); return c; });
    if (rest === accent) add(`the rail's action is the accent (${rest}): the accent in the rail is where you are (decision 0143)`);
    if (back !== rest) add(`the rail's action is ${back} once the view's filled action is gone, not ${rest}`);
    const pad = (w) => page.evaluate((w) => { document.querySelector('.s4-content > .s4-view:not([hidden])').setAttribute('data-width', w); return parseFloat(getComputedStyle(document.querySelector('.s4-app-body > .s4-top-app-bar')).paddingLeft); }, w);
    const reading = await pad('reading'), wide = await pad('wide');
    if (!(reading > wide + 40)) add(`the top bar's content starts at ${reading}px over a reading view and ${wide}px over a wide one: it must follow the view's width`);
  } catch (e) { add('shell to part check could not finish: ' + String(e.message).split('\n')[0].slice(0, 140)); }
  await ctx.close(); await b9.close(); ran++;
}
/* decision 0084: getting past the chrome. In every app shell (a template or the Showcase with .s4-app), from load, one Tab
   reaches the skip link (a visible pill once focused) and Enter puts the focus on main without changing the address; in a
   desktop app (the desktop pack loaded) F6 visits every region on screen in order and comes back round, Shift+F6 goes back
   and Ctrl+F6 moves too. */
if (want.includes('chromium') && !arg('preset', '')) {
  const shells = targets.filter((t) => /^(templates\/(?!index)|demo\/)/.test(t) && /class="s4-app"/.test(readFileSync(join(root, t), 'utf8'))).filter((t) => mine(`skip link and F6  ${t}`));
  let b6 = null; if (shells.length && !LIST) try { b6 = await pw.chromium.launch(); } catch (e) {}
  for (const rel of b6 ? shells : []) {
    const label = `skip link and F6  ${rel}`, add = (m) => failures.push({ label, list: [m] });
    const ctx = await b6.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' }), page = await ctx.newPage();
    try {
      await arm(page); await page.goto(ORIGIN + '/' + rel, { waitUntil: 'load', timeout: 30000 }); await ready(page);
      const hash0 = await page.evaluate(() => location.hash);
      await page.keyboard.press('Tab'); await quiet(page);
      const skip = await page.evaluate(() => { const a = document.activeElement, r = a.getBoundingClientRect(), cs = getComputedStyle(a); return { is: a.matches('.s4-skip-link'), what: a.tagName.toLowerCase() + '.' + [...a.classList].join('.'), shown: r.top >= 0 && r.bottom <= innerHeight && r.width > 40, pill: parseFloat(cs.borderTopLeftRadius) >= 8 && cs.backgroundColor !== 'rgba(0, 0, 0, 0)', text: a.textContent.trim() }; });
      if (!skip.is) add(`the first Tab stop is ${skip.what}, not the skip link`);
      else {
        if (!skip.shown || !skip.pill) add(`the focused skip link is not a visible pill on screen (shown ${skip.shown}, pill ${skip.pill})`);
        if (skip.text !== 'Skip to Content') add(`the skip link says "${skip.text}", not "Skip to Content"`);
        await page.keyboard.press('Enter'); await quiet(page);
        const at = await page.evaluate(() => { const a = document.activeElement; return { main: !!(a && a.closest('main, [role="main"]')), what: a ? a.tagName.toLowerCase() + '.' + [...a.classList].join('.') : 'nothing', hash: location.hash }; });
        if (!at.main) add(`Enter on the skip link left the focus on ${at.what}, not on main`);
        if (at.hash !== hash0) add(`the skip link changed the address to ${at.hash}`);
      }
      const regions = await page.evaluate(() => (window.S4 && S4.desktop && S4.desktop.regions ? S4.desktop.regions().map((r) => r.tagName.toLowerCase() + '.' + (r.classList[0] || '')) : []));
      if (regions.length >= 2) {
        const now = () => page.evaluate(() => { const list = S4.desktop.regions(); return list.findIndex((r) => r.contains(document.activeElement)); });
        let i0 = await now(); if (i0 < 0) { await page.evaluate(() => { const m = document.querySelector('main'); m.setAttribute('tabindex', '-1'); m.focus(); }); i0 = await now(); }
        const seen = [];
        for (let k = 1; k <= regions.length; k++) {
          await page.keyboard.press('F6'); await quiet(page);
          const i = await now(), want = (i0 + k) % regions.length; seen.push(i);
          if (i !== want) { add(`F6 ${k} time(s) from ${regions[i0]} went to ${i < 0 ? 'nothing in a region' : regions[i]}, not ${regions[want]} (regions: ${regions.join(', ')})`); break; }
        }
        await page.keyboard.press('Shift+F6'); await quiet(page);
        const back = await now(), wantBack = (i0 - 1 + regions.length) % regions.length;
        if (back !== wantBack) add(`Shift+F6 from ${regions[i0]} went to ${back < 0 ? 'nothing in a region' : regions[back]}, not ${regions[wantBack]}`);
        await page.keyboard.press('Control+F6'); await quiet(page);
        if (await now() !== i0) add(`Ctrl+F6 did not move on to ${regions[i0]}`);
        if (await page.evaluate(() => document.activeElement === document.body)) add('F6 left the focus on <body>');
      } else if (/data-window/.test(readFileSync(join(root, rel), 'utf8'))) add(`a desktop app with ${regions.length} F6 region(s) (S4.desktop.regions): it needs the desktop pack and at least a rail or menu bar beside main`);
    } catch (e) { add('skip link and F6 check could not finish: ' + String(e.message).split('\n')[0].slice(0, 140)); }
    await ctx.close(); ran++;
  }
  if (b6) await b6.close();
}
/* decision 0083: Linnea at common desktop widths. The column a person scans (Status) is on screen without scrolling at
   1024, 1280 and 1600; whatever folded to fit is in the Columns menu (unticked, "Folded to Fit") and in a row's details;
   a column the person keeps makes the table scroll, and then the side with more shows the scroll-edge cue (and the other
   side once scrolled to the end). */
if (want.includes('chromium') && !arg('preset', '') && targets.includes('templates/data-table.html')) {
  let b5 = null; try { b5 = LIST ? fakeBrowser : await pw.chromium.launch(); } catch (e) {}
  if (b5) {
    for (const width of [1024, 1280, 1600]) {
      const label = `column priority at ${width}  templates/data-table.html`, add = (m) => failures.push({ label, list: [m] });
      if (!mine(label)) continue;
      const ctx = await b5.newContext({ viewport: { width, height: 900 }, colorScheme: 'light' }), page = await ctx.newPage();
      try {
        await arm(page); await page.goto(ORIGIN + '/templates/data-table.html', { waitUntil: 'load', timeout: 30000 }); await ready(page);
        const st = await page.evaluate(() => {
          const t = document.getElementById('ln-table'), w = t.closest('.s4-table-wrap'), wr = w.getBoundingClientRect();
          const th = t.querySelector('th[data-field="status"]'), r = th.getBoundingClientRect();
          return { hidden: th.hidden, inside: r.left >= wr.left - 1 && r.right <= wr.right + 1 && r.width > 20, scrolls: w.scrollWidth - w.clientWidth, folded: [...t.querySelectorAll('thead th[data-s4-folded]')].map((x) => x.dataset.field) };
        });
        if (st.hidden || !st.inside) add(`Status is not on screen without scrolling (${st.hidden ? 'folded' : 'outside the table\'s visible box'})`);
        if (st.scrolls > 1) add(`the table still scrolls ${st.scrolls}px sideways after folding ${st.folded.join(', ') || 'nothing'}`);
        if (width < 1600 && !st.folded.length) add('nothing folded although the columns are wider than the window');
        if (st.folded.length) {
          await page.click('[data-menu="ln-columns"]'); await quiet(page);
          const menu = await page.evaluate((f) => f.map((x) => { const it = document.querySelector(`#ln-columns [value="${x}"]`); return it ? `${x}:${it.getAttribute('aria-checked')}:${/Folded to Fit/.test(it.textContent)}` : `${x}:missing`; }), st.folded);
          menu.filter((m) => !m.endsWith(':false:true')).forEach((m) => add(`a folded column is not listed unticked with "Folded to Fit" in the Columns menu (${m})`));
          await page.keyboard.press('Escape'); await quiet(page);
          await page.evaluate(() => document.querySelector('#ln-table .s4-table-expand').click()); await quiet(page);
          const shown = await page.evaluate(() => [...document.querySelectorAll('#ln-table .s4-table-detail .s4-table-folded dt')].map((d) => d.textContent));
          const want = await page.evaluate((f) => f.map((x) => document.getElementById('ln-table')._s4cols.col(x).label), st.folded);
          if (want.join('|') !== shown.join('|')) add(`a row's details show the folded columns as [${shown.join(', ')}], not [${want.join(', ')}]`);
          /* keep every folded column: the table scrolls and the cue shows on the side with more */
          await page.evaluate((f) => { const c = document.getElementById('ln-table')._s4cols; f.forEach((x) => c.hide(x, false)); }, st.folded); await quiet(page);
          const cue = () => page.evaluate(() => { const w = document.getElementById('ln-table').closest('.s4-table-wrap'), o = (s) => +getComputedStyle(w.querySelector(`.s4-table-cue > [data-side="${s}"]`)).opacity; return { more: w.scrollWidth - w.clientWidth, start: o('start'), end: o('end') }; });
          const a = await cue();
          if (a.more > 1 && (a.end < 0.99 || a.start > 0.01)) add(`with kept columns the table scrolls ${a.more}px but the cue is start ${a.start}, end ${a.end} (the end side must show)`);
          await page.evaluate(() => { const w = document.getElementById('ln-table').closest('.s4-table-wrap'); w.scrollLeft = w.scrollWidth; }); await quiet(page);
          const b = await cue();
          if (b.more > 1 && (b.start < 0.99 || b.end > 0.01)) add(`scrolled to the end the cue is start ${b.start}, end ${b.end} (the start side must show, the end must not)`);
        }
      } catch (e) { add('column priority check could not finish: ' + String(e.message).split('\n')[0].slice(0, 140)); }
      await ctx.close(); ran++;
    }
    /* issue 113: the focused row's ring shows on all four sides over the pinned cells, left to right and right to left, light and dark */
    for (const [dir, scheme] of [['ltr', 'dark'], ['rtl', 'light'], ['rtl', 'dark']]) {
      const label = `row ring (${dir}, ${scheme})  templates/data-table.html`, add = (m) => failures.push({ label, list: [m] });
      if (!mine(label)) continue;
      const ctx = await b5.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: scheme }), page = await ctx.newPage();
      try {
        await arm(page); await page.goto(ORIGIN + '/templates/data-table.html', { waitUntil: 'load', timeout: 30000 }); await ready(page);
        await page.evaluate((d) => { document.documentElement.dir = d; const c = document.getElementById('ln-table')._s4cols; ['family', 'drawer'].forEach((x) => c.hide(x, false)); }, dir);
        await quiet(page); await page.keyboard.press('Shift');
        const found = await page.evaluate(ringAudit);
        if (!found.length && !(await page.evaluate(() => { const w = document.getElementById('ln-table').closest('.s4-table-wrap'); return w.scrollWidth > w.clientWidth + 12; }))) add('the table did not scroll sideways with two kept columns, so the pinned cells were never over the ring');
        found.forEach(add);
      } catch (e) { add('row ring check could not finish: ' + String(e.message).split('\n')[0].slice(0, 140)); }
      await ctx.close(); ran++;
    }
    await b5.close();
  }
}
/* decision 0072: Parley in a frameless Windows shell (a stub of window.orionShell, the real shell-bridge.js). The page's
   own window controls appear, the window's top right corner pixel (top left in right-to-left) hits Close, the top edge
   above each control hits it, each is at least 40 wide and the bar's height, Close is not red at rest and is error on
   hover, Maximize says Restore and draws the Restore icon while maximized (each control draws its duotone icon, 0074), a click reaches the shell, and a Mac shell
   shows none of them. */
if (want.includes('chromium') && !arg('preset', '') && targets.includes('templates/desktop-app.html')) {
  let b4 = null; try { b4 = LIST ? fakeBrowser : await pw.chromium.launch(); } catch (e) {}
  if (b4) {
    const bridge = readFileSync(join(root, 'examples/shell-bridge.js'), 'utf8');
    for (const [platform, dir] of [['windows', 'ltr'], ['windows', 'rtl'], ['mac', 'ltr']]) {
      const label = `window controls (${platform}, ${dir})  templates/desktop-app.html`, add = (m) => failures.push({ label, list: [m] });
      if (!mine(label)) continue;
      const ctx = await b4.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' }), page = await ctx.newPage();
      await page.addInitScript((pf) => { window.__acts = []; window.orionShell = { name: 'electron', platform: pf, setMenu() {}, windowAction(a) { window.__acts.push(a); }, onMenu() {}, onWindowState(fn) { window.__state = fn; } }; }, platform);
      try {
        await arm(page); await page.goto(ORIGIN + '/templates/desktop-app.html', { waitUntil: 'load', timeout: 30000 }); await ready(page);
        await page.evaluate(([src, d]) => { document.documentElement.dir = d; (0, eval)(src); window.__state({ focused: true, fullscreen: false, maximized: false, controls: window.orionShell.platform === 'mac' ? 'system' : 'own' }); }, [bridge, dir]);
        await quiet(page);
        const shown = await page.evaluate(() => { const c = document.querySelector('.s4-titlebar .s4-window-controls'); return !!(c && c.getClientRects().length && c.getBoundingClientRect().width); });
        if (platform === 'mac') { if (shown) add('a Mac shell shows the page\'s window controls (the system draws the traffic lights)'); await ctx.close(); continue; }
        if (!shown) { add('a frameless Windows shell did not show the page\'s window controls'); await ctx.close(); continue; }
        (await page.evaluate(windowAudit)).forEach(add);
        const corner = await page.evaluate((d) => { const h = document.elementFromPoint(d === 'rtl' ? 0 : innerWidth - 1, 0); const c = h && h.closest('.s4-window-control'); return c ? c.dataset.windowAction : (h ? h.tagName.toLowerCase() + '.' + [...h.classList].join('.') : 'nothing'); }, dir);
        if (corner !== 'close') add(`the window's top ${dir === 'rtl' ? 'left' : 'right'} corner pixel hits ${corner}, not Close`);
        const fill = (sel) => page.evaluate((q) => { const s = getComputedStyle(document.querySelector(q), '::before'); return parseFloat(s.opacity) > 0.5 ? s.backgroundColor : 'hidden'; }, sel);   /* the layer fades with opacity (decision 0086) */
        const probe = await page.evaluate(() => { const i = document.createElement('i'); i.style.cssText = 'position:absolute;background:var(--s4-color-window-close)'; document.body.appendChild(i); const c = getComputedStyle(i).backgroundColor; i.remove(); return c; });
        const closeSel = '.s4-titlebar [data-window-action="close"]';
        await page.mouse.move(640, 400); await quiet(page);   /* the pointer starts at 0,0: in right-to-left that is over Close */
        if (await fill(closeSel) === probe) add('Close is red at rest (decisions 0072, 0086: red only on hover and press)');
        const box = await (await page.$(closeSel)).boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await quiet(page);
        if (await fill(closeSel) !== probe) add(`Close does not turn Windows' red (--s4-color-window-close) on hover (${await fill(closeSel)}, decision 0086)`);
        /* decision 0077: hovered, Close's layer is as far from the window's top edge as from its end edge (within 1px), and
           its outer corner is concentric with the window's (a restored Windows 11 window is rounded at 8) */
        const inset = await page.evaluate(([q, d]) => { const c = document.querySelector(q), r = c.getBoundingClientRect(), s = getComputedStyle(c, '::before'); const n = (v) => parseFloat(v) || 0; return { top: r.top + n(s.top), end: d === 'rtl' ? r.left + n(s.left) : innerWidth - (r.right - n(s.right)), corner: n(s.borderStartEndRadius), window: n(getComputedStyle(c).getPropertyValue('--s4-window-corner')) }; }, [closeSel, dir]);
        if (Math.abs(inset.top - inset.end) > 1) add(`hovered, Close's layer is ${inset.top.toFixed(1)}px from the window's top edge and ${inset.end.toFixed(1)}px from its ${dir === 'rtl' ? 'left' : 'right'} edge: they must be equal (decision 0077)`);
        if (inset.window > 0 && Math.abs(inset.corner - (inset.window - inset.top)) > 0.5) add(`Close's outer corner is ${inset.corner}px inside a ${inset.window}px window corner ${inset.top}px away: concentric is ${inset.window - inset.top}px (decisions 0052, 0077)`);
        const maxSel = '.s4-titlebar [data-window-action="maximize"]', glyph = () => page.evaluate((q) => { const i = document.querySelector(q + ' > .s4-icon[data-window-icon]'); return i && i.querySelector('svg') && i.getBoundingClientRect().width >= 8 ? i.getAttribute('data-icon') : 'none'; }, maxSel);
        const drawn = await page.evaluate(() => [...document.querySelectorAll('.s4-titlebar .s4-window-control')].map((b) => { const i = b.querySelector(':scope > .s4-icon[data-window-icon]'), svg = i && i.querySelector('svg'); if (!svg) return b.dataset.windowAction + ' (no icon)'; const g = svg.getBBox(), k = svg.getBoundingClientRect().width / 24, line = getComputedStyle(i, '::before'), span = i.dataset.icon === 'window-close' ? Math.max(g.width, g.height) * k : line.content === 'none' ? 0 : parseFloat(line.width);   /* the straight marks are drawn as borders (0141) */ return span >= 9 && span <= 11 ? i.getAttribute('data-icon') : `${i.getAttribute('data-icon')} (${span.toFixed(1)}px)`; }).join(' '));
        if (drawn !== 'window-minimize window-maximize window-close') add(`the window controls draw ${drawn}, not the window-minimize, window-maximize and window-close marks at Windows' 10px (decisions 0074, 0086)`);
        const g1 = await glyph();
        await page.evaluate(() => window.__state({ focused: true, fullscreen: false, maximized: true, controls: 'own' })); await quiet(page);
        const lab = await page.evaluate((q) => document.querySelector(q).getAttribute('aria-label'), maxSel);
        if (lab !== 'Restore') add(`maximized, Maximize is labelled "${lab}", not Restore`);
        if (await glyph() !== 'window-restore') add(`maximized, Maximize draws ${await glyph()}, not the window-restore icon (was ${g1})`);
        await page.click(maxSel);
        if (!(await page.evaluate(() => window.__acts)).includes('maximize')) add('a click on Maximize did not reach the shell');
      } catch (e) { add('window controls check could not finish: ' + String(e.message).split('\n')[0].slice(0, 140)); }
      await ctx.close(); ran++;
    }
    await b4.close();
  }
}
server.close();

if (LIST) { process.stdout.write(listed.join('\n') + '\n', () => process.exit(0)); await new Promise(() => {}); }   /* exit once the pipe has drained, never mid-write */
skipped.forEach((s) => console.warn('! skipped: ' + s));
if (failures.length) {
  const total = failures.reduce((n, f) => n + f.list.length, 0);
  console.error(`\nProduction suite: ${total} problem(s) on ${failures.length} of ${ran} page runs\n`);
  for (const f of failures.sort((a, b) => a.label.localeCompare(b.label))) console.error(f.label + '\n' + f.list.map((m) => '  x ' + m).join('\n'));
  process.exit(1);
}
console.log(`Production suite passed: ${targets.length} pages, ${ran} page runs (${want.filter((b) => !skipped.some((s) => s.startsWith(b))).join(' + ')}; 390 dark, 1280 light, reduced motion), nothing wrong. Dial presets: ${PRESETS.length} presets x ${dialPages.length} pages (showcase in every view, every template, ${DIAL_COMPONENTS.length} component pages) x ${DIAL_MODES.map((m) => m.key).join(' and ')}, ${DIAL_BROWSER || 'not run'}.`);
