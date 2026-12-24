require('../sim.js');const S=globalThis.Sim;const now=+process.argv[2]||17*60+24.1;
const h={};let best=[];for(let seed=1;seed<3000;seed++){const g=S.start(seed,now);const past=S.conflicts(g.list,now-25,now).length;const c=S.conflicts(g.list,now,now+60);const ty=new Set(c.map(x=>x.type));h[c.length]=(h[c.length]||0)+1;
 if(c.length>=4&&c.length<=6&&ty.size==3&&c[0].t>now+4&&c[0].t<now+12)best.push([seed,past,ty.size])}
console.log(S.timetable().length,h,best.length);
best.sort((a,b)=>a[1]-b[1]);
for(const [seed,past] of best.slice(0,10)){const g=S.start(seed,now);const cc=S.conflicts(g.list,now,now+60);console.log('seed',seed,'past',past,'on line',g.list.filter(s=>S.where(s,now)).length);for(const x of cc){console.log('  ',S.hm(x.t),x.type,x.x.id,x.y.id,x.place,x.need,'|',S.ways(g.list,x,now,now+60).slice(0,3).map(w=>w.text+' ['+w.fresh.length+'/'+w.gone+']').join(' ; '))}}
