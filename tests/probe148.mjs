import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execSync } from 'node:child_process';
let pw; try { pw = createRequire(import.meta.url)('playwright'); } catch { try { pw = createRequire(execSync('npm root -g') + '/x.js')('playwright'); } catch { pw = createRequire('/opt/node22/lib/node_modules/x.js')('playwright'); } }
const which = process.argv[2] || 'webkit', b = await pw[which].launch();
for (const root of process.argv.slice(3)) {
  const T = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };
  const s = http.createServer((q, r) => { const f = path.join(root, decodeURI(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }).listen(0);
  await new Promise((r) => s.on('listening', r));
  for (const [pg, open] of [['templates/calendar.html', '#mr-book'], ['demo/index.html', '[data-expand="new-note"]']]) {
    const p = await b.newPage({ viewport: { width: 1280, height: 860 } }); await p.goto(`http://127.0.0.1:${s.address().port}/${pg}`); await p.waitForTimeout(1500);
    for (const step of ['open', 'close']) {
      const out = await p.evaluate(async (sel) => {
        const fab = document.querySelector('.s4-nav-rail .s4-fab'), app = document.querySelector('.s4-app'), lines = [], t0 = performance.now();
        const look = () => { const g = getComputedStyle(fab), l = getComputedStyle(fab.querySelector('.s4-fab-label')); return [g.backgroundColor, g.color, l.color, 'step=' + JSON.stringify(getComputedStyle(app).getPropertyValue('--_app-step')) + JSON.stringify(g.getPropertyValue('--_stepped')), fab.getAnimations({ subtree: true }).map((a) => (a.transitionProperty || a.animationName || 'anim') + '@' + Math.round(a.currentTime)).join()].join(' | '); };
        lines.push('rest ' + look());
        const seen = []; fab.addEventListener('transitionrun', (e) => seen.push('run ' + e.propertyName + ' ' + Math.round(performance.now() - t0)));
        document.querySelector(sel).click();
        let last = ''; for (let i = 0; i < 60; i++) { const x = look(); if (x !== last) lines.push(Math.round(performance.now() - t0) + ' ' + x); last = x; await new Promise((r) => requestAnimationFrame(r)); }
        await new Promise((r) => setTimeout(r, 600)); lines.push('end ' + look() + ' ' + seen.join('; ')); return lines;
      }, open);
      console.log(`== ${which} ${root} ${pg} ${step}\n` + out.slice(0, 14).concat('...', out.slice(-2)).join('\n'));
    }
    await p.close();
  }
  s.close();
}
await b.close();
