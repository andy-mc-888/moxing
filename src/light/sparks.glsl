// 粒子保留独立的三维初速度、寿命和阻力；碰到地面后仅弹跳一次。
// 由出生时刻直接求位置，演招慢放、暂停、重播都不需要保存上一帧的状态。
out vec2 v;
flat out vec4 hot;
flat out vec3 prop;
void main(){
 float id=float(gl_VertexID/6);
 float mode=d.w;
 gl_Position=vec4(2.,2.,2.,1.);
 if(id>=d.y)return;
 vec3 s=rnd(id+11.9+d.x*17.3),j=rnd(2.11*id+43.1+d.x);
 float age=a.w-j.x*e.w;
 float life=d.z*(.61+.54*s.y);
 if(age<0.||age>life)return;
 float u=age/life;
 float theta=b.y+(s.x-.5)*b.z;
 vec3 origin=a.xyz+vec3((j.y-.5)*e.y,(j.x-.5)*f.z,(s.z-.5)*f.x);
 vec3 speed=vec3(cos(theta),sin(theta),(j.z-.5)*1.34)*b.x*(.35+.78*s.y);
 float drag=mode==1.?.58:1.39;
 float advect=(1.-exp(-drag*age))/drag;
 vec3 pos=origin+speed*advect+vec3(e.z,b.w,0.)*age*age*.5;
 vec3 velocity=speed*exp(-drag*age)+vec3(e.z,b.w,0.)*age;
 if(mode==2.||mode==4.){
   float t=age*4.+s.z*6.;
   vec3 wind=vec3(37.*sin(t),17.*cos(t*1.18),64.*cos(t));
   pos+=wind*u;velocity+=wind;
 }
 if(e.x>0.&&pos.y>e.x&&velocity.y>0.){
   float after=(pos.y-e.x)/max(velocity.y,1.);
   float bounce=velocity.y*(mode==1.?.14:.31);
   pos.y=e.x-after*(bounce-after*b.w*.58);
   velocity.y=-bounce+b.w*after;
   if(pos.y>e.x)return;
 }
 if(mode==3.){
   pos.x=origin.x-b.x*age*.29;
   pos.y=origin.y+b.x*age;
   pos.z=origin.z;
   velocity=vec3(-.29*b.x,b.x,0.);
 }
 float fade=smoothstep(0.,.055,u)*(1.-smoothstep(.48,1.,u));
 float size=c.w*(.38+.88*j.y)*(1.-.4*u);
 float stretch=min(53.,length(velocity.xy)*f.y);
 float w=max(.95,size);
 float len=w*(mode==1.?1.21:1.52)+stretch;
 vec2 along=normalize(velocity.xy+vec2(.01));
 if(mode==4.)along=spin(9.*age+s.x*4.)*along;
 if(mode==5.){
   // 宽的羽根拖在后面，羽尖随上升气流偏转。
   float spinY=s.x*6.28+age*7.4;
   along=spin(.69*sin(spinY))*along;
   w*=.34+.66*abs(cos(spinY));
   len=3.52*size;
   pos.x+=u*48.*sin(spinY);
   pos.y+=u*31.*cos(2.*spinY);
 }
 float alpha=fade;
 v=uv*2.-1.;
 pos.xy+=along*(v.x*len)+vec2(-along.y,along.x)*v.y*w;
 float z=smoothstep(-33.,72.,pos.z);
 float depth=clamp(1.+pos.z/691.,.42,1.32);
 hot=vec4(c.rgb*(.52+1.14*s.z),alpha*depth);
 prop=vec3(mode,z,s.z);
 gl_Position=project(pos);
}
// FRAGMENT
in vec2 v;
flat in vec4 hot;
flat in vec3 prop;
void main(){
 float mode=prop.x;
 float r=length(v);
 if(r>=1.)discard;
 float a=hot.a*(1.-smoothstep(.48,1.,r));
 vec3 c=hot.rgb;
 if(mode==5.){
   float curve=v.y-.24*(v.x*v.x-.5);
   float spine=abs(curve);
   float taper=(.74-.32*v.x)*(1.-v.x*v.x);
   float thread=cos(v.x*53.+spine*21.+5.*prop.z);
   float vane=1.-smoothstep(taper-.13,taper+.032+thread*.059,spine);
   float stem=(1.-smoothstep(.019,.081,spine));
   c*=.28+.17*thread+.43*max(.0,v.x);
   c+=vec3(.46,.85,.44)*stem+.46*vec3(.3,.52,.19)*vane;
   a*=max(stem,vane);
 }else if(mode==1.){
   vec3 n=vec3(v,sqrt(max(0.,1.-r*r)));
   float glint=pow(max(dot(n,normalize(vec3(.47,-.6,.66))),0.),16.);
   c=c*(.23+.63*r*r)+vec3(.75,1.,1.)*(glint*3.36+.27*smoothstep(.5,.76,v.y));
 }else if(mode==2.){
   c*=.46+1.2*sq(.5+v.x*.5);
 }else if(mode==4.){
   c*=.29+smoothstep(-.7,.31,v.y+v.x*.46);
   c+=vec3(.51,.42,.31)*step(.56,v.y+v.x*.3);
 }else{
   c*=1.2+2.7*pow(1.-r,3.);
   c+=vec3(.63,.52,.27)*max(0.,v.x);
 }
 emitLight(c*a,(mode==3.?.07:.82)*a,prop.y);
}
