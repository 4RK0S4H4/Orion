const {chromium}=require('playwright');(async()=>{const srv=await require('./srv.cjs')();const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:800},colorScheme:'dark'});const p=await c.newPage();await p.goto(srv.url);await p.waitForTimeout(1200);
console.log(await p.evaluate(()=>{const o=[];const bar=document.querySelector('#sb-shift');const t=(n)=>{document.body.offsetHeight;const a=performance.now();for(let i=0;i<20;i++){bar.textContent='x'+i;document.body.offsetHeight}o.push(n+' '+((performance.now()-a)/20).toFixed(2))};
t('base');const w=document.querySelector('#wrap'),par=w.parentElement,chain=[];for(let e=par;e&&e!==document.documentElement;e=e.parentElement)chain.push(e);
for(const e of chain){e.append(w);t('in '+(e.className||e.tagName))}
par.append(w);t('back');
const drop=(sel,cls)=>{const e=document.querySelector(sel);e.classList.remove(cls);t('-'+cls);e.classList.add(cls)};
drop('#wrap','s4-table-wrap');drop('#grid','s4-table');
// find the rule: remove table rules one at a time
const sh=[...document.styleSheets].find(s=>/data/.test(s.href));const all=[];const walk=(l)=>{for(let i=0;i<l.cssRules.length;i++){const r=l.cssRules[i];if(r.cssRules&&!r.selectorText)walk(r);else if(r.selectorText&&/table/.test(r.selectorText)&&[...document.querySelectorAll('#wrap,#wrap *')].some(x=>{try{return x.matches(r.selectorText.replace(/::[\\w-]+/g,''))}catch(e){return false}}))all.push(r)}};walk(sh);
for(const r of all){for(const k of [...r.style]){const v=r.style.getPropertyValue(k),pr=r.style.getPropertyPriority(k);if(/color|font|transition/.test(k)||k.startsWith('--'))continue;r.style.removeProperty(k);document.body.offsetHeight;const a=performance.now();for(let i=0;i<8;i++){bar.textContent='x'+i;document.body.offsetHeight}const ms=(performance.now()-a)/8;if(ms<5)o.push(ms.toFixed(2)+' WITHOUT '+r.selectorText.slice(0,120)+' {'+k+':'+v+'}');r.style.setProperty(k,v,pr)}}
return o}));await b.close();srv.close()})()
