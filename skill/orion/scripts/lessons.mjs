/* What the first real app taught (decision 0104). Shared by the page checker (check.mjs) and the checker proofs (tests/checker.mjs).

   Static, from the page's own CSS (its <style> blocks, same-origin stylesheets it links and style="" attributes; never Orion's
   bundle, a brand file's or a single-file build's @layer s4.* blocks):
     tokenProblems(sheets, orion)  a var(--s4-*), var(--md-sys-*) or var(--md-ref-*) Orion does not define (with or without a
                                   fallback: a fallback only hides it), and a declaration of such a name that Orion does not define
                                   (an invented token: the app's own take the app's prefix, --mp-gap)
     privateProblems(sheets, scripts, internal)  an app rule on one of Orion's internal --_ names, short in the .min.css files
     fontProblems(sheets, html)    a font loaded from another origin (a fonts link, an @import, an @font-face url): the app self-hosts it
   In the page, with a Playwright page:
     handAudit(page)               a button the page draws itself (no s4- class) whose own CSS sets its hover, focus or pressed look
     faceAudit(page)               data-type-display or data-type-text set to "custom" with no face of its own behind it */

/* Orion's own rules and the app's: one pass over a stylesheet, keeping both halves (check.mjs's appCss is the own half) */
export function splitCss(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let own = '', orion = '', i = 0;
  const open = /@layer\s+s4(?:\.[\w-]+)*\s*\{/y, list = /@layer\s+s4(?:\.[\w-]+)*(?:\s*,\s*s4(?:\.[\w-]+)*)*\s*;/y;
  while (i < css.length) {
    if (css[i] === '@') {
      open.lastIndex = i;
      if (open.exec(css)) { let depth = 1, j = open.lastIndex, q = ''; for (; j < css.length && depth; j++) { const c = css[j]; if (q) { if (c === q && css[j - 1] !== '\\') q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '{') depth++; else if (c === '}') depth--; } orion += css.slice(i, j); i = j; continue; }
      list.lastIndex = i;
      if (list.exec(css)) { i = list.lastIndex; continue; }
    }
    own += css[i++];
  }
  return { own, orion };
}

const NAMESPACE = /^--(?:s4|md-sys|md-ref)-/;
/* every custom property a stylesheet declares (and @property registers) */
export function declared(css) {
  const out = new Set();
  for (const m of css.matchAll(/(?:^|[;{\s])(--[A-Za-z0-9_-]+)\s*:/g)) out.add(m[1]);
  for (const m of css.matchAll(/@property\s+(--[A-Za-z0-9_-]+)/g)) out.add(m[1]);
  return out;
}

function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { let prev = row[0]; row[0] = i; for (let j = 1; j <= b.length; j++) { const t = row[j]; row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; } }
  return row[b.length];
}
function nearest(name, names) {
  const stem = name.split('-').slice(0, 4).join('-');
  let best = null, bestD = 99;
  for (const n of names) { if (!n.startsWith(stem.slice(0, Math.max(6, stem.length - 6)))) continue; const d = distance(name, n); if (d < bestD) { best = n; bestD = d; } }
  return best && bestD <= Math.max(10, name.length / 3) ? best : null;
}

/* sheets: [[where, css]] the page's own CSS as written; known: every custom property Orion's CSS and runtime define, or null
   when Orion's tokens could not be read */
export function tokenProblems(sheets, known) {
  if (!known || !known.has('--md-sys-color-primary')) return [];   /* Orion's tokens were not found (a CDN link, a build that hides them): say nothing rather than guess */
  const out = [], seen = new Set(), mine = new Set();
  for (const [, css] of sheets) declared(splitCss(css).own).forEach((x) => mine.add(x));
  for (const [where, css] of sheets) {
    const { own } = splitCss(css);
    for (const m of own.matchAll(/var\(\s*(--[A-Za-z0-9_-]+)\s*(,)?/g)) {
      const name = m[1]; if (!NAMESPACE.test(name) || /-$/.test(name) || known.has(name) || mine.has(name) || seen.has(where + name)) continue;
      seen.add(where + name);
      const near = nearest(name, known);
      out.push(`${where}: var(${name}${m[2] ? ', …' : ''}) is a token Orion does not define${m[2] ? '; the fallback hides it, so the page quietly uses the fallback and nothing says so' : '; it resolves to nothing'}${near ? ` (did you mean ${near}?)` : ''}. The tokens are listed in references/tokens.md (tokens/tokens.css in the Orion repo); an app's own take its own prefix (--mp-…) and are declared in its own CSS (decision 0104)`);
    }
    for (const name of declared(own)) {
      if (!NAMESPACE.test(name) || /-$/.test(name) || known.has(name) || seen.has(where + 'decl' + name)) continue;
      seen.add(where + 'decl' + name);
      out.push(`${where}: declares ${name}, a name in Orion's namespace that Orion does not define: an app's own tokens take the app's prefix (--mp-…), so Orion can add its own later without meeting yours (decision 0104)`);
    }
  }
  return out;
}

/* Orion's own names, not the app's (decision 0144): a property that starts with --_ was never public, and the .min.css files write most of
   them short, so an app rule on one works beside orion.css and silently does nothing beside orion.min.css or a pack. internal: the names that are
   short there. A name the app both sets and reads is its own, whatever it is called. sheets: [[where, css]]; scripts: [[where, code]] */
export function privateProblems(sheets, scripts, internal) {
  const sets = new Map(), reads = new Map(), add = (m, n, w) => { if (!m.has(n)) m.set(n, w); };
  for (const [where, css] of sheets) {
    const { own } = splitCss(css);
    for (const m of own.matchAll(/(?:^|[;{\s])(--_[A-Za-z0-9_-]+)\s*:/g)) add(sets, m[1], where);
    for (const m of own.matchAll(/var\(\s*(--_[A-Za-z0-9_-]+)/g)) add(reads, m[1], where);
  }
  for (const [where, code] of scripts) {
    for (const m of code.matchAll(/setProperty\(\s*['"`](--_[A-Za-z0-9_-]+)/g)) add(sets, m[1], where);
    for (const m of code.matchAll(/getPropertyValue\(\s*['"`](--_[A-Za-z0-9_-]+)/g)) add(reads, m[1], where);
  }
  const out = [], say = (names, does) => { for (const [n, where] of names) if (internal.has(n)) out.push(`${where}: ${does} ${n}, one of Orion's internal names: it was never public, and the .min.css files call it something else, so the rule does nothing there and nothing says so. Use a token, a dial or the component's own attribute (its README), or set the property itself; if nothing fits, log it as an issue (decision 0144) (private name)`); };
  say([...sets].filter(([n]) => !reads.has(n)), 'sets'); say([...reads].filter(([n]) => !sets.has(n)), 'reads');
  return out;
}

export function fontProblems(sheets, html) {
  const out = [], remote = /^(?:https?:)?\/\//;
  for (const m of html.matchAll(/<link\b[^>]*>/gi)) { const h = (/href=["']?([^"'\s>]+)/i.exec(m[0]) || [])[1]; if (h && remote.test(h) && /font/i.test(h)) out.push(`<link href="${h}"> loads a font from another origin`); }
  for (const [where, css] of sheets) {
    const { own } = splitCss(css);
    for (const m of own.matchAll(/@import\s+(?:url\()?["']?([^"')\s;]+)/gi)) if (remote.test(m[1]) && /font/i.test(m[1])) out.push(`${where}: @import ${m[1]} loads a font from another origin`);
    for (const f of own.matchAll(/@font-face\s*\{[^}]*\}/gi)) for (const u of f[0].matchAll(/url\(\s*["']?([^"')\s]+)/gi)) if (remote.test(u[1])) out.push(`${where}: an @font-face loads ${u[1]} from another origin`);
  }
  return out.map((x) => `${x}: self-host the face, one woff2 beside the page named by an @font-face of the app's own, then name it in the display dial (an app's own face, decision 0104); Orion never loads a font from elsewhere, so the page works offline and no font service sees a visit`);
}

/* a button the page draws itself, with its own hover, focus or pressed look: Orion has a component for it */
export async function handAudit(page) {
  return page.evaluate(() => {
    const STATE = /:(?:hover|focus-visible|focus-within|focus|active)\b/;
    const out = [], rules = [];
    const name = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].slice(0, 2).map((c) => '.' + c).join('');
    const walk = (list) => {
      for (const r of list) {
        if (r.constructor && r.constructor.name === 'CSSLayerBlockRule') { if (/^s4(\.|$)/.test(r.name)) continue; walk(r.cssRules); }
        else if (r.selectorText) { if (STATE.test(r.selectorText)) rules.push(r.selectorText); }
        else if (r.cssRules) walk(r.cssRules);
      }
    };
    for (const sh of document.styleSheets) {
      if (sh.href && /(^|\/)orion(\.[a-z]+)?(\.min)?\.css(\?|$)/.test(sh.href)) continue;
      let list; try { list = sh.cssRules; } catch { continue; }
      walk(list);
    }
    if (!rules.length) return out;
    const subjects = rules.flatMap((t) => t.split(/,(?![^(]*\))/)).filter((s) => STATE.test(s)).map((s) => s.replace(new RegExp(STATE.source, 'g'), '').trim()).filter((s) => s && s !== '*');
    const matches = (el) => subjects.some((s) => { try { return el.matches(s); } catch { return false; } });
    const seen = new Set();
    for (const el of document.querySelectorAll('button, [role="button"]')) {
      if ([...el.classList].some((c) => /^s4-/.test(c)) || el.closest('.s4-menu, .s4-month, .s4-date-picker')) continue;
      if (!matches(el)) continue;
      const key = name(el) + '|' + (el.parentElement ? name(el.parentElement) : ''); if (seen.has(key)) continue; seen.add(key);
      out.push(`a hand-rolled control: ${name(el)} has no Orion class but the page's own CSS gives it a hover, focus or pressed look. Orion has the component (a choice or a filter is .s4-chip, an action .s4-button, an icon alone .s4-icon-button, a place .s4-tab or .s4-nav-item, a row .s4-list-item) and it brings the states, the focus ring, the touch target and both color modes; if the page needs a piece Orion lacks, make it from Orion's rules with an app prefix and log what is missing (decision 0104)`);
    }
    return out;
  });
}

/* the display or text dial says "custom" but nothing sets the face: the page quietly stays on Inter */
export async function faceAudit(page) {
  return page.evaluate(() => {
    const out = [], root = document.documentElement, cs = getComputedStyle(root);
    for (const [attr, prop, key] of [['data-type-display', '--md-ref-typeface-brand', 'display'], ['data-type-text', '--md-ref-typeface-plain', 'text']]) {
      if (root.getAttribute(attr) !== 'custom') continue;
      const first = (cs.getPropertyValue(prop).split(',')[0] || '').trim().replace(/^["']|["']$/g, '');
      if (!first || first === 'Inter') { out.push(`${attr}="custom" but ${prop} still names Inter: set it to your face after its @font-face (:root { ${prop}: "Brand Display", Inter, system-ui, sans-serif }), or call S4.theme({ ${key}: '"Brand Display", Inter, system-ui, sans-serif' }); Orion bundles only Inter, so the app self-hosts its face (decision 0104)`); continue; }
    }
    return out;
  });
}
