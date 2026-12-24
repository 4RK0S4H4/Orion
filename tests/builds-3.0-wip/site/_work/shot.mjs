import {createRequire} from 'module';const require=createRequire('/home/user/');const {chromium}=require('playwright');
const [,,page,w='1280',mode='light',out='/tmp/x.png',scale='1',sel='',full='1',h]=process.argv;
const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const c=await br.newContext({viewport:{width:+w,height:h?+h:(+w<600?844:820)},colorScheme:mode,deviceScaleFactor:+scale});const p=await c.newPage();
p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|GL Driver|CORS|ERR_FAILED|preload/.test(m.text()))console.log(m.type(),m.text())});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file:///tmp/claude-0/s/046374784655/scratchpad/v3/site/'+page);await p.waitForTimeout(700);
const H=await p.evaluate(()=>document.documentElement.scrollHeight);for(let y=0;y<H;y+=600){await p.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);await p.waitForTimeout(60);}await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await p.waitForTimeout(600);
if(sel){await p.locator(sel).first().screenshot({path:out});}else await p.screenshot({path:out,fullPage:full==='1'});
console.log('h',H,'overflow',await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth));await br.close();
