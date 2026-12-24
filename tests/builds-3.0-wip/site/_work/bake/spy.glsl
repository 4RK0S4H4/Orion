/* through the spyhole: three cones on their pad, a shelf, the shoulder of a pot; heat in degrees C, smoke 0..1 */
uniform vec2 R;uniform float heat,smoke,tm;out vec4 o;
vec3 glow(float t){t=clamp(t,400.,1320.);vec3 a=vec3(.010,.004,.003),b=vec3(.20,.018,.004),c=vec3(1.05,.17,.016),d=vec3(2.1,.80,.13),e=vec3(3.1,2.05,.85);
 return t<650.?mix(a,b,(t-400.)/250.):t<930.?mix(b,c,(t-650.)/280.):t<1140.?mix(c,d,(t-930.)/210.):mix(d,e,(t-1140.)/180.);}
/* a cone: bend 0 upright .. 1 tip on the pad */
float cone(vec2 p,vec2 b,float bend){float L=.30;float md=1.;vec2 q=b;float an=.13+0.;float tot=bend*2.55;vec2 pr=b;for(int i=0;i<=26;i++){float s=float(i)/26.;float a=.12+tot*pow(s,1.25)*1.0;float w=mix(.046,.010,s);md=min(md,length(p-q)-w);q+=vec2(sin(a),cos(a))*L/26.;}return md;}
void main(){vec2 u=(gl_FragCoord.xy-.5*R)/min(R.x,R.y);float r=length(u);
 float w=fbm(vec3(u*3.2+vec2(0.,-tm*1.7),tm*2.3));vec3 g=glow(heat);
 vec3 c=g*(.55+.55*smoothstep(-.5,.35,u.y)+.25*(w-.5));                                          /* the chamber */
 float back=smoothstep(.0,.02,.13-abs(u.y-.30))*0.;
 /* bricks at the back, faint */
 vec2 bq=u*vec2(4.6,10.);bq.x+=mod(floor(bq.y),2.)*.5;vec2 bf=abs(fract(bq)-.5);float mor=smoothstep(.44,.49,max(bf.x*.96,bf.y));c*=1.-.20*mor*smoothstep(1330.,800.,heat);
 /* a pot's shoulder, behind on the left */
 {vec2 q=(u-vec2(-.30,-.02))*vec2(1.,1.);float d=length(q*vec2(1.,.88))-.215;float nk=length(max(abs(q-vec2(0.,.215))-vec2(.066+.9*pow(abs(q.y-.215),2.)*4.,.050),0.))-.018;float hh=clamp(.5+.5*(nk-d)/.06,0.,1.);d=mix(nk,d,hh)-.06*hh*(1.-hh);float m=smoothstep(.006,-.006,d);
  float ln=smoothstep(-.012,.012,q.y+.10+.012*sin(q.x*26.));vec3 pc=glow(heat-120.+60.*(q.x+.2)*2.)*(.46+.26*ln);float sh=smoothstep(.5,.75,1.-abs(q.x+.05)*4.)*ln*.35;pc+=g*sh*smoothstep(950.,1250.,heat);c=mix(c,pc,m);}
 /* shelf */
 {float d=max(abs(u.y+.245)-.026,-1.);c=mix(c,glow(heat-150.)*.42,smoothstep(.005,-.005,d));c=mix(c,glow(heat-230.)*.32,smoothstep(.0,-.02,u.y+.262));}
 /* cones 8, 9, 10 from the left, on a clay pad */
 {float pad=max(abs(u.x-.13)-.20,abs(u.y+.200)-.026);c=mix(c,glow(heat-140.)*.48,smoothstep(.005,-.005,pad));
  for(int i=2;i>=0;i--){float t0=1227.+float(i)*20.;float bend=smoothstep(t0,t0+22.,heat);vec2 b=vec2(-.02+.125*float(i),-.178);float d=cone(u,b,bend);float e=smoothstep(.004,-.004,d);
   vec3 cc=glow(heat-90.)*(.52+.22*smoothstep(-.03,.02,d+.03));c=mix(c,cc,e);c=mix(c,g*1.12,smoothstep(.006,.0,abs(d+.004))*.35*e);}}
 /* no air: the flame comes looking for some */
 float f=fbm(vec3(u.x*3.4+w*1.6,u.y*1.7-tm*5.,tm*3.+2.));float haze=smoothstep(.62-.40*smoke,.88-.30*smoke,f)*smoke;c=mix(c,vec3(1.9,.92,.17)*clamp(heat/1200.,.25,1.1),haze*.80);
 c=mix(c,vec3(.32,.105,.018),smoke*.34);
 c*=smoothstep(.505,.36,r)*.92+.08;                                                              /* the brick tunnel of the hole */
 float hole=smoothstep(.500,.470,r);vec3 tun=glow(heat-260.)*.30*smoothstep(.56,.47,r);c=mix(tun,c,hole);
 vec3 col=toneMap(c*mix(1.05,.36,smoothstep(900.,1270.,heat)));col+=(h21(gl_FragCoord.xy)-.5)*.014;o=vec4(clamp(col,0.,1.),1.);}
