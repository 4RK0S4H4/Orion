#!/usr/bin/env node
/* scripts/mangle.mjs (round 148, decision 0138) renames local variables in the .min.js files. Each case runs as written and
   mangled and must answer the same; what the renamer cannot read it must refuse, never guess. No browser. */
import { runInNewContext } from 'node:vm';
import { mangle, shortMarks } from '../scripts/mangle.mjs';
import { minCss, minJs } from '../scripts/minify.mjs';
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
  /* round 156: what becomes an arrow, and what must not */
  'a function that reads this stays one': '(function(){var o={n:4,get:function(){return this.n},far:function(){return [1].map(function(){return typeof this})}};return o.get()})()',
  'this inside a function inside is that function\'s': '(function(){var o={n:2,all:function(){var me=this;return [1,2].map(function(x){return x*me.n}).join()}};return o.all()+[3].map(function(y){return function(){return this.z}.call({z:y})})})()',
  'arguments stay with their function': '(function(){var f=function(){return arguments.length},g=function(a){return (function(){return arguments.length})(1,2,3)+a};return f(1,2)+g(1)})()',
  'an object, a list with commas and nothing at all, returned': '(function(){var a=function(x){return {k:x}},b=function(x,y){return x++,x+y},c=function(){},d=function(){return};return [a(1).k,b(1,2),c(),d()].join()})()',
  'beside an operator, and called where it stands': '(function(on){var f=on||function(){return 5},g=on?function(){return 1}:function(){return 2};return f()+g()+(function(x){return x})(3)+function(x){return x*2}(4)})(0)',
  'line breaks: a declared function and a block need nothing, a function that is a value needs its semicolon': '(function(){function a(){return 1}\nfunction b(){return 2}\nvar f=function(){return 3}\nvar o={n:4}\nif(o.n){o.n++}\nelse{o.n=0}\ndo{o.n++}\nwhile(o.n<7)\nif(!o)f=function(){return 9}\nelse f.k=1\ntry{null.x}\ncatch(e){o.n++}\nfinally{o.n++}\nreturn [a(),b(),f(),o.n,f.k].join()})()',
  'line breaks that go on: a bracket after a value, in, and two signs': '(function(){var s=0,g=function(h){return h}\n(5),k={a:1}\n["a"],q="a" in {a:1}\n,n=1+\n+2,t=n+\n"b"\nfor(var i=0;i<2;i++){s++}\n[s].forEach(function(v){s+=v})\nreturn [g,k,q,n,t,s].join()})()',
  'a method that reads this, with a name the language uses too': '(function(){var o={n:3,get:function(){return this.n},delete:function(k){this.n-=k;return arguments.length},f:function(){return this}.bind({z:8}),two:0?1:function(){return typeof this}};return [o.get(),o.delete(1),o.n,o.f().z,o.get.name,(0,o.two)()].join()})()',
  'no parameter: the one it is given hides nothing it reads': '(function(e,t,n,r){var f=function(){return [e,t,n,r].join()},g=function(){var e;return e},h=function(){return function(x){return x+t}};return f(9)+g(5)+h(7)(1)})(1,2,3,4)',
  'numbers below one': '(function(on){return [on?0.5:0.25,1-0.5,-0.1,10.5].join()})(1)',
  /* round 158: what an independent reading of the renamer found */
  'a line break after a function that is a value, and an operator on the next line': '(function(on){var f=on&&function(){return 5}\n||function(){return 6}\nvar g=function(){return 1}\n&&3\nvar h=function(){return 1}\n+"b"\nvar k=function(){return 2}\n?7:8\nvar m=[function(x){return x}\n,2].length\nvar n=function(){return 4}\nvar o={a:1}\nif("call" in function(){return 1}\n&&n)m++\nreturn [f(),g,typeof h,k,m,n(),o.a].join()})(0)',
  'made with new, with nothing in it that says so': '(function(){var P=function(k){return {k:k}},Q;Q=function(){return {k:2}};var o={R:function(){return {k:3}}};o.S=function(){return {k:4}};return [new P(1).k,new Q().k,new Q.prototype.constructor().k,new o.R().k,new o.S().k].join()})()',
  'made with new': '(function(){var P=function(){this.w=1};P.prototype.v=7;return new P().v})()',
};
/* round 156: selectors, and Orion's private marks on an element */
const answers = (src) => { const m = mangle(src); return [String(runInNewContext(src)), String(runInNewContext(m)), m]; };
for (const [src, to, what] of [
  ["e.setAttribute('aria-x','true');e.setAttribute('b','false');e.setAttribute('c','0');e.setAttribute('d','-1');e.setAttribute('f','true'+x);e.put('g','true')", "e.setAttribute('aria-x',!0);e.setAttribute('b',!1);e.setAttribute('c',0);e.setAttribute('d',-1);e.setAttribute('f','true'+x);e.put('g','true')", 'setAttribute writes true, false and a number as the same words; any other call, and a value that goes on, stays'],
  [";a.appendChild(b);if(a)a.b(c)[d].appendChild(e);else f.appendChild(g(h))", ";a.append(b);if(a)a.b(c)[d].append(e);else f.appendChild(g(h))", 'appendChild is append in a statement of its own (at the very end of a file it stays: nothing says that the statement ends)'],
  ["x=a.appendChild(b);a.appendChild(b).c=1;f(a.appendChild(b));y=[a.appendChild(b)];on&&a.appendChild(b);z={k:a.appendChild(b)};(p||q).appendChild(r);", "x=a.appendChild(b);a.appendChild(b).c=1;f(a.appendChild(b));y=[a.appendChild(b)];on&&a.appendChild(b);z={k:a.appendChild(b)};(p||q).appendChild(r);", 'and stays where something asks for its answer'],
  [";if(!e.hasAttribute('tabindex'))e.setAttribute('tabindex','-1');a&&a.setAttribute('tabindex','0');", ";if(!e.hasAttribute('tabindex'))e.tabIndex=-1;a&&a.setAttribute('tabindex',0);", 'tabindex is tabIndex in a statement of its own'],
  ["var a=e.target.closest&&e.target.closest('.a');if(h&&h.closest&&h.closest(b)||c)d()", "var a=e.target.closest?.('.a');if(h&&h.closest?.(b)||c)d()", 'a look for closest before it is called is asked once'],
  ["a=!e.closest&&e.closest(b);a=e.closest&&e.closest(b).c;a=e.closest&&e.closest(b)===c;a=e.closest&&f.closest(b);a=g().closest&&g().closest(b)", "a=!e.closest&&e.closest(b);a=e.closest&&e.closest(b).c;a=e.closest&&e.closest(b)===c;a=e.closest&&f.closest(b);a=g().closest&&g().closest(b)", 'and stays where more is asked of the answer'],
  ["a=b.c==null?0:b.c;f(b!=null?b:g(c,d));x=[b==null?c+1:b]", "a=b.c??0;f(b??g(c,d));x=[b??c+1]", 'null or itself is ??'],
  ["a=b==null?c||d:b;a=b==null?0:b.c;a=b==null?0:b+1;a=b===null?0:b;a=c+b==null?0:b;a=b==null?0:c;a=b!=null?b:c?d:e;a=b!=null?b:c&&d;a=b!=null?b+1:c;a=g()==null?0:g()", "a=b==null?c||d:b;a=b==null?0:b.c;a=b==null?0:b+1;a=b===null?0:b;a=c+b==null?0:b;a=b==null?0:c;a=b!=null?b:c?d:e;a=b!=null?b:c&&d;a=b!=null?b+1:c;a=g()==null?0:g()", 'and any other choice stays'],
  ["try{a()}catch(b){}try{a()}catch(b){f(b)}", "try{a()}catch{}try{a()}catch(s){f(s)}", 'a catch whose name nothing reads has none'],
  ["(function(e){return e.appendChild(d)})", "(e=>e.appendChild(d))", 'and where it is what a function returns'],
  ['e.closest(\'[role="tab"], .a > .b, :scope > button\')', "e.closest('[role=tab],.a > .b,:scope > button')", 'a selector loses the quotes round a plain name and the space before a sign'],
  ['e.matches(\'input[type="date"][data-x], .s4-a[data-n="3"], [title="a b"], [c=""]\')', 'e.matches(\'input[type=date][data-x],.s4-a[data-n="3"],[title="a b"],[c=""]\')', 'a value that is no plain name keeps its quotes'],
  ['e.closest(on?\'.a[title="b, .c"], .d\':\'.e, [k="f, .g\'+x)', 'e.closest(on?\'.a[title="b, .c"],.d\':\'.e, [k="f, .g\'+x)', 'what stands in quotes stays, and a string with a quote left open'],
  ["var L='.a, .b, .c'.split(', '),K=['.a, .b'],t={x:'.md, .txt'}", "var L='.a, .b, .c'.split(', '),K=['.a, .b'],t={x:'.md, .txt'}", 'a string that is handed to nothing that reads a selector stays (a script may split it, or a person read it)'],
  ["f('.pdf, .csv',q(e.closest(g('.a, .b'))))", "f('.pdf, .csv',q(e.closest(g('.a, .b'))))", 'nor one inside another call'],
  ["e.closest('button, a[href], select')", "e.closest('button, a[href], select')", 'a space before a letter stays (a script may split a list there)'],
  ['var s=\'<a class="x" data-b="[k="v"], .c">\'', 'var s=\'<a class="x" data-b="[k="v"], .c">\'', 'markup stays'],
  ["var s='Press Tab, .5 or [Esc], [Home]. Choose {n}, .a'", "var s='Press Tab, .5 or [Esc], [Home]. Choose {n}, .a'", 'words a person reads stay'],
]) say(mangle(src) === to, `${what}${mangle(src) === to ? '' : ': ' + mangle(src)}`);
{
  const src = '(function(el){el._s4key=1;el._s4keep=2;el._s4seen={_s4key:3,b:el._s4key};el._s4in=4;var has="_s4in" in el,o={_s4own:5};return [el._s4key,el._s4keep,el._s4seen._s4key,el._s4seen.b,has,o._s4own,Object.keys(el).length].join()})({})';
  const map = shortMarks(src + ';window.x=y._s4t', 'a page reads el._s4keep; and el._s4e of its own'), [a, b, m] = answers(src);
  say(a === b && !/_s4(key|seen|own)\b/.test(m), `Orion's private marks are short, and mean the same: ${m}`);
  say(/_s4keep\b/.test(m) && !map.has('_s4keep'), 'one that a page, a checker or a test reads stays');
  say(!map.has('_s4in') && /\._s4in=4/.test(m), 'one that a script writes in a string stays');
  say(new Set(map.values()).size === map.size && ![...map.values()].some((x) => /^_s4(e|t|in|keep)$/.test(x)), `no short name is another's, nor one that is there already: ${[...map.values()]}`);
  for (const x of ["el['_s4'+name]", "el['_s4key'+n]", "var p='_s4';el[p+n]"]) { let threw = false; try { shortMarks(`(function(el,name,n){${x}=1})`); } catch { threw = true; } say(threw, `a mark put together from pieces stops the build: ${x}`); }
  shortMarks(''); say(/_s4key/.test(mangle('(function(el){el._s4key=1})({})')), 'with no list every one stays');
}
for (const [what, src] of Object.entries(CASES)) { let a, b, m = ''; try { m = mangle(src); a = String(runInNewContext(src)); b = String(runInNewContext(m)); } catch (e) { b = e.message; } say(a !== undefined && a === b, `${what}${a === b ? '' : `: ${a} became ${b} (${m})`}`); }
for (const src of ['let a=1', 'const f=1', 'var f=(a)=>a', 'function f({a}){}', 'var s=`x`', 'var o={get a(){return 1}}', 'class A{}', 'var{a}=b', 'function f(of){return of}', 'var of=1', 'function g(){var P=on?function(){return {}}:function(){return []};return new P()}', 'function g(P){return new P()}']) { let threw = false; try { mangle(src); } catch { threw = true; } say(threw, `refuses ${src}`); }
say(!/function/.test(minJs('(function(){window.a=[1].map(function(x){return x.id})})()')), 'a function with no name is an arrow in the .min files');
const m = minJs('(function () { var several = 1, letters = 2; window.answer = several + letters; })();'); say(!/several|letters/.test(m) && /window\.answer/.test(m), 'the build\'s minifier uses it: ' + m.trim());
say(/S4\.table/.test(minJs('(function(){var S4=window.S4;S4.table=1})()')), 'S4 keeps its name: scripts/packs.mjs reads what a file writes');
{
  const css = minCss('.z{gap:0}.a:dir(rtl){top:0}.b{top:0}.c:dir(rtl){left:0}.d:dir(rtl){left:0}.e{right:0}.f{right:0}');
  say(css === '.z{gap:0}.a:dir(rtl){top:0}.b{top:0}.c:dir(rtl),.d:dir(rtl){left:0}.e,.f{right:0}', 'a rule with :dir() is joined only to another with it: a browser that does not know it would drop both: ' + css);
}
process.exit(fail);
