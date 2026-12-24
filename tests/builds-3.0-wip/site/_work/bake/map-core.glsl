/* the estuary from above. height 0 (channel bed) .. 1 (sea wall) */
float ridge(vec2 p,float s){float a=.5,v=0.,w=1.;for(int i=0;i<5;i++){float n=1.-abs(2.*n3(vec3(p,s))-1.);n*=n;v+=a*n*w;w=clamp(n*1.6,0.,1.);p=p*2.07+vec2(3.1,1.7);a*=.5;}return v;}
float land(vec2 p){ /* p: x 0..4/3, y 0..1 (up) */
 vec2 q=p+.05*vec2(n3(vec3(p*5.,1.))-.5,n3(vec3(p*5.,9.))-.5)*2.;
 float cy=.40+.13*sin(q.x*4.1+.7)+.05*sin(q.x*9.+2.);float wd=.045+.10*q.x*q.x*.62;float d=abs(q.y-cy)-wd;           /* main channel, opening to the sea on the right */
 float d2;{float cx=.46+.06*sin(q.y*9.);d2=max(abs(q.x-cx-.18*(q.y-.4))-.020-.018*smoothstep(.95,.4,q.y),.40-q.y);}        /* a side creek going north */
 float m=min(d,d2);
 float h=smoothstep(-.05,.30,m)*.86+.10;
 vec2 qw=q+.035*vec2(fbm3(vec3(q*9.,21.))-.5,fbm3(vec3(q*9.,27.))-.5)*2.;
 float up=smoothstep(.0,.30,m);                                                          /* 0 at the channel, 1 at the wall */
 float v1=abs(2.*n3(vec3(qw*vec2(5.2,5.8)+3.3,4.))-1.),v2=abs(2.*n3(vec3(qw*13.+1.7,8.))-1.),v3=abs(2.*n3(vec3(qw*31.,2.))-1.);
 float c1=smoothstep(mix(.30,.05,up),0.,v1),c2=smoothstep(mix(.26,.07,up),0.,v2),c3=smoothstep(.14,0.,v3);
 float on=smoothstep(-.02,.05,m)*smoothstep(.31,.24,m);
 h-=on*(c1*mix(.30,.42,up)+c2*(1.-c1)*mix(.12,.30,up)+c3*.07*(1.-c1)*(1.-c2));
 h+=.07*(fbm(vec3(q*7.,3.))-.5);
 h=mix(h,1.12,smoothstep(.31,.325,m));h+=.16*exp(-pow((m-.332)/.007,2.));
 return h;}
vec3 estuary(vec2 p,float tide,float night,float px){
 float h=land(p);float wl=mix(.10,.86,tide);float e=.004;vec2 g=vec2(land(p+vec2(e,0))-h,land(p+vec2(0,e))-h)/e;vec3 n=normalize(vec3(-g*.10,1.));
 float lit=clamp(dot(n,normalize(vec3(-.6,.6,.75))),0.,1.);
 vec3 mud=mix(S(112,108,100),S(164,156,142),smoothstep(.15,.65,h)+.3*(fbm(vec3(p*30.,2.))-.5));
 vec3 marsh=mix(S(122,134,106),S(168,170,132),fbm(vec3(p*16.,6.)));marsh=mix(marsh,S(150,70,62),.55*smoothstep(.52,.66,fbm(vec3(p*9.,12.))));marsh*=.8+.4*fbm3(vec3(p*90.,1.));
 vec2 fp=mat2(.94,.34,-.34,.94)*p*vec2(7.,9.);fp.x+=.5*h11(floor(fp.y)+3.);vec2 fi=floor(fp),ff=abs(fract(fp)-.5);float fr=h21(fi+5.);vec3 field=mix(S(190,192,166),S(218,212,188),fr);field=mix(field,S(150,160,122),step(.72,h21(fi+9.)));field*=.93+.07*sin((fp.x*(fr>.5?1.:0.)+fp.y*(fr>.5?0.:1.))*46.);field=mix(field,S(96,106,78),.8*smoothstep(.462,.482,max(ff.x,ff.y)));
 vec3 c=mix(mud,marsh,smoothstep(.60,.70,h));c=mix(c,field,smoothstep(1.00,1.04,h));
 c*=.45+.85*lit;
 float dp=wl-h;
 vec3 sh=S(168,196,186),de=S(24,84,82);vec3 w=mix(sh,de,smoothstep(0.,.42,dp));w=mix(w,S(14,58,64),smoothstep(.4,.85,dp));w*=.94+.12*fbm3(vec3(p*vec2(40.,70.),tide*3.));
 float a=smoothstep(-.004,.010,dp);vec3 wet=c*.62;c=mix(c,wet,smoothstep(-.07,-.0,dp)*step(h,1.));c=mix(c,mix(c*.5+.12*sh,w,smoothstep(0.,.12,dp)),a);
 c=mix(c,vec3(.80,.86,.84),.45*smoothstep(.016,.002,abs(dp-.004))*step(h,.99)*smoothstep(.2,.8,n3(vec3(p*34.,2.))));     /* the drift line */
 if(night>.5){float l=dot(c,vec3(.3,.5,.2));c=mix(vec3(l),c,.55)*vec3(.26,.29,.33);}
 return c;}
