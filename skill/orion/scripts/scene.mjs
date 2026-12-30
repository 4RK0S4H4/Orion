/* Sites with a scene (decision 0148; the scene pack, components/scene): what a page that lies on pictures, moves with the
   scroll or wears a character must hold. Words and icons on the pictures themselves are measured in sight.mjs (pictureAudit).
     const problems = await sceneAudit(page);        [{ kind: 'error' | 'warning', text }]
   Runs in Node with a Playwright page that has settled; it leaves the page as it found it. */
export async function sceneAudit(page) {
  const out = await page.evaluate(look);
  if (!(await page.evaluate(() => document.body.classList.contains('s4-site')))) return out;
  /* everything reads without motion: with less motion asked for, no words are left waiting to be moved in */
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  out.push(...await page.evaluate(still));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  /* and the page goes where the wheel says: 240 down, from its top */
  const tall = await page.evaluate(() => { const y = scrollY; scrollTo({ top: 0, behavior: 'instant' }); return [y, document.documentElement.scrollHeight - innerHeight]; });
  if (tall[1] > 400 && !(await page.evaluate(() => matchMedia('(pointer: coarse)').matches))) {
    const got = await page.evaluate(() => { const e = new WheelEvent('wheel', { deltaY: 240, bubbles: true, cancelable: true }); (document.elementFromPoint(innerWidth / 2, innerHeight / 2) || document.body).dispatchEvent(e); return e.defaultPrevented; });
    if (got) out.push({ kind: 'error', text: 'the page takes the scroll away from the person (something cancels the wheel over it): what moves on a site follows the scroll and never steers it' });
  }
  await page.evaluate((y) => scrollTo({ top: y, behavior: 'instant' }), tall[0]);
  return out;
}
function look() {
  const out = [], bad = (text) => out.push({ kind: 'error', text }), hint = (text) => out.push({ kind: 'warning', text }), R = document.documentElement;
  /* a character is a file, not a word */
  const named = R.getAttribute('data-character'), worn = getComputedStyle(R).getPropertyValue('--s4-character').trim().replace(/^["']|["']$/g, '');
  if (named && named !== worn) bad(`<html data-character="${named}"> but no character of that name is loaded: link characters/${named}.css after Orion's stylesheets (a new one is written and proven by scripts/characters.mjs, references/characters.md)`);
  if (/mandatory/.test(getComputedStyle(R).scrollSnapType + getComputedStyle(document.body).scrollSnapType)) bad('the page snaps to its sections (scroll-snap-type: mandatory): it takes the scroll away from the person');
  for (const cover of document.querySelectorAll('.s4-cover')) {
    if (!cover.getClientRects().length) continue;
    /* the shade is one even tone */
    for (const e of [cover, ...cover.querySelectorAll('*')]) for (const p of [null, '::before', '::after']) {
      const s = getComputedStyle(e, p); if (p && s.content === 'none') continue;
      if (/gradient\(/.test(s.backgroundImage) && !e.closest('.s4-button, .s4-button-group')) { bad(`a gradient lies on the cover (${e.className || e.tagName.toLowerCase()}${p || ''}): the shade is one even tone, data-shade="low | medium | high" on .s4-cover`); break; }
    }
  }
  /* the title fills its column, and is never cut; on a cover or on a first screen of the site's own (round 159) */
  for (const t of document.querySelectorAll('.s4-cover-title')) {
    if (!t.getClientRects().length) continue;
    let box = t.parentElement; while (box && !/size/.test(getComputedStyle(box).containerType)) box = box.parentElement;
    if (!box) { bad(`the title "${t.textContent.trim().slice(0, 30)}" is a .s4-cover-title with no box to fill, so it takes the size of the window: put it in a .s4-cover-head`); continue; }
    const r = document.createRange(), size = parseFloat(getComputedStyle(t).fontSize); r.selectNodeContents(t);
    const lines = [...r.getClientRects()], wide = Math.max(...lines.map((x) => x.right)) - Math.min(...lines.map((x) => x.left)), room = t.parentElement.clientWidth, em = wide / size;
    const cap = parseFloat(getComputedStyle(t).getPropertyValue('--s4-cover-title-max')) * 16 || 384, say = (Math.ceil(em * 1.015 * 100) / 100).toFixed(2);
    /* never inside a word: a --s4-fit that is too small sets the word larger than its column, and it breaks */
    let split = ''; for (const w = document.createTreeWalker(t, NodeFilter.SHOW_TEXT); w.nextNode();) for (const m of w.currentNode.nodeValue.matchAll(/\S+/g)) { r.setStart(w.currentNode, m.index); r.setEnd(w.currentNode, m.index + m[0].length); if (new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size > 1) split = split || m[0]; }
    if (split) { const c = t.cloneNode(true); c.style.cssText += ';position:absolute;visibility:hidden;inline-size:max-content;white-space:nowrap'; c.removeAttribute('id'); t.parentElement.append(c); const own = c.getBoundingClientRect().width / size; c.remove();
      bad(`the cover's title "${t.textContent.trim().slice(0, 30)}" is too large for its column, so "${split}" breaks inside the word: --s4-fit: ${(Math.ceil(own * 1.015 * 100) / 100).toFixed(2)} (its longest line in em)`); }
    else if (wide > room + 1) bad(`the cover's title "${t.textContent.trim().slice(0, 30)}" is ${Math.round(wide - room)}px wider than its column and is cut: --s4-fit: ${say} (its longest line in em)`);
    else if (wide < room * 0.88 && size < cap - 1 && lines.length === new Set(lines.map((x) => Math.round(x.top))).size) hint(`the cover's title "${t.textContent.trim().slice(0, 30)}" fills ${Math.round((wide / room) * 100)}% of its column: --s4-fit: ${say} fills it`);
  }
  return out;
}
function still() {
  const out = [], walk = document.createTreeWalker(document.querySelector('main') || document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.nodeValue.trim() ? 1 : 2) }), seen = new Set();
  for (let n; (n = walk.nextNode());) {
    const e = n.parentElement; if (seen.has(e) || !e.getClientRects().length || e.closest('[hidden], [inert], [aria-hidden="true"], .s4-visually-hidden, dialog, [popover], script, style')) continue; seen.add(e);
    let o = 1; for (let a = e; a; a = a.parentElement) o *= +getComputedStyle(a).opacity;
    if (o < 0.5 && getComputedStyle(e).visibility === 'visible') { out.push({ kind: 'error', text: `"${n.nodeValue.trim().slice(0, 40)}" cannot be read with less motion: it waits for a motion that never comes (opacity ${o.toFixed(2)}). Write what moves words in inside prefers-reduced-motion: no-preference and @supports (animation-timeline: view()), as [data-arrive] is` }); if (out.length > 2) break; }
  }
  return out;
}
