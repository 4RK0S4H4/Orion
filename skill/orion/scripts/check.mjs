#!/usr/bin/env node
/* Check a page built with Orion before handing it over.
   Usage: node check.mjs page.html [more.html | http://…] [--out dir] [--static] [--desktop] [--chromium=<path>]
   --desktop adds the sizes a window has on a desk (desktop.mjs): for a tool people use there.
   First, for every page, the checks that read its files and need no browser (the app CSS lint, invented tokens, fonts, the
   lean packs and icon file, direct clipboard calls; round 138, decision 0131). --static stops there, adding unknown s4-
   classes and icon names read from the markup (markup.mjs) and from what the page's scripts write (written.mjs); so does a run with no Playwright or no Chromium, which then
   prints one line naming the browser checks it skipped and what they need (nothing is downloaded: browser.mjs).
   Exit codes: 0 no errors; 1 errors; 2 usage; 3 no errors in the static half, but the browser checks did not run.
   Then it loads each page as a 390px dark phone and a 1280px light desktop with the scrollbars a Windows or Linux desktop draws
   (Playwright + Chromium) and reports:
     errors   – console errors, failed requests, unknown icons, sideways scroll, text below WCAG AA as rendered
                (on glass: against the worst backdrop after the glass's own filter and tint), icon-only controls with
                no name, a button group that swaps panels or tabs without panels (decision 0059), a dialog that does not ask (one
                answer, or a form: decision 0064), a question that asks "Are you sure?" or answers OK, Yes or No (decision 0120), and app CSS that breaks the house rules (hex/rgb colors, !important, hand-written durations or
                easings, glass on content, bare element selectors), and silent failures (decision 0065): an s4- class nothing
                defines, a word split across lines or a box one glyph wide, a part outside its component, a status drawn as a fill,
                a dial attribute (data-scale, data-corners, data-energy …) with a value that is not on its list (decision 0067),
                window controls that are not full cells to the window's top and end edges (decision 0072), and a
                word split or a page scrolling sideways in the middle of a motion (issue 70, midmotion.mjs), glass that
                appears without Emerge, grows from the wrong side, scales its words or animates its size (decision 0091),
                a question a button opened that does not hang from it, or a question centred in the window (decision 0090,
                question.mjs),
                a nav bar highlight drawn as a circle or narrower than its label (round 0061), a focused table row
                whose ring is missing on a side or covered by a pinned cell or the scroll-edge cue (issue 113), small glass off its three
                heights or not a full pill, and an amount whose decimals are smaller or quieter than its whole part (decision 0102)
                a chart with no table of its numbers, or a chart drawn by hand in SVG with fixed colors (decision 0118, charts.mjs),
                a selected row tinted with the accent, too faint, with dim words or changing with no State, a control with 0px
                corners, a nav destination's focus ring painted under its highlight or a gray icon on it (decision 0124),
                a var(--s4-*), var(--md-sys-*) or var(--md-ref-*) Orion does not define, or such a name declared by the page (an invented
                token; with or without a fallback), and a box-shadow, text-shadow or drop-shadow in the page's own CSS (decision 0104;
                an inset box-shadow on an :autofill selector is the one exception, 0127), the browser's own parts showing
                through (native.mjs, decision 0127: a link in its blue, a tap flash, the autofill square, a page that scrolls
                behind a modal, a page that shifts sideways when a view changes with scrollbars on; decision 0134: a scrollbar
                that is the browser's own, hidden, faint under the pointer, or in a rounded corner, selected words under
                4.5:1 or a selection you cannot see)
                what a person sees and styles do not say (sight.mjs, decision 0144): words over a picture under 4.5:1 on its pixels, sideways
                scroll and split words or figures at 320, 768, 1024, 1440 and 1920, a page that moves while it loads, content that
                lays the page out once for each copy of a part
     warnings – words that wait for the scripts, an app rule on one of Orion's internal --_ names (decision 0144),
                a button the page draws itself with its own hover and focus look, a font shorthand built by hand without its
                tracking, a font from another origin, display set to "custom" with no face behind it, a pack linked that nothing
                the page writes or renders uses (decision 0104), more than one filled button in one area, more than one filled accent action or more than one accent
                selection fill on the first screen (decisions 0070, 0082), an accent tonal, elevated or text button in
                the filled main action's row or bar (decision 0085), labels that look sentence case, title="" on Orion
                controls, a plain form left to the browser's bubbles, a panel whose save button closes it before its form is checked (round 159), a raw progress, meter, date, time or range (decision 0127)
   Saves a full-page screenshot per viewport in --out (default ./s4-check).
   What it checks and where each rule lives, for a building session: references/checker.md. */
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname, basename, join, parse, sep } from 'node:path';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { availableParallelism, cpus } from 'node:os';
import { knownClasses, silentAudit, windowAudit, edgeAudit, ringAudit } from './silent.mjs';
import { midMotion, launchOptions, tapRing, fabRest } from './midmotion.mjs';
import { cursorAudit } from './cursor.mjs';
import { swapAudit } from './swap.mjs';
import { sliderAudit } from './slider.mjs';
import { switchAudit } from './switch.mjs';
import { floatAudit } from './floating.mjs';
import { loadPlaywright, launchChromium } from './browser.mjs';
import { words, quit, noFile } from './cli.mjs';
import { questionAudit } from './question.mjs';
import { figureAudit } from './figures.mjs';
import { chartAudit } from './charts.mjs';
import { fitAudit } from './fit.mjs';
import { caseProblems } from './titlecase.mjs';   /* Title Case: one list of small words, the one in writing.md (round 143) */
import { RTL, directionAudit, directionMarkup, directionText } from './region.mjs';   /* lang and dir agree (decision 0150) */
import { phoneAudit } from './phone.mjs';
import { sectionAudit } from './sections.mjs';
import { focusRingAudit } from './focusring.mjs';
import { inkLabelAudit } from './inklabels.mjs';
import { pieceAudit } from './pieces.mjs';
import { nativeAudit } from './native.mjs';
import { tokenProblems, privateProblems, fontProblems, declared, splitCss, handAudit, faceAudit } from './lessons.mjs';
import { quiet, arm } from './quiet.mjs';
import { sceneAudit } from './scene.mjs';
import { titleAudit, barAudit } from './titles.mjs';
import { desktopAudit } from './desktop.mjs';
import { pictureAudit, widthsAudit, loadAudit, mountAudit } from './sight.mjs';
import { needsOf, linkedPacks, iconsOf, wordsProblems, script } from './packs.mjs';
import { markupAudit, passwordAudit, panelAudit } from './markup.mjs';

/* what only the browser pass checks: named in the line printed when it cannot run (round 138) */
const BROWSER_CHECKS = 'contrast as rendered (glass too), sideways scroll, console and script errors, failed requests, unknown classes and icons as rendered (read from the markup, and from the scripts only where the source leaves no doubt), dial values, words split or boxes too narrow, a control on a title, mid-motion frames, where questions and the cursor go, nothing-just-changes, sliders and switches, focus rings, selected rows, nav highlights, charts, sections, Title Case and filled-button warnings, the browser\'s own parts, packs a script renders, and the two screenshots';

const usage = 'Usage: node check.mjs page.html [more.html | http://…] [--out dir] [--static] [--desktop] [--chromium=<path>]', cli = words(usage, { flags: ['--static', '--desktop', '--chromium='], values: ['--out'] });
const OUT = resolve(cli.get('--out') || 's4-check'), STATIC = cli.has('--static');   /* round 138: only the checks that need no browser */
const pages = cli.rest;
if (!pages.length) quit(usage);
/* Exit codes: 0 no errors (every check ran, or --static asked for the static half only); 1 errors found; 2 usage; 3 no errors
   in the static checks, but the browser checks could not run (no Playwright or no Chromium here: see the line it prints) */

const SYSTEM_CSS = /(^|\/)orion(\.(site|scene|core|tokens|data|commands|desktop|direct|inputs|sitekit|copy|fit|imagecolor))?(\.min)?\.css$/;

/* Orion's own rules in a stylesheet the app built (GitHub #4): a single-file build inlines orion.core.min.css and the brand
   file into the app's own <style>, and its minifier may drop the banner. Everything Orion writes is in an @layer s4.*
   block (plus the Inter @font-face), so those blocks are taken out and only the rest, the app's own CSS, is linted. */
