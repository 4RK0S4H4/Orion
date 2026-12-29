/* The direction a language is written in, and the page checker's two readings of it (decision 0150): a part of a page that says it is in
   Arabic, Hebrew, Persian or Urdu and stands left to right is drawn the wrong way round, and so is one in a left-to-right language that
   stands right to left. lang alone turns nothing: dir does.
     RTL                     matches the lang of a language written right to left, by its name or by its script (az-Arab)
     directionAudit(RTL src) in the browser: every element with a lang, by the direction it is drawn in (dir on it or around it, dir="auto"
                             too). A few words inside a line (<span lang="ar">) are left alone: the browser orders those by itself. One word alone, as the name of a
                             language on a button is, reads the same either way: the last of its four says so, and it is a warning
     directionMarkup(html)   with no browser: the <html> tag alone, as { warn, text }. Nothing where a script on the page has to do with dir, and only a
                             warning where the page has a script file of its own, which may set it */
export const RTL = /^(?!.*-(?:latn|cyrl)\b)(?:(?:ar|arc|ckb|dv|fa|he|iw|ks|nqo|pnb|ps|sd|syr|ug|ur|yi)(?:-|$)|.*-(?:arab|hebr|thaa|syrc|nkoo)\b)/i;
const say = (what, lang, rtl) => `${what} is lang="${lang}" but ${rtl ? 'stands left to right: write dir="rtl" beside the lang' : 'stands right to left: write dir="ltr" beside the lang'} (decision 0150)`;

export function directionAudit(source) {
  const RTL = new RegExp(source, 'i'), out = [];
  for (const e of document.querySelectorAll('[lang]')) {
    const lang = e.getAttribute('lang').trim(), cs = getComputedStyle(e), rtl = RTL.test(lang);
    if (!lang || e.closest('[data-s4-skip]') || (e !== document.documentElement && (/^(inline|none|contents)$/.test(cs.display) || !e.textContent.trim()))) continue;
    if ((cs.direction === 'rtl') !== rtl) out.push([e === document.documentElement ? 'the page' : e.tagName.toLowerCase() + (e.id ? '#' + e.id : e.classList.length ? '.' + e.classList[0] : ''), lang, rtl, e !== document.documentElement && !/\s/.test(e.textContent.trim())]);
  }
  return out;
}
export const directionText = (x) => say(...x);
export function directionMarkup(html) {
  const tag = (/<html\b[^>]*>/i.exec(html.replace(/<!--[\s\S]*?-->/g, '')) || [''])[0], get = (n) => (new RegExp(`\\s${n}\\s*=\\s*["']?([\\w-]+)`, 'i').exec(tag) || [])[1];
  const lang = get('lang'), dir = get('dir');
  const scripts = [...html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  if (!lang || scripts.some((m) => /\bdir\b/.test(m[2])) || /^auto$/i.test(dir || '')) return [];
  const rtl = RTL.test(lang), own = scripts.some((m) => { const src = (/\ssrc\s*=\s*["']?([^"'\s>]+)/i.exec(m[1]) || [])[1]; return src && !/(^|\/)(orion(\.[\w-]+)*|icons[\w-]*|m3color)\.m?js(\?|$)/.test(src); });
  return /^rtl$/i.test(dir || '') === rtl ? [] : [{ warn: own, text: say('the page', lang, rtl) + (own ? ', unless one of its own script files does' : '') }];
}
