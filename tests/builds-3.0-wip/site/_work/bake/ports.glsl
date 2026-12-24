/* two burner ports at the foot of the kiln, and the tide on the floor in front of them */
uniform vec2 R,O,ctr;uniform float zoom;out vec4 o;
const float WL=.0;
float port(vec2 p,float cx){vec2 q=p-vec2(cx,.10);float d;if(q.y>.34)d=length(q-vec2(0.,.34))-.27;else d=max(abs(q.x)-.27,-q.y);return d;}
float ports(vec2 p){return min(port(p,-.72),port(p,.72));}
/* flame inside: heat field */
vec3 fire(vec2 p){float cx=p.x<0.?-.72:.72;vec2 q=p-vec2(cx,.10);float r=length((q-vec2(0.,.20))*vec2(1.,.9));
 float f=fbm(vec3(q.x*5.,q.y*2.2-3.,cx*7.));float hot=smoothstep(.42,.0,r+.18*(f-.5));
 vec3 c=mix(vec3(.42,.050,.006),vec3(1.7,.46,.06),hot);float tg=fbm(vec3(q.x*11.+1.2*f,q.y*3.1-2.,cx*3.));c=mix(c,vec3(3.4,1.75,.55),smoothstep(.42,.72,tg)*smoothstep(.15,.8,hot));c=mix(c,vec3(4.2,3.0,1.6),smoothstep(.75,1.05,hot+.6*(tg-.5)));
 float bl=smoothstep(.20,.02,q.y+.1*f)*smoothstep(.27,.0,abs(q.x));c=mix(c,vec3(.12,.42,1.5)+c*.30,bl*.8);
 float bk=smoothstep(.03,.0,abs(fract((q.y+.02)*6.5)-.5)-.44)*.0;return c*(1.-bk)*(.72+.6*f);}
float brickH(vec2 p,out vec2 id,out float m){float bh=.118,bw=.36;float ang=0.;vec2 q=p;
 float dp=1e3;for(int i=0;i<2;i++){float cx=i==0?-.72:.72;vec2 c=vec2(cx,.44);vec2 v=p-c;float r=length(v);if(v.y>0.&&r>.27&&r<.50){float a=atan(v.x,v.y);float n=13.;float k=a/PI*n+.5;id=vec2(floor(k)+40.*float(i),77.);float f=fract(k);float e=min(min(f,1.-f)*PI*r/n,min(r-.27,.50-r));m=smoothstep(.004,.016,e);return m;}}
 q.y=p.y+.012*(fbm3(vec3(p*3.,1.))-.5);float row=floor(q.y/bh);float xo=q.x+mod(row,2.)*bw*.5;id=vec2(floor(xo/bw),row);vec2 f=vec2(fract(xo/bw)*bw,fract(q.y/bh)*bh);float e=min(min(f.x,bw-f.x),min(f.y,bh-f.y));m=smoothstep(.003,.016,e+.006*(fbm3(vec3(p*24.,2.))-.5));return m;}
float hgtW(vec2 p){vec2 id;float m;float b=brickH(p,id,m);return b*.030+.018*fbm3(vec3(p*20.,3.))+.02*(h21(id)-.5)*m;}
vec3 wall(vec2 p){float d=ports(p);if(d<0.){float th=smoothstep(-.05,.0,d);vec3 f=fire(p);return mix(f,vec3(.75,.20,.04)*f.r*.32,th*.8);}
 vec2 id;float m;brickH(p,id,m);float e=.006;float h0=hgtW(p);vec3 n=normalize(vec3(h0-hgtW(p+vec2(e,0)),h0-hgtW(p+vec2(0,e)),e*1.2));
 float r1=h21(id),r2=h21(id+7.);vec3 br=mix(S(128,92,78),S(178,156,136),r1);br=mix(br,S(82,58,52),r2*r2*.7);br*=.75+.5*fbm3(vec3(p*8.,5.));vec3 mo=S(126,116,104)*.7;vec3 a=mix(mo,br,m);
 a*=mix(1.,.28,smoothstep(.36,.0,abs(p.x-(p.x<0.?-.72:.72)))*smoothstep(.40,.62,p.y)*smoothstep(1.7,.6,p.y)*(.6+.7*fbm3(vec3(p*3.,9.))));    /* soot above the ports */
 vec3 li=vec3(.012,.015,.021)*(1.+.5*n.y+.5);
 for(int i=0;i<2;i++){vec3 L=vec3((i==0?-.72:.72)-p.x,.34-p.y,.20);float dd=dot(L,L);float nl=max(dot(n,normalize(L)),0.);li+=vec3(.88,.36,.12)*(nl*.26+.02)/(dd*1.5+.05)/(1.+dd*1.6);}
 /* lit from the water below */
 li+=vec3(.55,.19,.05)*.10*smoothstep(.8,.0,p.y)*(.5+n.y*-.8)*(.6+.8*fbm3(vec3(p.x*7.,p.y*3.,8.)));
 a*=mix(.45,1.,smoothstep(.0,.16,p.y-.02*fbm3(vec3(p.x*9.,0.,0.))));      /* damp line */
 return a*li*1.5;}
void main(){vec2 fc=gl_FragCoord.xy+O;vec2 uv=(fc-.5*R)/R.y;vec3 ro=vec3(ctr.x,.62,3.6),f=normalize(vec3(ctr.x*1.,.36,0.)-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);vec3 rd=normalize(f*zoom+r*uv.x+u*uv.y);
 vec3 c;float tw=(WL-ro.y)/rd.y;float tz=-ro.z/rd.z;
 if(rd.y<0.&&tw<tz){vec3 p=ro+rd*tw;vec2 w=p.xz;vec2 g=vec2((n3(vec3(w*vec2(1.6,5.),1.))-.5)*.030,(n3(vec3(w*vec2(1.3,7.),7.))-.5)*.10);g+=vec2((n3(vec3(w*vec2(5.,17.),2.))-.5)*.016,(n3(vec3(w*vec2(3.5,21.),12.))-.5)*.060);g.y+=.016*sin(w.y*15.+4.*n3(vec3(w*vec2(1.,1.4),3.)));
  vec3 n=normalize(vec3(g.x,1.,g.y));vec3 rf=reflect(rd,n);rf.y=abs(rf.y);if(rf.z>-.02)rf.z=-.02;float t2=-p.z/rf.z;vec3 h=p+rf*t2;vec3 rc=h.y<3.6?wall(h.xy):vec3(.004,.005,.007);
  rc=min(rc,vec3(5.));float fr=.04+.96*pow(1.-max(dot(n,-rd),0.),4.);fr=mix(fr,1.,.30);c=vec3(.0045,.005,.0055)+rc*fr*.92;
  /* small things afloat */
  float fl=spots(vec3(w*vec2(5.,9.),4.),.10,.16);c=mix(c,vec3(.02,.012,.007)+rc*.10,fl*.8);
 }else{vec3 p=ro+rd*tz;c=wall(p.xy);}
 /* bloom around the ports */
 {vec3 p=ro+rd*tz;for(int i=0;i<2;i++){vec2 q=p.xy-vec2(i==0?-.72:.72,.36);float d=length(q);c+=vec3(.9,.28,.06)*(.030*exp(-d*2.2)+.10*exp(-d*6.));}}
 vec3 col=toneMap(c*1.15);col+=(h21(fc)-.5)*.014;float v=fc.y/R.y;float al=smoothstep(0.,.20,v);o=vec4(clamp(col,0.,1.)*al,al);}
