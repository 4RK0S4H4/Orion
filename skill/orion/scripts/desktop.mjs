/* check.mjs --desktop (round 162, GitHub #60): a tool that is used on a desk all day, at the sizes its window has there. The two close looks are a phone and
   1280 by 800; a laptop's window is lower than that once the system and the browser have taken their bars, and a large screen is twice as wide.
   At each size, in light and with scrollbars, every view of the app: sideways scroll, words that do not fit, and
     cut off   (error)    a control that no scrolling brings on screen, because what it stands in is as high as the window and clips
     below     (warning)  the screen's filled main action in an app only comes after scrolling (one that ends a form may, and a site's page is read downward)
   and a picture of each size, to look at: what stretches over nothing on a large screen is for a person to see. */
import { widthsAudit } from './sight.mjs';
import { arm, quiet } from './quiet.mjs';

/* common screens, less the system's bar and the window's own: a 13 or 14 inch laptop, a larger one, a full HD monitor, a 1440p one */
export const SIZES = [[1280, 660], [1536, 760], [1920, 960], [2560, 1320]];

/* in the page */
export function cutAudit() {
  const out = { cut: [], below: [] }, name = (e) => `${e.tagName.toLowerCase()} "${(e.getAttribute('aria-label') || e.textContent || e.placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 30)}"`;
  const on = (e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !e.closest('[inert], [aria-hidden="true"], .s4-skip-link, .s4-visually-hidden');
  const rootClips = [document.documentElement, document.body].some((e) => /hidden|clip/.test(getComputedStyle(e).overflowY));
  for (const e of document.querySelectorAll('button, a[href], input, select, textarea')) {
    const r = e.getBoundingClientRect(); if (r.width < 8 || r.height < 8 || !on(e)) continue;
    const mid = (r.top + r.bottom) / 2; let scrolls = false, fixed = false;
    for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p), b = p.getBoundingClientRect();
      if (/auto|scroll/.test(s.overflowY) && p.scrollHeight > p.clientHeight) { scrolls = true; break; }
      if (/hidden|clip/.test(s.overflowY) && b.height > 120 && b.top < innerHeight && (mid > b.bottom + 1 || mid < b.top - 1)) { out.cut.push(`${name(e)} is ${Math.round(Math.max(r.bottom - b.bottom, b.top - r.top))}px outside .${[...p.classList].join('.') || p.localName}, which clips`); scrolls = true; break; }
      if (s.position === 'fixed') { fixed = true; break; }
    }
    if (!scrolls && (fixed || rootClips) && mid > innerHeight + 1) out.cut.push(`${name(e)} is ${Math.round(r.bottom - innerHeight)}px below the window, which does not scroll there`);
  }
  const main = document.querySelector('.s4-app') && [...document.querySelectorAll('main .s4-button:not([data-variant]):not([data-color]), main .s4-button[data-variant="filled"]:not([data-color])')].find((e) => on(e) && !e.closest('form, dialog, [popover], .s4-list-item, tbody'));
  if (main && !out.cut.some((x) => x.startsWith(name(main))) && main.getBoundingClientRect().top > innerHeight - 8) out.below.push(name(main));
  return out;
}

/* look(page) gives what does not fit, as at every other width; picture(page, size) saves it */
export async function desktopAudit(browser, url, look, picture) {
  const errors = new Set(), warnings = new Set(), found = new Map(), ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light', reducedMotion: 'reduce' }), p = await ctx.newPage();
  await arm(p); await p.goto(url, { waitUntil: 'load' }); await quiet(p);
  const views = await p.evaluate(() => window.S4 && S4.app && document.querySelector('.s4-app') ? [...document.querySelectorAll('.s4-app .s4-view[data-view][hidden]')].map((x) => x.dataset.view) : []), drawn = new Set();
  const all = async (q) => {
    const at = await q.evaluate(() => innerWidth); if (!drawn.has(at)) { drawn.add(at); await picture(q, at); }
    const c = await q.evaluate(cutAudit);
    return [...(await look(q)).map((x) => 'e' + x), ...c.cut.map((x) => `ecut off: ${x}: let the part scroll (overflow-y: auto), or keep what it needs in view`), ...c.below.map((x) => `wthe main action comes only after scrolling: ${x}; put it in the bar, or above what is long`)];
  };
  for (const [w, view, x] of await widthsAudit(p, all, views, SIZES)) {
    const key = (view || '') + '|' + x.replace(/\d+(\.\d+)?px/g, ''), size = `${w} by ${SIZES.find((s) => s[0] === w)[1]}`;
    if (found.has(key)) { if (!found.get(key).at.includes(size)) found.get(key).at.push(size); } else found.set(key, { at: [size], view, x });
  }
  await ctx.close();
  for (const f of found.values()) (f.x[0] === 'e' ? errors : warnings).add(`[${f.at.join(', ')}${f.view ? `, view "${f.view}"` : ''}] ${f.x.slice(1)}`);
  return { errors, warnings, notes: [`desktop sizes looked at: ${SIZES.map((s) => s.join(' by ')).join(', ')}`] };
}
