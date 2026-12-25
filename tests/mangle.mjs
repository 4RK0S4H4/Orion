#!/usr/bin/env node
/* scripts/mangle.mjs (round 148, decision 0138) renames local variables in the .min.js files. Each case runs as written and
   mangled and must answer the same; what the renamer cannot read it must refuse, never guess. No browser. */
import { runInNewContext } from 'node:vm';
import { mangle } from '../scripts/mangle.mjs';
import { minJs } from '../scripts/minify.mjs';
let fail = 0; const say = (ok, what) => { if (!ok) fail = 1; console.log((ok ? 'ok   ' : 'FAIL ') + what); };
const CASES = {
  'a var in a block is the function\'s': '(function(){function f(value){if(value){var inner=value*2}return inner}return [f(2),f(0)]})()',
  'a catch name hides only its block': '(function(){var e=1,err=2;try{throw 5}catch(err){e+=err}return e+err})()',
  'an outer name used inside a catch\'s function': '(function(outer){return (function(){try{null.x}catch(x){return outer+typeof x}})()})("o")',
  'a global read inside keeps its name': 'var t=7;(function(first,second){return first+second+t})(1,2)',
  'keys and properties stay, a shorthand is written out': '(function(){var alpha=1,beta=2,o={alpha,b:beta};o.alpha+=beta;return JSON.stringify(o)})()',
  'a ternary is not a label, a label is not a name': '(function(list){var out=[];next:for(var i=0;i<list.length;i++){for(var j=0;j<3;j++){if(list[i]===j)continue next}out.push(list[i]?list[i]:-1)}return out.join()})([1,5,2,9])',
  'case with a name, then a block': '(function(kind){var A=1,B=2,r=0;switch(kind){case A:{r=A;break}case B:r=B;break;default:r=-1}return r})(2)',
  'a named function expression calls itself': '(function(){var fact=function me(n){return n<2?1:n*me(n-1)};return fact(5)})()',
  'function names stay': '(function(){function paint(rows){return rows}return paint.name})()',
  'a var with no value, over several lines': '(function(){var a,\nb=2\nvar c=b\nreturn [typeof a,b,c].join()})()',
  'a var statement a line break ends': '(function(){var n=0,add=function(k){n+=k}\nadd(1),add(2)\nreturn n})()',
  'a regular expression with a slash and quotes': '(function(text){var re=/[/"\']+/g;return text.replace(re,"-")})("a/b\\"c")',
  'a parameter over an outer var of the same name': '(function(){var x=1,f=function(x){return x+1};return f(5)+x})()',
  'for in, and typeof something never declared': '(function(o){var s="";for(var key in o)s+=key;return s+typeof nowhere})({a:1,b:2})',
};
for (const [what, src] of Object.entries(CASES)) { let a, b, m = ''; try { m = mangle(src); a = String(runInNewContext(src)); b = String(runInNewContext(m)); } catch (e) { b = e.message; } say(a !== undefined && a === b, `${what}${a === b ? '' : `: ${a} became ${b} (${m})`}`); }
for (const src of ['let a=1', 'const f=1', 'var f=(a)=>a', 'function f({a}){}', 'var s=`x`', 'var o={get a(){return 1}}', 'class A{}', 'var{a}=b']) { let threw = false; try { mangle(src); } catch { threw = true; } say(threw, `refuses ${src}`); }
const m = minJs('(function () { var several = 1, letters = 2; window.answer = several + letters; })();'); say(!/several|letters/.test(m) && /window\.answer/.test(m), 'the build\'s minifier uses it: ' + m.trim());
say(/S4\.table/.test(minJs('(function(){var S4=window.S4;S4.table=1})()')), 'S4 keeps its name: scripts/packs.mjs reads what a file writes');
process.exit(fail);
