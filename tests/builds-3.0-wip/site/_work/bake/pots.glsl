/* scene: thrown pots at the tide's edge */
uniform vec2 R; uniform vec2 O; uniform vec2 shift; uniform float zoom,camY,camZ,lookY; uniform int nP; uniform vec4 P[6]; /* x,z,scale,profile */ uniform vec4 G[6]; /* red, glaze id, blendAxis(0/1), seed */
uniform float night,ground,fadeT,fadeB,horizonOn; out vec4 o;
float prof(int k,float y){ /* radius for y in 0..1 (height 1 = 10 units) */
 float a[9];
 if(k==0)a=float[9](.24,.315,.385,.425,.435,.405,.315,.175,.165);          /* shouldered jar */
 else if(k==1)a=float[9](.20,.235,.245,.235,.20,.135,.085,.075,.105);      /* bottle */
 else if(k==2)a=float[9](.17,.30,.43,.52,.585,.63,.665,.69,.71);           /* bowl */
 else if(k==3)a=float[9](.30,.345,.355,.352,.35,.348,.345,.345,.355);      /* cylinder */
 else a=float[9](.27,.36,.425,.45,.44,.40,.33,.27,.285);                   /* moon jar */
 float f=clamp(y,0.,1.)*8.;int i=int(min(floor(f),7.));f-=float(i);
 float p0=a[max(i-1,0)],p1=a[i],p2=a[i+1],p3=a[min(i+2,8)];
 return p1+.5*f*(p2-p0+f*(2.*p0-5.*p1+4.*p2-p3+f*(3.*(p1-p2)+p3-p0)));}
float hgt(int k){return k==0?1.02:k==1?1.25:k==2?.52:k==3?.78:.92;}
float rings(float y,float s){return .0016*sin(y*62.+3.*sin(y*7.+s))*(.4+1.2*n3(vec3(y*5.,s,3.)))+.0007*sin(y*171.+s)+.012*(n3(vec3(y*9.,s,0.))-.5)+.004*(n3(vec3(y*26.,s,5.))-.5);}
float pot(vec3 p,int i,out float yn){
 float s=P[i].z;int k=int(P[i].w);vec3 q=(p-vec3(P[i].x,0.,P[i].y))/s;float H=hgt(k);float a=atan(q.z,q.x);
 q.x*=1.+.012*sin(q.y*3.+G[i].w);float r=length(q.xz);yn=q.y/H;
 float Ro=prof(k,yn)+rings(q.y,G[i].w)+.004*sin(a*2.+G[i].w*3.);
 float th=.042;float body=smax(r-Ro,q.y-H-.004*sin(a+1.),.05);
 float inner=max(r-(Ro-th),.06-q.y);float d=smax(body,-inner,.03);d=max(d,-q.y);
 return d*s*.72;}
float line(float a,float s){return .20+.035*sin(a+s)+.02*sin(a*2.3+s*2.)+.035*(fbm3(vec3(cos(a)*2.4,sin(a)*2.4,s))-.5);}
int hit;float hy;
float map(vec3 p){float d=1e3;for(int i=0;i<nP;i++){vec3 c=p-vec3(P[i].x,P[i].z*.55,P[i].y);float bs=length(c)-P[i].z*1.05;if(bs>.4){if(bs<d){d=bs;}continue;}float y;float e=pot(p,i,y);if(e<d){d=e;hit=i;hy=y;}}return d;}
vec3 nrm(vec3 p){vec2 e=vec2(.0025,-.0025);return normalize(e.xyy*map(p+e.xyy)+e.yyx*map(p+e.yyx)+e.yxy*map(p+e.yxy)+e.xxx*map(p+e.xxx));}
vec3 env(vec3 d,float rg){
 float y=d.y;float az=atan(d.x,d.z);float b=.03+rg*.6;
 vec3 day=mix(vec3(.86,.90,.93),vec3(.50,.60,.68),smoothstep(-.02,.9,y));
 float cl=fbm3(vec3(d.xz/(abs(y)+.25)*1.3,2.));day+=.35*(cl-.4)*smoothstep(0.,.4,y)*(1.-rg);
 /* a tall bright break in the cloud, camera-left and behind: the window on the pot */
 vec2 s=vec2(az+2.25,y-.52);float win=smoothstep(b,-b,abs(s.x)-.36)*smoothstep(b,-b,abs(s.y)-.30);
 day+=vec3(3.6,3.5,3.3)*win/(1.+rg*2.);
 day*=mix(1.,.62,smoothstep(.6,2.6,az)*smoothstep(-.1,.4,y));                  /* darker to the right */
 vec3 gr=mix(vec3(.24,.26,.25),vec3(.42,.45,.45),.3);
 day=mix(gr,day,smoothstep(-b*.6,b*.6,y));
 day=mix(day,vec3(.10,.13,.12),smoothstep(b*.5,0.,abs(y-.015)-.022)*(1.-rg*.6));
 vec3 ni=mix(vec3(.085,.10,.13),vec3(.016,.02,.03),smoothstep(0.,.7,y));
 vec2 k=vec2(az-1.75,y-.22);float kiln=smoothstep(b*1.4,-b,abs(k.x)-.30)*smoothstep(b*1.4,-b,abs(k.y)-.26);ni+=vec3(6.5,2.0,.42)*kiln/(1.+rg*2.);
 vec2 mo=vec2(az+2.1,y-.62);float moon=smoothstep(b,-b,abs(mo.x)-.30)*smoothstep(b,-b,abs(mo.y)-.22);ni+=vec3(.9,1.15,1.5)*moon/(1.+rg*2.);
 ni=mix(vec3(.02,.022,.026),ni,smoothstep(-b,b,y));
 return mix(day,ni,night);}
