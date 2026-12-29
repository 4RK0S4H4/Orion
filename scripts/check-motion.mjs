#!/usr/bin/env node
/* One motion philosophy (decision 0046): every transition and animation in Orion names one of the motion patterns.
   This check rejects anything off-pattern:
     CSS  - a transition or animation may only take its timing from a pattern token (--s4-motion-<pattern>), and only
            for the properties that pattern is for; `all`, raw durations, easings and spring tokens are refused;
          - a repeating animation is the Loop pattern: a --s4-*-cycle duration, switched off under reduced motion;
          - @keyframes may only change what their pattern allows.
     JS   - components never call element.animate(), pick a spring or write a transition by hand: they call
            S4.transition.<pattern>() (only core.js and motion.js may animate).
          - nothing turns over flat (rotateX, rotateY, perspective, an upside-down scale; scaleX(-1) for right-to-left stays): Bend turns in the plane (issue 191);
     Scroll - what the scroll leads (the scene pack, decision 0148) has a view timeline, is off with less motion, and its keyframes
            change transform and opacity alone; tests/fixtures/bad-scroll-led.css must fail on every run.
     Docs - every pattern token is described in docs/foundations/motion.md and used somewhere.
     Speed - a :has() selector names its subject and its last part (decision 0126: one that names nothing restyles whole subtrees).
     Speed - a :has() on a large container is the rule's last part (decision 0138: ".app:has(…) .row" restyles every row at any change).
     Speed - no :has() on html, :root or body over their descendants (decision 0127: the whole page under every :has() change).
     Parts - no component writes scrollbar-color or a scrollbar-width but none (decision 0134: it turns Orion's scrollbar off).
   Covers components/, demo/, templates/, the hub and the review lab kit (the tokens page plays raw springs on purpose). No dependencies. */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
/* --_s4-bar: the scrollbar's paint, a registered color its thumb reads (decision 0134, base.css): a color, so State */
const COLOR = ['background-color', 'color', 'opacity', 'box-shadow', 'border-color', 'outline-color', 'fill', 'stroke', '--_s4-bar'];
/* Ink moves a fill, an ink or a highlight from one place to the next by transform alone: a moving size or edge lays the page
   out on every frame (decision 0126, GitHub #34; the sliding highlights are moving windows, base.css) */
