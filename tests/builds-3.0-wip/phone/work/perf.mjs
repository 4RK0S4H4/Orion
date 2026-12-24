import {createRequire} from 'module';import os from 'os';const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const RATE=+(process.env.RATE||4),N=+(process.env.N||6);
const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});const p=await c.newPage();
await p.addInitScript(()=>{window.__e=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(e.interactionId)__e.push({n:e.name,d:e.duration,delay:e.processingStart-e.startTime,work:e.processingEnd-e.processingStart,id:e.interactionId})})).observe({type:'event',durationThreshold:16,buffered:true});
 window.__settle=()=>new Promise(r=>{const t0=performance.now();let last=t0,n=0,worst=0,prev=t0;(function f(){const t=performance.now();n++;worst=Math.max(worst,t-prev);prev=t;const run=document.getAnimations().filter(a=>a.playState==='running'&&isFinite(a.effect.getComputedTiming().endTime)).length;if(run)last=t;if(t-last>150||t-t0>2500)r({ms:Math.round(last-t0),worst:Math.round(worst)});else requestAnimationFrame(f)})()})});
const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:RATE});
const t0=Date.now();await p.goto('http://localhost:8123/index.html#today');await p.waitForTimeout(3000);
const load=await p.evaluate(()=>({fcp:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime),dcl:Math.round(performance.timing.domContentLoadedEventEnd-performance.timing.navigationStart)}));
const out={};const med=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
async function tap(label,sel,after){const el=p.locator(sel).first();if(!(await el.isVisible()))return console.log('skip',label);const bb=await el.boundingBox();await p.evaluate(()=>{__e.length=0});const before=await p.evaluate(state);const s=p.evaluate(()=>new Promise(r=>addEventListener('click',()=>__settle().then(r),{once:true,capture:true})));await p.waitForTimeout(30);await p.touchscreen.tap(bb.x+bb.width/2,bb.y+(sel==='#tap'?120:bb.height/2));const st=await s;await p.waitForTimeout(500);
 if(await p.evaluate(state)===before)throw new Error('nothing happened: '+label);const e=await p.evaluate(()=>__e.slice());const d=Math.max(0,...e.map(x=>x.d)),w=Math.round(e.reduce((a,x)=>a+x.work,0));(out[label]??=[]).push({d,w,settle:st.ms,worst:st.worst});if(after)await after();}
const state=()=>[document.querySelector('.s4-nav-bar [aria-current=page]').dataset.view,document.querySelector('.s4-app-bar-title').textContent,document.querySelector('#stage').dataset.phase,document.querySelector('#hint').textContent,document.querySelector('#big').textContent,document.querySelectorAll('#dive-list [role=option]').length].join();
const nav=v=>`.s4-nav-bar [data-view=${v}]`;
for(let i=0;i<N;i++)for(const v of ['dives','season','coach','settings','today'])await tap((i?'tab (again) ':'tab (first) ')+v,nav(v));
for(let i=0;i<N;i++){await tap('tap Start Table',' #start');await tap('tap Breathe Up','#big');await tap('tap Go Under','#big');await p.waitForTimeout(1200);await tap('tap the water (contraction)','#tap');await tap('tap the water (contraction)','#tap');await tap('tap Come Up','#big');await tap('tap Back','#bar .s4-icon-button');await p.reload();await p.waitForTimeout(1500);}
for(let i=0;i<N;i++){await p.evaluate(()=>S4.app.go(app,'dives'));await p.waitForTimeout(800);await tap('tap a filter chip','#dive-filter .s4-chip');await tap('tap a filter chip','#dive-filter .s4-chip');await tap('tap a dive','#dive-list [role=option]');await tap('tap Back from a dive','#bar .s4-icon-button');}
/* frames during a hold */
await p.evaluate(()=>S4.app.go(app,'today'));await p.waitForTimeout(800);await p.click('#start');await p.waitForTimeout(700);await p.click('#big');
const fr=()=>p.evaluate(()=>new Promise(r=>{const a=[];let q=performance.now();(function f(){const t=performance.now();a.push(t-q);q=t;if(a.length<240)requestAnimationFrame(f);else{a.shift();a.sort((x,y)=>x-y);r({median:+a[a.length>>1].toFixed(1),p95:+a[Math.floor(a.length*.95)].toFixed(1),worst:+a.at(-1).toFixed(1)})}})()}));
const breathe=await fr();await p.click('#big');const dive=await fr();const hold=await fr();
console.log(`rate ${RATE}x, ${os.cpus().length} x ${os.cpus()[0].model}; load`,load);
console.log('every tap below was checked to have changed the page');console.log('label | n | input to next paint median / worst ms | script median ms | motion settled median ms | longest frame median ms');
for(const [k,v] of Object.entries(out))console.log([k,v.length,med(v.map(x=>x.d))+' / '+Math.max(...v.map(x=>x.d)),med(v.map(x=>x.w)),med(v.map(x=>x.settle)),med(v.map(x=>x.worst))].join(' | '));
console.log('frames ms: breathing',breathe,'duck dive',dive,'sinking',hold);await b.close();
