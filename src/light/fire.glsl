// 从根部沿喷射方向建立局部坐标。火舌是三维湍流内的发光密度，射线从近向远积分。
out vec2 q;
flat out vec4 params,style;
flat out float ratio;
void main(){
 vec2 v=a.zw-a.xy;
 float h=max(1.,length(v));
 vec2 axis=v/h;
 q=vec2(uv.x*2.-1.,uv.y*1.16-.08);
 vec2 lateral=c.x==1.?vec2(-axis.y,axis.x):vec2(1.,0.);
 vec2 p=a.xy+axis*h*q.y+lateral*q.x*b.x;
 ratio=h/b.x;
 params=b;style=c;
 gl_Position=project(vec3(p,0.));
}
// FRAGMENT
in vec2 q;
flat in vec4 params,style;
flat in float ratio;
float plume(vec3 p){
 vec3 r=vec3(p.x*2.94,p.y*2.39,p.z*2.03);
 float n=grain(r);
 r=vec3(r.x*1.86-r.z*.84,r.y*2.14,r.x*.84+r.z*1.86)+8.;
 n+=.52*grain(r);r=r*2.17-5.;
 n+=.26*grain(r);
 if(coarse<.5)n+=.135*grain(r*2.11+11.);
 return n*(coarse<.5?.5222:.562);
}
void main(){
 float t=params.y,s=params.z,power=params.w;
 float h=q.y;
 bool jet=style.x>.5&&style.x<1.5;
 bool smoke=style.x>2.5;
 float life=smoothstep(-.069,jet?.01:.104,h)*(1.-smoothstep(.76,1.038,h));
 if(life<=.002)discard;
 vec2 center=q;
 float flow=t*(jet?6.3:2.84);
 float rad=jet?.103+.61*pow(max(0.,h),.77):.556+.076*sin(h*PI)-.394*h;
 if(smoke)rad=.42+.31*h;
 float flick=grain(vec3(h*2.7-flow*1.32,t*1.09,s));
 float drift=(flick-.5)*(.21+h*.42);
 center.x+=(drift+sin(h*5.1-t*5.+s)*(.041+.083*h))*smoothstep(-.02,.25,h);
 if(jet)center.x+=style.z*(sin(h*PI)*.205+h*.11);
 if(abs(center.x)>rad+.28)discard;
 float turb=h*(jet?mix(2.05,5.26,sat(ratio*.11)):1.63);
 float wave=flow*1.29;
 float y=turb-wave;
 float boundary=1.-smoothstep(.81,.99,abs(q.x));
 // 上升的热流将火面卷入涡中，发亮的薄层保持细节，烟气在其后衰减。
 vec3 front=vec3(center.x*(jet?4.7:4.1),y*1.82,s*11.9+t*.69);
 vec3 swirl=vec3(grain(front),grain(front+23.5),grain(front+6.3))-.5;
 front+=swirl*(.83+1.1*h);
 vec3 fine=front*2.63+vec3(0.,flow*.27,0.);
 float rip=grain(fine+swirl*.75);
 float tear=grain(fine*2.21+vec3(rip*1.56));
 float sheet=grain(front+vec3(.59*rip))+rip*.57+tear*.29-.93;
 float bend=(swirl.x+.51*sheet+.27*(tear-.5))*(.11+.42*h);
 center.x+=bend;
 float wind=smoothstep(-.01,.73,h);
 rad+=sheet*(.19+.47*wind);
 float trans=1.;
 vec3 hdr=vec3(0.);
 int steps=coarse>.5?7:12;
 float strideZ=1.85/float(steps);
 float start=-.925+strideZ*(.24+.52*grain(vec3(gl_FragCoord.xy*.73,5.)));
 vec3 drift3=vec3(s*.3+t*.29,y,s*1.59);
 for(int j=0;j<12;j++){
   if(j>=steps||trans<.018)break;
   float z=start+float(j)*strideZ;
   vec3 p=vec3(center.x,y,z);
   vec3 curl=vec3(grain(drift3+p*1.7),grain(drift3+p*1.62+21.4),grain(drift3+p*1.84+12.1))-.5;
   float n=plume(p+vec3(s,.19*t,s*1.68)+curl*(.35+h*.54));
   float r=length(vec2(center.x,z)+curl.xz*(.21+h*.36));
   float shape=rad-r;
   float cloud=n-.475;
   float d=shape+cloud*(jet?.93:1.14)*smoothstep(-.12,.27,h)-h*(jet?.114:.15);
   d*=life;
   float opacity=smoothstep(-.019,.162,d)*life*boundary;
   if(opacity<.0001)continue;
   float temp=sat(.061+d*1.19+cloud*.91+(1.-h)*.114+sheet*.14);
   vec3 red=vec3(.76,.013,.001);
   vec3 amber=vec3(1.64,.139,.006);
   vec3 gold=vec3(2.87,1.19,.06);
   vec3 white=vec3(3.84,2.97,1.09);
   vec3 fire=mix(red,amber,smoothstep(.05,.4,temp));
   fire=mix(fire,gold,smoothstep(.39,.79,temp));
   fire=mix(fire,white,smoothstep(.82,1.05,temp));
   if(style.x>1.5)fire*=vec3(1.,.44,.93);
   float ash=(1.-smoothstep(.018,.21,temp))*smoothstep(.29,.91,h);
   if(jet)ash*=.13;
   if(smoke)ash=1.;
   float density=opacity*strideZ*(smoke?1.41:3.23);
   float attenuation=1.-exp(-density);
   vec3 sootCol=mix(vec3(.016,.009,.019),vec3(.26,.105,.055),smoothstep(.2,.71,n))*(1.16-.71*h);
   vec3 emission=mix(fire*(.27+.79*temp),sootCol,ash);
   hdr+=trans*emission*attenuation;
   trans*=1.-attenuation;
 }
 if(!smoke){
   float up=jet?1.-.4*h:1.-h*.73;
   float furl=rad-abs(center.x)+sheet*.43+(.5-rip)*.19-h*.19;
   float core=pow(sat(1.54*furl-.13+.31*sheet),2.);
   float rim=exp2(-abs(furl-.135)*16.)*(.28+.67*rip);
   float tongues=pow(sat(.66+sheet*1.77),2.)*smoothstep(-.27,.12,furl);
   vec3 veil=vec3(1.61,.53,.034)*rim+vec3(.78,.247,.011)*tongues;
   veil+=vec3(1.81,1.64,.42)*core;
   hdr+=veil*(.24+.76*up)*(1.-trans)*life*boundary;
 }
 float coverage=(1.-trans)*min(1.,power);
 if(coverage<.002)discard;
 emitLight(hdr*power,coverage,style.y*smoothstep(.0,.13,coverage));
}
