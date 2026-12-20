/* Which two-tone icons split one shape (decision 0128, GitHub #38). A two-tone icon draws some parts at full strength and
   some at the half tone (an `opacity` attribute). Two kinds:
     backdrop  the half tone is a shape behind a full symbol (a check in a circle, an envelope's flap on its body): the
               full parts lie on the half tone, so drawn in one tone the symbol would vanish into its backdrop;
     split     the half tone is a piece of the one shape (half a heart, half a play triangle, a bell's body under its
               clapper, a magnifier's lens): the parts lie side by side, so drawn in one tone the shape is whole.
   At 24px and under a split icon is drawn whole (base.css; the large places keep both tones), because a half shape at that size reads as another shape (a heart
   half filled, a play triangle as a flag). This module rasterizes an icon body (path, circle, ellipse, rect, g, the way
   the vendored sets write them) and measures how much of its full-strength area lies on its half tone.
   Used by scripts/build-icons.mjs, which marks the half-tone parts of split icons with data-w. */

const TAG = /<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>/g;
const attrs = (s) => { const o = {}; for (const m of s.matchAll(/([\w:-]+)="([^"]*)"/g)) o[m[1]] = m[2]; return o; };

/* path data -> subpaths of points (curves and arcs flattened) */
function flatten(d) {
  const toks = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) || [];
  let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, prev = '';
  const subs = []; let cur = null;
  const num = () => +toks[i++];
  const flag = () => { const t = toks[i]; if (t.length > 1 && /^[01]/.test(t)) { toks[i] = t.slice(1); return +t[0]; } i++; return +t; };
  const line = (nx, ny) => { cur.push([nx, ny]); x = nx; y = ny; };
  const cubic = (x1, y1, x2, y2, x3, y3) => { for (let k = 1; k <= 16; k++) { const t = k / 16, u = 1 - t; cur.push([u * u * u * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3]); } x = x3; y = y3; };
  const arc = (rx, ry, rot, large, sweep, x2, y2) => {
    if (!rx || !ry) return line(x2, y2);
    const ph = rot * Math.PI / 180, c = Math.cos(ph), s = Math.sin(ph), dx = (x - x2) / 2, dy = (y - y2) / 2;
    const x1p = c * dx + s * dy, y1p = -s * dx + c * dy;
    rx = Math.abs(rx); ry = Math.abs(ry);
    const lam = x1p * x1p / (rx * rx) + y1p * y1p / (ry * ry); if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
    const num2 = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p, den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
    let co = Math.sqrt(Math.max(0, num2 / den)); if (large === sweep) co = -co;
    const cxp = co * rx * y1p / ry, cyp = -co * ry * x1p / rx, cx = c * cxp - s * cyp + (x + x2) / 2, cy = s * cxp + c * cyp + (y + y2) / 2;
    const ang = (ux, uy, vx, vy) => { const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy); return a; };
    const t1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
    let dt = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
    if (!sweep && dt > 0) dt -= 2 * Math.PI; else if (sweep && dt < 0) dt += 2 * Math.PI;
    for (let k = 1; k <= 24; k++) { const t = t1 + dt * k / 24; cur.push([cx + rx * Math.cos(t) * c - ry * Math.sin(t) * s, cy + rx * Math.cos(t) * s + ry * Math.sin(t) * c]); }
    x = x2; y = y2;
  };
  while (i < toks.length) {
    if (/[a-zA-Z]/.test(toks[i])) cmd = toks[i++];
    const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase(), ox = rel ? x : 0, oy = rel ? y : 0;
    if (C === 'Z') { if (cur) { cur.push([sx, sy]); } x = sx; y = sy; prev = 'Z'; cur = null; continue; }
    if (!cur && C !== 'M') { cur = [[x, y]]; subs.push(cur); }
    if (C === 'M') { x = num() + ox; y = num() + oy; sx = x; sy = y; cur = [[x, y]]; subs.push(cur); cmd = rel ? 'l' : 'L'; }
    else if (C === 'L') line(num() + ox, num() + oy);
    else if (C === 'H') line(num() + ox, y);
    else if (C === 'V') line(x, num() + oy);
    else if (C === 'C') { const a = [num() + ox, num() + oy, num() + ox, num() + oy, num() + ox, num() + oy]; px = a[2]; py = a[3]; cubic(...a); }
    else if (C === 'S') { const r1x = /[CS]/i.test(prev) ? 2 * x - px : x, r1y = /[CS]/i.test(prev) ? 2 * y - py : y, a = [num() + ox, num() + oy, num() + ox, num() + oy]; px = a[0]; py = a[1]; cubic(r1x, r1y, ...a); }
    else if (C === 'Q') { const qx = num() + ox, qy = num() + oy, ex = num() + ox, ey = num() + oy; px = qx; py = qy; cubic(x + 2 / 3 * (qx - x), y + 2 / 3 * (qy - y), ex + 2 / 3 * (qx - ex), ey + 2 / 3 * (qy - ey), ex, ey); }
    else if (C === 'T') { const qx = /[QT]/i.test(prev) ? 2 * x - px : x, qy = /[QT]/i.test(prev) ? 2 * y - py : y, ex = num() + ox, ey = num() + oy; px = qx; py = qy; cubic(x + 2 / 3 * (qx - x), y + 2 / 3 * (qy - y), ex + 2 / 3 * (qx - ex), ey + 2 / 3 * (qy - ey), ex, ey); }
    else if (C === 'A') { const rx = num(), ry = num(), rot = num(), lg = flag(), sw = flag(); arc(rx, ry, rot, lg, sw, num() + ox, num() + oy); }
    else throw new Error('path command ' + cmd);
    prev = C;
  }
  return subs;
}
const ellipse = (cx, cy, rx, ry) => [Array.from({ length: 49 }, (_, k) => [cx + rx * Math.cos(k / 48 * 2 * Math.PI), cy + ry * Math.sin(k / 48 * 2 * Math.PI)])];

