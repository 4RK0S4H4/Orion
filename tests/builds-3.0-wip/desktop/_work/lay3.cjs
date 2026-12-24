const {chromium}=require('playwright');(async()=>{const srv=await require('./srv.cjs')();const b=await chromium.launch();const c=await b.newContext({viewport:{width:1280,height:800},colorScheme:'dark'});const p=await c.newPage();await p.goto(srv.url);await p.waitForTimeout(1200);
console.log(await p.evaluate(()=>{const o=[];const bar=document.querySelector('#sb-shift');const t=(n,f)=>{f=f||(i=>bar.textContent='x'+i);document.body.offsetHeight;const a=performance.now();for(let i=0;i<20;i++){f(i);document.body.offsetHeight}o.push(n+' '+((performance.now()-a)/20).toFixed(2))};
t('base');const sheets=[...document.styleSheets];
for(const s of sheets){s.disabled=true;t('without '+(s.href||'inline').split('/').pop());s.disabled=false}
const w=document.querySelector('#wrap');const st=document.createElement('style');document.head.append(st);
for(const css of ['#wrap{display:block!important;height:300px!important;contain:strict!important}.sy-grid,.sy-grid-states{display:block!important;contain:strict!important}','.s4-app,.s4-app-body,.s4-content{display:block!important}','.sy-desk{display:block!important}','.s4-statusbar{contain:strict!important;height:28px}','#grid tr{contain:none}#grid{width:882px!important}','.s4-app{height:800px!important;overflow:hidden}']){st.textContent=css;t(css.slice(0,60))}
st.textContent='';const box=document.createElement('div');document.body.append(box);t('extra div',i=>box.textContent=i);document.body.append(w);t('wrap on body');w.style.position='fixed';t('wrap on body fixed',i=>box.textContent=i);
document.querySelector('.s4-app').remove();t('alone',i=>box.textContent=i);
return o}));await b.close();srv.close()})()
