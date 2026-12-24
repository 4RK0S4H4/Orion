const {chromium}=require('playwright');(async()=>{const srv=await require('./srv.cjs')();const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:800},colorScheme:'dark'});const p=await c.newPage();await p.goto(srv.url);await p.waitForTimeout(1000);
console.log(await p.evaluate(()=>{const o=[];const app=document.querySelector('.s4-app'),cl=app.cloneNode(true);app.replaceWith(cl);const bar=cl.querySelector('#sb-shift');const w=cl.querySelector('#wrap');
const t=()=>{document.body.offsetHeight;let best=99;for(let k=0;k<2;k++){const a=performance.now();for(let i=0;i<3;i++){bar.textContent='x'+k+i;document.body.offsetHeight}best=Math.min(best,(performance.now()-a)/3)}return best};
o.push('clone '+t().toFixed(2));
const sh=[...document.styleSheets];sh.forEach(x=>x.disabled=true);o.push('no sheets '+t().toFixed(2));
for(const nm of ['data','core']){const x=sh.find(y=>new RegExp(nm).test(y.href));x.disabled=false;o.push(nm+' '+t().toFixed(2));
const parents=[];const walk=(p)=>{for(let i=0;i<p.cssRules.length;i++){const r=p.cssRules[i];if(r.cssRules&&r.cssRules.length&&!r.selectorText&&!/Keyframes/.test(r.constructor.name))walk(r);else parents.push([p,r])}};walk(x);o.push('leaves '+parents.length);
// delete progressively from the end, watch for drops
let last=t();for(let i=parents.length-1;i>=0;i--){const [p,r]=parents[i];const txt=r.cssText;const ix=[...p.cssRules].indexOf(r);p.deleteRule(ix);if(document.querySelector('#wrap')&&true){const n=t();if(last-n>.35&&t()<last-.3){o.push(last.toFixed(2)+' -> '+n.toFixed(2)+' deleting '+txt.slice(0,260));}last=n}}
x.disabled=true}
return o}));await b.close();srv.close()})()
