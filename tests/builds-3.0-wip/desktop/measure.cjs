/* Key press to the paint after it, in the timetable, with everything on screen and 398 services loaded.
   node measure.cjs          1280 x 800        W=1600 node measure.cjs   1600 x 1000
   CPU=4 node measure.cjs    four times slower NOHAS=1 node measure.cjs  without two of Orion's table rules (see log.md) */
const http=require('http'),fs=require('fs'),path=require('path');const root=__dirname;const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff2':'font/woff2'};
const serve=()=>new Promise(r=>{const s=http.createServer((q,a)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f.endsWith('/')?f+'index.html':f,(e,d)=>{a.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'application/octet-stream'});a.end(d)})}).listen(0,()=>r({url:'http://127.0.0.1:'+s.address().port+'/index.html',close:()=>s.close()}))});
const {chromium}=require('playwright');(async()=>{const srv=await serve();const b=await chromium.launch();
const q=(a,p)=>{a=a.slice().sort((x,y)=>x-y);return a[Math.min(a.length-1,Math.floor(a.length*p))].toFixed(1)};const sum=a=>a.length+' keys, p50 '+q(a,.5)+', p95 '+q(a,.95)+', p99 '+q(a,.99)+', max '+q(a,1);
for(const [w,h] of (process.env.W==='1600'?[[1600,1000]]:[[1280,800]]))for(const cpu of [+(process.env.CPU||1)]){const c=await b.newContext({viewport:{width:w,height:h},colorScheme:'dark'});const p=await c.newPage();
await p.addInitScript(()=>{window.ev=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(e.name==='keydown')ev.push(e.duration)})).observe({type:'event',durationThreshold:16,buffered:true})});
await p.goto(srv.url);await p.waitForTimeout(1200);if(cpu>1){const s=await c.newCDPSession(p);await s.send('Emulation.setCPUThrottlingRate',{rate:cpu})}
if(process.env.NOHAS)console.log('deleted',await p.evaluate(()=>{let n=0;const k=l=>{for(let i=l.cssRules.length-1;i>=0;i--){const r=l.cssRules[i],s=r.selectorText||'';if(s.includes('tr:has(+ tr.s4-table-detail)')||/tr:has\(> \[data-check\] input:checked\) :is/.test(s)){l.deleteRule(i);n++}else if(r.cssRules&&!/Keyframes/.test(r.constructor.name))k(r)}};for(const s of document.styleSheets)k(s);return n}));
await p.keyboard.press('t');await p.waitForTimeout(100);const run=async(name,f)=>{await p.evaluate(()=>{switchyardKeys.length=0;ev.length=0});await f();await p.waitForTimeout(400);const r=await p.evaluate(()=>({k:switchyardKeys.slice(),e:ev.slice()}));console.log(w,'cpu/'+cpu,name,sum(r.k),'| over 16ms by Event Timing:',r.e.length,'worst',Math.max(0,...r.e))};
await run('arrows down/up',async()=>{for(let i=0;i<300;i++){await p.keyboard.press(i%60<30?'ArrowDown':'ArrowUp');await p.waitForTimeout(33)}});
await run('single presses  ',async()=>{for(let i=0;i<60;i++){await p.keyboard.press(i%30<15?'ArrowDown':'ArrowUp');await p.waitForTimeout(180)}});
await run('left/right     ',async()=>{for(let i=0;i<120;i++){await p.keyboard.press(i%10<5?'ArrowLeft':'ArrowRight');await p.waitForTimeout(33)}});
await run('page down/up   ',async()=>{for(let i=0;i<60;i++){await p.keyboard.press(i%12<6?'PageDown':'PageUp');await p.waitForTimeout(40)}});
await p.evaluate(()=>{const s=switchyard;s.cur.c=s.COL.CWd;s.goto(s.T.find('r6Y18')+3,s.COL.CWd)});const lens=[];
await run('nudge a minute ',async()=>{for(let i=0;i<60;i++){await p.keyboard.press(i%2?'Alt+ArrowDown':'Alt+ArrowUp');await p.waitForTimeout(60)}});
await p.evaluate(()=>{window.enter=[];addEventListener('keydown',e=>{if(e.key!=='Enter')return;const t=e.timeStamp;requestAnimationFrame(()=>{const m=new MessageChannel();m.port1.onmessage=()=>enter.push(performance.now()-t);m.port2.postMessage(0)})},true)});
await run('typed edits +1⏎',async()=>{for(let i=0;i<60;i++){for(const x of ['+','1','Enter']){await p.keyboard.press(x);await p.waitForTimeout(30)}if(i%20==19)await p.evaluate(()=>switchyard.goto(switchyard.T.find('r6Y18')+3,switchyard.COL.CWd))}});
console.log(w,'cpu/'+cpu,'  Enter alone    ',sum(await p.evaluate(()=>enter)));
console.log('   rows',await p.evaluate(()=>switchyard.T.items.length),'undo',await p.evaluate(()=>switchyard.S.undo.length));await c.close()}
await b.close();srv.close()})()
