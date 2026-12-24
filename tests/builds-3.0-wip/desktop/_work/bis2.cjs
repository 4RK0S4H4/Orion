const {chromium}=require('playwright');(async()=>{const srv=await require('./srv.cjs')();const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:800},colorScheme:'dark'});const p=await c.newPage();await p.goto(srv.url);await p.waitForTimeout(1000);
console.log(await p.evaluate(()=>{const o=[];const app=document.querySelector('.s4-app'),cl=app.cloneNode(true);app.replaceWith(cl);const bar=cl.querySelector('#sb-shift');const w=cl.querySelector('#wrap');
const t=()=>{document.body.offsetHeight;let best=99;for(let k=0;k<3;k++){const a=performance.now();for(let i=0;i<6;i++){bar.textContent='x'+k+i;document.body.offsetHeight}best=Math.min(best,(performance.now()-a)/6)}return best};
o.push('clone '+t().toFixed(2));
const leaf=[];const walk=l=>{for(const r of l.cssRules){if(r.selectorText)leaf.push(r);else if(r.cssRules)walk(r)}};for(const s of document.styleSheets)walk(s);
const live=leaf.filter(r=>{try{return document.querySelector(r.selectorText.replace(/::[\w-]+(\([^)]*\))?/g,''))}catch(e){return true}});o.push('rules '+leaf.length+' live '+live.length);
const save=live.map(r=>r.style.cssText);const off=(a,z)=>{for(let i=a;i<z;i++)live[i].style.cssText=''};const on=(a,z)=>{for(let i=a;i<z;i++)live[i].style.cssText=save[i]};const base=t();
const N=live.length;off(0,N);o.push('all off '+t().toFixed(2));on(0,N);
const pre=k=>{off(k,N);const x=t();on(k,N);return x};for(let k=0;k<=N;k+=19)o.push('first '+k+' on: '+pre(k).toFixed(2));
return o}));await b.close();srv.close()})()
