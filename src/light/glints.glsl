out vec2 v,p;
flat out vec4 shape,paint,ctrl;
void main(){
 v=uv*2.-1.;
 p=a.xy+spin(b.x)*(v*a.zw);
 shape=b;paint=c;ctrl=d;
 gl_Position=project(vec3(p,0.));
}
// FRAGMENT
in vec2 v,p;
flat in vec4 shape,paint,ctrl;
void main(){
 float t=shape.y,A=shape.w,r=length(v);
 int kind=int(shape.z);
 if(r>1.)discard;
 float theta=atan(v.y,v.x);
 vec2 n=v/max(.001,r);
 vec3 ink=paint.rgb;
 float fade=1.-smoothstep(.71,1.,r);
 vec3 outLight=vec3(0.);
 float absorb=0.,z=paint.a;
 if(kind==0){
   float bead=exp2(-67.*r*r);
   float star=exp2(-64.*abs(v.y))*exp2(-6.*abs(v.x))+.56*exp2(-69.*abs(v.x)-8.*abs(v.y));
   float spokes=pow(grain(vec3(n*36.,ctrl.x)),5.)*.85*exp2(-r*6.);
   outLight=ink*(bead*1.46+star+spokes+exp2(-r*6.)*.77)+vec3(1.,.98,.91)*(sq(bead)*1.83+star);
   absorb=.74*bead;
 }else if(kind==1){
   // 折射护盾。入射光越贴近球面，反光越强。
   float d=r*1.26;
   float k=sqrt(max(0.,1.-d*d));
   vec3 N=vec3(n*d,k);
   float fresnel=pow(1.-k,2.);
   float edge=exp2(-119.*abs(1.-d));
   vec3 q=N*5.;q.xz=spin(t*1.41)*q.xz;
   float cells=grain(q*2.12+fbm(q*1.4)*2.);
   float caustic=exp2(-66.*abs(cells-.54));
   float lit=pow(sat(dot(N,normalize(vec3(.58,-.67,.46)))),20.);
   float ring=exp2(-19.*abs(1.-d));
   if(d<=1.){
     vec2 uv=toUV(p+v*(13.+16.*cells)*k);
     vec4 a=texture(actorTex,uv);
     vec3 glass=texture(worldTex,uv).rgb*(1.-a.a)+a.rgb;
     outLight=(glass*glass)*.14+ink*(.24*fresnel+.38*caustic+lit+.022);
     absorb=.14+.24*fresnel;
   }
   outLight+=ink*(ring*.56+edge*2.77)+vec3(.58*edge);
 }else if(kind==2){
   // 日珥和日蚀。方向纹理沿径向积分，月影自西向东移过光球。
   float size=.317;
   vec3 pos=vec3(n*4.,t*.73);
   float g=fbm(pos+vec3(r*3.-t*.72));
   float band=abs(r-size);
   float ray=pow(grain(vec3(n*29.,t*.42)),5.)*.63+pow(grain(vec3(n*84.,t)),9.)*.55;
   float corona=exp(-band*19.)*(.37+.96*g)+(.13+ray+g*.16)*exp(-max(r-size,0.)*4.);
   float disk=1.-smoothstep(size-.002,size+.003,r);
   float mask=1.-smoothstep(.301,.31,length(v-vec2(ctrl.x,ctrl.y)));
   mask*=disk;
   float limb=exp2(-95.*abs(r-size-(g-.43)*.075));
   float granule=fbm(vec3(v*12.3,t*.61)+.79*pos);
   float cell=grain(vec3(v*71.+granule*4.,t+g));
   float activeRegion=smoothstep(.32,.82,granule*.77+.23*cell);
   vec3 photosphere=mix(vec3(1.32,.162,.008),vec3(2.18,1.29,.23),activeRegion);
   vec3 flares=ink*(1.24*corona+limb*1.41+ray*.36);
   outLight=(1.-mask)*(flares+photosphere*disk*(.59+.72*activeRegion));
   outLight+=vec3(.009,.009,.032)*mask;
   absorb=max(disk,.16*corona);
 }else if(kind==3){
   float g=fbm(vec3(v*5.3,t));
   float bump=abs(r-.74-(g-.48)*ctrl.x);
   float edge=exp2(-bump*98.);
   float ripple=exp2(-bump*24.);
   float l=grain(vec3(n*14.,t*.53));
   outLight=ink*(.51+l*l*1.44)*(edge*1.6+ripple*.39)+vec3(.77*edge*l);
   absorb=.28*ripple;
 }else if(kind==4){
   // 逆光中从下向上漂动的雾。每个体积片都被独立扰动。
   vec3 s=vec3(v*2.65+vec2(t*.39,t*1.46),ctrl.x+t*.71);
   float g=fbm(s+fbm(s*1.3)*2.54);
   float w=smoothstep(.24,.81,g)*sq(1.-r*r);
   outLight=ink*w;
   absorb=w*ctrl.y;
 }else if(kind==5){
   // 斜穿场景的光束在空气中散射。
   float h=(v.y+1.)*.5;
   float w=v.x/(.19+.87*h);
   float rays=grain(vec3(w*12.-t*.61,ctrl.x,t*.53));
   float thin=grain(vec3(w*47.-t*.92,ctrl.x,t*.38));
   float fog=fbm(vec3(v*2.6,t*.92));
   outLight=ink*exp(-sq(w*1.69))*(.11+.77*sq(rays)+.27*sq(thin))*fog*(1.3-.85*h);
 }else if(kind==6){
   // 潮面上折射的亮纹。
   vec3 w=vec3(v*vec2(7.,9.),t*.96);
   float flow=grain(w*1.21+t*.81);
   float vein=abs(grain(w+flow*1.78)-.43);
   float crest=pow(sat(.5+.5*cos(r*54.-t*7.1+flow*8.1)),11.);
   float caustic=exp2(-vein*33.);
   outLight=ink*(.063+caustic*.46+crest*.31)*(1.-r*r);
   absorb=.45*(1.-r*r);
 }
 emitLight(outLight*A*fade,absorb*fade*min(A,1.),z);
}
