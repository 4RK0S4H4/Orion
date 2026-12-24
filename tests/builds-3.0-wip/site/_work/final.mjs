import {createRequire} from 'module';const require=createRequire('/home/user/');const {chromium}=require('playwright');
const U='file:///tmp/claude-0/s/046374784655/scratchpad/v3/site/';const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for(const [w,h] of [[390,844],[1280,820],[1600,950]])for(const mode of ['light','dark']){const c=await br.newContext({viewport:{width:w,height:h},colorScheme:mode,deviceScaleFactor:2,reducedMotion:'reduce'});
for(const f of ['index','firing-212','winter-glazes']){const p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.goto(U+f+'.html');await p.waitForTimeout(500);
const H=await p.evaluate(()=>document.documentElement.scrollHeight);for(let y=0;y<H;y+=h*.7){await p.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);await p.waitForTimeout(80);}await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));await p.waitForTimeout(500);
await p.screenshot({path:`../shots/${f}-${w}-${mode}.jpg`,type:'jpeg',quality:82,fullPage:true});await p.close();}await c.close();}
await br.close();