float ao(vec3 p,vec3 n){float s=0.,w=1.;for(int i=1;i<=4;i++){float h=.09*float(i)*float(i)*.5;s+=w*(h-min(map(p+n*h),max(p.y+n.y*h,0.)+.0));w*=.55;}return clamp(1.-1.1*s,0.,1.);}
vec3 shadePot(vec3 p,vec3 rd,int i,float y){
 float s=P[i].z;vec3 n=nrm(p);hit=i;vec3 q=(p-vec3(P[i].x,0.,P[i].y))/s;float a=atan(q.z,q.x),sd=G[i].w;int k=int(P[i].w);float H=hgt(k);
 float ln=line(a,sd)*(k==2?.7:1.);
 /* drips: a few runs below the line */
 float e=y-ln;for(int j=0;j<7;j++){float c=h11(float(j)*3.7+sd)*6.283-3.14;float dd=atan(sin(a-c),cos(a-c))*prof(k,y)/H;float len=.03+.13*h11(float(j)*1.9+sd);float rad=.013+.011*h11(float(j)+sd*2.);
  float yb=line(c,sd)*(k==2?.7:1.)-len;float yy=y-yb;float ra=rad*(1.+.3*exp(-yy*yy*900.));float cap=ra-length(vec2(dd,min(yy,0.)));if(yy>len+.06)cap=-1.;e=smax(e,cap,.026);}
 bool inside=length(q.xz)<prof(k,y)-.028&&q.y>.06&&q.y<H*.985;
 float rg=rings(q.y,sd)*1.;float ridge=rg*150.;                                       /* -..+ */
 float rim=smoothstep(.10,.0,H-q.y);
 float bead=smoothstep(.055,.012,e)*smoothstep(-.004,.006,e);
 float t=1.+.55*bead-ridge*.55-rim*1.05-.12*smoothstep(.3,1.,y)+.35*smoothstep(.45,.2,y);
 float r=G[i].x; if(G[i].z>.5){ /* half and half: a tide line of colour across the pot */
  float cut=.50+.075*sin(a*1.+.3)+.24*(fbm(vec3(q.x*2.6,q.y*1.2,q.z*2.6)+sd)-.5);r=smoothstep(-.04,.04,y-cut);}
 vec3 pp=q*vec3(9.,9.,9.)+sd*13.;
 Mat m;if(e>0.||inside){m=glaze(int(G[i].y),r,t,pp);
   if(G[i].z>.5){float band=4.*r*(1.-r);m.c=mix(m.c,S(206,190,176),band*.55);m.c*=1.-.25*band;}
   m.rough+=.02;}else m=clay(pp,r);
 float gl=smoothstep(-.003,.004,e);if(!inside&&gl<1.&&e>-.003){Mat cl=clay(pp,r);m.c=mix(cl.c*.7,m.c,gl);}
 /* bump: bead edge, glaze dimple, clay grain */
 float eps=.004;vec3 tg=normalize(cross(vec3(0,1,0),n)),bt=cross(n,tg);
 float b0=fbm3(pp*1.6),bx=fbm3((pp+tg*.12)*1.6),by=fbm3((pp+bt*.12)*1.6);float amt=(e>0.?.10+m.bump*.22:.5);
 float g0=0.,gx=0.,gy=0.;if(e<=0.){g0=fbm3(pp*9.);gx=fbm3((pp+tg*.03)*9.);gy=fbm3((pp+bt*.03)*9.);}
 n=normalize(n-tg*(bx-b0+(gx-g0)*.8)*amt-bt*(by-b0+(gy-g0)*.8)*amt);
 n=normalize(n+vec3(0,1,0)*(-.55*smoothstep(.02,.0,e)*smoothstep(-.004,.004,e)));
 float occ=ao(p,n);
 vec3 L=normalize(vec3(-.72,.62,-.55));float nl=max(dot(n,L),0.);float wr=max((dot(n,L)+.45)/1.45,0.);
 vec3 sky=mix(vec3(.30,.32,.33),vec3(.80,.86,.90),n.y*.5+.5);
 vec3 dif=sky*.62*occ+vec3(1.12,1.07,.98)*(.45*nl+.55*wr)*mix(.6,1.,occ);
 if(night>.5){vec3 K=normalize(vec3(.92,.22,-.42));float kl=max((dot(n,K)+.25)/1.25,0.);vec3 M=normalize(vec3(-.75,.62,-.35));float ml=max((dot(n,M)+.2)/1.2,0.);
  dif=vec3(.05,.06,.075)*(n.y*.5+.7)*occ+vec3(2.35,1.22,.60)*kl*kl*mix(.5,1.,occ)+vec3(.30,.37,.46)*ml;}
 dif+=(night>.5?vec3(.03,.02,.012):vec3(.10,.11,.11))*smoothstep(.2,-.8,n.y);
 vec3 c=m.c*dif;
 if(inside){float dp=smoothstep(H,H-.35,q.y);c*=mix(1.,.10,dp);}
 float f0=.045*m.spec;float fr=f0+(1.-f0)*pow(1.-max(dot(n,-rd),0.),5.)*m.spec*(1.-m.rough*.8);
 vec3 rf=reflect(rd,n);vec3 e1=env(rf,m.rough);
 /* neighbours reflect as dark shapes */
 if(m.rough<.2){float tt=.05;bool h=false;int kh=hit;for(int j=0;j<28;j++){float d=map(p+n*.02+rf*tt);if(d<.004){h=true;break;}tt+=max(d,.02);if(tt>5.)break;}if(h)e1=mix(e1,vec3(.10)*dif+.02,.85);hit=kh;}
 c+=e1*fr*mix(.4,1.,occ)*(inside?.35:1.);
 return c;}
