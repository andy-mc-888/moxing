precision highp float;
precision highp int;
precision highp sampler3D;
uniform sampler3D noiseTex;
uniform sampler2D worldTex,actorTex,fieldTex,backTex,frontTex,localTex,haloTex;
uniform vec4 scene,weather,tone,keyLight;
uniform float reduced,coarse;
const float PI=3.141592654;
const float TAU=6.283185308;
const vec2 dim=vec2(1600.,900.);
const vec2 px=vec2(1./1600.,-1./900.);
vec2 toUV(vec2 p){return p*px+vec2(0.,1.);}
vec2 toScreen(vec2 p){return (p-vec2(0.,1.))/px;}
vec2 projected(vec3 p){return dim*.5+(p.xy-dim*.5)*(1450./(1450.-p.z));}
float sat(float x){return clamp(x,0.,1.);}
vec3 unitColor(vec3 v){return v/max(.0001,max(v.x,max(v.y,v.z)));}
float lum(vec3 c){return dot(c,vec3(.26,.62,.12));}
float hash(float n){
 vec3 p=fract(n*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
vec3 rnd(float n){return vec3(hash(n),hash(n+.113),hash(n+7.350));}
float grain(vec3 p){return texture(noiseTex,p/64.).r;}
float fbm(vec3 p){
 const mat3 rot=mat3(.8,.6,0.,-.48,.64,.6,.36,-.48,.8);
 float k=.57*grain(p);p=rot*p*2.12;
 k+=.26*grain(p);p=rot*p*2.07;
 return k+.117*grain(p)+.053*grain(rot*p*2.14);
}
mat2 spin(float angle){
 float c=cos(angle),s=sin(angle);
 return mat2(c,s,-s,c);
}
float sq(float v){return v*v;}
