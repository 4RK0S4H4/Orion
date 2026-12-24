import {readFileSync} from 'fs';import vm from 'vm';
const A='/tmp/claude-0/s/046374784655/scratchpad/v3/skill/orion/assets/';
const sb={window:{}};vm.runInNewContext(readFileSync(A+'m3color.js','utf8'),sb);const kit=sb.window.S4ColorKit(sb.window.M3Color,{fab:.75,color:.9,lo:0,hi:255});
for(const [s,v] of [['#f0481e','fidelity'],['#f0481e','vibrant'],['#ff5a1f','fidelity']])for(const d of [false,true]){const c=kit.schemeFor(d,0,{seed:s,variant:v,variantSet:true,surfaces:'neutral'});console.log(s,v,d,c['--s4-color-nav-selected'],c['--s4-color-on-nav-selected'],c.primary,c['primary-container'],c['on-primary-container'])}
const c=kit.schemeFor(true,0,{seed:'#00565e',variant:'vibrant',variantSet:true,surfaces:'tinted'});console.log(c);
console.log(kit.scopedCss.toString().slice(0,1500));
