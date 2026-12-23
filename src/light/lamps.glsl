// 以光源所在位置为中心的衰减球。下方另算地面对光的漫反射和沿视线的高光。
out vec2 here;
flat out vec4 source,energy,foot;
void main(){
 source=a;energy=b;foot=c;
 vec2 p=a.xy+(uv*2.-1.)*vec2(a.z,a.z+c.x);
 here=p;
 gl_Position=project(vec3(p,0.));
}
// FRAGMENT
in vec2 here;
flat in vec4 source,energy,foot;
void main(){
 vec2 delta=here-source.xy;
 float R=source.z,rr=length(delta)/R;
 float w=1.-smoothstep(.52,1.,rr);
 float illumination=w/(1.+6.8*rr*rr);
 float groundY=source.y+foot.x;
 vec2 q=vec2(delta.x,(here.y-groundY)*2.28);
 float d=length(q)/R;
 float horizon=smoothstep(scene.z-58.,scene.z+68.,here.y);
 float rock=0.,glitter=0.;
 if(d<1.&&foot.y>.0){
   vec2 uv=toUV(here);
   float g=lum(texture(worldTex,uv).rgb);
   float ledge=lum(texture(worldTex,uv+vec2(0.,.004)).rgb)-g;
   float grainy=grain(vec3(here.x*.119,here.y*.4,7.));
   float h=max(.088,foot.x/R);
   float cosine=h/sqrt(d*d+h*h);
   rock=(1.-smoothstep(.27,1.,d))*cosine*(.41+grainy*.38+clamp(ledge*2.,-.26,.27));
   float r=grain(vec3(here*vec2(.046,.255),scene.x*.6));
   float streak=(delta.x+(r-.5)*(23.+abs(delta.y)*.26))/(25.+.13*abs(delta.y));
   glitter=exp2(-streak*streak-abs(q.y-77.)/(R*.41))*(.15+2.*r*r*r);
   glitter*=smoothstep(-.22*R,.065*R,q.y)*(1.-smoothstep(.43,1.,d));
   if(weather.z>.01){
     vec3 k=vec3(q.x*.027,q.y*.014,scene.x*.81);
     float caustic=abs(grain(k+grain(k*1.5+4.2)*1.4)-.48);
     glitter+=weather.z*exp2(-caustic*26.)*(1.-smoothstep(.1,.89,d))*.54;
   }
 }
 float surface=foot.y*horizon*(rock*1.42+glitter*energy.w*1.29);
 lamp=vec4(energy.rgb*source.w*(illumination+surface),0.);
}
