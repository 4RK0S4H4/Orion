import {createRequire} from 'module';const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const F={anybody:['x/fontsource-variable-anybody-5.3.1/package/files/anybody-latin-standard-normal.woff2',50,150],flex:['x/fontsource-variable-roboto-flex-5.3.2/package/files/roboto-flex-latin-full-normal.woff2',25,151],saira:['x/fontsource-variable-saira-5.3.1/package/files/saira-latin-standard-normal.woff2',50,125],archivo:['x/fontsource-variable-archivo-5.3.1/package/files/archivo-latin-standard-normal.woff2',62,125]};
let h='<body style="margin:20px;width:1500px">';
for(const k in F){const[f,a,b]=F[k];h+=`<style>@font-face{font-family:${k};src:url(${f});font-weight:100 1000;font-stretch:25% 200%}</style><p style="font:12px sans-serif;margin:4px">${k}</p>`;
for(const w of [500,700,850]){h+=`<div style="display:flex;gap:30px;align-items:end;font-family:${k};line-height:.95">`;for(const s of [b,(a+b*2)/3,(2*a+b)/3,a]){const size=70*Math.sqrt(100/s);h+=`<span style="font-weight:${w};font-stretch:${s}%;font-size:${size}px;font-feature-settings:'tnum'">2:41</span>`}h+=`<span style="font-weight:${w};font-stretch:${b}%;font-size:44px">Fathom</span><span style="font-weight:${w};font-stretch:${a}%;font-size:44px">41.2 m Dahab</span></div>`}}
import fs from 'fs';fs.writeFileSync('spec.html',h);
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1500,height:1500}});await p.goto('file://'+process.cwd()+'/spec.html');await p.waitForTimeout(500);await p.screenshot({path:'spec.png',fullPage:true});await b.close();
