/* A small server for the example, so it needs no bundler: node serve.mjs, then http://127.0.0.1:4173 (and /server, where the page comes
   written by the server, in a stream, and React takes it over). It does two things a bundler or a framework does for you:
     - React's packages are CommonJS: each file is sent as a module (asModule);
     - it sends a strict Content-Security-Policy, with a nonce for the page's own two script tags and no unsafe-inline or unsafe-eval.
   Not for production. No dependencies. */
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, realpathSync, existsSync, statSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, extname, resolve } from 'node:path';
import { PassThrough } from 'node:stream';

const here = dirname(fileURLToPath(import.meta.url)), require = createRequire(import.meta.url);
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.woff2': 'font/woff2', '.json': 'application/json' };
const MODE = process.env.NODE_ENV === 'production' ? 'production' : 'development';   /* development: React says what is wrong, and mounts everything twice */
const ENTRY = { react: 'react/cjs/react', 'react-dom': 'react-dom/cjs/react-dom', 'react-dom/client': 'react-dom/cjs/react-dom-client', scheduler: 'scheduler/cjs/scheduler' };

/* node_modules/react/index.js and its like: the real file inside a function, its names given out as a module's */
function asModule(name) {
  const code = readFileSync(join(here, 'node_modules', `${ENTRY[name]}.${MODE}.js`), 'utf8'), needs = [...new Set([...code.matchAll(/\brequire\("([^"]+)"\)/g)].map((m) => m[1]))];
  const names = Object.keys(require(name)).filter((k) => /^[A-Za-z_$][\w$]*$/.test(k) && k !== 'default');
  return `${needs.map((n, i) => `import d${i} from '${n}';`).join('\n')}\nconst deps = { ${needs.map((n, i) => `'${n}': d${i}`).join(', ')} }, module = { exports: {} };\n(function (module, exports, require, process) {\n${code}\n})(module, module.exports, (n) => deps[n], { env: { NODE_ENV: '${MODE}' } });\nexport default module.exports;\nexport const { ${names.join(', ')} } = module.exports;\n`;
}
const policy = (nonce) => ["default-src 'none'", `script-src 'self' 'nonce-${nonce}'`, "style-src 'self'", "img-src 'self' data:", "font-src 'self'", "connect-src 'self'", "base-uri 'none'", "form-action 'self'"].join('; ');

export async function handle(q, r) {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname), send = (type, body, more) => { r.writeHead(200, { 'content-type': type, 'cache-control': 'no-store', ...more }); r.end(body); };
  if (path === '/' || path === '/server') {
    const nonce = randomBytes(16).toString('base64'); let html = readFileSync(join(here, 'index.html'), 'utf8').replaceAll('NONCE', nonce);
    if (path === '/server') {   /* the same App, drawn here: importing Orion on a server touches nothing */
      const { createElement: h, StrictMode } = await import('react'), { renderToPipeableStream } = await import('react-dom/server'), { App } = await import('./app.js');
      const [before, after] = html.replace(/<script type="module" src="client\.js"[^>]*><\/script>\n/, '').split('<!--APP-->'), out = new PassThrough();
      /* what is ready goes at once, with the page's script behind it; a part in <Suspense> follows when it is ready */
      const { pipe } = renderToPipeableStream(h(StrictMode, null, h(App)), { nonce, bootstrapModules: ['client.js'], onError: (e) => console.error(e), onShellError: (e) => { console.error(e); r.writeHead(500); r.end(); },
        onShellReady() { r.writeHead(200, { 'content-type': MIME['.html'], 'cache-control': 'no-store', 'content-security-policy': policy(nonce) }); r.write(before); out.on('data', (c) => r.write(c)); out.on('end', () => r.end(after)); pipe(out); } });
      return;
    }
    html = html.replace('<!--APP-->', '');
    return send(MIME['.html'], html, { 'content-security-policy': policy(nonce) });
  }
  const m = path.match(/^\/node_modules\/(react|react-dom|scheduler)\/(index|client)\.js$/);
  if (m) return send(MIME['.js'], asModule(m[2] === 'client' ? m[1] + '/client' : m[1]));
  const f = join(here, path), real = existsSync(f) && realpathSync(f), roots = [here, resolve(here, '../..')];   /* node_modules/orion is a link to this repo */
  if (!real || !roots.some((d) => real.startsWith(d)) || statSync(real).isDirectory()) { r.writeHead(404); return r.end(); }
  send(MIME[extname(real)] || 'application/octet-stream', readFileSync(real));
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.env.PORT) || 4173;
  createServer((q, r) => handle(q, r).catch((e) => { console.error(e); r.writeHead(500); r.end(); })).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port} and http://127.0.0.1:${port}/server`));
}
