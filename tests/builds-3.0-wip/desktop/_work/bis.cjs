const {chromium}=require('playwright');(async()=>{const srv=await require('./srv.cjs')();const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:800},colorScheme:'dark'});const p=await c.newPage();await p.goto(srv.url);await p.waitForTimeout(1000);
console.log(await p.evaluate(()=>{const o=[];const app=document.querySelector('.s4-app'),cl=app.cloneNode(true);app.replaceWith(cl);const bar=cl.querySelector('#sb-shift');const w=cl.querySelector('#wrap');
const t=()=>{document.body.offsetHeight;let best=99;for(let k=0;k<3;k++){const a=performance.now();for(let i=0;i<6;i++){bar.textContent='x'+k+i;document.body.offsetHeight}best=Math.min(best,(performance.now()-a)/6)}return best};
o.push('clone '+t().toFixed(2));
// element bisect: remove siblings of each ancestor
for(let e=w;e!==cl;e=e.parentElement){for(const s of [...e.parentElement.children])if(s!==e&&!s.contains(bar)){s.remove();o.push(t().toFixed(2)+' without '+(s.id||s.className||s.tagName).toString().slice(0,40)+' h='+w.clientHeight)}}
const leaf=[];const walk=l=>{for(const r of l.cssRules){if(r.selectorText)leaf.push(r);else if(r.cssRules)walk(r)}};for(const s of document.styleSheets)walk(s);
const live=leaf.filter(r=>{try{return document.querySelector(r.selectorText.replace(/::[\w-]+(\([^)]*\))?/g,''))}catch(e){return true}});o.push('rules '+leaf.length+' live '+live.length);
const save=live.map(r=>r.style.cssText);const off=(a,z)=>{for(let i=a;i<z;i++)live[i].style.cssText=''};const on=(a,z)=>{for(let i=a;i<z;i++)live[i].style.cssText=save[i]};const base=t();
let a=0,z=live.length;while(z-a>1){const m=(a+z)>>1;off(a,m);const x=t();on(a,m);off(m,z);const y=t();on(m,z);if(Math.min(x,y)>base*.6){o.push('split '+a+'-'+z+' '+x.toFixed(1)+' '+y.toFixed(1));break}if(x<y)z=m;else a=m}
if(z-a===1)o.push('RULE '+live[a].selectorText+' {'+save[a]+'}');else if(z-a<60)for(let i=a;i<z;i++)o.push(live[i].selectorText.slice(0,100));
return o}));await b.close();srv.close()})()
