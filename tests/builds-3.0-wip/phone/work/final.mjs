import {createRequire} from 'module';const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const O='../shots/',b=await chromium.launch(),bd=await chromium.launch({ignoreDefaultArgs:['--hide-scrollbars']});
for(const scheme of ['light','dark'])for(const [w,h] of [[390,844],[1280,800],[1600,1000]]){const ph=w<600;const c=await (ph?b:bd).newContext({viewport:{width:w,height:h},colorScheme:scheme,deviceScaleFactor:2,isMobile:ph,hasTouch:ph});const p=await c.newPage();p.on('console',m=>['error','warning'].includes(m.type())&&console.log(w,scheme,m.text().slice(0,200)));p.on('pageerror',e=>console.log('ERR',e.message));
 const s=n=>p.screenshot({path:`${O}${w}-${scheme}-${n}.png`});const go=async v=>{await p.evaluate(v=>{S4.app.go(document.getElementById('app'),v)},v);await p.waitForTimeout(1300);await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(300)};
 await p.goto('http://localhost:8123/index.html?speed=20#today');await p.waitForTimeout(900);await s('1-today');
 await p.click('#start');await p.waitForTimeout(700);await p.click('#big');await p.waitForTimeout(500);await s('2-hold-breathe-up');
 await p.click('#big');await p.waitForTimeout(600);await s('3-hold-going-under');await p.waitForTimeout(3300);await p.click('#tap');await p.waitForTimeout(2300);await s('4-hold-at-the-plate');
 await p.click('#big');await p.waitForTimeout(45);if(ph)await s('5-coming-up');await p.waitForTimeout(700);
 for(let i=0;i<3;i++){await p.click('#big');await p.waitForTimeout(3600);await p.click('#tap');await p.waitForTimeout(200);await p.click('#tap');await p.waitForTimeout(1500+i*500);await p.click('#big');await p.waitForTimeout(500)}
 await p.click('#end');await p.waitForTimeout(1200);await p.evaluate(()=>scrollTo(0,0));await s('6-table-result');await p.click('#finish');await p.waitForTimeout(1000);await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(300);await s('7-today-done');
 await go('dives');await s('8-dives');if(ph)await p.tap('[data-value=d47]');else await p.click('[data-value=d47]');await p.waitForTimeout(800);await s('9-dive');if(ph){await p.click('#bar .s4-icon-button');await p.waitForTimeout(600)}
 await go('season');await s('10-season');await p.evaluate(()=>scrollTo(0,700));await p.waitForTimeout(1200);await s('11-season-more');
 await go('coach');await s('12-coach');await p.click('#asks .s4-chip');await p.waitForTimeout(3200);await s('13-coach-streaming');await p.waitForTimeout(7500);await p.evaluate(()=>scrollTo(0,1e5));await p.waitForTimeout(700);await s('14-coach-proposal');await p.click('[data-answer=yes]');await p.waitForTimeout(700);await s('15-coach-approved');
 await go('settings');await s('16-settings');await c.close();}
await b.close();await bd.close();
