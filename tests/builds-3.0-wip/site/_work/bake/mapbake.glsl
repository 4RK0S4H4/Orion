uniform vec2 R,O;uniform float tide,night;out vec4 o;
void main(){vec2 p=(gl_FragCoord.xy+O)/R.y;vec3 c=toneMap(estuary(p,tide,night,1./R.y)*1.05);o=vec4(c,1.);}