bool march(vec3 ro,vec3 rd,out float t,out int i,out float y,float tm){t=0.;for(int j=0;j<220;j++){vec3 p=ro+rd*t;float d=map(p);if(d<.0009){i=hit;y=hy;return true;}t+=d;if(t>tm)break;}return false;}
vec3 back(vec3 rd){ /* sky and far bank */
 vec3 c=env(rd,.25);float y=rd.y/max(length(rd.xz),1e-3);float x=rd.x/rd.z;
 vec3 day=mix(vec3(.80,.845,.865),vec3(1.12,1.13,1.13),smoothstep(0.,.12,y));vec3 ni=mix(vec3(.050,.058,.075),vec3(.006,.0062,.0066),smoothstep(0.,.17,y));
 vec3 s=mix(day,ni,night);
 float h1=.0035+.0035*fbm3(vec3(x*7.,1.,0.))+.0035*fbm3(vec3(x*150.,3.,0.))*smoothstep(.35,.65,n3(vec3(x*14.,8.,0.)));float h2=.0125*fbm3(vec3(x*2.6+2.,7.,0.))+.003*n3(vec3(x*40.,5.,0.));
 s=mix(s,mix(vec3(.60,.66,.68),vec3(.024,.029,.038),night),smoothstep(.0012,-.0012,y-h2));
 s=mix(s,mix(vec3(.27,.33,.31),vec3(.010,.012,.015),night),smoothstep(.0009,-.0009,y-h1));
 return s;}
