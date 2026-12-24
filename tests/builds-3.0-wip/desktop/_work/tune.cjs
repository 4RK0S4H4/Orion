require('../sim.js');const S=globalThis.Sim;
let t0=performance.now();const l=S.timetable();console.log(l.length,'services',(performance.now()-t0|0)+'ms');const k={};l.forEach(s=>k[s.kind+s.dir]=(k[s.kind+s.dir]||0)+1);console.log(k,'plan conflicts',S.conflicts(l,0,1600).length);
const ids=new Set(l.map(s=>s.id));console.log('unique',ids.size);
const now=17*60+24.1;
let best=[];for(let seed=1;seed<400;seed++){const g=S.start(seed,now);const past=S.conflicts(g.list,now-25,now).length;const c=S.conflicts(g.list,now,now+60);const ty=new Set(c.map(x=>x.type));
 if(c.length>=4&&c.length<=5&&ty.size==3&&c[0].t>now+4&&c[0].t<now+10&&past<2){best.push([seed,past,c])}}
for(const [seed,past,c] of best.slice(0,8)){const g=S.start(seed,now);const cc=S.conflicts(g.list,now,now+60);console.log('seed',seed,'past',past,'on line',g.list.filter(s=>S.where(s,now)).length);for(const x of cc){console.log('  ',S.hm(x.t),x.type,x.x.id,x.y.id,x.place,x.need,'|',S.ways(g.list,x,now,now+60).slice(0,3).map(w=>w.text+' ['+w.fresh.length+'/'+w.gone+']').join(' ; '))}}
console.log(best.length);
