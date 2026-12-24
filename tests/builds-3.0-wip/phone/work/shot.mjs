import {createRequire} from 'module';const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const [,,name,w,h,scheme,hash,script]=process.argv;const phone=+w<600;
const b=await chromium.launch(phone?{}:{ignoreDefaultArgs:['--hide-scrollbars']});
const c=await b.newContext({viewport:{width:+w,height:+h},colorScheme:scheme,deviceScaleFactor:+(process.env.DPR||1),hasTouch:phone,isMobile:phone,reducedMotion:process.env.RM?'reduce':'no-preference',forcedColors:process.env.FC?'active':'none'});const p=await c.newPage();
p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,300))});p.on('pageerror',e=>console.log('PAGEERR',e.message,e.stack?.split('\n')[1]));
await p.goto('http://localhost:8123/index.html'+(process.env.Q||'')+(hash&&hash!=='-'?'#'+hash:''));await p.waitForTimeout(700);
if(script&&script!=='-'){for(const s of script.split(';;')){if(s.startsWith('wait '))await p.waitForTimeout(+s.slice(5));else if(s.startsWith('click '))await p.click(s.slice(6),{timeout:3000});else if(s.startsWith('shot '))await p.screenshot({path:s.slice(5)});else {const v=await p.evaluate(s);if(v!==undefined)console.log(v)}}}
await p.waitForTimeout(400);await p.screenshot({path:name,fullPage:!!process.env.FULL});await b.close();
