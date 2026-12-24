uniform vec2 R,O;uniform int gid;uniform float red,seed,mz;uniform vec2 mc;uniform sampler2D stamp;out vec4 o;
float rr(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float sd(vec2 p){p+=.10*vec2(fbm3(vec3(p*.55,seed))-.5,fbm3(vec3(p*.55,seed+4.))-.5)*1.6;float d=rr(p,vec2(4.62,5.82),.75);float h=.42-length(p-vec2(.0,4.75));return smax(d,h,.18);}
float gline(float x){return -3.35+.30*sin(x*.7+seed)+.5*(fbm3(vec3(x*.6,seed,1.))-.5);}
float comb(vec2 p){float y=p.y-.25-.55*sin(p.x*.78+seed*.7)-.12*sin(p.x*2.1+seed);float m=0.;for(int i=-2;i<=2;i++){float d=y-float(i)*.46;m+=exp(-d*d/(.011));}return m*smoothstep(4.4,3.7,abs(p.x));}
float clayH(vec2 p){float d=sd(p);float e=clamp(-d/.62,0.,1.);float h=.62*sqrt(1.-(1.-e)*(1.-e));h-=.17*comb(p)+.0;h+=.05*(fbm3(vec3(p*.8,seed))-.5);
 vec2 s=(p-vec2(0.,-4.62))/2.3+.5;if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.)h-=.12*texture(stamp,s).r;return h;}
float glz(vec2 p){float e=p.y-gline(p.x);for(int j=0;j<5;j++){float c=(h11(float(j)*3.7+seed)-.5)*8.2;float len=(.25+1.25*h11(float(j)*1.9+seed))*(gid==3?.3:1.);float rad=.13+.10*h11(float(j)+seed*2.);
 float yb=gline(c)-len;float yy=p.y-yb;float ra=rad*(1.+.28*exp(-yy*yy*5.));float cap=ra-length(vec2(p.x-c-.05*sin(p.y*2.+c),min(yy,0.)));if(yy>len+.6)cap=-1.;e=smax(e,cap,.30);}return e;}
float topH(vec2 p){float h=clayH(p);float e=glz(p);if(e>0.){float g=smoothstep(0.,.42,e);h-=.05*(fbm3(vec3(p*.8,seed))-.5);float c=.17*comb(p);h+=c*.45+.10*sqrt(g)+.05*exp(-pow((e-.18)/.16,2.));h+=.055*(n3(vec3(p*.62,seed+2.))-.5)+.006*(n3(vec3(p*2.1,seed+4.))-.5);}return h;}
vec3 env(vec3 d,float rg){float b=.05+rg*.55;vec3 c=mix(vec3(.30,.32,.33),vec3(.62,.66,.69),smoothstep(-.6,.9,d.y));
 vec2 s=vec2(d.x+.42,d.y-.44);float w=smoothstep(b,-b,abs(s.x)-.20)*smoothstep(b,-b,abs(s.y)-.24);c+=vec3(3.0,2.95,2.85)*w/(1.+rg*2.2);
 float b2=.006+rg*.10;vec2 q=vec2(d.x+.075-.18*(d.y-.07),d.y-.075);float w2=smoothstep(b2,-b2,abs(q.x)-.034)*smoothstep(b2,-b2,abs(q.y)-.042);w2*=1.-.9*smoothstep(.004,.001,abs(q.x))*(1.-step(.03,rg));c+=vec3(3.9,4.,4.1)*w2/(1.+rg*9.);
 c+=vec3(.5,.5,.52)*smoothstep(b,-b,abs(d.x-.62)-.10)*smoothstep(b,-b,abs(d.y)-.5);return c;}
void main(){vec2 fc=gl_FragCoord.xy+O;float zz=mz>0.?mz:12.6;vec2 p=(fc-.5*R)/R.y*zz+mc;float px=zz/R.y;float d=sd(p);
 float al=smoothstep(px*.9,-px*.9,d);if(d>px*2.){o=vec4(0);return;}
 float e=.035;float h=topH(p);vec3 n=normalize(vec3(h-topH(p+vec2(e,0)),h-topH(p+vec2(0,e)),e*1.0));
 float gl=glz(p);float cb=comb(p);float edge=smoothstep(.55,.0,-d);
 float t=1.05+.75*cb-.85*edge+.35*smoothstep(1.2,.0,gl)-.12*smoothstep(-3.,5.,p.y);
 /* thin on the lips of each comb line */
 float lip=0.;{float y=p.y-.25-.55*sin(p.x*.78+seed*.7)-.12*sin(p.x*2.1+seed);for(int i=-2;i<=2;i++){float q=abs(y-float(i)*.46)-.17;lip+=exp(-q*q/.0035);}lip*=smoothstep(4.4,3.7,abs(p.x));}t-=.5*lip;
 vec3 pp=vec3(p*1.15,seed*3.);Mat m;
 if(gl>0.){m=glaze(gid,red,t,pp);
  if(gid==0||gid==1){float cr=crack(p*1.9+.25*vec2(fbm3(vec3(p,1.)),fbm3(vec3(p,5.))));m.c*=1.-.20*smoothstep(.030,.0,cr)*(red>.5&&gid==0?.0:1.);}
 }else{m=clay(pp*1.1,red);float s0=clayH(p);m.c*=.8+.0*s0;vec2 s=(p-vec2(0.,-4.62))/2.3+.5;if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.)m.c*=1.-.45*texture(stamp,s).r;
  m.c*=mix(.62,1.,smoothstep(0.,-.16,gl));}
 float g0=fbm3(vec3(p*7.,seed)),gx=fbm3(vec3((p+vec2(.03,0))*7.,seed)),gy=fbm3(vec3((p+vec2(0,.03))*7.,seed));float am=gl>0.?m.bump*.35:1.6;n=normalize(n+vec3(g0-gx,g0-gy,0.)*am);
 vec3 V=normalize(vec3(-p*.028,1.));vec3 L=normalize(vec3(-.62,.72,.62));
 float nl=max(dot(n,L),0.);float occ=clamp(.62+.38*n.z-.18*cb*(gl>0.?.5:1.),0.,1.);
 vec3 dif=mix(vec3(.40,.42,.43),vec3(.68,.72,.75),n.y*.5+.5)*occ*.9+vec3(1.08,1.04,.97)*nl*.72;
 vec3 c=m.c*dif;vec3 rf=reflect(-V,n);float f0=.05*m.spec;float fr=f0+(1.-f0)*pow(1.-max(dot(n,V),0.),5.)*m.spec*(1.-m.rough);
 vec3 en=env(rf,m.rough);c+=en*fr*occ;
 vec3 col=toneMap(c*1.02);col+=(h21(fc)-.5)*.012;o=vec4(clamp(col,0.,1.)*al,al);}
