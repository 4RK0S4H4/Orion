const {chromium}=require('playwright');(async()=>{const srv=await require('./srv.cjs')();const b=await chromium.launch();
const which=process.argv.slice(2);const all=[['1280d',1280,800,'dark'],['1280l',1280,800,'light'],['1600d',1600,1000,'dark'],['1600l',1600,1000,'light'],['390d',390,844,'dark'],['390l',390,844,'light']];
for(const [n,w,h,m] of all){if(which.length&&!which.includes(n))continue;const c=await b.newContext({viewport:{width:w,height:h},colorScheme:m,deviceScaleFactor:+(process.env.DPR||1),hasTouch:w<600,isMobile:w<600});const p=await c.newPage();p.on('console',x=>['error','warning'].includes(x.type())&&console.log(n,x.type(),x.text()));p.on('pageerror',e=>console.log(n,'PAGEERR',e.stack));
await p.goto(srv.url);await p.waitForTimeout(900);await p.screenshot({path:`_work/${n}.png`});
if(w<600)if(!process.env.Q)for(const v of ['clashes','trains','log','line']){await p.click(`#nav [value=${v}]`);await p.waitForTimeout(400);await p.screenshot({path:`_work/${n}-${v}.png`})}
await c.close()}await b.close();srv.close()})()
