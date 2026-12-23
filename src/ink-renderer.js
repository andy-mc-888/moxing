// 画面仍由游戏的主时钟驱动。每层一次提交笔迹，在人物前后分别合成，绝不读回像素。
const inkFX=(()=>{
 const sheet=document.createElement('canvas');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const floats=20,capacity=512;
 // 先铺底色，再运笔、点亮、飞溅。整簇飞屑共用一条实例数据。
 const batches=Array.from({length:4},()=>({count:0,data:new Float32Array(capacity*floats)}));
 let gl,program,buffer,active=false,scale=1,matrix,small=false;
 let sampleTime=0,late=0,stable=0;
 const vertex=`#version 300 es
 precision highp float;
 layout(location=0) in vec4 box;
 layout(location=1) in vec4 motion;
 layout(location=2) in vec4 ink;
 layout(location=3) in vec4 light;
 layout(location=4) in vec4 shape;
 out vec2 uv;
 flat out vec4 pigment;
 flat out vec4 sun;
 flat out vec3 prop;
 flat out int kind;
 vec3 dice(float v){
   vec3 p=fract(vec3(v)*vec3(.1031,.1030,.0973));
   p+=dot(p,p.yzx+33.33);
   return fract((p.xxy+p.yxx)*p.zyx);
 }
 void main(){
   int id=gl_VertexID;
   kind=int(motion.x);
   float angle=motion.y,t=motion.z,k=motion.w;
   vec2 p;
   pigment=ink; sun=light; prop=vec3(t,k,box.w);
   if(kind==6){
     // 二次贝塞尔上沿法线铺一整条带，曲线内外侧共享毛丝和水渍坐标。
     float v=float(id/2)/32.,u=mix(shape.z,shape.w,v);
     vec2 a=mix(box.xy,box.zw,u),b=mix(box.zw,shape.xy,u);
     vec2 n=vec2(a.y-b.y,b.x-a.x)/max(.001,length(b-a));
     uv=vec2(v,float(id%2)*2.-1.);
     p=mix(a,b,u)+n*uv.y*angle;
     prop.z=angle;
   }else{
     vec2 center=box.xy,r=box.zw;
     if(kind==7){
       // 每片飞墨的运动直接由击中时刻求得。掉帧、暂停和演招慢放不会改变轨迹。
       int particle=id/6;
       if(float(particle)>=shape.z){gl_Position=vec4(2.,2.,0.,1.);return;}
       vec3 rnd=dice(float(particle)+13.7+light.a*23.3);
       t=clamp(t*(1.+rnd.y*.61)-rnd.x*.085,0.,1.);
       angle+=(rnd.x-.5)*k;
       vec2 d=vec2(cos(angle),sin(angle))*r.x*(.23+.77*rnd.y);
       center+=d*(t*(1.82-.82*t)) + vec2(0.,shape.x*t*t);
       vec2 velocity=d*(1.82-1.64*t)+vec2(0.,2.*shape.x*t);
       angle=atan(velocity.y,velocity.x);
       float width=r.y*(.4+.6*rnd.z)*(1.-t*t);
       r=vec2(width*(1.45+shape.y*(1.-t)*rnd.y),width);
       pigment.a*=1.-t*t;
       prop.y=rnd.z;
       int corner=int[6](0,1,2,2,1,3)[id%6];
       uv=vec2(corner%2,corner/2)*2.-1.;
     }else uv=vec2(id%2,id/2)*2.-1.;
     float c=cos(angle),s=sin(angle);
     p=center+mat2(c,s,-s,c)*(r*uv);
   }
   gl_Position=vec4(p*vec2(1./800.,-1./450.)+vec2(-1.,1.),0.,1.);
 }`;
 const fragment=`#version 300 es
 precision highp float;
 in vec2 uv;
 flat in vec4 pigment;
 flat in vec4 sun;
 flat in vec3 prop;
 flat in int kind;
 uniform sampler2D paper;
 out vec4 pixel;
 float sat(float x){return clamp(x,0.,1.);}
 float grain(vec2 p){return texture(paper,p*(1./256.)).r-.5;}
 float fbm(vec2 p){
   mat2 m=mat2(1.73,1.21,-1.21,1.73);
   float a=grain(p);p=m*p;a+=.5*grain(p);p=m*p;
   return a+.26*grain(p)+.135*grain(m*p);
 }
 float line(float x,float w,float aa){return 1.-smoothstep(w,w+aa,abs(x));}
 void main(){
   vec2 p=uv;
   float x=p.x,y=p.y,t=prop.x,k=prop.y,seed=sun.a;
   float a=0.;
   vec3 dark=pigment.rgb,lit=sun.rgb,color=lit;
   if(kind==0){
     // 松烟散入湿纸，外层留几道干边。
     float r=length(p);
     float w=fbm(p*4.7+seed+vec2(t*.49,-t*.66));
     float f=fbm(p*11.+seed+2.6*w);
     float edge=(r+.24*w+.095*f);
     float body=(1.-smoothstep(.27,.71,edge));
     float rim=line(edge-.623,.006,.016)*sat(f*3.);
     a=(body*(.85+.32*f)+rim*.58)*(1.-smoothstep(.75,1.,r));
     color=mix(dark,lit,sat(.07+.35*w+rim*.54));
   }else if(kind==1){
     float r=length(p),b=max(0.,1.-r);
     float ray=line(y,.002,.016+.059*b*b*b)*b+line(x,.002,.015+.039*b*b*b)*b;
     float center=exp2(-21.*r*r);
     a=sat(b*b*1.05+center*.44+ray*k);
     color=mix(dark,lit,sat(center+ray*k));
     color=mix(color,vec3(1.),sat(1.3*ray*k));
   }else if(kind==2){
     // 残缺的环形运笔，缺口随前锋走，亮线沿墨边聚散。
     float r=length(p),th=atan(y,x)-t;
     vec2 polar=vec2(cos(th),sin(th));
     float w=grain(7.*polar+seed+1.6*r);
     float fibers=grain(3.*polar+vec2(61.*r,114.*r)+seed);
     float wave=.5+.5*sin(3.*th+1.2*w);
     float v=r-.795+.015*w+.006*fibers;
     float aa=clamp(1./prop.z,.003,.07);
     float brush=line(v,.062*(.15+wave)*k,aa);
     float rim=line(v+.049*k*wave,.004,aa)*smoothstep(.19,.69,wave+w*.42);
     float slip=line(v-.085*k,.003,aa)*smoothstep(.45,.91,wave+fibers*.33);
     color=mix(dark,lit,sat(rim+.48*wave+slip+.29*fibers));
     a=sat((brush*(.65+wave*.34+fibers*.37)+slip+rim)+.32*line(v,.01,.13));
   }else if(kind==3){
     // 上升的热流扭动外焰，内外两层以不同速度翻卷。
     float h=.5-.5*y;
     vec2 q=vec2(3.3*x+seed,5.*h-t*6.9);
     float f=fbm(q*vec2(1.,.62)+vec2(0.,t*1.6));
     float drift=.13*sin(h*7.-t*3.3+seed)+.5*f;
     float plume=fbm(q*1.74+drift*2.);
     float z=abs(x+h*drift)+.53*h+.12*plume+.18*f;
     float body=1.-smoothstep(.35,.57,z);
     float edge=smoothstep(.45,.93,z+.14*plume);
     a=sat((body+.38*(1.-smoothstep(.18,.89,z)))*(1.-edge));
     a*=smoothstep(.01,.19,h+.065*f)*(1.-smoothstep(.71,1.,h))*line(x,.71,.28);
     color=mix(dark,lit,smoothstep(.0,.27,.53-z));
     color=mix(color,vec3(1.,.986,.84),smoothstep(.13,.36,.43-z));
   }else if(kind==4){
     // 电光的粗脉和细小折线都固定在两个端点之间，只有余电沿支脉游走。
     float v=.5+.5*x;
     vec2 q=vec2(8.*v+.5,seed*11.+.5+t*.33);
     float jag=grain(q)+.42*grain(q*3.09)+.13*grain(q*8.7)+.032*grain(q*22.);
     float offset=jag*.86*min(1.,9.*min(v,1.-v));
     float z=abs(y-offset);
     float core=line(z,.008*k,.021*k);
     float spurt=exp2(-19.*z/k);
     // 在主脉上分两次岔，根部跟随主脉，末梢向相反方向消散。
     float fork=v<.54?.21:.54;
     vec2 root=vec2(8.*fork+.5,q.y);
     float trunk=grain(root)+.42*grain(root*3.09)+.13*grain(root*8.7)+.032*grain(root*22.);
     float s=sat((v-fork)*3.33);
     float vein=.86*trunk+(fork<.3?1.:-1.)*s*.69;
     vein+=smoothstep(.0,.16,s)*(.23*grain(q*2.3)+.09*grain(q*7.9));
     float curl=(line(y-vein,.004,.012)+.39*exp2(-25.*abs(y-vein)))*step(fork,v)*(1.-s*s);
     a=sat(core+1.36*spurt+curl+.48*exp2(-6.*z/k))*line(y,.78,.22);
     a*=smoothstep(0.,.015+.19*z,min(v,1.-v));
     color=mix(dark,lit,sat(.86*spurt+curl));
     color=mix(color,vec3(1.),core);
   }else if(kind==6){
     float pressure=pow(max(0.,4.*x*(1.-x)),.76)*(.27+.49*x);
     float n=grain(vec2(x*7.-t*1.6,seed+3.*y));
     float warp=grain(vec2(x*13.-t,seed+11.*y));
     // 按笔迹在屏幕上的宽度限制毛丝密度，避免斜向飞行时飞白变成一排锯齿。
     float fiber=grain(vec2(x*3.5-t*2.,y*min(69.,prop.z*.28)+seed+2.*n));
     float z=y+.065*n+.036*warp;
     float r=abs(z)+pressure*(.38*fiber+.16*warp);
     float aa=clamp(fwidth(y),.009,.32);
     float body=line(r,pressure*.83,aa);
     float thread=line(z-pressure*(1.1+.3*warp),.012,aa)*smoothstep(.14,.78,x);
     float crest=line(z+pressure*.36,pressure*.126,aa);
     float dry=smoothstep(.09,.46,fiber+.44*warp);
     float glow=line(z,pressure*.39,.37)*smoothstep(0.,.17,min(x,1.-x));
     float opaque=sat(body*(.96-.65*dry)+thread*.81+crest);
     color=mix(dark,lit,sat(.04+crest*.96+thread+.25*n+dry*.48+.19*k*body+(.29*k-.15)*warp));
     color=mix(color,vec3(1.,.99,.91),crest*.76*k);
     a=sat(opaque+glow*.46*k)*smoothstep(0.,.034,min(x,1.-x));
   }else{
     float l=length(vec2(x,y*(1.12-.46*x)));
     a=1.-smoothstep(.51,1.,l);
     color=k<.27?dark:mix(lit,vec3(1.,1.,.87),sat(.96-l));
   }
   a=sat(a*pigment.a);
   pixel=vec4(color*a,a);
 }`;
 function init(){
  if(program)return;
  gl=sheet.getContext('webgl2',{depth:false,stencil:false,antialias:false,alpha:true,failIfMajorPerformanceCaveat:true});
  if(!gl)return;
  const p=gl.createProgram();
  for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(type);
   gl.shaderSource(shader,code);gl.compileShader(shader);
   gl.attachShader(p,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS)){
   console.warn('笔墨特效切换到画布',gl.getProgramInfoLog(p));gl.deleteProgram(p);return
  }
  gl.useProgram(p);
  gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  const noise=new Uint8Array(256*256);
  let seed=107;
  for(let i=0;i<noise.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;noise[i]=seed>>>24}
  gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,noise);
  buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,capacity*floats*4,gl.DYNAMIC_DRAW);
  for(let j=0;j<5;j++){
   gl.enableVertexAttribArray(j);
   gl.vertexAttribPointer(j,4,gl.FLOAT,false,floats*4,j*16);
   gl.vertexAttribDivisor(j,1)
  }
  program=p;resize();
  // 提前准备管线，避免把首次编译放在第一下命中时。
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,1)
 }
 function prepare(){
  try{init()}catch(e){program=null;console.warn('保留画布特效',e)}
 }
 sheet.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;program=null});
 sheet.addEventListener('webglcontextrestored',prepare);
 function resize(){
  sheet.width=small?1040:W;sheet.height=small?585:H;
  gl.viewport(0,0,sheet.width,sheet.height)
 }
 function budget(dt){
  if(!program||document.hidden||dt<=0)return;
  // 只调特效采样和飞屑数量，主画面和所有按键、字幕始终保留原分辨率。
  sampleTime+=dt;
  if(dt>.025)late++;
  if(sampleTime<1)return;
  stable=late<3?stable+1:0;
  if(!small&&late>=9||small&&stable>=12){small=!small;resize();stable=0}
  late=sampleTime=0
 }
 function space(){
  matrix=ctx.getTransform();
  // 笔迹仍在逻辑画布上绘制，合成时再匹配城镇的像素密度。
  if(ctx.canvas.width!==W)matrix.preMultiplySelf(new DOMMatrix().scale(W/ctx.canvas.width,H/ctx.canvas.height));
  scale=Math.hypot(matrix.a,matrix.b)
 }
 function begin(){
  if(!program)return false;
  active=true;space();
  for(const group of batches)group.count=0;
  return true
 }
 function flush(){
  if(!active)return;
  active=false;
  if(!batches.some(g=>g.count))return;
  gl.clear(gl.COLOR_BUFFER_BIT);
  for(let i=0;i<4;i++){
   const group=batches[i];
   if(!group.count)continue;
   gl.bufferSubData(gl.ARRAY_BUFFER,0,group.data,0,group.count*floats);
   if(i===3)gl.drawArraysInstanced(gl.TRIANGLES,0,32*6,group.count);
   else gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,i===1?66:4,group.count)
  }
  ctx.save();ctx.resetTransform();ctx.globalAlpha=1;
  ctx.drawImage(sheet,0,0,ctx.canvas.width,ctx.canvas.height);ctx.restore()
 }
 const colors=new Map();
 function rgb(hex){
  let value=colors.get(hex);
  if(!value){
   const n=parseInt(hex.slice(1,7),16);
   value=[(n>>16)/255,((n>>8)&255)/255,(n&255)/255,hex.length===9?parseInt(hex.slice(7),16)/255:1];
   colors.set(hex,value)
  }
  return value
 }
 function put(layer,type,x,y,w,h,angle,t,k,lo,hi,alpha,seed,u=0,v=0,r=0,s=0){
  const batch=batches[layer];
  if(!active||alpha<.004||batch.count>=capacity)return;
  const a=rgb(lo),b=rgb(hi),data=batch.data;
  let j=batch.count++*floats;
  data[j++]=x;data[j++]=y;data[j++]=w;data[j++]=h;
  data[j++]=type;data[j++]=angle;data[j++]=t;data[j++]=k;
  data[j++]=a[0];data[j++]=a[1];data[j++]=a[2];data[j++]=alpha*a[3]*ctx.globalAlpha;
  data[j++]=b[0];data[j++]=b[1];data[j++]=b[2];data[j++]=seed;
  data[j++]=u;data[j++]=v;data[j++]=r;data[j]=s
 }
 function stamp(layer,type,x,y,w,h,angle,t,k,low,lit,alpha,seed=0,g=0,len=0,count=0){
  if(!active||w<=.01||h<=.01)return;
  const {a,b,c,d,e,f}=matrix;
  const tilt=Math.atan2(b,a)+(a*d<b*c?-angle:angle);
  put(layer,type,a*x+c*y+e,b*x+d*y+f,w*scale,h*Math.hypot(c,d),tilt,t,k,low,lit,alpha,seed,g*scale,len,count)
 }
 function stroke(a,b,c,width,lo,hi,alpha=1,t=0,seed=0,light=1,start=0,end=1){
  if(!active||width<=.01||end-start<.002)return;
  const {a:i,b:j,c:k,d:l,e:x,f:y}=matrix;
  put(1,6,i*a.x+k*a.y+x,j*a.x+l*a.y+y,i*b.x+k*b.y+x,j*b.x+l*b.y+y,
   width*scale,t,light,lo,hi,alpha,seed,i*c.x+k*c.y+x,j*c.x+l*c.y+y,start,end)
 }
 function spray(x,y,t,dir,span,reach,width,gravity,count,lo,hi,alpha=1,seed=0,length=5){
  if(t>=1||t<0)return;
  if(small||reduced.matches)count=Math.ceil(count*.53);
  stamp(3,7,x,y,reach,width,dir,t,span,lo,hi,alpha,seed,gravity,length,count)
 }
 function bolt(a,b,age,seed,alpha=1,power=1){
  const dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);
  if(L<1)return;
  stamp(2,4,(a.x+b.x)/2,(a.y+b.y)/2,L/2,Math.min(93,10+L*.16),Math.atan2(dy,dx),age*2,power,'#6423c0','#ccb2ff',alpha,seed)
 }
 return {prepare,begin,space,flush,budget,stroke,spray,bolt,
  get active(){return active},get ready(){return !!program},get coarse(){return small},get reduced(){return reduced.matches},
  wash:(x,y,w,h,angle,t,lo,hi,opacity,seed)=>stamp(0,0,x,y,w,h,angle,t,0,lo,hi,opacity,seed),
  glow:(x,y,r,c,a)=>stamp(0,1,x,y,r,r,0,0,0,c,c,a),
  star:(x,y,w,h,angle,c,a)=>stamp(2,1,x,y,w,h,angle,0,1.1,c,'#fff7dc',a),
  ring:(x,y,r,flat,t,lo,hi,a,k=1)=>stamp(0,2,x,y,r*1.25,r*1.25*flat,0,t,k,lo,hi,a,7),
  fire:(x,y,w,h,t,c,a)=>stamp(0,3,x,y-h*.54,w*1.97,h*.72,0,t,1,c,'#ffba32',a,3)
 }
})();
