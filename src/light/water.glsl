// 曲面由 GPU 细分后的网格逐点变形。浪墙卷回自身，水龙卷盘旋穿过人物深度面。
out vec3 position3,surfaceNormal;
out vec2 coord;
flat out vec4 shape,base,tint;
vec3 surface(vec2 coord){
 float u=coord.x,v=coord.y;
 int mode=int(b.x);
 float h=a.z,dir=a.w,t=b.y,seed=b.z;
 vec3 p=vec3(a.xy,c.y);
 if(mode==0){
   float s=u*2.-1.,z=s*c.x;
   float j=grain(vec3(s*5.,v*1.43,t*1.86+seed));
   float k=grain(vec3(s*21.,v*5.69,t*3.49+seed));
   float lip=grain(vec3(s*12.+t*1.62,seed,t*2.91));
   float lift=1.-.39*s*s+.39*(j-.5)+.24*(k-.5);
   vec2 section;
   if(v<.54){
     float w=v/.54;
     section=vec2(-1.34+.92*(1.-sq(1.-w)),-.67*w*w);
   }else{
     float w=(v-.54)/.46;
     float phi=PI+w*(3.15+sin(t*5.8+seed+s*3.8)*.46+(lip-.43)*1.1);
     float r=.35*(1.-.47*w);
     section=vec2(-.07,-.67)+vec2(cos(phi),sin(phi))*r;
     section.y+=w*w*(.26+.077*sin(t*7.+s*7.35)+.17*(k-.54));
     section.x+=w*w*(.21+.18*(lip-.46));
   }
   float chop=(j-.48)*.32+(k-.53)*.176;
   float spray=smoothstep(.72,1.,v);
   float shear=s*(.11+.135*sin(t*3.94+seed));
   p.x+=dir*h*(section.x-.08*s*s+shear+chop*(.21+v)+spray*(lip-.57)*.17+.048*sin(t*7.+s*8.));
   p.y+=h*(section.y*lift+chop*v*.6+spray*(k-.5)*.17)+z*.31;
   p.z+=z+h*(k-.45)*.13*v;
 }else if(mode==1){
   float y=u+(v-.5)*c.z;
   float span=sin(y*PI);
   float az=seed+dir*(u*TAU*1.21-t*6.34)+.35*(v-.5);
   float fl=grain(vec3(cos(az)*3.,sin(az)*3.,y*5.+t*1.5));
   float r=c.x*(.27+.89*y+.079*sin(4.*az+t)+.13*(v-.5)+fl*.127);
   vec2 cir=vec2(cos(az),sin(az))*r;
   p+=vec3(cir.x+sin(3.8*y+t*2.)*h*.083*y,-h*y+cir.y*.27+h*.074*span*(fl-.42),cir.y);
 }else if(mode==2){
   // 一段带透视的挥砍面，沿弧线展开，首尾收尖。
   float phi=d.x+d.y*u;
   float r=h*(1.+(v-.5)*c.z*sin(PI*u));
   vec2 q=spin(d.z)*vec2(r*cos(phi),r*c.x*sin(phi));
   p+=vec3(q,h*.52*sin(phi)*dir);
 }else{
   float phi=c.z+u*TAU;
   float r=c.x*(.17+v*.84);
   vec2 dir2=vec2(cos(phi),sin(phi));
   float slope=grain(vec3(dir2*3.,v*.95+t*2.+seed));
   p+=vec3(dir2.x*r,-h*(.41+1.1*slope)*sin(PI*v)*(.24+.94*v)+dir2.y*r*.23,dir2.y*r);
 }
 return p;
}
void main(){
 position3=surface(uv);coord=uv;shape=b;base=c;tint=e;
 // 从相邻曲面点求连续法线，浪面反光能跨越三角形平滑滑动。
 surfaceNormal=vec3(0.,0.,1.);
 if(b.x!=2.){
   vec2 reach=vec2(1./96.,1./48.);
   vec3 lateral=surface(uv+vec2(reach.x,0.))-surface(uv-vec2(reach.x,0.));
   vec3 along=surface(uv+vec2(0.,reach.y))-surface(uv-vec2(0.,reach.y));
   surfaceNormal=normalize(cross(lateral,along)+vec3(0.,0.,.00001));
 }
 gl_Position=project(position3);
}
// FRAGMENT
in vec3 position3,surfaceNormal;
in vec2 coord;
flat in vec4 shape,base,tint;
void main(){
 vec3 N=normalize(surfaceNormal);
 vec3 V=normalize(vec3(800.,450.,1450.)-position3);
 if(dot(N,V)<0.)N=-N;
 float mode=shape.x,t=shape.y,seed=shape.z,power=shape.w;
 float u=coord.x,v=coord.y;
 float trim=smoothstep(0.,.11,min(u,1.-u));
 float side=smoothstep(-36.,94.,position3.z);
 if(mode==2.){
   vec3 q=vec3(u*6.-t*3.,v*4.,seed);
   float streak=fbm(q+grain(q*1.79));
   float edge=exp2(-21.*abs(v-.77));
   float bevel=exp2(-34.*abs(v-.45+.12*(streak-.45)));
   float cut=smoothstep(.18,.99,v);
   float bright=(.36*cut+edge*1.62+bevel*2.+.15)*(.39+streak);
   vec3 color=tint.rgb*bright+vec3(1.,.99,.81)*sq(sat(edge+bevel));
   float opacity=trim*smoothstep(0.,.21,min(v,1.-v))*power;
   emitLight(color*opacity,.67*opacity,side*.86);
   return;
 }
 vec3 q=mode==0.?vec3(u*18.,v*12.8-t*8.46,seed+t*2.12):
       vec3(u*21.-t*5.37,v*5.86+seed,t*1.35+seed);
 float fold=grain(q*1.46);
 float n=fbm(q+vec3(fold*.83));
 float n2=fbm(3.28*q+vec3(n*3.05));
 vec3 detail=position3*vec3(.048,.027,.047)+vec3(t*1.18,t*6.2,t*.23);
 float lace=grain(detail*2.53+n*1.71);
 float fine=grain(detail*5.73+lace*.94);
 N=normalize(N+vec3(n+lace-.94,fold+fine-.96,n2-.49)*.61);
 float fresnel=.064+.936*pow(1.-sat(dot(V,N)),3.45);
 vec3 L=normalize(vec3(-.5,-.91,.42));
 float sun=pow(sat(dot(normalize(L+V),N)),54.);
 float reflex=pow(sat(dot(normalize(vec3(.49,-.79,.35)+V),N)),62.);
 float gleam=sat(-N.y*.88+.41);
 float edge=mode==0.?smoothstep(.64,.94,v):smoothstep(.59,.97,v);
 float outer=mode==0.?smoothstep(.84,.99,v):smoothstep(.79,.99,abs(v*2.-1.));
 float ridges=exp2(-34.*abs(n2+.29*lace-.631));
 float crest=smoothstep(.572,.838,n*.25+n2*.25+lace*.26+fine*.24+.22*edge+.109*outer-.069);
 float bubbles=smoothstep(.56,.83,n2+.158*edge)*ridges;
 float foam=sat(crest+.39*ridges*edge+bubbles*.44+outer*.12);
 vec2 uv=toUV(projected(position3)+N.xy*24.);
 vec3 underneath=texture(worldTex,clamp(uv,.001,.999)).rgb;
 float depth=sat(.84+.19*(1.-v)-.24*n);
 vec3 deep=vec3(.001,.019,.123),aqua=vec3(.003,.453,.66);
 vec3 water=mix(deep,aqua,sat(.3*gleam+.46*n+.27*lace+fresnel*.21+.32*edge-.27));
 vec3 scatter=mix(vec3(.019,.11,.31),vec3(.052,.43,.65),gleam);
 vec3 baseColor=mix(underneath*underneath*.31,water,depth);
 vec3 color=mix(baseColor,scatter,fresnel*.68);
 color+=vec3(.002,.104,.123)*(edge*n+n2*.21)+vec3(.078,.37,.55)*ridges*.29;
 color=mix(color,vec3(.54,.79,.84)+vec3(.45,.39,.31)*n2,foam);
 color+=vec3(.71,.9,1.)*(sun*1.28+reflex*1.66);
 float fall=mode==3.?1.:trim;
 float edgeFade=mode==0.?smoothstep(.01,.23,v):smoothstep(0.,.14,min(v,1.-v));
 float breakup=mix(1.,smoothstep(.29,.58,n2+.14*fold),outer);
 float alpha=fall*edgeFade*breakup*power*base.w*(.71+.21*foam+.08*fresnel);
 if(mode==0.){
   float band=smoothstep(.49,.93,v+.13*(n-.55));
   float storm=fbm(detail*1.54+vec3(n2*.87,lace,0.));
   float plume=smoothstep(.34,.79,storm*.64+fine*.36+band*.17-.056);
   float filaments=exp2(-58.*abs(storm+.1*lace-.508));
   vec3 foamColor=vec3(.69,.91,1.01)*(1.+.29*fine);
   vec3 sea=mix(vec3(.003,.046,.151),vec3(.006,.398,.516),sat(gleam*.53+storm*.62+.21*band-.16));
   sea+=vec3(.044,.156,.192)*filaments;
   color=mix(sea,color,.41+.47*band);
   color=mix(color,foamColor,plume*(.21+.78*band));
   float thicket=grain(vec3(u*91.,v*27.-t*14.,n2*4.+seed));
   float foamTip=smoothstep(.71,.9,v)*smoothstep(.19,.72,.51*n2+.39*thicket+.31*fold);
   float spindrift=smoothstep(.36,.85,thicket+.34*edge)*foamTip;
   alpha*=1.-foamTip*(.34+.43*(1.-thicket));
   color*=.84-.3*outer;
   color+=vec3(.36,.72,.87)*pow(spindrift,2.3);
   alpha*=.73+.27*plume;
 }
 // 近处的水帘透出角色，后面的浪花则由完整人物遮挡。
 emitLight(color*alpha,alpha,mode==0.?side:side*(mode==1.?.46:.78));
}