/* every drawn leaf of a body: its subpaths, how it paints (fill rule, stroke width) and its opacity */
function leaves(body) {
  const out = [], stack = [{ op: 1, fill: 'currentColor', stroke: 'none', sw: 1, rule: 'nonzero', hidden: false }];
  for (const m of body.matchAll(TAG)) {
    const [, close, tag, rest, self] = m;
    if (close) { stack.pop(); continue; }
    const a = attrs(rest), top = stack[stack.length - 1];
    const st = { op: top.op * (a.opacity != null ? +a.opacity : 1), fill: a.fill || top.fill, stroke: a.stroke || top.stroke, sw: a['stroke-width'] != null ? +a['stroke-width'] : top.sw, rule: a['fill-rule'] || top.rule, hidden: top.hidden || /^(defs|clipPath|mask)$/.test(tag) };
    let subs = null;
    if (tag === 'path') subs = flatten(a.d || '');
    else if (tag === 'circle') subs = ellipse(+a.cx || 0, +a.cy || 0, +a.r, +a.r);
    else if (tag === 'ellipse') subs = ellipse(+a.cx || 0, +a.cy || 0, +a.rx, +a.ry);
    else if (tag === 'rect') { const x = +a.x || 0, y = +a.y || 0, w = +a.width, h = +a.height; subs = [[[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]]; }
    if (subs && !st.hidden) out.push({ subs, ...st });
    if (!self) stack.push(st);
  }
  return out;
}
function inside(leaf, px, py) {
  if (leaf.fill !== 'none') {
    let wind = 0, cross = 0;
    for (const s of leaf.subs) for (let k = 0; k < s.length - 1; k++) {
      const [x1, y1] = s[k], [x2, y2] = s[k + 1];
      if ((y1 <= py) !== (y2 <= py)) { const xi = x1 + (py - y1) / (y2 - y1) * (x2 - x1); if (xi > px) { cross++; wind += y2 > y1 ? 1 : -1; } }
    }
    if (leaf.rule === 'evenodd' ? cross % 2 : wind !== 0) return true;
  }
  if (leaf.stroke !== 'none') {
    const r = leaf.sw / 2;
    for (const s of leaf.subs) for (let k = 0; k < s.length - 1; k++) {
      const [x1, y1] = s[k], [x2, y2] = s[k + 1], dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy;
      const t = l ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l)) : 0, qx = x1 + t * dx - px, qy = y1 + t * dy - py;
      if (qx * qx + qy * qy <= r * r) return true;
    }
  }
  return false;
}

/* { overlap, split }: overlap is the largest share of any one full-strength part that lies on the half tone; split is true
   when every full part lies beside the half tone, not on it */
export function tones(body, box = 24, n = 64) {
  const ls = leaves(body), full = ls.filter((l) => l.op >= 0.999), half = ls.filter((l) => l.op < 0.999);
  /* a line icon's second tone is a line, which reads as a line at any size (the window controls, the writing tools): only
     filled half tones split a shape */
  if (!full.length || !half.length || half.some((l) => l.fill === 'none')) return { overlap: 0, split: false };
  const at = (i, j) => [(i + 0.5) * box / n, (j + 0.5) * box / n];
  /* the half tone, and what it encloses (a full symbol cut out of its backdrop sits in a hole of the half tone) */
  const H = new Uint8Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (half.some((l) => inside(l, ...at(i, j)))) H[j * n + i] = 1;
  const out = new Uint8Array(n * n), todo = [];
  for (let k = 0; k < n; k++) for (const [i, j] of [[k, 0], [k, n - 1], [0, k], [n - 1, k]]) if (!H[j * n + i] && !out[j * n + i]) { out[j * n + i] = 1; todo.push([i, j]); }
  while (todo.length) { const [i, j] = todo.pop(); for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) if (a >= 0 && b >= 0 && a < n && b < n && !H[b * n + a] && !out[b * n + a]) { out[b * n + a] = 1; todo.push([a, b]); } }
  const area = full.map(() => 0), on = full.map(() => 0);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const behind = !out[j * n + i];   /* on the half tone or in a hole it encloses */
    full.forEach((l, k) => { if (inside(l, ...at(i, j))) { area[k]++; if (behind) on[k]++; } });
  }
  const overlap = Math.max(...area.map((a, k) => (a ? on[k] / a : 0)));
  return { overlap, split: overlap < SPLIT };
}
/* the share of any full-strength part that may lie on the half tone (or in a hole of it) for the icon still to count as
   split: a check's two arms meet at its corner (0.18), a plus's two strokes cross; an arrow that starts inside its tray or
   a person in front of another counts as on it (0.23 and up), and a symbol on a backdrop lies wholly on it (1) */
export const SPLIT = 0.2;
