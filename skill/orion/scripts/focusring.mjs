/* Focus appears, nothing more (decision 0110, amending 0105). Moving focus with the keyboard, the ring on the new control fades
   in from transparent to its full color in the State pattern, whether the browser draws it on the focused element or the
   control draws it on a part (a checkbox's box, a switch's track, a slider's handle, a field's box, a nav indicator, a tree row,
   a table row's cells). The audit presses Tab (so the page is on the keyboard), then gives keyboard focus to one control of
   every kind on the page (a kind: its tag, type, role and Orion classes, and its parent's), and for each one finds every ring
   that focus drew in the control (an outline, or a border on a part, that was not there before), freezes the ring's
   animation at its start and reads it, then lets it finish and reads it again. A ring that is visible at its start skips the
   fade in; a fade that is not the State beat (--s4-motion-state) is off-pattern; a ring that ends under full never arrives.
   Skipped where Orion shows the ring at once: no input script (no data-s4-input), reduced motion, forced colors. Puts the
   focus and the scroll back. Returns a list of problems. */
export async function focusRingAudit(page, { limit = 80 } = {}) {
  try { await page.keyboard.press('Tab'); } catch (e) { return []; }
  const r = await page.evaluate(async ({ limit }) => {
    let rings = 0;
    const out = [], root = document.documentElement, sx = scrollX, sy = scrollY;
    if (root.getAttribute('data-s4-input') !== 'key' || root.getAttribute('data-motion') === 'reduced' || matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)').matches) return { out, rings, skipped: true };
    const alpha = (c) => { const m = String(c).match(/[\d.]+(?:e-?\d+)?%?/g); if (!m) return 0; const slash = /\//.test(c), rgba = /^rgba\(/.test(c); if (slash) { const v = m[m.length - 1]; return v.endsWith('%') ? parseFloat(v) / 100 : +v; } return rgba ? +m[3] : (/transparent/.test(c) ? 0 : 1); };
    const SIDES = ['Top', 'Right', 'Bottom', 'Left'];
    const st = getComputedStyle(root).getPropertyValue('--s4-motion-state').trim().split(/\s+/)[0] || '', state = /ms$/.test(st) ? parseFloat(st) : parseFloat(st) * 1000;
    const read = (n, ps) => {
      const s = getComputedStyle(n, ps || null), r = {};
      if (s.display === 'none' || (ps && s.content === 'none')) return r;
      if (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 1) r.outline = s.outlineColor;
      for (const d of SIDES) if (s['border' + d + 'Style'] !== 'none' && parseFloat(s['border' + d + 'Width']) >= 1) r['border' + d] = s['border' + d + 'Color'];
      return r;
    };
    const parts = (el) => {
      const list = [el, ...el.querySelectorAll('*')], up = el.parentElement;
      if (up && up !== document.body) { list.push(up); const sub = up.querySelectorAll('*'); if (sub.length <= 300) list.push(...[...sub].filter((n) => !el.contains(n))); }
      const res = []; for (const n of list) for (const ps of ['', '::before', '::after']) res.push([n, ps]);
      return res;
    };
    const name = (el) => (el.getAttribute('aria-label') || (el.labels && el.labels[0] && el.labels[0].textContent) || el.textContent || el.getAttribute('title') || el.tagName.toLowerCase()).trim().replace(/\s+/g, ' ').slice(0, 30);
    const path = (n) => { const bits = []; for (let x = n; x && x !== document.body && bits.length < 3; x = x.parentElement) { let t = x.tagName.toLowerCase(); if (x.id) t += '#' + x.id; else if (typeof x.className === 'string' && x.className.trim()) t += '.' + x.className.trim().split(/\s+/).slice(0, 2).join('.'); bits.unshift(t); } return bits.join(' > '); };
    const hiddenAt = (el) => el.closest('[hidden], [inert], [data-s4-skip], dialog:not([open]), [popover]:not(:popover-open), details:not([open]) > :not(summary)');
    const kinds = new Set(), todo = [];
    for (const el of document.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex]')) {
      if (todo.length >= limit) break;
      if (el.disabled || el.getAttribute('aria-disabled') === 'true' || hiddenAt(el) || el.tabIndex < 0 && !el.matches('tr, [role="row"], [role="treeitem"], [role="option"], [role="menuitem"], [role="gridcell"]')) continue;
      const box = (el.matches('input') && el.parentElement) || el;
      if (!box.getClientRects().length || !box.checkVisibility({ visibilityProperty: true })) continue;
      const cls = (n) => (n && typeof n.className === 'string' ? n.className.split(/\s+/).filter((c) => c.startsWith('s4-')).sort().join('.') : '');
      const k = [el.tagName, el.type || '', el.getAttribute('role') || '', cls(el), cls(el.parentElement)].join('|');
      if (kinds.has(k)) continue;
      kinds.add(k); todo.push(el);
    }
    for (const el of todo) {
      if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();
      const list = parts(el), before = list.map(([n, ps]) => read(n, ps));
      try { el.focus({ preventScroll: true }); } catch (e) { continue; }
      if (document.activeElement !== el || !el.matches(':focus-visible')) continue;
      await null; await null;   /* the script marks the focus when the task is done, before anything is drawn (core.js, decision 0138) */
      void getComputedStyle(el).outlineColor;
      const fade = document.getAnimations().filter((a) => /^s4-focus-in/.test(a.animationName || ''));
      const beat = new Map(fade.map((a) => [a.effect.target, a.effect.getTiming().duration]));
      fade.forEach((a) => { try { a.pause(); a.currentTime = 0; } catch (e) { /* gone */ } });
      const start = list.map(([n, ps]) => read(n, ps));
      fade.forEach((a) => { try { a.finish(); } catch (e) { /* gone */ } });
      for (const a of document.getAnimations()) { const t = a.effect && a.effect.target; if (t && list.some(([n]) => n === t)) { try { a.finish(); } catch (e) { /* endless */ } } }
      const end = list.map(([n, ps]) => read(n, ps));
      const seen = new Set();
      list.forEach(([n, ps], i) => {
        for (const [prop, c1] of Object.entries(end[i])) {
          if (before[i][prop] === c1 || alpha(c1) <= 0) continue;   /* not drawn by this focus */
          if (!n.getClientRects().length) continue;
          const a0 = alpha(start[i][prop]), a1 = alpha(c1), where = path(n) + ps;
          if (seen.has(where)) continue; seen.add(where); rings++;
          const fx = ' a ring on a part takes animation: s4-focus-in var(--_fi) (decision 0110)';
          if (a0 > 0.05 * a1) out.push(`the focus ring of "${name(el)}" (${path(el)}) skips the fade in: drawn on ${where} (${prop}), it starts at ${Math.round((a0 / a1) * 100)}% of its color, where every ring fades in from transparent in the State beat;${fx}`);
          else if (beat.has(n) && Math.abs(beat.get(n) - state) > 1) out.push(`the focus ring of "${name(el)}" (${path(el)}) fades in over ${Math.round(beat.get(n))}ms, not the State beat (${state}ms): drawn on ${where};${fx}`);
          else if (a1 < 0.9) out.push(`the focus ring of "${name(el)}" (${path(el)}) never arrives: drawn on ${where} (${prop}), it ends at ${Math.round(a1 * 100)}% of its color (decision 0110)`);
        }
      });
    }
    if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();
    scrollTo(sx, sy);
    return { out, rings, controls: todo.length };
  }, { limit });
  if (process.env.S4_CHECK_DEBUG) console.log(`  (focus rings: ${r.skipped ? 'skipped, no keyboard motion here' : `${r.rings} rings on ${r.controls} controls`})`);
  return r.out;
}
