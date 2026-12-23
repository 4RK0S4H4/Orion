import { createRequire } from 'node:module';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
let pw; try { pw = await import('playwright'); } catch { pw = createRequire(join(root, 'x.js'))('playwright'); }
for (const engine of ['chromium', 'webkit', 'firefox']) {
  const b = await pw[engine].launch(engine === 'chromium' ? { ignoreDefaultArgs: ['--hide-scrollbars'] } : {});
  for (const touch of [false, true]) {
    const ctx = await b.newContext({ viewport: { width: 800, height: 600 }, hasTouch: touch, isMobile: engine === 'chromium' && touch });
    const p = await ctx.newPage();
    await p.setContent(`<!doctype html><style>::-webkit-scrollbar{width:10px;height:10px}::-webkit-scrollbar-thumb{background:#888}html.lock{overflow:hidden;scrollbar-gutter:stable}</style><body style="margin:0"><div style="height:3000px"></div></body>`);
    const r = await p.evaluate(() => {
      const s = (a, b) => CSS.supports(a, b), q = (m) => matchMedia(m).matches;
      const before = innerWidth - document.documentElement.clientWidth;
      document.documentElement.classList.add('lock'); const locked = innerWidth - document.documentElement.clientWidth;
      return { gutter: s('scrollbar-gutter', 'stable'), appRegion: s('-webkit-app-region', 'drag'), appRegion2: s('app-region', 'drag'), sbColor: s('scrollbar-color', 'red red'), sbWidth: s('scrollbar-width', 'thin'), selWk: CSS.supports('selector(::-webkit-scrollbar)'), interp: s('interpolate-size', 'allow-keywords'), picker: CSS.supports('selector(::picker(select))'), hover: q('(hover: hover)'), fine: q('(pointer: fine)'), anyFine: q('(any-pointer: fine)'), barBefore: before, barLocked: locked };
    });
    console.log('PROBE2 ' + engine + ' touch=' + touch + ' ' + JSON.stringify(r));
    await ctx.close();
  }
  await b.close();
}
