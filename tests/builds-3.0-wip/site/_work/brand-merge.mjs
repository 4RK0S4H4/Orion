/* One brand, two weathers: Orion's own generated brand files for a copper green and a copper red, joined so light mode is
   the green (air in the kiln) and dark mode the red (no air). Every value is brand.mjs output; nothing is mixed by hand. */
import fs from 'fs';const g=fs.readFileSync('g.css','utf8'),r=fs.readFileSync('r.css','utf8');
const parse=(s)=>{s=s.slice(s.indexOf('*/')+2);const out=[];let stack=[],buf='';for(const c of s){if(c==='{'){stack.push(buf.trim());buf='';}else if(c==='}'){if(buf.trim())out.push({path:[...stack],decl:buf.trim()});buf='';stack.pop();}else buf+=c;}return out;};
const G=parse(g),R=parse(r);const map=(b)=>new Map(b.decl.match(/(--[\w-]+):((?:[^;(]|\([^)]*\))+)/g).map(x=>[x.slice(0,x.indexOf(':')),x.slice(x.indexOf(':')+1)]));
const key=b=>b.path.join('|');const Rm=new Map(R.map(b=>[key(b),b]));let css='';
G.forEach((b,i)=>{const rb=R[i];if(key(rb)!==key(b))throw new Error('shape '+key(b)+' / '+key(rb));const p=key(b);let decl;
 if(p.includes('@scope')){const a=map(b),c=map(rb);const ks=new Set([...a.keys(),...c.keys()]);decl=[...ks].map(k=>{const x=a.get(k),y=c.get(k);const pick=(v,n)=>{if(v==null)return 'initial';const m=v.match(/^light-dark\((.+),([^,]+)\)$/);return m?m[n]:v;};const l=pick(x,1),d=pick(y,2);return k+':'+(l===d?l:/^[\d.]+$/.test(l)||l==='initial'||d==='initial'?(/^[\d.]+$/.test(l)?Math.max(+l,+d||0):'initial'):`light-dark(${l},${d})`);}).join(';');}
 else decl=(/dark/.test(p)?rb:b).decl;
 if(decl.startsWith('--s4-brand:'))decl=b.decl;
 css+=b.path.map(x=>x+'{').join('')+decl+'}'.repeat(b.path.length)+'\n';});
fs.writeFileSync('../tidewater.brand.css','/* Tidewater: copper green in light (air), copper red in dark (no air). Joined by _work/brand-merge.mjs from two files\n   Orion\'s brand.mjs generated (#1f6f5c and #a3231f, fidelity). Regenerate both after updating Orion. */\n'+css);
console.log(css.length);
