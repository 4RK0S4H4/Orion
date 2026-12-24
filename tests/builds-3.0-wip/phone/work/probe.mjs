import {createRequire} from 'module';const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const b=await chromium.launch();
for(const [w,h] of [[390,844],[1280,800],[1600,1000]]){const p=await b.newPage({viewport:{width:w,height:h}});await p.goto('http://localhost:8123/index.html#today');await p.waitForTimeout(600);
console.log(w,await p.evaluate(()=>{const r=s=>{const e=document.querySelector(s).getBoundingClientRect();return [e.left,e.right].map(Math.round)};return JSON.stringify({docw:document.documentElement.clientWidth,scrollw:document.documentElement.scrollWidth,sea:r('.fm-sea-bg'),content:r('.s4-content'),bar:r('#bar'),gut:getComputedStyle(document.documentElement).scrollbarGutter})}))}
await b.close();
