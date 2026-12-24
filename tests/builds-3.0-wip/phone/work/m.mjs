import {createRequire} from 'module';const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+process.cwd()+'/spec.html');await p.waitForTimeout(300);
console.log(await p.evaluate(()=>{const o={};for(const ft of ['normal',"'tnum'"])for(const w of [600])for(const s of [150,125,100,87,75,67,60,50]){const r=[];for(const c of ['0','1','2','3','4','5','6','7','8','9',':','m','.','F'].concat(['0:00'])){const e=document.createElement('span');e.style.cssText=`font:${w} 100px anybody;font-stretch:${s}%;font-feature-settings:${ft};position:absolute`;e.textContent=c;document.body.append(e);r.push(Math.round(e.getBoundingClientRect().width))}o[ft+s]=r.join(' ')}return o}));
const {default:fs}=await import('fs');
await b.close();