function appCss(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let out = '', i = 0;
  const open = /@layer\s+s4(?:\.[\w-]+)*\s*\{/y, list = /@layer\s+s4(?:\.[\w-]+)*(?:\s*,\s*s4(?:\.[\w-]+)*)*\s*;/y;
  while (i < css.length) {
    if (css[i] === '@') {
      open.lastIndex = i;
      if (open.exec(css)) { let depth = 1, j = open.lastIndex, q = ''; for (; j < css.length && depth; j++) { const c = css[j]; if (q) { if (c === q && css[j - 1] !== '\\') q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '{') depth++; else if (c === '}') depth--; } i = j; continue; }
      list.lastIndex = i;
      if (list.exec(css)) { i = list.lastIndex; continue; }
    }
    out += css[i++];
  }
  return out.replace(/@font-face\s*\{[^}]*font-family:\s*["']?Inter["']?;[^}]*inter-(?:variable|site)\.woff2[^}]*\}/g, '');
}
/* the names Orion's readable stylesheet uses for itself (--_…) that its .min.css files write short (decision 0144) */
let internals = null;
function internalNames() {
  if (internals) return internals;
  const at = (f) => { const u = resolve(dirname(fileURLToPath(import.meta.url)), '../assets', f); return existsSync(u) ? new Set(readFileSync(u, 'utf8').match(/--_[A-Za-z0-9_-]+/g)) : new Set(); };
  const long = at('orion.css'), short = at('orion.min.css'); for (const f of ['orion.site.min.css', 'orion.core.min.css']) at(f).forEach((n) => short.add(n));
  return (internals = new Set([...long].filter((n) => !short.has(n))));
}
const SAFE_SELECTOR = /^(html|body|:root|\*|::?[a-z-]+|from|to|\d+(\.\d+)?%)$/;

/* ---------------- static lint of the app's own CSS ---------------- */
/* the 148 CSS named colors (CSS Color 4), whole words only, any case */
const NAMED_COLOR = new RegExp(`(?<![\\w-])(${'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen'.split(' ').join('|')})(?![\\w-])`, 'i');
function lintCss(css, where) {
  const out = [];
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const keyframes = new Set();
  for (const m of css.matchAll(/@keyframes\s+([\w-]+)/g)) keyframes.add(m[1]);
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim().replace(/^@[^;]*;\s*/, ''), body = m[2];
    if (/^(from|to|[\d.%,\s]+)$/.test(sel)) continue;            /* keyframe stops */
    const at = `${where}: ${sel.slice(0, 60)}`;
    for (const d of body.split(';')) {
      const i = d.indexOf(':'); if (i < 0) continue;
      const prop = d.slice(0, i).trim().toLowerCase(), raw = d.slice(i + 1).trim();
      if (prop.startsWith('--') && /^--_/.test(prop)) continue;
      const val = raw.replace(/var\([^()]*(\([^()]*\))*[^()]*\)/g, 'VAR');
      if (/!important/.test(raw)) out.push(`${at} → ${prop}: !important (override with tokens or attributes instead)`);
      /* a fully transparent hex (#0000, #00000000, any #rgb0 or #rrggbb00) is a minifier's spelling of transparent (GitHub #4) */
      const opaque = val.replace(/#(?:[0-9a-f]{3}0|[0-9a-f]{6}00)\b/gi, 'transparent');
      if (/#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|hwb|oklch|oklab|lab|lch)\(/i.test(opaque) && !/^(content|src|grid-template-areas)$/.test(prop))
        out.push(`${at} → ${prop}: ${raw} (use a --md-sys-color-* role)`);
      /* every CSS named color is a color the scheme does not know (round 143: only white and black were caught, so red passed);
         transparent, currentColor and the system colors (Canvas, ButtonText … for forced colors) are not named colors */
      const named = val.replace(/url\([^)]*\)|"[^"]*"|'[^']*'/g, ' ').match(NAMED_COLOR);
      if (named && /color|background|border|fill|stroke|shadow|outline|caret|accent|column-rule|text-decoration|text-emphasis|scrollbar/.test(prop))
        out.push(`${at} → ${prop}: ${raw} (${named[0]} is a named color: use a --md-sys-color-* role)`);
      /* nothing has a shadow (decisions 0017, 0043): an inset box-shadow is an outline by another name (decision 0104) */
      /* the one exception (decision 0127): an inset box-shadow on a field the browser filled (:autofill) lays the field's own fill
         over the browser's autofill paint, which no page can change; it draws no shadow */
      if (/^(box-shadow|text-shadow)$/.test(prop) && !/^(none|initial|unset|0 0 0 0 transparent|var\(--md-sys-elevation-level[0-5]\))$/.test(raw.trim())
        && !(prop === 'box-shadow' && /^inset\b/.test(raw.trim()) && splitList(sel).every((x) => /:(-webkit-)?autofill\b/.test(x))))
        out.push(`${at} → ${prop}: ${raw} (nothing has a shadow: decisions 0017, 0043. Raise a surface with a surface-container step, draw a ring or an edge as a filled shape or the focus outline, never an inset shadow)`);
      if (prop === 'filter' && /drop-shadow\(/.test(raw))
        out.push(`${at} → ${prop}: ${raw} (nothing has a shadow: decisions 0017, 0043)`);
      /* the scrollbar (decision 0134): Orion draws a pill where you point or scroll, with no track, in a room that never changes */
      if (/::-webkit-scrollbar-track\b/.test(sel) && /^background(-color)?$/.test(prop) && !/^(transparent|none|initial|unset)$/.test(raw.trim()))
        out.push(`${at} → ${prop}: ${raw} (a scrollbar has no track: Orion's pill shows on what the scroller sits on; leave the track clear, decision 0134)`);
      if ((prop === 'scrollbar-width' && raw.trim() === 'none' && splitList(sel).some((x) => /^(\*|html|body|:root)$/.test(x)))
        || (/^(display|width|height)$/.test(prop) && /^(none|0(px)?)$/.test(raw.trim()) && splitList(sel).some((x) => /^(\*|html|body|:root)?\s*::-webkit-scrollbar$/.test(x))))
        out.push(`${at} → ${prop}: ${raw} (every scrollbar hidden: nothing shows that a pane scrolls or how far, and nothing can be dragged. Orion shows a pill where you point or scroll; only its rows that scroll sideways hide theirs, behind an edge fade, decision 0134)`);
      if (/^(width|height)$/.test(prop) && splitList(sel).some((x) => /:(hover|active)\b.*::-webkit-scrollbar$|::-webkit-scrollbar:(hover|active)$/.test(x)))
        out.push(`${at} → ${prop}: ${raw} (a scrollbar's room that grows under the pointer reflows what is beside it: only the pill's paint and width change, inside a room that stays, decision 0134)`);
      if (/^(-webkit-)?backdrop-filter$/.test(prop) && !/^none$/.test(val))
        out.push(`${at} → ${prop} (glass comes from the components or class="s4-glass" on a floating panel only)`);
      if (/^(transition|animation)(-duration|-timing-function|-delay)?$/.test(prop)) {
        const words = val.split(/[\s,]+/);
        if (words.some((w) => /^-?\d*\.?\d+m?s$/.test(w) && !/^0m?s$/.test(w)) || /\b(ease|ease-in|ease-out|ease-in-out|cubic-bezier|steps)\b/.test(val))
          out.push(`${at} → ${prop}: ${raw} (use a motion pattern token such as var(--s4-motion-state), or S4.transition.*)`);
      }
    }
    if (sel.startsWith('@')) continue;
    for (const s of splitList(sel)) {
      if (!s || SAFE_SELECTOR.test(s)) continue;
      if (!/[.#[]/.test(s) && !/^(html|body|:root)\b/.test(s))
        out.push(`${where}: "${s}" styles bare elements (scope it under an app class so it can't leak into components)`);
    }
  }
  return out;
}

/* an app's own :has() on something that holds much (decision 0138): any change inside makes the browser look at all of it again. In a
   real app of 8,600 elements two such rules made a click restyle 2,600 of them instead of 800. Says what to write instead */
const BIG = /(^|[(,])(html|body|main|:root)(?![\w-])|\.s4-(app|app-body|content|view|split|split-pane|pane|list|table|table-wrap|nav-rail)(?![\w-])/;
function slowHas(sel) {
  if (!sel.includes(':has(')) return '';
  const parts = []; let depth = 0, cur = '';
  for (const ch of sel.trim().replace(/\s*([>+~])\s*/g, ' $1')) { if (ch === '(' || ch === '[') depth++; else if (ch === ')' || ch === ']') depth--; if (!depth && /\s/.test(ch)) { if (cur) parts.push(cur); cur = ''; } else cur += ch; }
  parts.push(cur);
  const at = parts.findIndex((p) => p.includes(':has(') && BIG.test(p.slice(0, p.indexOf(':has('))));
  if (at < 0) return '';
  const name = parts[at].slice(0, parts[at].indexOf(':has(')).replace(/^[>+~]/, '').replace(/:(not|is|where)\($/, ''), not = /:not\($/.test(parts[at].slice(0, parts[at].indexOf(':has(')));
  const view = /\.s4-view\[data-view=["']?([\w-]+)/.exec(parts[at]);
  if (view && /^\.s4-app(-body)?$|^\.s4-content$/.test(name)) return `styling by the view that shows: write .s4-app${not ? `:is(:not([data-current="${view[1]}"]), [data-sub])` : `[data-current="${view[1]}"]:not([data-sub])`}, which costs nothing (the shell names its view and keeps the name while a page is open over it; data-sub says that a page is). This :has() makes the browser restyle the app on every change in it`;
  if (at < parts.length - 1) return `a :has() on ${name} that styles what is inside it: any change in it restyles all of it. Set a custom property in the :has() rule and read it inside, or set an attribute from the script that knows`;
  const arg = parts[at].slice(parts[at].indexOf(':has(') + 5).trim();
  return /^>/.test(arg) && !/^>[^,]*?[^\s>+~(,]\s+[^>+~\s)]/.test(arg.replace(/\([^()]*\)/g, '')) ? '' : `a :has() that looks through everything in ${name} on every change: say how deep it is, ${name}:has(> .part > .part)`;
}
/* warnings from the app's own CSS (decision 0104): a font shorthand written from the type tokens by hand, which cannot carry the
   role's tracking (a font value has no letter spacing): the class s4-<role> sets all of it; and a button the page draws itself
   (no s4- class) given its own hover, focus or pressed look, where Orion has the component */
function lintWarn(css, where) {
  const out = [], fonts = [];
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const hand = new Map();
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim().replace(/^@[^;]*;\s*/, ''), body = m[2];
    if (sel.startsWith('@')) continue;
    for (const part of splitList(sel)) { const w = slowHas(part); if (w) out.push(`${where}: ${part.slice(0, 90)} → ${w} (decision 0138) (slow :has())`); }
    /* decision 0134: in Chromium any scrollbar-color, or a scrollbar-width other than none, turns Orion's pill off for that
       element (and scrollbar-color for everything inside it): the browser's own bar comes back */
    const bar = /(?:^|;)\s*(scrollbar-color\s*:(?!\s*auto\s*(?:;|$))[^;]+|scrollbar-width\s*:\s*thin)/.exec(body);
    if (bar) out.push(`${where}: ${sel.slice(0, 60)} → ${bar[1].trim()}: in Chromium this turns Orion's scrollbar off there (and scrollbar-color inside it too), so the browser's own bar comes back. Leave scrollbars to Orion (a pill where you point or scroll), or put data-scrollbar="system" on the region on purpose (decision 0134)`);
    const font = /(?:^|;)\s*font\s*:\s*([^;]*)/.exec(body);
    if (font && (font[1].match(/var\(--md-sys-typescale-/g) || []).length >= 3 && !/letter-spacing/.test(body)) fonts.push([sel.slice(0, 40), (/--md-sys-typescale-([a-z]+-[a-z]+)-/.exec(font[1]) || [])[1]]);
    for (const part of splitList(sel)) {
      if (!/:(?:hover|focus-visible|focus-within|focus|active)\b/.test(part)) continue;
      const last = part.split(/\s*[>+~]\s*|\s+/).pop();
      if (/^(?:button|\[role=["']?button["']?\])/.test(last) && !/\.s4-/.test(last)) { const key = part.replace(/:(?:hover|focus-visible|focus-within|focus|active)\b/g, ''); if (!hand.has(key)) hand.set(key, part.slice(0, 60)); }
    }
  }
  if (fonts.length) out.push(`${where}: ${fonts.length} rule${fonts.length > 1 ? 's' : ''} write${fonts.length > 1 ? '' : 's'} a font shorthand from the type tokens by hand with no letter-spacing (${fonts.slice(0, 3).map(([s]) => s).join('; ')}${fonts.length > 3 ? '; …' : ''}), so the role's tracking is lost (Inter is tuned with it). Put the class s4-<role> on the element (s4-${fonts[0][1] || 'title-medium'} for the first; s4-emphasized for the heavier weight): it sets face, size, line height, tracking and weight together, in markup a script writes too (decision 0104)`);
  for (const sel of hand.values()) out.push(`${where}: ${sel} gives a button the page draws itself (no s4- class) its own hover, focus or pressed look. Orion has the component (a choice or a filter is .s4-chip, an action .s4-button, an icon alone .s4-icon-button, a place .s4-tab or .s4-nav-item, a row .s4-list-item) and it brings the states, the focus ring, the touch target and both color modes; a piece Orion lacks is made from Orion's rules with an app prefix, and what is missing is logged (decision 0104)`);
  return out;
}

/* a selector list split at its own commas only: commas inside :is(), :where(), :not(), :has(), :nth-child(… of …) or an
   attribute value belong to one selector (decision 0060) */
function splitList(sel) {
  const out = []; let depth = 0, quote = '', cur = '';
  for (const ch of sel) {
    if (quote) { if (ch === quote) quote = ''; cur += ch; continue; }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur.trim());
  return out.filter(Boolean);
}

/* ---------------- in-page audit (runs in the browser) ---------------- */
function audit() {
  const issues = { overflow: [], contrast: [], names: [], filled: [], glassContent: [], roles: [] };
  const vw = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > vw + 1) {
    const wide = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > vw + 1 && getComputedStyle(e).position !== 'fixed'; })
      .filter((e, _, all) => !all.some((p) => p !== e && p.contains(e))).slice(0, 5);
    issues.overflow.push(`page is ${document.documentElement.scrollWidth}px wide in a ${vw}px window; widest: ${wide.map(path).join(', ') || '?'}`);
  }
  function path(e) {
    const bits = []; for (let n = e; n && n !== document.body && bits.length < 3; n = n.parentElement) {
      let s = n.tagName.toLowerCase(); if (n.id) s += '#' + n.id; else if (n.classList.length) s += '.' + [...n.classList].slice(0, 2).join('.'); bits.unshift(s);
    } return bits.join(' > ');
  }
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const parse = (c) => {
    let m = c.match(/^rgba?\(([^)]+)\)/);
    if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p[3] == null ? 1 : p[3]]; }
    m = c.match(/^color\(srgb ([^)]+)\)/);
    if (m) { const p = m[1].split(/[\s/]+/).filter(Boolean).map(Number); return [p[0] * 255, p[1] * 255, p[2] * 255, p[3] == null ? 1 : p[3]]; }
    if (!c || c === 'transparent') return null;
    cv.clearRect(0, 0, 1, 1); cv.fillStyle = '#000'; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1);    /* oklch(), lab() … */
    const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255];
  };
  const over = (top, bot) => { const a = top[3]; return [0, 1, 2].map((i) => top[i] * a + bot[i] * (1 - a)).concat(1); };
  const lum = (c) => { const v = c.slice(0, 3).map((x) => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const filterOf = (f) => { const c = /contrast\(([\d.]+)\)/.exec(f), b = /brightness\(([\d.]+)\)/.exec(f); return (v) => Math.min(255, Math.max(0, ((v - 127.5) * (c ? +c[1] : 1) + 127.5) * (b ? +b[1] : 1))); };
  const hidden = (e) => {   /* not shown, or disabled (WCAG exempts disabled controls, including their labels) */
    if (e.closest('[hidden],[inert],[aria-hidden="true"],.s4-visually-hidden,[disabled],[aria-disabled="true"],:disabled,[data-s4-skip]')) return true;
    const lab = e.closest('label'); if (lab && lab.control && lab.control.disabled) return true;
    return ['label', '.s4-text-field', '.s4-list-item'].some((q) => { const c = e.closest(q); return c && c.querySelector('input:disabled, select:disabled, textarea:disabled'); });
  };
  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.nodeValue.trim() ? 1 : 2 });
  for (let t; (t = walker.nextNode());) {
    const el = t.parentElement; if (!el || seen.has(el) || hidden(el) || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|OPTION)$/.test(el.tagName)) continue;
    seen.add(el);
    const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
    if (!r.width || !r.height || cs.visibility !== 'visible' || +cs.opacity === 0) continue;
    let fg = parse(cs.color); if (!fg) continue;
    /* stack of backgrounds up to the first opaque one, noting glass and opacity */
    const layers = []; let glass = null, opacity = 1, unknown = false;
    for (let n = el; n; n = n.parentElement) {
      const s = getComputedStyle(n); opacity *= +s.opacity;
      const bg = parse(s.backgroundColor); const bf = s.backdropFilter || s.webkitBackdropFilter;
      if (bf && bf !== 'none' && bg && bg[3] < 1) { glass = { tint: bg, f: filterOf(bf) }; break; }   /* its gradient is the edge highlight */
      if (s.backgroundImage !== 'none') unknown = true;
      if (bg && bg[3] > 0) { layers.push(bg); if (bg[3] >= 1) break; }
      /* a selected tab sits on the pill that slides behind it (a sibling element, not an ancestor); a nav highlight with copies of
         its items (decision 0114) is drawn over the real label, so the real one is read on the bar and the copy on the highlight */
      if (n.matches('.s4-tab[aria-selected="true"], .s4-nav-item[aria-current]:not([aria-current="false"])')) { const pill = n.parentElement && n.parentElement.querySelector(':scope > .s4-tabs-indicator, :scope > .s4-nav-pill:empty'); const pb = pill && parse(getComputedStyle(pill.querySelector(':scope > s4-w1 > s4-w2 > s4-w3') || pill).backgroundColor);   /* a moving window's fill (decision 0126) */ if (pb && pb[3] > 0) layers.push(pb);
        /* no sliding highlight (a rail's footer): an indicator that dissolves into the row (display: contents) paints its pill under the label too */
        const ind = !pill && n.querySelector(':scope > .s4-nav-indicator'), ia = ind && getComputedStyle(ind).display === 'contents' && getComputedStyle(ind, '::after'), ib = ia && ia.display !== 'none' && +ia.opacity >= 1 && parse(ia.backgroundColor); if (ib && ib[3] > 0) layers.push(ib); }
      if (n.matches('.s4-month-day')) { const d = parse(getComputedStyle(n, '::after').backgroundColor); if (d && d[3] > 0) { layers.push(d); if (d[3] >= 1) break; } }   /* a day sits on its disc, drawn by its ::after (today, a flag, the picked day; decision 0107) */
    }
    if (unknown || opacity < 0.99 || (window.__s4over && window.__s4over.has(el))) continue;   /* on a picture: measured on its pixels (sight.mjs); fading: skipped */
    const size = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700, large = size >= 24 || (bold && size >= 18.66);
    const need = large ? 3 : 4.5;
    const bases = glass ? [0, 255].map((v) => { const x = glass.f(v); return over(glass.tint, [x, x, x, 1]); }) : [[255, 255, 255, 1]];
    let worst = Infinity;
    for (let base of bases) {
      for (let i = layers.length - 1; i >= 0; i--) base = over(layers[i], base);
      worst = Math.min(worst, ratio(over(fg, base), base));
    }
    if (worst < need) issues.contrast.push(`${worst.toFixed(2)}:1 (needs ${need}) ${glass ? 'on glass ' : ''}"${t.nodeValue.trim().slice(0, 40)}" in ${path(el)}`);
  }
  /* icon-only controls need a name */
  for (const b of document.querySelectorAll('button, a[href], [role="button"], [role="tab"], [role="menuitem"]')) {
    if (hidden(b) || !b.getClientRects().length) continue;
    const name = (b.getAttribute('aria-label') || '').trim() || (b.getAttribute('aria-labelledby') ? 'x' : '') || (b.title || '').trim() || b.textContent.trim();
    if (!name) issues.names.push(path(b));
  }
  /* decision 0059: a button group sets a value or changes how the same thing is shown; tabs swap panels */
  const nameOf = (e) => (e.getAttribute('aria-label') || e.id || '').trim();
  for (const g of document.querySelectorAll('.s4-button-group')) {
    const opts = [...g.children].filter((b) => b.matches('.s4-button, .s4-icon-button'));
    const targets = new Set(); let why = g.matches('[role="tablist"]') ? 'it is a tablist' : '';
    for (const b of opts) {
      if (b.matches('[role="tab"]')) why = 'its options are tabs';
      if (b.matches('[data-view], [data-page-open]')) why = 'an option opens a view or a page';
      for (const id of (b.getAttribute('aria-controls') || '').split(/\s+/).filter(Boolean)) {
        const t = document.getElementById(id); if (!t) continue; targets.add(t);
        if (t.matches('[role="tabpanel"], .s4-tab-panel, .s4-view, .s4-subpage') || (t.hidden && !b.hasAttribute('aria-expanded'))) why = `an option controls the panel #${id}`;
      }
    }
    if (!why && targets.size > 1) why = `its options control ${targets.size} different regions`;
    if (why) issues.roles.push(`button group "${nameOf(g)}" swaps panels (${why}): if it swaps what is on the screen, it is tabs (.s4-tabs with tab panels)`);
  }
  for (const l of document.querySelectorAll('.s4-tabs')) {
    const tabs = [...l.querySelectorAll('.s4-tab')];
    const bare = tabs.filter((t) => { const id = t.getAttribute('aria-controls'); return !id || !document.getElementById(id); });
    if (tabs.length && bare.length) issues.roles.push(`tabs "${nameOf(l)}" without panels (${bare.length} of ${tabs.length} tabs control no tab panel): tabs swap panels; if it changes a value or how the same thing is shown, it is a button group`);
  }
  /* decision 0064: a dialog asks a question the app cannot go on without. One with a single answer is something to read
     (a page) or a notice (a snackbar); one that holds a form is a task (in place, a floating panel or a page), unless its
     answer is destructive (typing a name to confirm a delete) */
  for (const d of document.querySelectorAll('dialog.s4-dialog:not(.s4-palette)')) {
    const answers = new Set([...d.querySelectorAll('[data-close]')].map((b) => b.getAttribute('data-close')));
    const label = d.id || (d.querySelector('.s4-dialog-headline') || d).textContent.trim().slice(0, 40);
    if (answers.size < 2) issues.roles.push(`dialog "${label}" has ${answers.size ? 'one answer' : 'no answer'}: a dialog asks a question the app cannot go on without; something to read is a page (.s4-subpage), a notice is a snackbar`);
    const field = d.querySelector('input:not([type="checkbox"], [type="radio"], [type="hidden"]), textarea, select, [contenteditable="true"]');
    if (field && !d.querySelector('[data-close][data-color="error"]')) issues.roles.push(`dialog "${label}" holds a form: a task goes in place (.s4-expand), in a floating panel (.s4-bottom-sheet) or on a page; a dialog only asks`);
  }
  /* decision 0120: a question (a dialog or an inline confirm) asks about the thing and names each answer by what it does */
  for (const q of document.querySelectorAll('dialog.s4-dialog:not(.s4-palette), .s4-confirm')) {
    const head = (q.querySelector('.s4-dialog-headline, .s4-confirm-text') || q).textContent.trim().replace(/\s+/g, ' ').slice(0, 40);
    const vague = [...q.querySelectorAll('[data-close], [data-confirm-close]')].map((b) => b.textContent.trim()).filter((t) => /^(ok|okay|yes|no|sure|confirm)[.!]?$/i.test(t));
    if (vague.length || /\bare you sure\b/i.test(head)) issues.roles.push(`the question "${head}" ${vague.length ? 'answers ' + vague.map((t) => `"${t}"`).join(' and ') : 'asks "Are you sure?"'}: ask about the thing ("Delete this bill?") and name each answer by what it does (Cancel, Delete, Discard, Allow), never OK, Yes or No (decision 0120)`);
  }
  /* decision 0149: an assistant's thread is said in batches by the pack; its approvals name what they do, as every question */
  for (const a of document.querySelectorAll('.s4-assistant')) {
    const live = [...a.querySelectorAll('.s4-thread, .s4-message, .s4-assistant-text')].concat(a.parentElement.closest('[aria-live="polite"], [aria-live="assertive"], [role="log"], [role="status"]') || []).find((e) => /^(polite|assertive)$/.test(e.getAttribute('aria-live')) || /^(log|status|alert)$/.test(e.getAttribute('role')));
    if (live) issues.roles.push(`an assistant's thread is in a live region (${live.className || live.localName}): a screen reader would read every word as it is written; the pack says whole sentences by itself, so take the attribute off (decision 0149)`);
    if (!a.querySelector('.s4-composer textarea, .s4-composer input') || !a.querySelector('.s4-composer [type="submit"]')) issues.roles.push('an assistant has no composer with a field and a submit button: Stop stands where Send was, so without one an answer cannot be stopped (decision 0149)');
    for (const q of a.querySelectorAll('.s4-assistant-ask')) {
      const vague = [...q.querySelectorAll('button')].map((b) => b.textContent.trim()).filter((t) => /^(ok|okay|yes|no|sure|confirm|allow|deny|approve|reject|continue|proceed)[.!]?$/i.test(t));
      if (vague.length) issues.roles.push(`the approval "${(q.querySelector('.s4-card-title') || q).textContent.trim().slice(0, 40)}" answers ${vague.map((t) => `"${t}"`).join(' and ')}: name each answer by what it does ("Send Email", "Do Not Send") (decision 0149)`);
    }
  }
  /* glass on content */
  for (const g of document.querySelectorAll('.s4-glass')) if (g.matches('.s4-card, .s4-pane, .s4-list, .s4-table, .s4-text-field, main, article, p, li, td') || (g.closest('.s4-content') && /^(static|relative)$/.test(getComputedStyle(g).position)))
    issues.glassContent.push(path(g));
  /* one filled button per area */
  const filled = [...document.querySelectorAll('.s4-button:not([data-variant])')].filter((b) => !hidden(b) && b.getClientRects().length && !b.closest('.s4-button-group'));
  const byParent = new Map(); for (const b of filled) { const p = b.parentElement; byParent.set(p, (byParent.get(p) || []).concat(b)); }
  for (const [p, bs] of byParent) if (bs.length > 1) issues.filled.push(`${bs.length} filled buttons in ${path(p)}: ${bs.map((b) => '"' + b.textContent.trim() + '"').join(', ')}`);
  /* one filled action per screen (decision 0070): on the first screen at rest, count every solid accent fill that asks
     to be pressed (buttons and FABs drawn in the primary color, pressed chips), each against its own scope's primary.
     A site header's action is the hero's action kept in reach as the page scrolls (one job), so it is not counted. */
  const onScreen = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  /* the chip of a filter's own views says which view you are in, in the neutral pick's fill: a place, not an action (round 162). One in the accent
     still counts, and so does any other pressed chip */
  const loudFills = [...document.querySelectorAll('.s4-button, .s4-fab, .s4-chip[aria-pressed="true"]')].filter((b) => {
    if (hidden(b) || !b.getClientRects().length || !onScreen(b) || b.closest('dialog, [popover], .s4-menu, .s4-button-group, .s4-sheet, .s4-site-header')) return false;
    /* a pressed chip counts in any strong fill (accent, or the inverted neutral a selected chip has since decision 0105): quieter
       than the main action but still a pressed chip at rest (decision 0070) */
    const view = b.matches('.s4-filter-views > .s4-chip[data-view]'), roles = b.matches('.s4-chip') ? ['primary', 'primary-container', 'secondary-container', 'inverse-surface'] : ['primary'];
    const probe = document.createElement('i'); b.parentElement.appendChild(probe);
    const fills = roles.map((r) => { probe.style.cssText = `position:absolute;background:var(--md-sys-color-${r})`; return getComputedStyle(probe).backgroundColor; }); probe.remove();
    const fill = getComputedStyle(b).backgroundColor; return fills.includes(fill) && !(view && fill === fills[3]);
  });
  /* quieter accents (decision 0085): the actions beside the filled main action, in its own row or bar, take
     data-color="neutral" (or error); an accent tonal, elevated or text button there is a second accent job */
  issues.beside = [];
  const mains = [...document.querySelectorAll('.s4-button')].filter((b) => {
    if (hidden(b) || !b.getClientRects().length || b.closest('dialog, [popover], .s4-menu, .s4-button-group, .s4-sheet')) return false;
    const probe = document.createElement('i'); probe.style.cssText = 'position:absolute;background:var(--md-sys-color-primary)'; b.parentElement.appendChild(probe);
    const primary = getComputedStyle(probe).backgroundColor; probe.remove();
    return getComputedStyle(b).backgroundColor === primary;
  });
  const quietDefault = document.documentElement.getAttribute('data-buttons') === 'tonal';
  for (const m of mains) {
    const row = m.parentElement;
    for (const o of row.querySelectorAll('.s4-button')) {
      if (o === m || mains.includes(o) || o.hasAttribute('data-color') || hidden(o) || !o.getClientRects().length || o.disabled || o.closest('.s4-button-group, dialog, [popover], .s4-menu') || o.closest('nav') !== m.closest('nav')) continue;
      const v = o.getAttribute('data-variant') || (quietDefault ? 'tonal' : '');
      if (!['tonal', 'text', 'elevated'].includes(v)) continue;
      issues.beside.push(`an accent ${v} button "${o.textContent.trim().slice(0, 30)}" beside the filled main action "${m.textContent.trim().slice(0, 30)}" in ${path(row)}`);
    }
  }
  /* no pressed "All" chip (decision 0070; round 125: blog.html taught it): a chip set that narrows a collection has no chip
     for everything; with data-select="single" data-clearable, none pressed is everything */
  /* a view's link and something else with that id (round 162): the browser follows #queue to the element, so the page jumps there and the focus goes
     with it, or to <body> */
  issues.viewId = [...new Set([...document.querySelectorAll('.s4-nav-item[data-view][href^="#"]')].map((a) => a.hash.slice(1)))].map((id) => id && document.getElementById(id)).filter((e) => e && !e.matches('.s4-view'))
    .map((e) => `id="${e.id}" on ${path(e)} is also the name of a view`);
  issues.allChip = [...document.querySelectorAll('.s4-chip-set .s4-chip[aria-pressed="true"]')].filter((c) => /^(all|everything|any|show all)$/i.test(c.textContent.trim()))
    .map((c) => `a pressed "${c.textContent.trim()}" chip in ${path(c.parentElement)}`);
  if (loudFills.length > 1) issues.screenFilled = [`${loudFills.length} accent fills: ${loudFills.map((b) => '"' + b.textContent.trim().slice(0, 30) + '"').join(', ')}`];
  /* one accent selection per screen (decisions 0070, 0082): at rest the first screen shows at most one selection drawn in
     an accent fill (primary, primary-container or the selection tone, secondary-container, each in its own scope; for a nav
     item in Mono also the where-you-are gray, 0130), and it is the navigation's. A selection counts once, whatever draws
     it: its own fill or pseudo-element, a part inside it, the pill that slides behind a tab or nav item, or a connected
     button group's ink. Pressed chips are counted above; marks
     of where you are (today, the current step or time: aria-current date, time, step, data-today) and chart marks are readings, not
     selections (0070). */
  const accentFills = (el) => {
    const probe = document.createElement('i'); el.parentElement.appendChild(probe);
    const out = new Set(['primary', 'primary-container', 'secondary-container'].map((r) => { probe.style.cssText = `position:absolute;background:var(--md-sys-color-${r})`; return getComputedStyle(probe).backgroundColor; }));
    /* in Mono the navigation's place is the where-you-are gray (decision 0130): it still counts as the one selection */
    if (el.matches('.s4-nav-item')) { probe.style.cssText = 'position:absolute;background:var(--s4-color-current)'; const g = getComputedStyle(probe).backgroundColor; if (g !== 'rgba(0, 0, 0, 0)') out.add(g); }
    probe.remove(); return out;
  };
  const paints = (n, accent, pseudo) => { const cs = getComputedStyle(n, pseudo); if (!accent.has(cs.backgroundColor) || cs.display === 'none' || +cs.opacity === 0) return false; if (pseudo) return true; const r = n.getBoundingClientRect(); return r.width >= 8 && r.height >= 8; };
  const SELECTED = '[aria-selected="true"], [aria-current]:not([aria-current="false"], [aria-current="date"], [aria-current="time"], [aria-current="step"]), [aria-pressed="true"], [aria-checked="true"]:is([role="radio"], [role="tab"], [role="option"])';
  const owners = [...document.querySelectorAll(SELECTED)].filter((e) => !hidden(e) && e.getClientRects().length && onScreen(e) && !e.matches('.s4-chip, .s4-fab, input, option, [aria-current="date"], [aria-current="time"], [aria-current="step"], [data-today]') && !e.closest('dialog, [popover], .s4-menu, .s4-sheet, .s4-site-header, .s4-chart'));
  const counted = [];
  for (const e of owners) {
    if (counted.some((c) => c.contains(e) || e.contains(c))) continue;
    const accent = accentFills(e);
    const parts = [e, ...[...e.querySelectorAll('*')].slice(0, 40)];
    const fillOf = (w) => w && (w.querySelector(':scope > s4-w1 > s4-w2 > s4-w3') || w);   /* a moving window's fill (decision 0126) */
    const pill = fillOf(e.matches('.s4-tab, .s4-nav-item') && e.parentElement ? e.parentElement.querySelector(':scope > .s4-tabs-indicator, :scope > .s4-nav-pill') : null);
    const inkHost = e.matches('.s4-button-group[data-s4-ink] > *') ? e.parentElement.querySelector(':scope > .s4-button-group-ink:not([hidden]) > :last-child') : null, ink = fillOf(inkHost);
    const drawn = parts.some((n) => paints(n, accent) || paints(n, accent, '::before') || paints(n, accent, '::after')) || (pill && paints(pill, accent)) || (ink && (paints(ink, accent) && +getComputedStyle(inkHost.parentElement).opacity > 0.5));
    if (drawn) counted.push(e);
  }
  if (counted.length > 1) issues.screenSelected = [`${counted.length} accent selections: ${counted.map((b) => '"' + (b.getAttribute('aria-label') || b.textContent).trim().replace(/\s+/g, ' ').slice(0, 30) + '"').join(', ')}`];
  /* Title Case labels: the page gives each label's words; titlecase.mjs (one list with writing.md) judges them in the checker */
  issues.caseLabels = [];
  for (const e of document.querySelectorAll('.s4-button, .s4-chip, .s4-tab, .s4-nav-label, .s4-menu-item, th, .s4-app-bar-title, .s4-pane-title, .s4-card-title, .s4-dialog-title, .s4-sheet-title, .s4-text-field label')) {
    if (hidden(e)) continue;
    const at = e.closest('[lang]'), lang = (at && at.getAttribute('lang')) || 'en';   /* the case is its own language's (decision 0150) */
    const c = e.cloneNode(true); c.querySelectorAll('[class*="supporting"], [class*="trailing"], .s4-badge, .s4-icon, .s4-kbd' + (/^en\b/i.test(lang) ? '' : ', [translate="no"]')).forEach((x) => x.remove());
    const text = c.textContent.trim().replace(/\s+/g, ' ');
    if (text.includes(' ')) issues.caseLabels.push([text, path(e), lang]);
  }
  return issues;
}

/* ---------------- run ---------------- */
const VIEWS = [
  { name: '390-dark', viewport: { width: 390, height: 844 }, colorScheme: 'dark', isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { name: '1280-light', viewport: { width: 1280, height: 800 }, colorScheme: 'light', deviceScaleFactor: 1, scrollbars: true },   /* with the desktop's classic scrollbars (decision 0127) */
];
mkdirSync(OUT, { recursive: true });
/* serve pages over http, as they will be deployed (file:// blocks font preloads and module fetches) */
const TYPES = { html: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2', ico: 'image/x-icon' };
const servers = new Map();
async function serve(dir) {
  if (servers.has(dir)) return servers.get(dir);
  const srv = createServer((req, res) => {
    const f = join(dir, decodeURIComponent(req.url.split(/[?#]/)[0]));
    if (!f.startsWith(dir) || !existsSync(f)) { res.writeHead(404); return res.end(); }
    try { const body = readFileSync(f); res.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); res.end(body); }
    catch { res.writeHead(404); res.end(); }
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${srv.address().port}`; servers.set(dir, { srv, base }); return servers.get(dir);
}
/* 1. the static checks (round 138, GitHub #40): everything that reads the page's files, not the page in a browser, runs first
   for every page and is reported even when no browser can be started */
function staticPass(page) {
  const label = basename(page).replace(/\.html?$/, '') || 'page';
  const errors = new Set(), warnings = new Set();
  let html = null;
  /* a page that was not read was called clean (round 159) */
  const web = /^https?:/.test(page), lost = web ? (STATIC ? 'a page at an address needs the browser: run it without --static, or give the file' : '') : noFile(page);
  if (lost) errors.add(lost);
  /* static: inline <style> and local app stylesheets (not orion.css) */
  let lean = null;   /* the lean bundle (decision 0069): what the page needs from what it writes, then from what it renders */
  if (!web && !lost) {
    html = readFileSync(resolve(page), 'utf8');
    passwordAudit(html).forEach((x) => errors.add(x));
    panelAudit(html).forEach((x) => warnings.add(x));   /* round 159 */
    const sheets = [], names = new Set(), local = (href) => { const f = resolve(dirname(resolve(page)), href.split('?')[0]); return existsSync(f) ? f : null; };
    let n = 0;
    for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) {
      n++; sheets.push([`<style> #${n}`, m[1]]);
      declared(splitCss(m[1]).orion).forEach((x) => names.add(x));   /* Orion's own layers inlined by a build */
    }
    for (const m of html.matchAll(/<link[^>]+rel=["']?stylesheet[^>]*>/gi)) {
      const href = (/href=["']?([^"'\s>]+)/.exec(m[0]) || [])[1];
      if (!href || /^(https?:)?\/\//.test(href)) continue;
      const f = local(href); if (!f) continue;
      const css = readFileSync(f, 'utf8');
      const system = SYSTEM_CSS.test(href.split('?')[0]);
      declared(system ? css : splitCss(css).orion).forEach((x) => names.add(x));   /* what Orion defines: its bundle, a brand file's layers */
      if (system) for (const x of css.matchAll(/var\(\s*(--[a-z][a-z0-9-]*[a-z0-9])/g)) names.add(x[1]);   /* inputs a component reads and the app sets (--s4-min, --s4-table-max-height) */
      if (system) continue;
      sheets.push([href, css]);   /* a brand file from brand.mjs (decision 0063) or a bundle the app's build made: only the app's own rules are linted */
    }
    for (const m of html.matchAll(/<script[^>]*\bsrc=["']?([^"'\s>]+)/gi)) {   /* what Orion's runtime sets (S4.theme writes properties, core.js and the packs name more) */
      const href = m[1].split('?')[0];
      if (!/(^|\/)orion[\w.-]*\.js$/.test(href)) continue;
      const f = local(href); if (f) for (const x of readFileSync(f, 'utf8').matchAll(/--[a-z][a-z0-9-]*[a-z0-9]/g)) names.add(x[0]);
    }
    for (const [where, css] of sheets) {
      lintCss(appCss(css), where).forEach((e) => errors.add(e));     /* Orion's own layers (orion.css, a brand file, a bundle inlined by a build) are taken out */
      lintWarn(appCss(css), where).forEach((e) => warnings.add(e));
    }
    const inline = [...html.matchAll(/\sstyle="([^"]*)"/gi)].map((m, i) => [`style="" #${i + 1}`, `.x{${m[1]}}`]);
    tokenProblems([...sheets, ...inline], names).forEach((e) => errors.add(e.replace(/: \.x → /, ' → ')));   /* decision 0104: a token Orion does not define, with or without a fallback */
    fontProblems(sheets, html).forEach((e) => warnings.add(e));
    /* the lean app bundle (decision 0069): a page that links orion.core.min.* links exactly the packs it uses. What it uses is what
       its markup and its own scripts write, and (decision 0104) what its scripts render once it has loaded: the live page is read
       again below, so a pack a script draws counts as used, and a pack nothing draws still warns */
    let written = html;   /* the page with its inline scripts, and its own script files read as scripts (packs.mjs skips comments in each) */
    for (const m of html.matchAll(/<script[^>]*\bsrc=["']?([^"'\s>]+)/gi)) {
      const href = m[1].split('?')[0]; if (/^(https?:)?\/\//.test(href) || /(^|\/)(orion|icons|m3color)[\w.-]*\.js$/.test(href)) continue;
      const f = local(href); if (f) written += script(readFileSync(f, 'utf8'));
    }
    wordsProblems(written).forEach((w) => errors.add(`words: the page ${w} (decision 0150)`));   /* with any bundle */
    if (/<(?:link|script)\b[^>]*orion\.core\.min\.(css|js)/.test(html.replace(/<!--[\s\S]*?-->/g, ''))) {   /* a page that links the lean bundle (a build that inlines it links nothing) */
      try {
        const index = JSON.parse(readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '../assets/packs.json'), 'utf8'));
        const ic = iconsOf(written); if (ic.problem) errors.add(`lean bundle: the page ${ic.problem} (issue 109)`);
        const need = needsOf(written, index), have = linkedPacks(html, index);
        lean = { index, needsOf, have, need: new Set(need.packs), why: need.why, written: new Set(need.packs) };
        for (const p of need.packs) if (!have.has(p)) errors.add(`lean bundle: the page uses ${need.why[p].slice(0, 3).join(', ')} but does not link orion.${p}.min.css and orion.${p}.min.js (node scripts/packs.mjs page.html lists them)`);
        if (/orion(\.min)?\.(css|js)\b/.test(html.replace(/orion\.(core|[a-z]+)\.min\.(css|js)/g, ''))) errors.add('lean bundle: the page links the full orion.css/orion.js beside orion.core.min.*; use one or the other');
      } catch (e) { warnings.add('lean bundle: could not read packs.mjs/packs.json beside the checker (' + e.message + ')'); }
    }
    /* one clipboard helper (decision 0073): S4.util.copy(text, { done, fail }) is the only caller of clipboard.writeText */
    const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m, i) => [`<script> #${i + 1}`, m[1]]);
    for (const m of html.matchAll(/<script[^>]*\bsrc=["']?([^"'\s>]+)/gi)) {
      const href = m[1].split('?')[0];
      if (/^(https?:)?\/\//.test(href) || /(^|\/)(orion|icons)[\w.-]*\.js$/.test(href)) continue;
      const f = resolve(dirname(resolve(page)), href); if (existsSync(f)) scripts.push([href, readFileSync(f, 'utf8')]);
    }
    privateProblems([...sheets, ...inline], scripts, internalNames()).forEach((e) => warnings.add(e.replace(/: \.x → /, ' → ')));   /* decision 0144 */
    for (const [where, rawCode] of scripts) {
      /* only a call on the clipboard counts (navigator.clipboard.writeText, clipboard?.writeText, clipboard['writeText']): a
         library's own .writeText( is something else (GitHub #13). The helper's own call carries a marker and is exempt,
         once per script: /*! s4-clipboard-helper *\/ survives a minifier, /* s4-clipboard-helper *\/ still counts, and the
         call exempt is the one nearest the first marker, so a minified one-line bundle works (decision 0076;
         scripts/check-clipboard.mjs reads it the same way) */
      const blank = rawCode.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|\n)([ \t]*\/\/[^\n]*)/g, (m, a, b) => a + ' '.repeat(b.length));
      const found = [...blank.matchAll(/\bclipboard\s*(?:\?\.|\.)\s*write(?:Text)?\s*(?:\?\.\s*)?\(|\bclipboard\s*(?:\?\.)?\[\s*['"]write(?:Text)?['"]\s*\]\s*(?:\?\.\s*)?\(/g)], calls = found.map((m) => m.index);   /* decision 0099: clipboard.write too */
      const mark = rawCode.search(/\/\*!?\s*s4-clipboard-helper\s*\*\//);
      if (calls.length > (mark >= 0 ? 1 : 0))
        errors.add(found.some((m) => /writeText/.test(m[0])) ? `${where}: calls clipboard.writeText directly; use S4.util.copy(text, { done: 'Copied', fail: '…' }) (it never rejects, and says when the browser refuses; decision 0073)`
          : `${where}: calls clipboard.write directly; use S4.copy.write(text, { html }) or S4.copy.write(null, { rows }) (through S4.util.copy, which never rejects; decisions 0073, 0099)`);
    }
    for (const m of html.matchAll(/\sstyle="([^"]*)"/gi)) lintCss(`.x{${m[1]}}`, `style=""`).forEach((e) => errors.add(e.replace(/: \.x → /, " → ")));
  }

  return { page, label, errors, warnings, lean, html, lost };
}

/* what is said of words that do not fit, at the two close sizes and at every other width */
const WORDS = {
  broken: (x) => `${x}: the box is too narrow for its words (a fixed width, a column that cannot stack, or a part outside its component)`,
  clipped: (x) => `words cut by a box that clips: ${x}: let the box grow with its words, set them to fit the box (a small cover sets its title smaller), or truncate on purpose with an ellipsis or a line clamp where truncation is allowed (decision 0058)`,
  overfull: (x) => `control content outside its box: ${x}: size the control to what it holds (min-inline-size, padding or a shorter label); a ring or outline at the edge would clip it (decision 0073)`,
};

/* one of the two sizes a page is looked at closely, as a person would use it; what it finds, kept apart so both can run at once */
async function lookClosely(v, url, label, lean, browser, barsBrowser) {
  const errors = new Set(), warnings = new Set();
  const { scrollbars, ...opts } = v;
  const ctx = await (scrollbars ? barsBrowser : browser).newContext(opts);
  const p = await ctx.newPage();
  await arm(p);   /* the page's short timers counted from its first script, so quiet() can wait on them */
  p.on('console', (m) => {
    const t = m.text();
    if (m.type() === 'error') errors.add(`[${v.name}] console error: ${t}`);
    else if (m.type() === 'warning' && /^S4:/.test(t)) errors.add(`[${v.name}] ${t}`);
  });
  p.on('pageerror', (e) => errors.add(`[${v.name}] script error: ${e.message}`));
  p.on('requestfailed', (r) => errors.add(`[${v.name}] failed to load ${r.url()}`));
  p.on('response', (r) => { if (r.status() >= 400) errors.add(`[${v.name}] ${r.status()} ${r.url()}`); });
  await p.goto(url, { waitUntil: 'load' });
  await p.evaluate(() => document.fonts && document.fonts.ready);
  await quiet(p);                                                         /* springs and dynamic color settle: until they have (issue #30) */
  const report = (r, where) => {
    const at = where ? `[${v.name}, ${where}]` : `[${v.name}]`;
    r.overflow.forEach((x) => errors.add(`${at} sideways scroll: ${x}`));
    r.contrast.forEach((x) => errors.add(`${at} low contrast ${x}`));
    r.names.forEach((x) => errors.add(`${at} control with no accessible name (add aria-label): ${x}`));
    r.glassContent.forEach((x) => errors.add(`${at} glass on content: ${x}`));
    r.roles.forEach((x) => errors.add(`${at} ${x}`));
    (r.dials || []).forEach((x) => errors.add(`${at} ${x}`));
    (r.hand || []).forEach((x) => warnings.add(x));   /* a control drawn by hand where Orion has one (decision 0104) */
    (r.face || []).forEach((x) => warnings.add(`${at} ${x}`));   /* display "custom" with no face of its own (decision 0104) */
    (r.chip || []).forEach((x) => errors.add(`${at} ${x}`));   /* a chip that does not stand off its surface (round 0104) */
    (r.icons || []).forEach((x) => errors.add(`${at} ${x}`));   /* small icons drawn whole, a badge that lands beside it (decision 0128, GitHub #38) */
    (r.windows || []).forEach((x) => errors.add(`${at} ${x}`));
    (r.edge || []).forEach((x) => errors.add(`${at} ${x}`));   /* flat glass: one even line (decision 0088) */   /* window controls are full cells to the window's edges (decision 0072) */   /* a dial attribute with a value Orion has no rule for (decision 0067) */
    (r.unknown || []).forEach((x) => errors.add(`${at} unknown class ${x}: nothing in Orion or the page defines it (check the name in the component's README)`));
    (r.broken || []).forEach((x) => errors.add(`${at} ${WORDS.broken(x)}`));
    (r.container || []).forEach((x) => errors.add(`${at} ${x}: put it inside its component (see its README)`));
    (r.squeezed || []).forEach((x) => errors.add(`${at} ${x}: a split keeps no smallest size, and one inside another has only what is left. Several panes in a window are a workspace (.s4-workspace): what does not fit becomes a tab of its neighbour (decision 0147)`));
    (r.unreached || []).forEach((x) => errors.add(`${at} a view that fills the window hides its end: ${x}. Give the part that should scroll data-fill-view (one long part: a table's wrap, a list, a split), or take it off the view (decision 0146)`));
    (r.clipped || []).forEach((x) => errors.add(`${at} ${WORDS.clipped(x)}`));
    (r.overfull || []).forEach((x) => errors.add(`${at} ${WORDS.overfull(x)}`));
    (r.reach || []).forEach((x) => errors.add(`${at} ${x} (decision 0076: nothing is gesture-only, a handle is hit where it is drawn)`));
    (r.select || []).forEach((x) => errors.add(`${at} ${x} (decision 0078)`));
    (r.copy || []).forEach((x) => errors.add(`${at} ${x} (decision 0099)`));
    (r.shape || []).forEach((x) => errors.add(`${at} ${x} (GitHub #8; checkbox.css follows the corner dial and stops short of a circle)`));
    (r.sharp || []).forEach((x) => errors.add(`${at} ${x}: no sharp corner where a hover or press layer shows (decision 0025); a joined fill keeps the option's own round corner on its layer (button-group.css)`));
    (r.nav || []).forEach((x) => errors.add(`${at} ${x}: the highlight is a rounded rectangle that holds the icon and the label (nav-bar.css; never give .s4-nav-pill its own corner)`));
    (r.loud || []).forEach((x) => errors.add(`${at} ${x}: a status is a tint (no data-tone, or success, warning, info, error; the accent tones draw as a wash); only the state that needs action now is warm`));
    (r.rows || []).forEach((x) => errors.add(`${at} ${x}`));   /* one selection language: rows in the strong neutral, filling in with State (decision 0124) */
    (r.viewId || []).forEach((x) => errors.add(`${at} ${x}: its link (#…) takes the page and the focus to that element instead of the view; give the element another id`));
    (r.allChip || []).forEach((x) => errors.add(`${at} ${x}: no chip for everything (decision 0070); give the set data-select="single" data-clearable, where none pressed is everything and pressing the pressed chip clears it`));
    r.filled.forEach((x) => warnings.add(`more than one filled button in an area: ${x}`));
    (r.screenSelected || []).forEach((x) => warnings.add(`${at} more than one accent selection on one screen at rest (decisions 0070, 0082: the navigation's selection is the one accent selection; others are neutral, as the Ink Track is): ${x}`));
    (r.screenFilled || []).forEach((x) => warnings.add(`${at} more than one filled action on one screen at rest (decision 0070: one filled main action; step the others down to elevated, no "All" chip pressed): ${x}`));
    (r.beside || []).forEach((x) => warnings.add(`${at} ${x} (decision 0085: the other actions in the main action's row or bar take data-color="neutral")`));
    ((r.sections || {}).errors || []).forEach((x) => errors.add(`${at} ${x} (decision 0106)`));   /* sections you can see: rows the tone of their surface, text touching what follows */
    ((r.sections || {}).warnings || []).forEach((x) => warnings.add(`${at} ${x} (decision 0106)`));
    for (const [text, at2, lang] of r.caseLabels || []) {
      const why = caseProblems(text, { lower: true, max: 8, lang }); if (!why.length) continue;
      warnings.add(/^en\b/i.test(lang) ? `label may not be Title Case: "${text}" (${at2})` : `label is in English Title Case in a page or part in "${lang}": "${text}" (${at2}); ${why[0]}`);
    }
  };
  (await p.evaluate(directionAudit, RTL.source)).forEach((x) => (x[3] ? warnings : errors).add(directionText(x)));
  await p.evaluate(knownClasses);
  /* a table worked in cell by cell (decision 0146) is looked at with a block of its cells picked: two rows, every column that is a field */
  const blocks = (on) => p.evaluate((on) => document.querySelectorAll('.s4-table[data-cells]').forEach((t) => {
    const d = t._s4data; if (!d || !d.block || !t.getClientRects().length || (on ? t.querySelector('[data-s4-in]') : !t.hasAttribute('data-s4-tried'))) return;
    const r = d.rows.filter((x, i) => d.view.indexOf(i) >= 0 && d.view.indexOf(i) < 2), f = d.c.visible().filter((c) => c.kind === 'field'); t.toggleAttribute('data-s4-tried', on);
    if (!on) d.block(); else if (r.length && f.length) d.block({ id: r[0][d.idKey], field: f[0].field }, { id: r[r.length - 1][d.idKey], field: f[f.length - 1].field });
  }), on);
  const silent = async () => { await blocks(true); try { return await p.evaluate(silentAudit); } finally { await blocks(false); } };
  const audited = async () => Object.assign(await p.evaluate(audit), await silent(), { sections: await sectionAudit(p) }, { dials: await p.evaluate(() => (window.S4 && S4.theme && S4.theme.audit ? S4.theme.audit() : [])), windows: await p.evaluate(windowAudit), edge: await p.evaluate(edgeAudit), hand: await handAudit(p), face: await faceAudit(p) });
  const pictures = async (where) => { (await pictureAudit(p)).forEach((x) => errors.add(`[${v.name}${where ? ', ' + where : ''}] low contrast ${x}`)); };
  await pictures();
  /* a control on a title (round 159): as the page and each view stand, and in the bar once Back is in it */
  const titles = async (where) => (await titleAudit(p)).forEach((x) => errors.add(`[${v.name}${where ? ', ' + where : ''}] ${x} (control on a title)`));
  await titles();
  (await sceneAudit(p)).forEach((x) => (x.kind === 'error' ? errors : warnings).add(`[${v.name}] ${x.text} (decision 0148)`));
  report(await audited());
  /* a focused table row's ring shows on all four sides, over pinned cells and the scroll-edge cue (issue 113) */
  if (!v.isMobile) { await p.keyboard.press('Shift'); (await p.evaluate(ringAudit)).forEach((x) => errors.add(`[${v.name}] ${x}`)); }
  /* every focus ring fades in with State, on the focused control or on the part it draws its ring on (decision 0110) */
  const rings = async (where) => { if (!v.isMobile) (await focusRingAudit(p)).forEach((x) => errors.add(`[${v.name}${where ? ', ' + where : ''}] ${x}`)); };
  await rings();
  const shot = join(OUT, `${label}-${v.name}.png`);
  await p.screenshot({ path: shot, fullPage: true });
  /* round 141: Chromium leaves the root's classic scrollbar off after a full-page picture until something lays the root
     out again, so the first motion after it showed the scrollbar coming back as a 15px shift of the whole page (a site page
     keeps no gutter): the root's overflow is laid out once more, as it was, before anything else is looked at */
  /* and every scroller inside it (round 152): their bars stayed away until something else laid them out, and were then said to be hidden */
  if (scrollbars) await p.evaluate(() => { const all = [document.documentElement, ...[...document.body.querySelectorAll('*')].filter((e) => (e.scrollHeight > e.clientHeight || e.scrollWidth > e.clientWidth) && /auto|scroll/.test(getComputedStyle(e).overflow))].map((e) => [e, e.hasAttribute('style'), e.style.overflow]); all.forEach(([e]) => { e.style.overflow = 'hidden'; }); void document.documentElement.offsetWidth; all.forEach(([e, had, o]) => { e.style.overflow = o; if (!had) e.removeAttribute('style'); }); void document.documentElement.offsetWidth; });
  await quiet(p);   /* the picture resizes the window under the page (1px wide for a moment): what that moved is back before main's edge is read (decision 0144) */
  /* app shell views that were hidden on load get the same audit (screenshots show the first view only) */
  const views = await p.evaluate(() => window.S4 && S4.app && document.querySelector('.s4-app') ? [...document.querySelectorAll('.s4-app .s4-view[data-view][hidden]')].map((x) => x.dataset.view) : []);
  if (process.env.S4_CHECK_DEBUG) console.log(`  (${v.name}: also checked views ${views.join(", ")})`);
  /* with scrollbars showing, a view switch that changes the page's height never shifts it sideways (decision 0127: the root
     keeps its gutter) */
  const edge = () => p.evaluate(() => { const m = document.querySelector('main, .s4-app-body') || document.body, r = m.getBoundingClientRect(); return [Math.round(r.right * 10) / 10, Math.round(r.left * 10) / 10]; });
  const edge0 = v.scrollbars && views.length ? await edge() : null;
  for (const name of views) {
    await p.evaluate((n) => S4.app.go(document.querySelector('.s4-app'), n), name);
    await quiet(p);
    await pictures(`view "${name}"`);
    report(await audited(), `view "${name}"`);
    await rings(`view "${name}"`);
    await titles(`view "${name}"`);
    if (edge0) { const e = await edge(); if (e[0] !== edge0[0] || e[1] !== edge0[1]) errors.add(`[${v.name}, view "${name}"] the page shifts sideways when the view changes (main's right edge ${edge0[0]} -> ${e[0]}px, left edge ${edge0[1]} -> ${e[1]}px): a scrollbar came or went. The root keeps its gutter (scrollbar-gutter: stable, base.css); don't set it to auto (decision 0127) (scroll shift)`); }
  }
  (await barAudit(p)).forEach((x) => errors.add(`[${v.name}] ${x} (control on a title)`));
  /* mid-motion (issue 70): the rail, dialogs, panels, menus, expands, accordions and pages frozen at 25, 50 and 75% */
  (await midMotion(p)).forEach((x) => errors.add(`[${v.name}] ${x}${/\(decision 0145\)/.test(x) ? '' : /\((snap|late|shape|affordance)\)/.test(x) ? ' (round 0067: what moves, moves with its motion)' : /\((text scales|size animated|not Emerge|wrong side)\)/.test(x) ? ' (decision 0091: glass comes out of its cause with Emerge; only its glass layer grows)' : /\(place\)/.test(x) ? ' (issue 193: a select\'s list hangs from its field)' : /\(re-wrap\)/.test(x) ? ' (decision 0072, issue 190: what changes size keeps its words where they are)' : /\(row jump\)/.test(x) ? ' (GitHub #20, decision 0072: a rail\'s rows glide with its edge, never jump)' : /\(switch clip\)/.test(x) ? ' (issue 192: Switch clips its views to the box they switch in)' : /\(leave together\)/.test(x) ? ' (decision 0153: words and glass leave as one)' : ': nothing may wrap or reflow while it moves (lay it out at its end size and clip or fade it)'}`));
  /* a button group's labels change under the pill, never recolored, their copies on their options mid-slide (decision 0112) */
  (await inkLabelAudit(p)).forEach((x) => errors.add(`[${v.name}] ${x} (decision 0112, and 0114 for the navigation: a label changes where the pill covers it)`));
  /* a popup a finger opens draws no ring on what it focuses (issue 201) */
  (await tapRing(p)).forEach((x) => errors.add(`[${v.name}] ${x} (issue 201, round 0061)`));
  (await p.evaluate(fabRest)).forEach((x) => errors.add(`[${v.name}] ${x} (issue 200)`));   /* after the FAB folded and unfolded */
  /* where a question appears: by its button, else the bottom card, never centred (decision 0090) */
  (await questionAudit(p)).forEach((x) => errors.add(`[${v.name}] ${x}`));
  /* where the cursor goes when something opens (decisions 0049, 0087) */
  (await cursorAudit(p)).forEach((x) => errors.add(`[${v.name}] ${x}`));
  /* nothing just changes: a toggle that swaps its words or icon moves with a pattern (decision 0093) */
  (await swapAudit(p)).forEach((x) => errors.add(`[${v.name}] ${x}`));
  /* the held slider thumb: a glass bar, solid where glass is solid, its number never rolling while held (decision 0093) */
  (await sliderAudit(p)).forEach((x) => errors.add(`[${v.name}] ${x}`));
  /* the held switch knob: on-size glass from press to arrival, solid at rest (decision 0097) */
  (await switchAudit(p)).forEach((x) => errors.add(`[${v.name}] ${x}`));
  /* what lies over content is glass: the selection bar floats, never docked (decision 0097) */
  (await floatAudit(p)).forEach((x) => errors.add(`[${v.name}] ${x}`));
  /* small glass in one family and hero figures with whole decimals (decision 0102) */
  (await figureAudit(p)).forEach((x) => errors.add(`[${v.name}] ${x}`));
  /* charts: every chart has its numbers as a table, and none is drawn by hand in fixed colors (decision 0118) */
  (await chartAudit(p)).forEach((x) => errors.add(`[${v.name}] ${x}`));
  /* pieces an app takes from Orion: a heading with an action, a week, a picture with a quiet tile (decision 0107) */
  { const r = await pieceAudit(p); r.errors.forEach((x) => errors.add(`[${v.name}] ${x}`)); r.warnings.forEach((x) => warnings.add(`[${v.name}] ${x}`)); }
  /* a phone has all the information: data-wide-only holds no control, heading or status (decision 0109) */
  (await fitAudit(p)).forEach((x) => errors.add(`[${v.name}] ${x}`));
  /* a website on a phone: 44px targets, fields of 16px or more (decision 0121) */
  if (v.isMobile) (await phoneAudit(p)).forEach((x) => errors.add(`[${v.name}] ${x}`));
  /* the browser's own parts (decision 0127): links in its blue, the tap flash, the autofill square, a page that scrolls behind a modal; titles, bubbles and native controls warn;
     the scrollbar's room, pill, contrast and corner with scrollbars showing, and the selection's colors (decision 0134) */
  { const r = await nativeAudit(p, { phone: !!v.isMobile, bars: !!v.scrollbars }); r.errors.forEach((x) => errors.add(`[${v.name}] ${x}`)); r.warnings.forEach((x) => warnings.add(x)); }
  /* what the page's scripts rendered counts as written (decision 0104): a pack whose parts a script draws once the page has loaded is used */
  if (lean) {
    const live = lean.needsOf(await p.evaluate(() => document.documentElement.outerHTML), lean.index);
    for (const pk of live.packs) { if (!lean.need.has(pk)) lean.need.add(pk); if (!lean.written.has(pk) && !lean.have.has(pk)) lean.rendered = Object.assign(lean.rendered || {}, { [pk]: live.why[pk] }); }
  }
  await ctx.close();
  return { errors, warnings };
}

/* the rest of what a person sees (sight.mjs): more widths, the page as it loads, and what its content costs to put in */
const SIDE = Math.max(1, Math.min(3, +process.env.S4_CHECK_JOBS || (availableParallelism ? availableParallelism() : cpus().length) - 1));   /* the two close looks and this one side by side; the tests, which run several checkers at once, set 1 */
const LOAD = [{ width: 390, height: 844 }, { width: 1280, height: 800 }], SHIFT = 0.05, READ = 1000, LAYOUTS = 12;
const fits = async (q) => { const r = Object.assign(await q.evaluate(audit), await q.evaluate(silentAudit)); return [...r.overflow.map((t) => 'sideways scroll: ' + t), ...['broken', 'clipped', 'overfull'].flatMap((k) => (r[k] || []).map((t) => WORDS[k](t)))]; };
async function lookAround(url, browser) {
  const errors = new Set(), warnings = new Set(), notes = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' });   /* no motion: only where things land is judged */
  const p = await ctx.newPage(); await arm(p); const res = await p.goto(url, { waitUntil: 'load' }); await quiet(p);
  const written = ((/<body[\s\S]*/i.exec(res ? await res.text().catch(() => '') : '') || [''])[0].replace(/<(script|style|template|svg)\b[\s\S]*?<\/\1>/gi, '').replace(/<[^>]*>/g, ' ').match(/[A-Za-z]{3,}/g) || []).length;   /* the words in the page's own markup */
  await p.evaluate(knownClasses);
  const read = await p.evaluate(() => { const e = performance.getEntriesByName('first-contentful-paint')[0]; return e ? Math.round(e.startTime) : 0; });
  const views = await p.evaluate(() => window.S4 && S4.app && document.querySelector('.s4-app') ? [...document.querySelectorAll('.s4-app .s4-view[data-view][hidden]')].map((x) => x.dataset.view) : []);
  const found = new Map();
  for (const [w, view, x] of await widthsAudit(p, fits, views)) {
    const key = (view || '') + '|' + x.replace(/\d+(\.\d+)?px/g, '');
    if (found.has(key)) { if (!found.get(key).widths.includes(w)) found.get(key).widths.push(w); } else found.set(key, { widths: [w], view, x });
  }
  for (const f of found.values()) errors.add(`[${f.widths.join(', ')} wide${f.view ? `, view "${f.view}"` : ''}] ${f.x}`);
  const m = await mountAudit(p, browser).catch(() => null);
  await ctx.close();
  /* the page as a first visit has it, on a phone and on a desktop */
  let shift = 0, waits = false;
  for (const viewport of LOAD) {
    const c = await browser.newContext({ viewport }), r = await loadAudit(c, url); await c.close();
    shift = Math.max(shift, r.shift); if (!r.words) waits = true;
    if (r.shift > SHIFT) errors.add(`[${viewport.width} wide] the page moves while it loads: a layout shift of ${r.shift.toFixed(2)} (${SHIFT} at most), mostly when its scripts arrive: ${r.moved}. Keep the place of what a script fills or shows (its rows written in the markup, a min-block-size, a skeleton of the same size), so nothing a person has begun to read jumps${r.board && viewport.width >= 1200 ? '. This page has a board, which folds the navigation rail once its script runs: write data-rail="collapsed" on <html>, or data-expand="off" on the rail, and the rail is drawn folded from the first paint' : ''} (load shift)`);
  }
  if (waits && written > 5) warnings.add('the page has words in its markup but shows none of them until its scripts have come: a script in the head without defer, or styles that hide the page, hold back the first words; put scripts at the end of the body or give them defer (late words)');
  if (read > READ) warnings.add(`the first words can be read after ${read} ms, with every file already on this machine (${READ} at most): all of it is work the page does before it draws itself; draw first, then do the rest (late words)`);
  if (m && m.worst && m.worst.count > LAYOUTS) errors.add(`putting the page's content in again, ${m.worst.at}${m.worst.name ? ` (${m.worst.name})` : ''} makes the browser lay the page out ${m.worst.count} times before the script is done (${LAYOUTS} at most): it reads a size right after something was written, once for each copy, so a view with many of them is slow to open. Read every size first, then write (S4.util.measure does both in order) (decision 0144) (mount cost)`);
  notes.push(`first words after ${waits ? `${read} ms, and only once the scripts have come` : `${read} ms`}; load shift ${shift.toFixed(2)}${m ? `; its content put in again: ${m.layouts} forced layout${m.layouts === 1 ? '' : 's'}${m.orion ? `, ${m.orion} by Orion's own parts` : ''}` : ''}`);
  return { errors, warnings, notes };
}

/* 2. the browser checks: the page as a 390px dark phone and a 1280px light desktop */
async function browserPass(r, browser, barsBrowser) {
  const { page, label, errors, warnings, lean } = r;
  /* serve from the filesystem root so ../ links resolve as they do on disk (localhost only, for this run) */
  const abs = resolve(page), fsRoot = parse(abs).root;
  const url = /^https?:/.test(page) ? page : `${(await serve(fsRoot)).base}/${abs.slice(fsRoot.length).split(sep).map(encodeURIComponent).join('/')}`;
  const parts = [...VIEWS.map((v) => () => lookClosely(v, url, label, lean, browser, barsBrowser)), () => lookAround(url, browser),
    ...(cli.has('--desktop') ? [() => desktopAudit(barsBrowser, url, async (q) => { await q.evaluate(knownClasses); return fits(q); }, (q, w) => q.screenshot({ path: join(OUT, `${label}-${w}-desktop.png`) }))] : [])];
  const found = new Array(parts.length); let next = 0;
  await Promise.all(Array.from({ length: SIDE }, async () => { while (next < parts.length) { const i = next++; found[i] = await parts[i](); } }));
  for (const f of found) { f.errors.forEach((x) => errors.add(x)); f.warnings.forEach((x) => warnings.add(x)); r.notes = [...(r.notes || []), ...(f.notes || [])]; }
  if (lean) {
    for (const [pk, why] of Object.entries(lean.rendered || {})) errors.add(`lean bundle: the page renders ${why.slice(0, 3).join(', ')} once it has loaded but does not link orion.${pk}.min.css and orion.${pk}.min.js (decision 0104)`);
    for (const pk of lean.have) if (pk !== 'core' && !lean.need.has(pk)) warnings.add(`lean bundle: orion.${pk}.min.* is linked but nothing on the page uses it, written or rendered by a script (decision 0104)`);
  }

}

const runs = pages.map(staticPass);
let browser = null, barsBrowser = null, skipped = null;
if (STATIC) skipped = 'asked';
else {
  /* playwright or playwright-core, and Playwright's own Chromium or any other installed one (GitHub #4; browser.mjs) */
  const pw = await loadPlaywright();
  if (!pw) skipped = 'Playwright is not installed (neither playwright nor playwright-core can be imported)';
  else {
    try {
      browser = await launchChromium(pw.chromium, launchOptions('chromium'));   /* LCD text off: text is drawn alike at rest and mid-motion (issue 143) */
      barsBrowser = await launchChromium(pw.chromium, launchOptions('chromium', { scrollbars: true }));   /* the 1280 pass shows scrollbars (decision 0127) */
    } catch (e) {
      if (browser) await browser.close().catch(() => {});
      browser = null;
      const why = String((e && e.message) || e).split('\n').map((l) => l.replace(/^[\s║╔╚═]+|[\s║╗╝═]+$/g, '')).filter((l) => l && !/^(browserType\.launch:\s*)?$/.test(l))[0] || 'it did not start';
      skipped = `no Chromium could be started (${why.replace(/^browserType\.launch:\s*/, '').slice(0, 160)})`;
    }
  }
}
let errorCount = 0, warnCount = 0;
for (const r of runs) {
  const { page, label, errors, warnings } = r;
  if (browser && !r.lost) await browserPass(r, browser, barsBrowser);
  else if (r.html != null) {
    /* a stylesheet or script that is not there: the browser pass says it failed to load. A server's own paths (/app.css) and a template's holes are not looked for */
    for (const [, src] of r.html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(?:link\b(?=[^>]*\brel=["']?stylesheet)[^>]*?\shref|script\b[^>]*?\ssrc)=["']?([^"'\s>]+)/gi)) if (!/^([a-z][\w+.-]*:|\/|#)|[{}<>$%]/i.test(src) && !existsSync(resolve(dirname(resolve(page)), decodeURI(src.split(/[?#]/)[0])))) warnings.add(`the page links ${src}, which is not there: what is in it was not read`);
    directionMarkup(r.html).forEach((x) => (x.warn ? warnings : errors).add(x.text));
    markupAudit(resolve(page), r.html).forEach((x) => (x.warn ? warnings : errors).add(x.text));   /* unknown classes and icons, read from the markup (the browser pass reads them as rendered) */
    if (r.lean) for (const pk of r.lean.have) if (pk !== 'core' && !r.lean.need.has(pk)) warnings.add(`lean bundle: orion.${pk}.min.* is linked but nothing the page or its own scripts write uses it (the browser pass also counts what a script renders; decision 0104)`);
  }

  console.log(`\n${page}`);
  const unread = r.html == null && !r.lost && !browser;
  if (!errors.size && !warnings.size && !unread) console.log('  ✓ no problems found');
  for (const e of errors) console.log('  ✗ ' + e);
  for (const w of warnings) console.log('  ! ' + w);
  for (const n of r.notes || []) console.log('  ' + n);
  if (browser && !r.lost) console.log(`  screenshots: ${join(OUT, label)}-390-dark.png, ${label}-1280-light.png${cli.has('--desktop') ? `, and one of each desktop size, ${label}-<width>-desktop.png` : ''}`);
  else if (unread) console.log('  not read: a page at an address is only checked in the browser');
  errorCount += errors.size; warnCount += warnings.size;
}
if (browser) { await browser.close(); await barsBrowser.close(); }
for (const { srv } of servers.values()) srv.close();
console.log(`\n${errorCount} error(s), ${warnCount} warning(s).${errorCount ? ' Fix the errors and run it again.' : ''}`);
if (errorCount || warnCount) console.log('Each message names its decision; what the checker checks, and which reference holds each rule: references/checker.md (the Orion skill).');
/* the browser checks that did not run, and how to run them (one line; nothing is downloaded: browser.mjs) */
if (skipped) console.log(`\n${skipped === 'asked' ? 'Static checks only (--static)' : `Browser checks not run: ${skipped}`}. Skipped: ${BROWSER_CHECKS}. ${skipped === 'asked' ? 'Run it without --static where a Chromium is installed for those.' : 'They need Playwright (playwright or playwright-core) and a Chromium it can start: pass --chromium=<path> or set S4_CHROMIUM to one installed here, or run the checker where one is (as CI does); the static checks above ran.'}`);
process.exit(errorCount ? 1 : skipped && skipped !== 'asked' ? 3 : 0);
