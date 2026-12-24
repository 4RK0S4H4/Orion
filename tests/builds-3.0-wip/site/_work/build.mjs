import fs from 'fs';
const mark=`<svg class="tw-mark" viewBox="0 0 32 32" aria-hidden="true"><path class="tw-mark-pot" d="M11.4 3h9.2c.9 0 1.4.9 1 1.7-.5 1.1-.5 2.3.3 3.3 3.2 3.3 5.1 6.5 5.1 10.2H5c0-3.7 1.9-6.9 5.1-10.2.8-1 .8-2.2.3-3.3-.4-.8.1-1.7 1-1.7z"/><path class="tw-mark-dip" d="M5.1 20h21.8c-.7 3.2-2.5 5.9-4.5 7.9-.7.7-1.6 1.1-2.5 1.1h-7.8c-.9 0-1.8-.4-2.5-1.1-2-2-3.8-4.7-4.5-7.9z"/></svg>`;
const weather=(n,alt,w,h,{lazy=true,cls=''}={})=>`<div class="tw-weather ${cls}" role="img" aria-label="${alt}"><img class="tw-in-air" src="img/${n[0]}.webp" alt="" width="${w}" height="${h}"${lazy?' loading="lazy"':' fetchpriority="high"'} decoding="async"><img class="tw-no-air" src="img/${n[1]}.webp" alt="" width="${w}" height="${h}"${lazy?' loading="lazy"':''} decoding="async"></div>`;
const tile=(g,alt,o)=>weather([`tile-${g}-air`,`tile-${g}-no-air`],alt,760,950,o);
const damper=(label)=>`<div class="s4-button-group" data-connected data-select="single" data-fit="content" data-tw-damper aria-label="${label}">
          <button class="s4-button" type="button" value="light" aria-pressed="true">With Air</button>
          <button class="s4-button" type="button" value="dark">Without</button>
        </div>`;
const nav=[['winter-glazes.html','Winter Glazes'],['firing-212.html','Firing 212'],['index.html#residencies','Residencies'],['index.html#visit','Visit']];
const page=({file,title,desc,main,gl})=>`<!doctype html>
<html lang="en-GB" data-corners="firm" data-headings="editorial" data-energy="calm" data-type-display="custom" data-type-display-weight="regular" style="--md-ref-typeface-brand: 'Averia Serif Libre', 'Iowan Old Style', Charter, Georgia, serif">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="orion" content="2.3.0">
<title>${title}</title>
<meta name="description" content="${desc}">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0e0e0e" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Tidewater">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="https://tidewater.example/img/half.webp">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cpath fill='%23888' d='M11.4 3h9.2c.9 0 1.4.9 1 1.7-.5 1.1-.5 2.3.3 3.3 3.2 3.3 5.1 6.5 5.1 10.2H5c0-3.7 1.9-6.9 5.1-10.2.8-1 .8-2.2.3-3.3-.4-.8.1-1.7 1-1.7z'/%3E%3Cpath fill='%231f6f5c' d='M5.1 20h21.8c-.7 3.2-2.5 5.9-4.5 7.9-.7.7-1.6 1.1-2.5 1.1h-7.8c-.9 0-1.8-.4-2.5-1.1-2-2-3.8-4.7-4.5-7.9z'/%3E%3C/svg%3E">
<script>(function (k) { try { var t = JSON.parse(localStorage.getItem(k) || 'null'); if (t && t.mode && t.mode !== 'system') document.documentElement.dataset.theme = t.mode; } catch (e) {} })('tidewater-theme');</script>
<link rel="preload" href="inter-site.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="averia-serif-libre.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="orion.site.min.css">
<link rel="stylesheet" href="tidewater.brand.css">
<link rel="stylesheet" href="tidewater.css">
</head>
<body class="s4-site">
<a class="s4-skip-link" href="#main">Skip to Content</a>
<header class="s4-site-header">
  <div class="s4-site-bar">
    <a class="s4-site-logo" href="${file==='index.html'?'#main':'index.html'}" aria-label="Tidewater Home">${mark}Tidewater</a>
    <nav class="s4-site-nav" aria-label="Main">
      <ul>
${nav.map(([h,n])=>`        <li><a class="s4-button" data-variant="text" href="${file==='index.html'?h.replace('index.html',''):h}"${h===file?' aria-current="page"':''}>${n}</a></li>`).join('\n')}
      </ul>
    </nav>
    <div class="s4-site-actions">
      <a class="s4-button" data-variant="tonal" data-color="neutral" href="${file==='winter-glazes.html'?'':'winter-glazes.html'}#crate" data-keep><span class="tw-crate-count">Crate</span></a>
      <button class="s4-icon-button s4-site-menu-button" type="button" aria-label="Menu"><span class="s4-icon" data-icon="menu"></span></button>
    </div>
  </div>
</header>

<main class="tw-main" id="main">
${main}
</main>

<footer class="s4-site-footer">
  <div class="s4-site-footer-top">
    <div class="s4-site-footer-brand">
      <a class="s4-site-logo" href="${file==='index.html'?'#main':'index.html'}" aria-label="Tidewater Home">${mark}Tidewater</a>
      <p>Three people, one kiln and a road that floods. Glazes in small batches, four seasons a year, since 2011.</p>
    </div>
    <nav class="s4-site-footer-links" data-columns="2" aria-label="Footer">
      <div><h2>Studio</h2><ul><li><a href="winter-glazes.html">Winter Glazes</a></li><li><a href="firing-212.html">Firing 212</a></li><li><a href="index.html#residencies">Residencies</a></li></ul></div>
      <div><h2>Getting Here</h2><ul><li><a href="index.html#road">Is the Road Dry</a></li><li><a href="index.html#visit">Address and Hours</a></li><li><a href="mailto:quay@tidewater.example">Write to Us</a></li></ul></div>
    </nav>
  </div>
  <div class="s4-site-footer-base">
    <p>© 2026 Tidewater Glazes, Ropewalk Quay · Type: Averia Serif Libre by Dan Sayers, and Inter · Icons by 480 Design (CC BY 4.0)</p>
    <div class="s4-button-group" data-connected data-select="single" data-theme-mode data-fit="content" aria-label="Theme">
      <button class="s4-icon-button" data-size="s" type="button" value="light" aria-label="Light"><span class="s4-icon" data-icon="light-mode"></span></button>
      <button class="s4-icon-button" data-size="s" type="button" value="system" aria-label="System" aria-pressed="true"><span class="s4-icon" data-icon="settings"></span></button>
      <button class="s4-icon-button" data-size="s" type="button" value="dark" aria-label="Dark"><span class="s4-icon" data-icon="dark-mode"></span></button>
    </div>
  </div>
</footer>
<script src="icons-site.js" defer></script>
<script src="orion.site.min.js" defer></script>
${gl?'<script src="tw-gl.js" defer></script>\n':''}<script src="tidewater.js" defer></script>
</body>
</html>
`;
const ctx={mark,weather,tile,damper};
for(const f of ['index','firing-212','winter-glazes']){const m=await import('./pages/'+f+'.mjs?'+Date.now());fs.writeFileSync(`../${f}.html`,page({file:f+'.html',...m.default(ctx)}));}