void main(){
 vec2 fc=gl_FragCoord.xy+O;vec2 uv=(fc-.5*R)/R.y;uv-=shift;
 vec3 ro=vec3(0.,camY,-camZ),ta=vec3(0.,lookY,0.);vec3 f=normalize(ta-ro),r=normalize(cross(vec3(0,1,0),f)),u=cross(f,r);
 vec3 rd=normalize(f*zoom+r*uv.x+u*uv.y);float t,y;int i;vec3 c;float al=1.;
 if(march(ro,rd,t,i,y,camZ+6.)){vec3 p=ro+rd*t;c=shadePot(p,rd,i,y);
   c*=mix(.55,1.,smoothstep(.0,.05,p.y)); }
 else if(rd.y<-.0005&&ground<.5){float tw=-ro.y/rd.y;vec3 p=ro+rd*tw;
   float dist=length(p.xz);float fl=1./(1.+tw*tw*.004);
   vec2 w=p.xz;float big=fbm3(vec3(w*vec2(.45,1.6),1.));
   float near=0.;for(int j=0;j<nP;j++){float dd=length(w-P[j].xy)-P[j].z*.25;near+=.030*sin(dd*17.)*exp(-dd*1.6);}
   vec2 g=vec2(fbm3(vec3(w*vec2(2.2,7.),3.))-.5,fbm3(vec3(w*vec2(2.2,7.),9.))-.5)*.085*fl+vec2(0.,(big-.5)*.05)*fl;g+=normalize(w-P[0].xy)*near*fl;
   vec3 n=normalize(vec3(g.x,1.,g.y));vec3 rf=reflect(rd,n);rf.y=abs(rf.y)+.002;
   float t2,y2;int i2;vec3 rc=back(normalize(rf));if(rf.y>.17)rc=mix(vec3(1.0,1.03,1.05),vec3(.012,.013,.016),night);
   if(march(p+vec3(0,.004,0),rf,t2,i2,y2,8.)){vec3 p2=p+rf*t2;rc=shadePot(p2,rf,i2,y2);}
   float fr=.02+.98*pow(1.-max(dot(n,-rd),0.),5.);fr=mix(fr,1.,.42);
   vec3 mud=mix(vec3(.26,.31,.30),vec3(.012,.013,.014),night);
   /* bars of wet mud showing through */
   float bar=smoothstep(.56,.64,fbm(vec3(w*vec2(.30,1.15)+vec2(3.1,.7),4.)))*smoothstep(1.5,3.2,abs(p.z)+.4*abs(p.x))*step(0.,p.z);
   c=mix(mud,rc,fr);
   if(night>.5){float gl=exp(-pow((p.x-3.4)*.42,2.))*exp(-pow(p.z*.22,2.));c+=vec3(.14,.045,.011)*gl*(.3+big);}
   vec3 mc=mix(vec3(.33,.34,.31),vec3(.018,.018,.019),night)*(.7+.6*fbm3(vec3(w*vec2(3.,9.),2.)));c=mix(c,mix(mc,rc,.28),bar*.85);
   float oc=1.;for(int j=0;j<nP;j++){oc*=mix(.42,1.,smoothstep(-.02,.42,length(w-P[j].xy)-P[j].z*.25));}c*=oc;
   c=mix(c,back(normalize(vec3(rd.x,.0005,rd.z))),smoothstep(14.,120.,tw));
 } else if(ground>.5){ /* a shelf: plain board */
   float tw=-ro.y/rd.y;vec3 bg=mix(vec3(.93,.94,.94),vec3(.012,.012,.0125),night);
   if(rd.y<0.&&tw<camZ+1.7){vec3 p=ro+rd*tw;float gr=fbm3(vec3(p.x*1.2,p.z*14.,2.));vec3 wd=mix(S(188,176,160),S(150,138,122),gr)*mix(1.,.10,night);
     float sh=1.;for(int j=0;j<nP;j++){vec2 dl=(p.xz-P[j].xy)/P[j].z;dl-=vec2(.16,.10);sh*=mix(.35,1.,smoothstep(.12,.62,length(dl*vec2(.75,1.))));}
     c=wd*sh;float g2=smoothstep(.3,.0,camZ+1.7-tw);c=mix(c,bg,g2*.0);}
   else {c=bg;al=0.;}
 } else {c=back(rd);}
 vec3 col=toneMap(c*(night>.5?1.25:.92));
 col+=(h21(fc)-.5)*.012;
 float v=fc.y/R.y;al*=(1.-smoothstep(1.-fadeT,1.-fadeT*.25,v))*(fadeB>0.?smoothstep(0.,fadeB,v):1.);
 o=vec4(clamp(col,0.,1.)*al,al);}