const PLACE = ['transform', 'translate', 'scale', 'rotate'];
export const PATTERNS = {
  state: COLOR,
  ink: PLACE,
  'ink-calm': PLACE.concat('stroke-dasharray', 'stroke-dashoffset'),
  morph: ['border-radius', 'padding', 'margin', 'width', 'inline-size', 'max-width', 'transform', 'gap'],
  'morph-calm': ['inline-size', 'width', 'transform', 'grid-template-columns'],
  bend: ['transform', 'rotate'],
  'reveal-content': ['opacity', 'transform'],
  /* Emerge (decision 0091): the glass layer grows by transform and fades; its content fades in rising. Never a size. */
  emerge: ['transform', 'opacity'],
  'emerge-calm': ['transform', 'opacity'],
  'emerge-content': ['opacity', 'transform'],
  /* Switch (sibling views): the views slide on the ink spring and fade in (GitHub #3: a token for CSS-only apps). */
  switch: ['transform', 'translate'],
  'switch-fade': ['opacity'],
};
/* tokens in motion.css that are not a pattern: Loop's easing and the hover delay (GitHub #16), each read by its owner */
const NOT_PATTERNS = { loop: null, 'hover-delay': 'components/tooltip/tooltip.js', 'emerge-delay': 'components/motion/motion.js', lead: 'components/motion/motion.js', linger: 'components/app/app.js' };
const LOOP_EASING = ['linear', 'ease-in-out', 'var(--s4-motion-loop)'];
const problems = [];
const SCROLL_LED = 'tests/fixtures/bad-scroll-led.css';   /* the known-bad scene stylesheet every full run reads too */
const SCENE = /(^|\/)(components\/scene\/scene\.css|components\/orion\.scene\.min\.css|tests\/fixtures\/bad-scroll-led\.css)$/;
/* the containers that hold much: the page, the shell's parts, and the collections */
/* parts a page holds few of: a :has() may stand before them */
const FEW = /^(legend|\[aria-current\]|\[data-(today|s4-in-range|color="?error"?)\]|\.s4-(code-field-slot|site-nav|slider-(handle|label|value)))(?![\w-])/;
const LARGE = /(^|[\s(,>+~])(html|body|main|table|thead|tbody|ul|ol)(?![\w-])|:root(?![\w-])|\.s4-(app|app-body|content|view|subpage|split|split-pane|pane|list|table|table-wrap|nav-rail|nav-rail-items|nav-bar|tree|board|card|dialog|bottom-sheet|side-sheet|toolbar|inspector|site-section)(?![\w-])/;
/* the focus ring's beat (decision 0110): --_fi is a pattern token while a person is on the keyboard, unset otherwise; it
   counts as the pattern base.css gives it, and nothing else */
const FI = (readFileSync(join(root, 'components/base/base.css'), 'utf8').match(/--_fi:\s*var\(--s4-motion-([a-z-]+)\)/) || [])[1] || 'none';
const bad = (file, line, msg) => problems.push(`${file}:${line}  ${msg}`);
const lineOf = (text, i) => text.slice(0, i).split('\n').length;
function topSplit(t, ch) { const out = []; let d = 0, cur = ''; for (const c of t) { if (c === '(' || c === '[') d++; if (c === ')' || c === ']') d--; if (c === ch && !d) { out.push(cur); cur = ''; } else cur += c; } out.push(cur); return out; }
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
const used = new Set();

function checkCss(file, raw, offset = 0) {
  const css = strip(raw);
  const at = (i) => lineOf(css, i) + offset;
  for (const m of css.matchAll(/(?<![\w-])(transition|animation)(-[a-z-]+)?\s*:\s*([^;{}]+)/g)) {
    const [, kind, long, valueRaw] = m, value = valueRaw.trim().replace(/\s+/g, ' ');
    /* moved by the scroll (decision 0148): in the scene pack only, an animation may be "<name> linear both" when the same rule
       gives it a view timeline (it then has no time of its own: the reader's scroll is its clock), and only where a person has
       not asked for less motion */
    if (SCENE.test(file)) {
      if (css[m.index - 1] === '(') continue;   /* @supports (animation-timeline: …) */
      const rule = css.slice(css.lastIndexOf('{', m.index) + 1, css.indexOf('}', m.index));
      if (/^-(timeline|range)$/.test(long || '')) { if (!/animation:\s*[\w-]+ linear both/.test(rule)) bad(file, at(m.index), `${kind}${long} without "animation: <name> linear both" in the same rule`); continue; }
      if (!long && /^[\w-]+ linear both$/.test(value)) {
        if (!/animation-timeline:\s*(view\([^)]*\)|--s4-[\w-]+)/.test(rule)) bad(file, at(m.index), `animation "${value}" has no view timeline in the same rule: without one it plays by itself, off-pattern`);
        const before = css.slice(0, m.index), open = Math.max(before.lastIndexOf('prefers-reduced-motion: no-preference'), before.lastIndexOf('prefers-reduced-motion:no-preference')), depth = open < 0 ? 0 : [...before.slice(open)].reduce((d, c) => d + (c === '{' ? 1 : c === '}' ? -1 : 0), 0);
        if (open < 0 || depth < 1) bad(file, at(m.index), `animation "${value}" is outside prefers-reduced-motion: no-preference`);
        continue;
      }
      if (/^none( ?!important)?$/.test(value)) continue;
    }
    if (long) {
      if (long === '-timing-function' && kind === 'animation' && LOOP_EASING.includes(value)) continue;   /* inside a loop's keyframes */
      if (/^-(name|play-state|fill-mode|delay|behavior|property)$/.test(long) && !/\d(ms|s)\b/.test(value.replace(/var\([^)]*\)/g, ''))) continue;
      bad(file, at(m.index), `${kind}${long}: set the whole ${kind} with a pattern token instead (${value})`); continue;
    }
    if (value === 'none' || value === 'inherit') continue;
    if (kind === 'transition') {
      for (const part of value.split(/,(?![^(]*\))/).map((x) => x.trim())) {
        const mm = part.match(/^((?:--_)?[a-z][a-z0-9-]*) var\(--s4-motion-([a-z-]+)\)$/);
        if (!mm) { bad(file, at(m.index), `transition "${part}" is off-pattern: write "<property> var(--s4-motion-<pattern>)"`); continue; }
        const [, prop, pat] = mm;
        if (!PATTERNS[pat]) { bad(file, at(m.index), `unknown motion pattern "${pat}"`); continue; }
        used.add(pat);
        if (!PATTERNS[pat].includes(prop)) bad(file, at(m.index), `"${prop}" does not belong to the ${pat} pattern (${PATTERNS[pat].join(', ')})`);
      }
    } else {
      const loop = /\binfinite\b/.test(value);
      if (loop) {
        used.add('loop');
        const rest = value.replace(/\binfinite\b/, '').trim().split(' ');
        const dur = rest.find((x) => /^var\(--s4-[a-z-]*(cycle|spin)\)$/.test(x));
        const ease = rest.filter((x) => x !== dur).slice(1).join(' ');
        if (!dur) bad(file, at(m.index), `a repeating animation is a Loop: its duration must be a --s4-*-cycle token (${value})`);
        if (!LOOP_EASING.includes(ease)) bad(file, at(m.index), `Loop easing must be one of ${LOOP_EASING.join(', ')} (${value})`);
      } else {
        const mm = value.replace(/var\(--_fi\)/, 'var(--s4-motion-' + FI + ')').match(/^([\w-]+) var\(--s4-motion-([a-z-]+)\)( (both|backwards|forwards))?$/);
        if (!mm || !PATTERNS[mm[2]]) bad(file, at(m.index), `animation "${value}" is off-pattern: write "<name> var(--s4-motion-<pattern>)"`);
        else used.add(mm[2]);
      }
    }
  }
  /* Parts (decision 0134): in Chromium any scrollbar-color, or a scrollbar-width other than none, turns Orion's scrollbar off
     for that element (and scrollbar-color for everything inside it); a component never writes one (base.css draws every
     scrollbar; rows that scroll sideways hide theirs with scrollbar-width: none) */
  if (file.startsWith('components/') || only.length) for (const m of css.matchAll(/(?<![\w-])(scrollbar-color\s*:(?!\s*auto\b)[^;{}]+|scrollbar-width\s*:(?!\s*none\b)[^;{}]+)/g)) {
    if (/^components\/(base\/base\.css|orion\.tokens\.min\.css)$/.test(file)) continue;   /* Firefox's own paint, behind @supports not selector(::-webkit-scrollbar) */
    bad(file, at(m.index), `${m[1].trim()}: turns Orion's scrollbar off in Chromium (and scrollbar-color inside it too); base.css draws every scrollbar, a row that scrolls sideways hides its own with scrollbar-width: none (decision 0134)`);
  }
  /* what the scroll leads moves by transform and opacity alone, in its first keyframe and in every other (decision 0148) */
  if (SCENE.test(file)) for (const led of new Set([...css.matchAll(/(?<![\w-])animation:\s*([\w-]+) linear both/g)].map((m) => m[1]))) {
    const frames = [...css.matchAll(new RegExp(`@keyframes ${led}\\s*\\{((?:[^{}]*\\{[^{}]*\\})*)`, 'g'))];
    if (!frames.length) bad(file, 1, `the scroll leads "${led}", and no @keyframes of that name is in this file`);
    for (const k of frames) for (const step of k[1].matchAll(/\{([^{}]*)\}/g)) for (const d of topSplit(step[1], ';')) {
      const prop = d.split(':')[0].trim();
      if (prop && !/^(transform|opacity)$/.test(prop)) bad(file, at(k.index), `@keyframes ${led} changes "${prop}": what the scroll leads moves by transform and opacity alone (decision 0148)`);
    }
  }
  for (const m of css.matchAll(/var\(--(md-sys|s4)-motion-spring-[a-z-]+\)/g)) bad(file, at(m.index), `${m[0]}: components use pattern tokens (--s4-motion-<pattern>), not springs`);
  for (const m of css.matchAll(/\bcubic-bezier\(|\bsteps\(/g)) bad(file, at(m.index), `${m[0]}…): no hand-made easings`);
  /* Bend (issue 191): an icon turns in the plane; a flip that flattens it (rotateX, rotateY, a vertical scale of -1, a
     perspective) reads as a sheet of paper turning edge-on. Chevrons swing their arms at the hinge (--s4-bend). */
  /* Speed (decision 0126): a :has() subject, and the part a :has() selector ends in, name something (a tag, a class, an
     attribute, a state). In Chromium every :has() shares one set of what to restyle when something under a subject changes;
     one part that names nothing (*, a bare :not()) puts every element in it, so a tap restyles whole subtrees. */
  for (const m of css.matchAll(/(^|[{}])([^{}@]*:has\([^{}]*)\{/g)) {
    for (const sel of topSplit(m[2], ',')) {
      if (!sel.includes(':has(')) continue;
      const parts = topSplit(sel.trim().replace(/\s*([>+~])\s*/g, ' $1').replace(/\s+/g, ' '), ' ').map((x) => x.replace(/^[>+~]/, '')).filter(Boolean);
      const hasAt = parts.findIndex((c) => c.includes(':has('));
      const nameless = parts.filter((c, i) => (i === hasAt || i === parts.length - 1) && !(c.replace(/:has\(.*$/, '').replace(/:(not|where)\([^)]*\)/g, '').replace(/::[\w-]+$/, '').replace(/^\*/, '')));
      if (nameless.length) bad(file, at(m.index + m[1].length), `${sel.trim().slice(0, 120)}: a :has() selector whose subject or last part names nothing (${nameless.join(', ')}) makes every :has() change restyle whole subtrees; name a tag, class, attribute or state, or have the script set an attribute (decision 0126)`);
      /* and a container that holds much is only ever the rule's last part (decision 0138): with ".app:has(…) .row", any change
         under it looks again at everything any :has() rule names there (a click in an app of 8,000 elements restyled 2,000,
         a tick in a table 6,500). The container sets a property and what is inside reads it, or a script sets an attribute.
         Rows, fields and controls are small and may do it. */
      const big = parts.slice(0, -1).find((c) => c.includes(':has(') && LARGE.test(c.slice(0, c.indexOf(':has('))));
      if (big) bad(file, at(m.index + m[1].length), `${sel.trim().slice(0, 120)}: a :has() on a large container (${big.slice(0, big.indexOf(':has('))}) that styles what is inside it: any change in it restyles every icon, row and cell; end the rule at the container, set a custom property there and read it inside, or have the script set an attribute (decision 0138)`);
      /* and even on a small part, what follows a :has() is something a page holds few of (decision 0138): once an app writes one
         .s4-app:has(…) .x of its own, any change in the app restyles everything that any :has() rule here ends in (a click in a
         real app restyled every icon, row, chip and button, 2,600 elements instead of 800). A state of an input before its part
         is input:checked ~ .part; anything else is a custom property set by the :has() and read by the part. */
      const lastPart = parts[parts.length - 1], sibling = /[+~]\s*[^\s>+~]*$/.test(sel.trim());
      if ((/^components\/.*\.css$/.test(file) || only.length) && !big && hasAt >= 0 && hasAt < parts.length - 1 && !(sibling && hasAt === parts.length - 2) && !FEW.test(lastPart)) bad(file, at(m.index + m[1].length), `${sel.trim().slice(0, 120)}: a :has() before the rule's last part (${lastPart}): an app with one :has() of its own on the shell then restyles every one of them at any change; write input:state ~ part, or set a custom property in the :has() rule and read it in the part (decision 0138)`);
      /* and never styling the root or body itself by a :has() over their descendants (decision 0127): the browser tries it on
         every recalculation and every element then sits under that subject, so any change under any :has() argument restyles
         there; a child chain (html:has(> body > .x)) stays at its depth, and body:has(.x) .y is tried only where .y is */
      const subj = hasAt < 0 || hasAt !== parts.length - 1 ? '' : parts[hasAt].replace(/^:(where|is)\(/, '');
      if (/^(html|:root|body)(?![\w-])/.test(subj) && /:has\(\s*[^>\s]/.test(subj)) bad(file, at(m.index + m[1].length), `${sel.trim().slice(0, 120)}: a :has() on the root or body over its descendants puts the whole page under every :has() change (a tap restyled about a hundred elements three times); have the script set an attribute on <html> (decisions 0126, 0127)`);
    }
  }
  for (const m of css.matchAll(/\b(rotateX|rotateY|perspective)\(|\bscaleY\(\s*-|\bscale\(\s*-?[\d.]+\s*,\s*-|\bscale\s*:\s*-?[\d.]+\s+-/g)) bad(file, at(m.index), `${m[0]}…: an icon that turns never flattens (no rotateX, rotateY, perspective or an upside-down scale); a chevron bends at its hinge with --s4-bend: 1 (Bend, issue 191)`);
}
function checkJs(file, raw, offset = 0) {
  const js = raw.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"])\/\/[^\n]*/g, '$1');
  const rules = [
    [/\.animate\(/g, 'animate() by hand: call S4.transition.<pattern>() instead'],
    [/S4\.motion\.spring\(/g, 'picking a spring by hand: call S4.transition.<pattern>() instead'],
    [/\.style\.(transition|animation)\w*\s*=(?!\s*['"](none)?['"])/g, 'a transition written in script: use a pattern token in the stylesheet'],
    [/requestAnimationFrame\([^)]*\)[^\n]*(opacity|transform)/g, 'hand-rolled animation frame motion'],
    /* decision 0091: every glass entrance is Emerge, out of its cause; the old names are aliases for apps only */
    [/S4\.transition\.(pop|follow|rise|tip|drop|unfold|slide|containerTransform)\(/g, 'a glass entrance that is not Emerge: S4.transition.$1 is an old name; call S4.transition.emerge(el, { open, from }) with the element or edge it comes out of (decision 0091)'],
  ];
  for (const [re, msg] of rules) for (const m of js.matchAll(re)) bad(file, lineOf(js, m.index) + offset, msg.replace('$1', m[1] || ''));
}
function checkHtml(file, html) {
  for (const m of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) checkCss(file, m[1], lineOf(html, m.index) - 1);
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) checkJs(file, m[1], lineOf(html, m.index) - 1);
  for (const m of html.matchAll(/style="[^"]*(transition|animation)[^"]*"/g)) checkCss(file, m[0].slice(7, -1), lineOf(html, m.index) - 1);
}

const ENGINE = ['components/core/core.js', 'components/motion/motion.js'];
const GENERATED = /(^|\/)(orion(\.(site|core|data|commands|desktop|direct|inputs|sitekit))?(\.min)?\.(css|js)|icons(-[\w-]+)?\.js|m3color\.js|tokens\.css)$/;   /* generated copies of sources this check reads */
function walk(dir, out = []) {
  if (!existsSync(join(root, dir))) return out;
  for (const f of readdirSync(join(root, dir))) {
    const rel = dir + '/' + f;
    if (statSync(join(root, rel)).isDirectory()) walk(rel, out); else out.push(rel);
  }
  return out;
}
/* explore/ holds old review labs (history, not the system); the lab kit that new labs share is checked */
const KIT = ['explore/lib/review.css', 'explore/lib/review.js', 'explore/lib/scrub.js', 'explore/lib/phone-review.js'].filter((f) => existsSync(join(root, f)));
const files = ['index.html'].concat(walk('components'), walk('demo'), walk('templates'), KIT)
  .filter((f) => !GENERATED.test(f) && !ENGINE.includes(f) && f !== 'components/motion/motion.css');
/* node scripts/check-motion.mjs page.html …: only those files (the checker proofs run it on tests/fixtures) */
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (only.length) {
  for (const f of only) { const t = readFileSync(f, 'utf8'); if (f.endsWith('.css')) checkCss(f, t); else if (f.endsWith('.js')) checkJs(f, t); else checkHtml(f, t); }
  if (problems.length) { console.error('Motion check failed:\n' + problems.map((p) => '  x ' + p).join('\n')); process.exit(1); }
  console.log(`Motion on pattern: ${only.length} file(s).`); process.exit(0);
}
let n = 0;
for (const f of files) {
  const t = () => readFileSync(join(root, f), 'utf8');
  if (f.endsWith('.css')) { checkCss(f, t()); n++; } else if (f.endsWith('.js')) { checkJs(f, t()); n++; } else if (f.endsWith('.html')) { checkHtml(f, t()); n++; }
}
/* the known-bad scene stylesheet must fail, once for each fault in it, and its good keyframes must not */
{ const before = problems.length; checkCss(SCROLL_LED, readFileSync(join(root, SCROLL_LED), 'utf8')); const got = problems.splice(before);
  for (const want of ['bad-led-size changes "block-size"', 'bad-led-blur changes "filter"', '"bad-led-gone", and no @keyframes']) if (!got.some((p) => p.includes(want))) bad(SCROLL_LED, 1, `the known-bad stylesheet did not fail the check: ${want}`);
  if (got.length !== 3) bad(SCROLL_LED, 1, `the known-bad stylesheet fails ${got.length} times, not 3`); }
/* the pattern tokens, the checker's list and the motion page must agree */
const tokenCss = readFileSync(join(root, 'components/motion/motion.css'), 'utf8');
const defined = [...tokenCss.matchAll(/^\s*--s4-motion-([a-z-]+):/gm)].map((m) => m[1]);
const doc = readFileSync(join(root, 'docs/foundations/motion.md'), 'utf8');
const engine = readFileSync(join(root, 'components/motion/motion.js'), 'utf8');
for (const p of defined) if (new RegExp(`timing\\([^)]*'${p}'|'${p}' : '|: '${p}'`).test(engine)) used.add(p);   /* read by S4.transition (Emerge, Switch) */
for (const p of defined) {
  if (p in NOT_PATTERNS) { if (NOT_PATTERNS[p] && !readFileSync(join(root, NOT_PATTERNS[p]), 'utf8').includes('--s4-motion-' + p)) bad('components/motion/motion.css', 1, `--s4-motion-${p} is not read by ${NOT_PATTERNS[p]}`); if (!doc.includes('--s4-motion-' + p)) bad('docs/foundations/motion.md', 1, `--s4-motion-${p} is not described`); continue; }
  if (!PATTERNS[p]) bad('components/motion/motion.css', 1, `--s4-motion-${p} is not in the checker's pattern list`);
  if (!doc.includes('--s4-motion-' + p)) bad('docs/foundations/motion.md', 1, `--s4-motion-${p} is not described`);
  if (!used.has(p)) bad('components/motion/motion.css', 1, `--s4-motion-${p} is not used by any component: remove it or use it`);
}
for (const p of Object.keys(PATTERNS)) if (!defined.includes(p)) bad('scripts/check-motion.mjs', 1, `pattern ${p} has no token in components/motion/motion.css`);
const api = readFileSync(join(root, 'components/motion/motion.js'), 'utf8');
for (const fn of ['reveal', 'emerge', 'scrim', 'sharedAxis', 'enter', 'move', 'fade']) {
  if (!new RegExp('\\b' + fn + ':').test(api)) bad('components/motion/motion.js', 1, `S4.transition.${fn} is missing`);
  if (!doc.includes('S4.transition.' + fn)) bad('docs/foundations/motion.md', 1, `S4.transition.${fn} is not described`);
}

/* Motion energy (data-energy, S4.theme({ energy })): the same patterns with other amounts, never a new pattern.
   - motion.css energy blocks re-declare only Ink, Emerge, Morph and Bend, and only with springs of their own energy;
   - calm springs never overshoot, lively ones overshoot a little (at most 7%), and every one is 0ms under reduced motion;
   - in motion.js energy only scales travel (Emerge and Switch read their springs from the tokens). */
const T = JSON.parse(readFileSync(join(root, 'tokens/tokens.json'), 'utf8')).tokens;
const overshoot = (name) => { const m = (T[name]?.description || '').match(/overshoot ([\d.]+)%/); return m ? +m[1] : null; };
let energySprings = 0;
for (const m of tokenCss.matchAll(/:where\(\[data-energy="(\w+)"\][^)]*\)\s*\{([^}]*)\}/g)) {
  const [, level, body] = m;
  for (const d of body.matchAll(/--(?:s4-motion-|_)([a-z-]+):\s*var\((--[\w-]+)-duration\) var\((--[\w-]+)\)/g)) {
    const [, pat, durOf, spring] = d;
    if (!['liquid', 'morph'].includes(pat)) bad('components/motion/motion.css', 1, `energy ${level} may not change ${pat} (only --_liquid, the spring of ink, emerge, switch and bend, and --_morph)`);
    if (durOf !== spring) bad('components/motion/motion.css', 1, `energy ${level}: ${pat} mixes ${durOf} with ${spring}`);
    const o = overshoot(spring);
    if (o === null) { bad('components/motion/motion.css', 1, `energy ${level}: ${spring} is not a spring token`); continue; }
    energySprings++;
    if (level === 'calm' && (o > 0 || !/-calm$/.test(spring))) bad('components/motion/motion.css', 1, `energy calm: ${spring} must be a -calm spring with no overshoot (${o}%)`);
    if (level === 'lively' && (!/-lively$/.test(spring) || o > 7)) bad('components/motion/motion.css', 1, `energy lively: ${spring} must be a -lively spring with at most 7% overshoot (${o}%)`);
  }
}
for (const [name, t] of Object.entries(T)) {
  if (!/^--s4-motion-spring-[a-z-]+-(calm|lively)-duration$/.test(name)) continue;
  if (t.modes?.['reduced-motion'] !== '0ms') bad('tokens/src/motion.tokens.json', 1, `${name} must be 0ms under reduced motion`);
  const o = overshoot(name.replace(/-duration$/, ''));
  if (/-calm-/.test(name) && o > 0) bad('tokens/src/motion.tokens.json', 1, `${name.replace(/-duration$/, '')} is calm but overshoots ${o}%`);
  if (/-lively-/.test(name) && o > 7) bad('tokens/src/motion.tokens.json', 1, `${name.replace(/-duration$/, '')} overshoots ${o}% (7% at most)`);
}
const table = api.match(/var ENERGY = \{([\s\S]*?)\};/);
if (!table) bad('components/motion/motion.js', 1, 'the ENERGY table is missing');
else {
  const lively = table[1].match(/lively:[^\n]*spring: \{([^}]*)\}/);
  for (const k of [...(lively ? lively[1] : '').matchAll(/(\w+):/g)].map((x) => x[1])) if (!['spatial', 'rise'].includes(k)) bad('components/motion/motion.js', 1, `lively energy may only change Pop and Rise springs, not ${k}`);
  for (const sp of [...table[1].matchAll(/'([a-z-]+)'/g)].map((x) => x[1])) if (!/^(tip|rise|spatial)$/.test(sp) && overshoot(SPRING(sp)) === null) bad('components/motion/motion.js', 1, `energy spring ${sp} is not a token`);
}
function SPRING(n) { return /-calm$|-lively$|^(ink|rise|settle|tip|reveal|bend)$/.test(n) ? '--s4-motion-spring-' + n : '--md-sys-motion-spring-' + n; }

if (problems.length) { console.error('Motion check failed:\n' + problems.map((p) => '  x ' + p).join('\n')); process.exit(1); }
console.log(`Motion on pattern: ${n} files, ${new Set(defined).size} pattern tokens (${[...new Set(defined)].join(', ')}), every transition and animation named; energy: ${energySprings} remapped pattern springs within bounds.`);
