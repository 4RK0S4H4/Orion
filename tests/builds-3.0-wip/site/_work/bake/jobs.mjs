const pot=(x,z,s,k,red,g=0,half=0,seed=1)=>({P:[x,z,s,k],G:[red,g,half,seed]});
const pots=(name,w,h,list,u)=>({name,w,h,shader:'pots.glsl',u:{shift:[0,0],zoom:2.6,camY:1.35,camZ:7.2,lookY:.75,night:0,ground:0,fadeT:.3,fadeB:.16,horizonOn:1,nP:list.length,P:[...list,...Array(6-list.length).fill(pot(0,0,1,0,0))].slice(0,6).map(p=>p.P),G:[...list,...Array(6-list.length).fill(pot(0,0,1,0,0))].slice(0,6).map(p=>p.G),...u}});
const tile=(g,red,n)=>({name:`tile-${['slack-water','reedbed','mudlark','oyster','sea-fret','buoy'][g]}-${red?'no-air':'air'}`,w:960,h:1200,shader:'tile.glsl',stamp:n,u:{gid:g,red,seed:g*3.1+1.3}});
const flat=(name,w,h,shader,u)=>({name,w,h,shader,u,pre:shader==='mapbake.glsl'?'map-core.glsl':null});
export const jobs=[
 ...[[0,'slack-water',[0,-1.75],3.7],[4,'sea-fret',[0,-1.7],3.7]].flatMap(([g,n,mc,mz])=>[0,1].map(r=>({name:`macro-${n}-${r?'no-air':'air'}`,w:2000,h:860,shader:'tile.glsl',stamp:String(g+1),u:{gid:g,red:r,seed:g*3.1+1.3,mz,mc}}))),
 flat('ports',2400,1100,'ports.glsl',{ctr:[0,0],zoom:1.75}),
 flat('ports-m',1200,1400,'ports.glsl',{ctr:[-.60,0],zoom:2.0}),
 flat('map-low',1600,1200,'mapbake.glsl',{tide:.18,night:0}),flat('map-low-night',1600,1200,'mapbake.glsl',{tide:.18,night:1}),
 pots('hero-m-air',1200,1500,[pot(0,0,1.72,0,0,0,0,2.2)],{shift:[0.03,-.03],camY:2.02,lookY:.80,zoom:1.95,fadeT:.14,fadeB:.14}),
 pots('hero-m-no-air',1200,1500,[pot(0,0,1.72,0,1,0,0,2.2)],{shift:[0.03,-.03],camY:2.02,lookY:.80,zoom:1.95,fadeT:.14,fadeB:.14,night:1}),
 pots('half',1500,1500,[pot(0,0,1.72,4,1,0,1,4.7)],{shift:[0,-.04],camY:2.0,lookY:.78,zoom:2.9,fadeT:.12,fadeB:.12}),
 pots('half-night',1500,1500,[pot(0,0,1.72,4,1,0,1,4.7)],{shift:[0,-.04],camY:2.0,lookY:.78,zoom:2.9,fadeT:.12,fadeB:.12,night:1}),
 ...[0,1].map(n=>pots('open'+(n?'-night':''),2400,1160,[pot(0,0,1.72,4,1,0,1,4.7)],{shift:[0,-.075],camY:2.0,lookY:.78,zoom:2.55,fadeT:.26,fadeB:.13,night:n})),
 ...[0,1].map(n=>pots('shelf'+(n?'-night':''),2600,1000,[pot(-3.35,0,1.15,4,1,0,0,1.1),pot(-1.72,.1,1.12,1,1,0,0,3.4),pot(0,0,1.2,4,1,0,1,4.7),pot(1.72,.1,1.22,3,.0,0,0,6.2),pot(3.4,0,1.15,0,0,0,0,8.8)],{zoom:2.35,camY:1.75,camZ:8.2,lookY:.5,shift:[0,-.12],fadeT:.2,fadeB:.16,night:n})),
 ...[0,1,2,3,4,5].flatMap(g=>[tile(g,0,String(g+1)),tile(g,1,String(g+1))]),
 pots('hero-air',2400,1350,[pot(0,0,1.72,0,0,0,0,2.2)],{shift:[.29,-.055],camY:2.02,lookY:.80,fadeT:.2,fadeB:.14}),
 pots('hero-no-air',2400,1350,[pot(0,0,1.72,0,1,0,0,2.2)],{shift:[.29,-.055],camY:2.02,lookY:.80,fadeT:.2,fadeB:.14,night:1}),

];
