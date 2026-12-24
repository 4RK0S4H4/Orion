const {chromium}=require('playwright');(async()=>{const srv=await require('./srv.cjs')();const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:800},colorScheme:'dark'});const p=await c.newPage();await p.goto(srv.url);await p.waitForTimeout(1200);
console.log(await p.evaluate(()=>{const o=[];const app=document.querySelector('.s4-app');const w=document.querySelector('#wrap');const box=document.createElement('p');const t=(n,f)=>{f=f||(i=>box.textContent='x'+i);document.body.offsetHeight;const a=performance.now();for(let i=0;i<20;i++){f(i);document.body.offsetHeight}o.push(n+' '+((performance.now()-a)/20).toFixed(2))};
app.append(box);t('p in app');const d=document.createElement('div');d.append(w,box);app.replaceChildren(d);t('app holds only wrap+p');
document.body.append(d);t('same div on body');const e=document.createElement('div');e.append(d);document.body.append(e);t('nested on body');
e.style.cssText='container-type:inline-size;container-name:s4-app';t('nested, container s4-app');e.style.cssText='container-type:inline-size;container-name:zzz';t('nested, container zzz');
e.style.cssText='position:relative;overflow:hidden;height:500px';t('nested, overflow');
e.style.cssText='';e.className='s4-app';t('nested .s4-app');for(const s of ['container-type:normal','container-type:normal;container-name:none','display:block','display:block;container-type:normal;overflow:visible;position:static']){e.style.cssText=s;t('.s4-app '+s)}
e.className='';e.style.cssText='';t('p alone away',i=>e.dataset.x=i);
const gt=w.querySelector('table');const cells=[...gt.querySelectorAll('td')];o.push(cells.length);
return o}));await b.close();srv.close()})()
