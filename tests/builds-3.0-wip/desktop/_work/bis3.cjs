const {chromium}=require('playwright');(async()=>{const srv=await require('./srv.cjs')();const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:800},colorScheme:'dark'});const p=await c.newPage();await p.goto(srv.url);await p.waitForTimeout(1000);
console.log(await p.evaluate(()=>{const o=[];const app=document.querySelector('.s4-app'),cl=app.cloneNode(true);app.replaceWith(cl);const bar=cl.querySelector('#sb-shift');const w=cl.querySelector('#wrap');
const t=()=>{document.body.offsetHeight;let best=99;for(let k=0;k<3;k++){const a=performance.now();for(let i=0;i<6;i++){bar.textContent='x'+k+i;document.body.offsetHeight}best=Math.min(best,(performance.now()-a)/6)}return best};
o.push('clone '+t().toFixed(2));
const sh=[...document.styleSheets];sh.forEach(x=>x.disabled=true);o.push('no sheets '+t().toFixed(2));
sh.forEach(x=>{x.disabled=false;o.push('only '+(x.href||'inline').split('/').pop()+' '+t().toFixed(2)+' h '+w.clientHeight);x.disabled=true});
// smallest dom: with no sheets, strip
const strip=(n,f)=>{f();o.push(n+' '+t().toFixed(2))};
strip('no caption/colgroup',()=>{w.querySelector('caption').remove();w.querySelector('colgroup').remove()});
strip('no attrs on tds',()=>w.querySelectorAll('td,th,tr').forEach(e=>[...e.attributes].forEach(a=>a.name!=='colspan'&&e.removeAttribute(a.name))));
strip('no spacers',()=>w.querySelectorAll('td[colspan]').forEach(e=>e.colSpan=1));
strip('no inline table attrs',()=>[...w.querySelector('table').attributes].forEach(a=>w.querySelector('table').removeAttribute(a.name)));
strip('no thead',()=>w.querySelector('thead').remove());
return o}));await b.close();srv.close()})()
