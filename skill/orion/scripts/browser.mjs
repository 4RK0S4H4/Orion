/* How the page checker finds a browser (GitHub #4). An app's sandbox may have only playwright-core, or a Chromium build
   other than the one its Playwright expects, so:
     1. the module: playwright, then playwright-core (imported, then required from the working folder and from here);
     2. the browser: Playwright's own Chromium; if that is missing, the first that exists of --chromium=<path>, the
        S4_CHROMIUM or CHROME_PATH environment variable, any chromium-* or chrome build under PLAYWRIGHT_BROWSERS_PATH or the
        usual ms-playwright caches, then a system Chrome, Chromium or Edge.
   Nothing is downloaded. */
import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { homedir } from 'node:os';

export async function loadPlaywright() {
  for (const name of ['playwright', 'playwright-core']) {
    try { const m = await import(name); if (m.chromium) return { chromium: m.chromium, from: name }; } catch {}
    for (const base of [resolve('x.js'), import.meta.url]) {
      try { const m = createRequire(base)(name); if (m.chromium) return { chromium: m.chromium, from: name }; } catch {}
    }
  }
  return null;
}

/* every Chromium we could start, best first */
export function chromiumCandidates(argv = process.argv) {
  const out = [];
  const arg = argv.find((a) => a.startsWith('--chromium='));
  if (arg) out.push(arg.slice('--chromium='.length));
  for (const k of ['S4_CHROMIUM', 'CHROME_PATH']) if (process.env[k]) out.push(process.env[k]);
  const caches = [process.env.PLAYWRIGHT_BROWSERS_PATH, join(homedir(), '.cache/ms-playwright'), join(homedir(), 'Library/Caches/ms-playwright'),
    process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, 'ms-playwright'), '/ms-playwright', '/opt/pw-browsers'].filter(Boolean);
  const inside = ['chrome-linux64/chrome', 'chrome-linux/chrome', 'chrome-headless-shell-linux64/chrome-headless-shell', 'chrome-linux/headless_shell',
    'chrome-mac/Chromium.app/Contents/MacOS/Chromium', 'chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing', 'chrome-win/chrome.exe', 'chrome-win64/chrome.exe'];
  for (const c of caches) {
    if (!existsSync(c)) continue;
    let dirs = []; try { dirs = readdirSync(c).filter((d) => /^chromium/.test(d)).sort().reverse(); } catch {}
    for (const d of dirs) for (const i of inside) out.push(join(c, d, i));
  }
  out.push('/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', '/usr/bin/microsoft-edge',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe');
  return [...new Set(out)].filter((p) => existsSync(p));
}

/* Playwright's own Chromium first; the candidates above when it is missing or cannot start */
export async function launchChromium(chromium, opts = {}) {
  const explicit = process.argv.some((a) => a.startsWith('--chromium=')) || process.env.S4_CHROMIUM;
  let first;
  if (!explicit) { try { return await chromium.launch(opts); } catch (e) { first = e; } }
  for (const executablePath of chromiumCandidates()) {
    try { const b = await chromium.launch({ ...opts, executablePath }); if (!explicit) console.error(`(Playwright's own Chromium did not start; using ${executablePath})`); return b; } catch {}
  }
  throw first || new Error('no Chromium could be started (pass --chromium=<path> or set S4_CHROMIUM)');
}
