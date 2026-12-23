in vec2 st;
uniform vec4 impulse;
out vec4 color;
// 光照在近似线性的空间中相加，超过白点的部分才滚降，保留低亮度原画的笔触。
vec3 expose(vec3 rgb){
 rgb=max(vec3(0.),rgb);
 vec3 shoulder=max(rgb-.62,vec3(0.));
 return sqrt(min(rgb,vec3(.62))+.38*(1.-exp(-shoulder*2.63)));
}
float albedo(vec2 uv){
 vec4 c=texture(actorTex,uv);
 return lum(c.rgb)*.53+.47*c.a;
}
vec3 illuminateActor(vec2 uv,vec2 p,vec3 texel,vec3 field,vec3 glow,vec3 ambient){
 vec2 g=vec2(lum(texture(fieldTex,uv+px*vec2(9.,0.)).rgb)-lum(texture(fieldTex,uv-px*vec2(9.,0.)).rgb),
             lum(texture(fieldTex,uv+px*vec2(0.,9.)).rgb)-lum(texture(fieldTex,uv-px*vec2(0.,9.)).rgb));
 vec2 towards=keyLight.xy-p;
 vec2 L=normalize(g+.009*towards/max(1.,length(towards))+vec2(.00001));
 vec2 x=vec2(1.8*px.x,0.),y=vec2(0.,1.8*px.y);
 vec3 normal=normalize(vec3((albedo(uv-x)-albedo(uv+x))*1.35,(albedo(uv-y)-albedo(uv+y))*1.35,.62));
 float diffuse=.27+.73*max(0.,dot(normal,vec3(L*.88,.48)));
 // 只让面朝局部光源的头发、衣摆、兵刃边缘接住强光，内侧保留原色。
 vec2 offset=px*L;
 float edge1=texture(actorTex,uv+offset*2.65).a;
 float edge2=texture(actorTex,uv+offset*7.6).a;
 float edge3=texture(actorTex,uv-offset*2.6).a;
 float rim=(1.-edge1)*.98+(1.-edge2)*.33;
 rim*=.57+.43*edge3;
 vec3 linear=texel*texel;
 vec3 soft=field/(1.+.33*field);
 vec3 bounce=soft*(linear*.83+.098)*diffuse;
 vec3 coat=linear*max(ambient,vec3(.48))+bounce;
 vec3 hot=field*.61+glow*.48;
 coat+=rim*hot*.92+pow(max(0.,dot(normal,normalize(vec3(L,.96)))),16.)*.16*soft;
 return coat;
}
void main(){
 vec2 p=toScreen(st);
 vec4 farFx=texture(backTex,st),closeFx=texture(frontTex,st);
 vec3 local=texture(localTex,st).rgb,wide=texture(haloTex,st).rgb;
 vec4 lamp=texture(fieldTex,st);
 float heat=weather.y,storm=weather.x,wet=weather.z,eclipse=weather.w;
 vec2 uv=st;
 if(heat>.01||wet>.01){
   float haze=sat(lum(local+wide)*1.17);
   if(haze>.02){
     vec3 q=vec3(p*vec2(.023,.013)+vec2(.0,scene.x*5.),scene.x*2.);
     vec2 n=vec2(grain(q),grain(q+3.51))-.5;
     uv+=px*n*haze*(heat*11.+wet*5.)*(1.-reduced);
   }
 }
 // 冲击面经过时压缩空气，只折射远景，不扭曲人物、预警和读数。
 if(impulse.w>.015&&reduced<.5){
   vec2 q=(p-impulse.xy)*vec2(1.,1.17);
   float r=length(q),h=(r-impulse.z)*.029;
   float pressure=exp(-.84*h*h)*sin(h*2.1);
   uv+=q/max(r,1.)*px*pressure*impulse.w*15.;
 }
 vec3 paper=texture(worldTex,clamp(uv,.001,.999)).rgb;
 vec3 base=paper*paper;
 vec3 ambient=vec3(1.)-vec3(.9,.875,.84)*scene.y;
 ambient*=mix(vec3(1.),vec3(.28,.35,.51),storm);
 ambient*=mix(vec3(1.),vec3(.24,.25,.38),eclipse);
 float floorMask=smoothstep(scene.z-65.,scene.z+34.,p.y);
 vec3 energy=lamp.rgb/(1.+.39*lamp.rgb);
 vec3 moon=tone.rgb*tone.a;
 // 风暴内部的散射和靠近地平线的远雾，背景、人物和光束的景深不同。
 if(storm>.01&&p.y<445.){
   vec3 c=vec3(p.x*.004+scene.x*.29,p.y*.008,scene.x*.52);
   float f=fbm(c*1.6+fbm(c*1.14)*1.82);
   float cloud=storm*smoothstep(.28,.72,f+.24-p.y*.0011)*(1.-smoothstep(236.,441.,p.y));
   vec3 scatter=vec3(.023,.029,.068)+(.08+.99*f*f)*moon+wide*.21;
   base=mix(base,scatter,cloud*.82);
   ambient+=vec3(.36,.31,.56)*cloud;
 }
 float shadow=sat(lamp.a);
 float reflected=1.-.94*shadow;
 vec3 reflectedLight=(base*.61+vec3(.091,.082,.086)+.042*floorMask)*energy*reflected;
 vec3 world=base*ambient*(1.-shadow*.85)+reflectedLight+moon*(.17+.28*base)*reflected;
 world+=wide*.071*(.6+.4*floorMask);
 world=world*(1.-farFx.a)+farFx.rgb;
 vec4 raw=texture(actorTex,st);
 if(raw.a>.001){
   vec3 body=illuminateActor(st,p,raw.rgb/max(raw.a,.001),energy,local,ambient);
   world=mix(world,body,raw.a);
 }
 world=world*(1.-closeFx.a)+closeFx.rgb;
 vec3 bloom=.29*local+.32*wide;
 world+=bloom*(1.-raw.a*.81);
 float edge=length((st-.5)*vec2(1.,.83));
 world*=1.-.22*scene.y*smoothstep(.31,.69,edge);
 color=vec4(expose(world),1.);
}
