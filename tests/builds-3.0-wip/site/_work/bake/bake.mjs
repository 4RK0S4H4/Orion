import fs from 'fs';import {createRequire} from 'module';import {execFileSync} from 'child_process';const require=createRequire('/home/user/');const {chromium}=require('playwright');
import {jobs} from './jobs.mjs';
const [,,pat='.',scale='1',outdir='out']=process.argv;fs.mkdirSync(outdir,{recursive:true});
const br=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const pg=await br.newPage();pg.on('console',m=>console.log(m.text()));
await pg.setContent(`<style>@font-face{font-family:Av;src:url(data:font/woff2;base64,${fs.readFileSync('../fonts/x/fontsource-averia-serif-libre/package/files/averia-serif-libre-latin-400-normal.woff2').toString('base64')})}</style><p style="font-family:Av">x</p>`);await pg.evaluate(()=>document.fonts.load('40px Av'));
for(const j of jobs.filter(j=>new RegExp(pat).test(j.name))){const t0=Date.now();const s=+scale;const W=Math.round(j.w*s),H=Math.round(j.h*s);
 const src='#version 300 es\n'+fs.readFileSync('common.glsl','utf8')+(j.pre?fs.readFileSync(j.pre,'utf8'):'')+fs.readFileSync(j.shader,'utf8');
 const url=await pg.evaluate(async({src,W,H,u,stamp})=>{const c=document.createElement('canvas');const T=192;c.width=T;c.height=T;const gl=c.getContext('webgl2',{premultipliedAlpha:true,preserveDrawingBuffer:true,alpha:true});
  const out=document.createElement('canvas');out.width=W;out.height=H;const x=out.getContext('2d');
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
  const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,src));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));gl.useProgram(p);
  const L=n=>gl.getUniformLocation(p,n);gl.uniform2f(L('R'),W,H);
  for(const[k,v]of Object.entries(u)){if(k==='P'||k==='G')gl.uniform4fv(L(k),new Float32Array(v.flat()));else if(k==='nP'||k==='gid')gl.uniform1i(L(k),v);else if(Array.isArray(v))gl['uniform'+v.length+'f'](L(k),...v);else gl.uniform1f(L(k),v)}
  if(stamp){const s=document.createElement('canvas');s.width=512;s.height=512;const y=s.getContext('2d');y.fillStyle='#000';y.fillRect(0,0,512,512);y.fillStyle='#fff';y.filter='blur(2px)';y.textAlign='center';y.textBaseline='middle';y.font='190px Av';y.fillText(stamp,256,262);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,s);gl.generateMipmap(gl.TEXTURE_2D);gl.uniform1i(L('stamp'),0)}
  for(let yy=0;yy<H;yy+=T)for(let xx=0;xx<W;xx+=T){gl.uniform2f(L('O'),xx,H-yy-T);gl.viewport(0,0,T,T);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3);x.drawImage(c,xx,yy);}
  gl.getExtension('WEBGL_lose_context').loseContext();return out.toDataURL('image/png')},{src,W,H,u:j.u,stamp:j.stamp});
 fs.writeFileSync(`${outdir}/${j.name}.png`,Buffer.from(url.split(',')[1],'base64'));console.log(j.name,W,H,((Date.now()-t0)/1000).toFixed(1)+'s');}
await br.close();
