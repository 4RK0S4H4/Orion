import {createRequire} from 'module';const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});const p=await c.newPage();const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
await p.goto('http://localhost:8123/index.html#dives');await p.waitForTimeout(2500);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:200});
for(const [l,s] of [['dive','#dive-list [role=option]'],['chip','#dive-filter .s4-chip']]){if(l==='chip'){await p.goBack();await p.waitForTimeout(1500)}
await cdp.send('Profiler.start');await p.tap(s);await p.waitForTimeout(500);const {profile}=await cdp.send('Profiler.stop');
const by={},m=new Map(profile.nodes.map(n=>[n.id,n]));const par=new Map();profile.nodes.forEach(n=>(n.children||[]).forEach(k=>par.set(k,n.id)));
const tot={};profile.samples.forEach((id,i)=>{const dt=profile.timeDeltas[i]/1000;const seen=new Set();for(let n=id,first=1;n;n=par.get(n)){const f=m.get(n).callFrame;const k=f.functionName+'@'+f.url.split('/').pop()+':'+f.lineNumber+':'+f.columnNumber;if(!seen.has(k)){seen.add(k);tot[k]=(tot[k]||0)+dt}if(first){by[k]=(by[k]||0)+dt;first=0}}});
const top=o=>Object.entries(o).filter(([k])=>!/^\((idle|root|program)/.test(k)).sort((a,b)=>b[1]-a[1]).slice(0,16).map(([k,v])=>v.toFixed(0)+' '+k).join('\n  ');console.log(l,'\n SELF\n  '+top(by)+'\n TOTAL\n  '+top(tot));}
await b.close();
