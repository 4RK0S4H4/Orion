import { createRequire } from 'node:module';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
let pw; try { pw = await import('playwright'); } catch { pw = createRequire(join(root, 'x.js'))('playwright'); }
for (const engine of ['chromium', 'webkit', 'firefox']) {
  const b = await pw[engine].launch();
  for (const css of [':root::selection{background:#00ff00;color:#000}', ':root{--s:#00ff00}:root::selection{background:var(--s);color:#000}', 'html::selection,body::selection{background:#00ff00;color:#000}']) {
    const p = await b.newPage({ viewport: { width: 600, height: 300 } });
    await p.setContent(`<!doctype html><style>${css}</style><body style="margin:0;background:#fff"><div><p id="p" style="font-size:40px;margin:20px"><span>Selected <b>words</b> here</span></p></div></body>`);
    await p.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.getElementById('p')); getSelection().addRange(r); });
    await p.waitForTimeout(200);
    const shot = await p.screenshot({ clip: { x: 22, y: 26, width: 1, height: 1 } });
    const px = await p.evaluate(async (b) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); }, shot.toString('base64'));
    const cs = await p.evaluate(() => getComputedStyle(document.querySelector('b'), '::selection').backgroundColor);
    console.log('PROBE4 ' + engine + ' ' + css.slice(0, 40) + ' pixel ' + px.join(',') + ' computed-b ' + cs);
    await p.close();
  }
  await b.close();
}
