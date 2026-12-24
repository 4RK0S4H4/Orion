const {chromium}=require('playwright');(async()=>{const srv=await require('./srv.cjs')();const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:800},colorScheme:'dark'});const p=await c.newPage();await p.goto(srv.url);await p.waitForTimeout(1200);
console.log(await p.evaluate(()=>{const o=[];const app=document.querySelector('.s4-app');const w=document.querySelector('#wrap');const box=document.createElement('p');const t=(n,f)=>{f=f||(i=>box.textContent='x'+i);document.body.offsetHeight;const a=performance.now();for(let i=0;i<20;i++){f(i);document.body.offsetHeight}o.push(n+' '+((performance.now()-a)/20).toFixed(2))};
app.append(box);t('p in app');o.push(app.cloneNode(false).outerHTML);const d=document.createElement('div');d.append(w,box);app.replaceChildren(d);t('orig');
const cl=app.cloneNode(false);document.body.append(cl);cl.append(d);t('clone beside orig');app.remove();t('clone alone');app.append(d);cl.replaceWith(app);t('orig back');
app.style.display='block';t('block');app.style.display='';
for(const a of [...app.attributes].map(a=>a.name)){if(a==='class'||a==='style')continue;const v=app.getAttribute(a);app.removeAttribute(a);t('-'+a);app.setAttribute(a,v)}
app.className='';t('no class');app.className='s4-app';const cs=getComputedStyle(app);o.push(['display','height','overflow','containerType','position','gridTemplateRows','flexDirection'].map(k=>cs[k]).join('|'));
app.style.containerType='normal';t('ct normal');app.style.blockSize='auto';t('auto h');
return o}));await b.close();srv.close()})()
