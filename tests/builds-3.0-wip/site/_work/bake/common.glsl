precision highp float; precision highp int;
#define PI 3.14159265
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec2 h22(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.xx+a.yz)*a.zy);}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s;}
float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*n3(p);p=p*2.03+7.1;a*=.5;}return s/.875;}
/* voronoi edge distance, for crackle */
float crack(vec2 x){vec2 n=floor(x),f=fract(x),mg,mr;float md=8.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),o=h22(n+g);vec2 r=g+o-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
 md=8.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=mg+vec2(i,j),o=h22(n+g);vec2 r=g+o-f;if(dot(mr-r,mr-r)>1e-5)md=min(md,dot(.5*(mr+r),normalize(r-mr)));}return md;}
/* random spots: returns 0..1 coverage */
float spots(vec3 p,float dens,float r){vec3 i=floor(p);float m=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 c=i+vec3(x,y,z),h=h33(c);if(h.x>dens)continue;vec3 o=c+h33(c+9.7);float rr=r*(.35+.65*h.y);m=max(m,1.-smoothstep(rr*.55,rr,length(p-o)));}return m;}
float smax(float a,float b,float k){float h=clamp(.5-.5*(b-a)/k,0.,1.);return mix(b,a,h)+k*h*(1.-h);}
float smin(float a,float b,float k){return -smax(-a,-b,k);}
vec3 toneMap(vec3 c){c=max(c,0.);c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}

/* ---- the glazes. t: thickness 0 (bare ridge) .. 1 (normal) .. 1.6 (pooled); p: a point on the ware in cm-ish units; red: 0 air, 1 no air */
struct Mat{vec3 c;float rough;float spec;float bump;};
vec3 ramp3(vec3 a,vec3 b,vec3 c,float t){return t<.5?mix(a,b,smoothstep(0.,1.,t*2.)):mix(b,c,smoothstep(0.,1.,t*2.-1.));}
vec3 S(int r,int g,int b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
Mat glaze(int id,float red,float t,vec3 p){
 Mat m;m.rough=.04;m.spec=1.;m.bump=0.;
 vec3 q=p*vec3(1.,.35,1.);                       /* runs downhill */
 float w=fbm(q*1.1+fbm(p*.9)*1.6), w2=fbm(q*3.7+11.), fine=fbm3(p*14.);
 float tt=clamp(t*.62+(w-.47)*.55+(w2-.47)*.22,0.,1.);
 vec3 A,B; 
 if(id==0){ /* Slack Water: copper */
  float mot=fbm(q*2.1+w2*2.2);
  A=ramp3(S(208,208,186),S(112,152,132),S(20,72,66),tt); A=mix(A,S(176,190,166),.5*smoothstep(.42,.80,mot)*(1.-tt*.7)); A=mix(A,S(34,92,92),.5*smoothstep(.60,.30,mot)*tt); A=mix(A,S(120,96,64),.35*spots(p*6.,.12,.15));
  float tr=clamp(t*.86+(w-.47)*.75,0.,1.); B=ramp3(S(224,214,198),S(142,20,20),S(52,5,11),smoothstep(.10,1.,tr)); 
  float str=fbm3(vec3(p.x*4.5,p.y*.5,p.z*4.5)+w*3.); B=mix(B,S(176,40,34),.5*smoothstep(.42,.80,str)); B=mix(B,S(70,14,40),.5*smoothstep(.46,.80,mot)); B=mix(B,S(214,176,156),.7*smoothstep(.55,.80,str)*smoothstep(.95,.45,t)); m.rough=.03;
 }else if(id==1){ /* Reedbed: ash, 2% iron */
  float riv=smoothstep(.38,.70,fbm3(vec3(p.x*2.6+w*2.5,p.y*.42,p.z*2.6)));
  A=ramp3(S(226,212,176),S(196,142,66),S(104,54,18),clamp(tt*.95+riv*.26-.10,0.,1.)); B=ramp3(S(208,210,190),S(146,172,152),S(66,106,92),clamp(tt+riv*.26-.10,0.,1.));m.bump=riv*.35;
 }else if(id==2){ /* Mudlark: the local mud, 9% iron */
  float br=smoothstep(.52,.05,t*.75+(w-.47)*.5); A=mix(S(48,24,12),S(150,82,30),br); A=mix(A,S(92,50,22),.5*smoothstep(.5,.68,w2));
  B=mix(S(14,11,11),S(150,62,20),br); float oil=spots(p*7.,.4,.42)*smoothstep(.35,.8,t); B=mix(B,S(118,104,92),oil*.55);m.rough=.03;
 }else if(id==3){ /* Oyster: shell-ash matt */
  A=ramp3(S(214,192,158),S(238,231,214),S(248,245,236),tt); B=ramp3(S(170,152,134),S(212,212,206),S(230,232,230),tt);
  float sp=spots(p*3.3,.22,.16)+.8*spots(p*8.,.12,.2); A=mix(A,S(150,104,58),sp*.5); B=mix(B,S(66,46,36),sp*.85); m.rough=.42;m.spec=.55;m.bump=fine*.5;
 }else if(id==4){ /* Sea Fret: rutile */
  float st=fbm(vec3(p.x*2.6,p.y*.55,p.z*2.6)+w*2.6); float fl=fbm3(vec3(p.x*9.,p.y*1.6,p.z*9.)+w*2.);float k=smoothstep(.30,.72,st*.8+fl*.2);
  A=mix(S(164,120,76),S(228,214,184),clamp(k*.7+tt*.45,0.,1.)); B=mix(S(66,72,98),S(128,158,192),clamp(k*.75+tt*.5-.1,0.,1.)); B=mix(B,S(212,220,226),.7*smoothstep(.50,.78,st*.75+fl*.25)*smoothstep(.3,.9,t)); 
  float br=smoothstep(.45,.0,t);A=mix(A,S(128,72,34),br*.8);B=mix(B,S(112,72,48),br*.85);m.rough=.08;m.bump=st*.2;
 }else{ /* Buoy: cobalt */
  A=ramp3(S(150,170,200),S(34,62,132),S(10,20,66),tt); B=ramp3(S(140,150,168),S(28,46,98),S(8,12,42),tt); 
  float sp=spots(p*6.,.2,.18); A=mix(A,S(12,16,50),sp*.5);B=mix(B,S(8,8,26),sp*.7);
 }
 m.c=mix(A,B,red);
 return m;}
Mat clay(vec3 p,float red){Mat m;float n=fbm(p*2.3),g=fbm3(p*22.);vec3 a=mix(S(206,180,150),S(224,204,178),n),b=mix(S(158,122,96),S(186,152,124),n);
 m.c=mix(a,b,red*.75)*(.86+.24*g);float sp=spots(p*5.,.3,.17);m.c=mix(m.c,S(70,44,30),sp*.75);m.rough=.8;m.spec=.18;m.bump=g*1.2;return m;}
