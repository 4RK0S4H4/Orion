import {createRequire} from 'module';const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const b=await chromium.launch();for(const [w,h] of [[844,390],[667,375],[932,430]]){const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true});const p=await c.newPage();p.on('pageerror',e=>console.log(e.message));
await p.goto('http://localhost:8123/index.html?speed=20#today');await p.waitForTimeout(500);await p.click('#start');await p.waitForTimeout(500);await p.click('#big');await p.waitForTimeout(400);await p.screenshot({path:`L${w}a.png`});await p.click('#big');await p.waitForTimeout(3000);await p.screenshot({path:`L${w}b.png`});}
await b.close();
