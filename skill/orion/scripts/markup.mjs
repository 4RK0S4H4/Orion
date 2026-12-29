/* The page checker's markup audit (round 138, GitHub #40): unknown s4- classes and unknown icon names read from a page's
   files, for a run with no browser (--static, or no Chromium here). The browser pass reads the same two things from the
   rendered page (silent.mjs knownClasses/silentAudit, and core.js's "S4: unknown icon" warning), which also sees what a
   script adds; this audit reads only the markup, so it finds a subset of what the browser pass finds, never more:
     unknown class   an s4- class in class="" that no stylesheet the page links or inlines, and no script it loads, names
                     (outside <template>, <pre>, <code>, <iframe> and anything under data-s4-skip, as in the browser)
     unknown icon    a data-icon="name" that the page's icon file does not hold, nor icons-solar.js beside it (the file a
                     lean or site page fetches for any other name); skipped when the page adds icons (S4.icon.add)
   Either is skipped when a stylesheet, script or icon file it would need cannot be read (another address, or a link a script
   writes), and the class audit runs only once Orion's own stylesheet (an @layer s4 block) has been read. */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const SKIP_TAGS = new Set(['template', 'pre', 'code', 'iframe']);

/* the selector text of a stylesheet (declarations dropped), so a custom property's name is not read as a class */
function selectors(css) {
  let t = css.replace(/\/\*[\s\S]*?\*\//g, ''), out = '', prev;
  do { prev = t; t = t.replace(/([^{}]*)\{[^{}]*\}/g, (m, sel) => { out += sel + '\n'; return ''; }); } while (t !== prev);
  return out + t;
}
const names = (text, set) => { for (const m of String(text).matchAll(/s4-[a-z0-9]+(?:-[a-z0-9]+)*/g)) set.add(m[0]); };

/* every element's class="" and data-icon="" in the markup, outside what the browser does not render or the page skips */
export function markupParts(html) {
  const body = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|textarea)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  const stack = [], parts = [];
  for (const m of body.matchAll(/<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g)) {
    const tag = m[2].toLowerCase(), attrs = m[3];
    if (m[1]) { const i = stack.map((x) => x.tag).lastIndexOf(tag); if (i >= 0) stack.splice(i); continue; }
    const skip = SKIP_TAGS.has(tag) || /\sdata-s4-skip\b/.test(attrs);
    const hidden = skip || stack.some((x) => x.skip);
    if (!hidden) {
      const cls = (/\sclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(attrs) || []).slice(1).find((x) => x != null);
      const icon = (/\sdata-icon\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(attrs) || []).slice(1).find((x) => x != null);
      parts.push({ tag, classes: cls ? cls.split(/\s+/).filter(Boolean) : [], icon: icon || null });
    }
    if (!VOID.has(tag) && !/\/\s*$/.test(attrs)) stack.push({ tag, skip });
  }
  return parts;
}

/* A password in the address (decision 0148): a form without method="post" puts every named field in the page's address when the
   browser sends it, where it stays in the history, in logs and in what the next page is told. A script that stops the send is no
   excuse: it may not have loaded. Read from the markup in every run; a field with no name is never sent. */
export function passwordAudit(html) {
  const out = [], body = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|textarea|template|pre|code)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  const attr = (tag, n) => { const m = new RegExp(`\\s${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i').exec(tag); return m ? (m[1] ?? m[2] ?? m[3]).trim() : null; };
  const tags = [...body.matchAll(/<(\/?)(form|input|button)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi)], forms = [], secrets = []; let open = null;
  for (const m of tags) {
    const tag = m[2].toLowerCase(), a = ' ' + m[3];
    if (tag === 'form') { open = m[1] ? null : { id: attr(a, 'id'), post: /^(post|dialog)$/i.test(attr(a, 'method') || '') }; if (open) forms.push(open); continue; }
    if (m[1]) continue;
    const at = attr(a, 'form') || open;
    if (tag === 'input' && /^password$/i.test(attr(a, 'type') || '') && attr(a, 'name')) secrets.push({ at, name: attr(a, 'aria-label') || (attr(a, 'id') && (new RegExp(`<label[^>]*\\sfor=["']?${attr(a, 'id').replace(/[^\w-]/g, '.')}["'\\s>][^<]*`, 'i').exec(body) || [''])[0].replace(/^.*>/s, '').trim()) || attr(a, 'name') });
    else if (/^get$/i.test(attr(a, 'formmethod') || '') && at) secrets.push({ at, send: true });
  }
  const own = (x) => (typeof x.at === 'string' ? forms.find((f) => f.id === x.at) : x.at);
  for (const s of secrets.filter((x) => !x.send)) {
    const f = own(s); if (!f) continue;
    if (!f.post || secrets.some((x) => x.send && own(x) === f)) out.push(`the password field "${s.name}" is in a form that is not method="post", so the browser would send the password in the page's address (history, logs, the next site): write <form method="post"> even when a script takes the send over (decision 0148)`);
  }
  return out;
}

export function markupAudit(file, html) {
  const out = [], dir = dirname(file);
  const local = (href) => { if (/^([a-z]+:)?\/\//i.test(href) || /^data:/i.test(href)) return null; const f = resolve(dir, href.split(/[?#]/)[0]); return existsSync(f) ? f : null; };
  const remote = (href) => /^([a-z]+:)?\/\//i.test(href);
  const parts = markupParts(html);
  const where = (p) => `<${p.tag}${p.classes.length ? ' class="' + p.classes.slice(0, 3).join(' ') + '"' : ''}>`;

  /* classes: what the page's stylesheets and scripts name (knownClasses in the browser reads selectors and script text) */
  const known = new Set(), readCss = new Set();
  let unreadable = false, orion = false;
  /* a stylesheet and every sheet it @imports (knownClasses walks @import rules too) */
  const sheet = (css, base) => {
    if (/@layer\s+s4\b/.test(css)) orion = true;
    names(selectors(css), known);
    for (const m of css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/@import\s+(?:url\(\s*)?["']?([^"')\s;]+)/g)) {
      if (remote(m[1])) { unreadable = true; continue; }
      const f = resolve(base, m[1].split(/[?#]/)[0]);
      if (existsSync(f) && !readCss.has(f)) { readCss.add(f); sheet(readFileSync(f, 'utf8'), dirname(f)); }
    }
  };
  for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) sheet(m[1], dir);
  for (const m of html.matchAll(/<link[^>]+rel=["']?stylesheet[^>]*>/gi)) {
    const href = (/href=["']?([^"'\s>]+)/.exec(m[0]) || [])[1]; if (!href) continue;
    const f = local(href);
    if (f) { if (!readCss.has(f)) { readCss.add(f); sheet(readFileSync(f, 'utf8'), dirname(f)); } } else unreadable = true;   /* remote, or a link a script writes: it cannot be read */
  }
  const scripts = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const src = (/\ssrc=["']?([^"'\s>]+)/.exec(m[1]) || [])[1];
    if (!src) { scripts.push(m[2]); continue; }
    const f = local(src); if (f) scripts.push(readFileSync(f, 'utf8')); else if (remote(src)) unreadable = true;
  }
  for (const t of scripts) names(t, known);
  if (!unreadable && orion) {   /* only when Orion's own stylesheet was read (a page that links it from a script, or from another address, is not judged) */
    const seen = new Set();
    for (const p of parts) for (const c of p.classes) {
      if (!c.startsWith('s4-') || known.has(c) || seen.has(c)) continue;
      seen.add(c);
      out.push({ text: `unknown class .${c} on ${where(p)}: nothing in Orion or the page defines it (check the name in the component's README; read from the markup)` });
    }
  }

  /* icons: the page's icon file and icons-solar.js beside it (what a lean or site page fetches for a name it lacks) */
  const iconSrc = [...html.matchAll(/<script[^>]*\ssrc=["']?([^"'\s>]*icons(?:-[a-z-]+)?\.js)[^"'\s>]*/gi)].map((m) => m[1]);
  if (iconSrc.length === 1 && !scripts.some((t) => /\bS4\.icon\.add\s*\(/.test(t))) {
    const f = local(iconSrc[0]);
    if (f) {
      const set = new Set();
      const read = (file) => { for (const m of readFileSync(file, 'utf8').matchAll(/"([a-z0-9][a-z0-9-]*)":"</g)) set.add(m[1]); };
      read(f);
      const solar = resolve(dirname(f), 'icons-solar.js'); if (existsSync(solar)) read(solar);
      const seen = new Set();
      if (set.size) for (const p of parts) {
        if (!p.icon || set.has(p.icon) || seen.has(p.icon) || /[${}]/.test(p.icon)) continue;
        seen.add(p.icon);
        out.push({ text: `unknown icon "${p.icon}" on ${where(p)}: ${iconSrc[0].split('/').pop()}${existsSync(solar) ? ' and icons-solar.js beside it have' : ' has'} no icon of that name (the names are in references/icons.md; read from the markup)` });
      }
    }
  }
  return out;
}
