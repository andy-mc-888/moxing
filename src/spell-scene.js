// 墨行的世界坐标经战斗镜头换算一次。所有光源、落点、遮挡和实体使用同一帧坐标。
const lightPlay=(()=>{
 let stage,loading,enabled=false,running=false,layer,failed=false,env;
 const lights=[],bodies=[];
 const fire=[1,.213,.028],ember=[1,.36,.049],hot=[1,.64,.18],thunder=[.34,.23,1],
   bolt=[.209,.307,1],water=[.043,.64,1],jade=[.045,.97,.74],frost=[.32,.81,1],violet=[.72,.18,1];
 const elements=[fire,thunder,water];
 const hash=i=>{let n=Math.sin(i*121.13+71.9)*41319.731;return n-Math.floor(n)};
 const stageCanvas=document.createElement('canvas');
 stageCanvas.id='lightTheatre';
 function prepare(){
  if(loading)return loading;
  // 双击多文件网页时，浏览器禁止把 file: 图片送入纹理。此时仍可用独立的墨迹着色器。
  if(!inkFX.ready||location.protocol==='file:'&&imgs.field?.dataset.file)return Promise.resolve(false);
  loading=(async()=>{
   try{
    const actors=document.createElement('canvas');
    actors.width=W;actors.height=H;
    layer=actors.getContext('2d');
    stage=InkTheatre.create(stageCanvas,$('world'),actors);
    if(!stage)return false;
    await stage.compile();
    return stage.ready
   }catch(e){failed=true;console.warn('场景光照未能开启',e);return false}
  })();
  return loading
 }
 function begin(type,t){
  running=!failed&&!!stage?.ready&&inkFX.ready&&!(type==='stage'&&peakBook.stage.compare);
  enabled=running;
  if(!running)return false;
  stage.reset();stage.quality(inkFX.coarse);
  layer.resetTransform();layer.clearRect(0,0,W,H);
  const u=stage.common;
  u.scene.value.set(t,0,type==='stage'?392:type==='air'?1200:244,type==='air'?1:0);
  u.reduced.value=inkFX.reduced?1:0;
  env={t,type,air:type==='air',u,put:stage.put,dim:0,heat:0,storm:0,tide:0,eclipse:0,pulse:0,key:null};
  lights.length=bodies.length=0;
  return true
 }
 function at(x,y){
  const m=ctx.getTransform();
  return {x:m.a*x+m.c*y+m.e,y:m.b*x+m.d*y+m.f}
 }
 function scale(){const m=ctx.getTransform();return Math.hypot(m.a,m.b)}
 function alpha(value){return Math.min(1,Math.max(0,value))}
 function mood(dim=0,heat=0,storm=0,tide=0,eclipse=0){
  env.dim=Math.max(env.dim,dim);
  env.heat=Math.max(env.heat,heat);
  env.storm=Math.max(env.storm,storm);
  env.tide=Math.max(env.tide,tide);
  env.eclipse=Math.max(env.eclipse,eclipse)
 }
 function shock(x,y,r,strength){
  if(strength>env.u.impulse.value.w)env.u.impulse.value.set(x,y,r,strength)
 }
 function flash(c,level){
  if(level<=env.pulse)return;
  env.pulse=level;
  env.u.tone.value.set(...c,level*(inkFX.reduced?.19:1))
 }
 // 光源的第三坐标由离地高度给出。地板接收衰减光斑，角色按法线受光。
 function lamp(x,y,r,col,power,h=70,shine=.37,priority=1){
  if(power<.009||x<-r||x>W+r||y<-r||y>H+r)return;
  const id=power*priority*Math.sqrt(r);
  const source={x,y,r,power,h,id};
  if(priority>0)lights.push(source);
  if(!env.key||env.key.id<id)env.key=source;
  env.put.light(x,y,r,power,...col,shine,h,env.air?0:1)
 }
 function body(x,y,h,w=h*1.18,lift=0){
  if(!running||env.air)return;
  const p=at(x,y),z=scale();
  if(p.x<-180||p.x>W+180||p.y<-128||p.y>H+220)return;
  bodies.push({x:p.x,y:p.y,h:h*z,w:w*z,lift:lift*z})
 }
 function shade(){
  const {u,put,heat,tide,storm,dim,eclipse,key,air}=env;
  u.scene.value.y=Math.min(dim,.86);
  u.weather.value.set(storm,heat,tide,eclipse);
  if(key)u.keyLight.value.set(key.x,key.y,key.power,1);
  if(air)return;
  for(const actor of bodies){
   const {x,y,w,h,lift}=actor;
   let sx=0,sy=0,brightness=0,energy=0;
   for(const light of lights){
    const dx=x-light.x,dy=y-light.y-light.h;
    const dist=Math.hypot(dx,dy*1.3);
    const power=light.id/(1+7*(dist/light.r)**2);
    sx+=power*dx/(dist+27);
    sy+=power*(dy+light.h*.38)/(dist+33);
    if(power>brightness)brightness=power;
    energy+=power
   }
   if(energy<.09)continue;
   let dirX=sx/energy,dirY=sy/energy;
   let X=dirX*h*(1.51+eclipse*1.13),Y=h*(.35+dirY*.61);
   if(Math.abs(Y)<h*.12)Y=h*.12*(Y<0?-1:1);
   const a=Math.min(.99,1.12*(brightness/(brightness+1.74)));
   put.shadow(x,y,w,h*1.06,X,Y,lift,0,a,1.2+lift*.023)
  }
 }
 function actors(draw){
  if(!running){draw();return}
  const main=ctx;
  layer.save();
  layer.setTransform(main.getTransform());
  layer.globalAlpha=main.globalAlpha;
  layer.lineCap=main.lineCap;layer.lineJoin=main.lineJoin;layer.imageSmoothingEnabled=main.imageSmoothingEnabled;
  ctx=layer;
  try{draw()}finally{ctx=main;layer.restore()}
 }
 function composite(draw){
  actors(draw);
  if(!running)return;
  let ok=false;
  try{
   if(stage.hasEffects()){
    shade();
    ok=stage.render()
   }
  }catch(e){
   failed=true;console.warn('场景光照已切回画布',e)
  }
  ctx.save();ctx.resetTransform();ctx.globalAlpha=1;ctx.filter='none';ctx.globalCompositeOperation='source-over';
  ctx.drawImage(ok?stageCanvas:layer.canvas,0,0);
  ctx.restore();running=false
 }
 function finish(){enabled=running=false}
 function glow(x,y,w,h,angle,t,kind,power,col,front=0,k=0,j=0){
  if(power<.003||w<.1||h<.1)return;
  env.put.aura(x,y,w,h,angle,t,kind,power,...col,front,k,j)
 }
 function ring(x,y,r,c,t,power,squash=.31,rough=.12,near=0){
  glow(x,y,r,r*squash,0,t,3,power,c,near,rough)
 }
 function flare(x,y,r,t,c,p,angle=0,front=.6){
  glow(x,y,r,r*.56,angle,t,0,p,c,front,x*.1)
 }
 function particles(x,y,age,speed,angle,fan,gravity,col,size,seed,count,life,kind=0,ground=0,
    width=18,wind=0,delay=.045,depth=222,trail=.012,height=0,z=0){
  if(age<0||age>life*1.18+delay||count<1||size<.02||x<-800||x>W+800)return;
  const n=Math.ceil(Math.min(96,count)*(inkFX.reduced?.29:inkFX.coarse?.54:1));
  env.put.particles(x,y,z,age,speed,angle,fan,gravity,...col,size,seed,n,life,kind,
    ground,width,wind,delay,depth,trail,height)
 }
 function plume(x,y,dx,dy,r,t,seed,power,kind=0,front=.08,side=1){
  if(power<.01||r<1||Math.hypot(dx,dy)<2)return;
  env.put.flame(x,y,x+dx,y+dy,r,t,seed,power,kind,front,side)
 }
 function slash(x,y,r,angle,begin,sweep,flat,width,t,dir,col,power){
  if(power<.015||r<7||Math.abs(sweep)<.02)return;
  env.put.wave(x,y,r,dir,2,t,0,power,flat,0,width,1,begin,sweep,angle,0,...col,1)
 }
 function ripple(x,y,r,height,t,seed,power,front=0){
  if(power<.01||height<1)return;
  env.put.wave(x,y,height,1,3,t,seed,power,r,front,0,.83)
 }

 // 先固定主干折点，细丝在其附近抖动。回击仍沿第一次击穿的通道传播。
 function channel(x0,y0,x1,y1,width,power,seed,age,col=bolt,forks=0,front=.1,reach=1){
  if(power<.026||reach<=0)return;
  const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy);
  if(len<3)return;
  const nx=-dy/len,ny=dx/len;
  let n=len>480&&!inkFX.coarse?64:len>247?32:len>135?16:8;
  const kn=new Float32Array(n+1);
  for(let step=n/2;step>=1;step/=2){
   for(let i=step;i<n;i+=step*2){
    const r=(hash(seed*21.17+i)-.5)*len;
    kn[i]=(kn[i-step]+kn[i+step])*.5+r*(step/n)**.81*(forks>0?.94:.58)
   }
  }
  let x=x0,y=y0;
  const last=Math.min(n,Math.ceil(reach*n));
  for(let i=1;i<=last;i++){
   let u=Math.min(i/n,reach),k=seed*12.15+i;
   const jitter=i===n?0:Math.sin(age*57+k*15)*Math.min(4,len*.023);
   const off=kn[i]+jitter;
   const stretch=i===n?u:u+(hash(k*19)-.5)*1.61/n;
   const xx=x0+dx*stretch+nx*off,yy=y0+dy*stretch+ny*off;
   const r=width*(1-u*(forks?.31:.72))*(.83+.34*hash(k*4));
   env.put.line(x,y,xx,yy,Math.max(r,.47),power*(forks?1:1-u*.53),front,0,...col,1.71);
   if(forks&&i<n-2&&i%(n>32?8:4)===2){
    const d=(.08+hash(k)*.26)*len,side=hash(k+11)>.5?1:-1;
    const b=side*d*(.53+.51*hash(k*15));
    const tx=xx+dx/len*d*.72+nx*b,ty=yy+dy/len*d*.72+ny*b;
    const grow=alpha((reach-u)*5);
    channel(xx,yy,tx,ty,Math.max(1.35,r*.39),power*.52,k+.57,age,thunder,0,front,grow);
    if(forks>1&&i<23){
     channel(xx,yy,tx+nx*b*.22,ty+ny*b*.22-.25*d,r*.24,power*.32,k*1.36,age,bolt,0,0,grow)
    }
   }
   x=xx;y=yy
  }
 }
 function stormSky(t,a){
  mood(a*.48,0,a,.36*a);
  if(a<.12)return;
  // 交错的雨幕让近、远处的雨先后经过人物。
  for(let i=0;i<4;i++){
   const v=(t+i*.27)%1.08;
   particles(926,-139,v,1380,0,0,0,[.028*a,.059*a,.11*a],1.08,41+i+Math.floor(t)*.16,88,1.02,3,0,2060,0,.31,496,.013,132)
  }
 }
 function strike(x,y,age,seed,size=1,force=1,foot=65){
  if(x<-200||x>W+200||age<-.14||age>.56)return;
  const src=x+(hash(seed)-.5)*621;
  const advance=alpha(1+age/.097);
  const leader=age<0;
  const v=Math.max(0,age);
  let flashA=Math.exp(-v*15)+.47*Math.exp(-Math.abs(v-.093)*40);
  const amp=(leader?.29*advance:flashA*1.42+alpha(1-v/.365)*.64)*force;
  const rope=(leader?1.25:2.49+flashA*1.31)*size;
  if(amp>.02){
   channel(src,-40,x,y,rope,amp,seed,age,bolt,inkFX.coarse?1:2,.11,advance);
   const yy=mix(-40,y,advance);
   lamp(mix(src,x,advance),yy,435*size,bolt,amp*.65,foot,1.47,1.4);
   glow(src,79,362*size,167,0,v,4,amp*.69,thunder,0,seed,.17)
  }
  if(leader)return;
  flash([.46,.54,1],flashA*.46*force);
  shock(x,y,size*(43+v*973),.78*alpha(1-v/.25));
  flare(x,y,168*size,v,bolt,amp*.83,-.13,.15);
  lamp(x,y+foot,258*size,thunder,amp*.49+alpha(1-v/.39)*.32,7,1.83);
  let g=alpha(1-v/.267)*force;
  if(g>0)for(let k=0;k<4;k++){
   const xx=x+(k%2?1:-1)*(.47+hash(seed+k))*123*size;
   channel(x,y,xx,y+foot+39*size*(hash(k+21)-.5),1.88*size,g,seed+81+k,v,thunder,0,.38)
  }
  particles(x,y,v,740*size,-1.62,5.32,1390,frost,3.5*size,seed,55,.43,0,y+foot,29,0,.052,296,.021);
  particles(x,y+foot,v,353*size,-1.61,2.6,1190,thunder,5*size,seed+11,23,.49,4,y+foot,93,0,.07,153,.009)
 }
 // 深色灰烬先升起，近地的发光层从内向外膨胀，到顶后只留余烬。
 function ignition(x,y,age,seed,size=1,force=1,dir=1){
  if(age<0||age>.84||x<-280||x>W+280)return;
  const h=(.24+.76*flowOut(age/.26))*alpha((.69-age)/.33);
  const p=force*alpha(1-age/.69)**.54;
  let a=(hash(seed*5)-.5)*94*size;
  plume(x,y-50*size,a,(-336*h-105*age)*size,116*size,age*.47,seed+4,.66*p,3,.01);
  plume(x,y,a+dir*31*size,-338*h*size,112*size,age*.9,seed,p,0,.125);
  if(!inkFX.coarse)plume(x-dir*34*size,y+5,-dir*65*size,-229*h*size,62*size,age*.84,seed+2,p*.91,0,.51);
  lamp(x+a*.31,y-53*size,385*size,fire,p*(1.42+.26*Math.sin(age*22+seed)),58*size,.88);
  flare(x,y-26*size,205*size,age,hot,p*alpha(1-age/.22),-.13,.68);
  particles(x,y-17*size,age,642*size,-1.61,1.96,170,ember,4.5*size,seed,65,.7,2,0,143*size,207*dir,.2,322,.012);
  particles(x,y-9,age,619*size,-1.52,3.14,1780,hot,3.1*size,seed+3,37,.48,0,y,114*size,129*dir,.089,258,.014)
 }
 function jet(a,b,t,p,r,seed){
  const x=b.x-a.x,y=b.y-a.y,dir=x>=0?1:-1;
  if(p<=.005)return;
  plume(a.x,a.y,x*1.11,y*1.11,r,t*.9,seed,p*1.31,1,.18,dir);
  let len=Math.hypot(x,y);
  if(len>260)plume(a.x,a.y,x*.92,y*.92,r*.54,t,seed+3,p*.64,1,.29,dir);
  flare(a.x,a.y,81,t,hot,p*1.7,Math.atan2(y,x),.31);
  lamp(a.x+x*.44,a.y+y*.44,307,fire,p*.79,105,.52);
  lamp(b.x,b.y,370,ember,p*.94,79,.83);
  particles(a.x,a.y,t%.35,len*3.5,Math.atan2(y,x),.34,-191,hot,3.4,seed,75,.31,2,0,10,0,.09,72,.012)
 }


 function breaker(x,y,height,dir,t,power,seed=4,width=215,z=0){
  if(power<.015||height<8||x<-820||x>W+820)return;
  env.put.wave(x,y,height,dir,0,t,seed,power,width,z,0,.99);
  lamp(x-dir*height*.32,y-height*.4,359,water,power*.71,height*.43,1.13);
  for(let j=0;j<2;j++){
   let age=(t+j*.16)%.32;
   particles(x-dir*height*.18,y-.93*height,age,582,-1.61+dir*.44,1.76,2210,frost,3.23*power,seed+j,86,.37,1,0,height*.69,0,.13,width*1.9,.004,height*.28,z)
  }
  for(let j=0;j<2;j++){
   const age=(t+j*.19)%.38;
   particles(x+.16*height*dir,y-height*.71,age,477,.35+(dir<0?2.45:0),1.87,883,
    [.79,.97,1],3.4*power,seed+39+j,93,.41,1,y+26,175,0,.15,288,.004,height*.53,z)
  }
  glow(x-dir*height*.49,y-13,height*1.6,111,0,t,6,.37*power,water,.21,seed)
 }
 function funnel(x,y,h,r,t,p,dir){
  if(p<.01||h<3)return;
  glow(x,y-h*.49,r*1.65,.77*h,-.12,t,4,p*.73,water,0,4,.33);
  const bands=inkFX.coarse?5:7;
  for(let k=0;k<bands;k++){
   const angle=k*PI*2/bands;
   env.put.wave(x,y,h*(.92+.12*hash(k)),dir,1,t,angle,p,r*(.87+.23*hash(17+k)),0,.127+.078*hash(k*11),.82);
   const age=(t+.133*k)%.56;
   let phi=angle+dir*(PI*2*1.21-t*6.34);
   particles(x+Math.cos(phi)*r,y-h+Math.sin(phi)*r*.27,age,453,phi+dir*PI/2,1.79,648,frost,4.9*p,17+k,31,.5,1,0,88,0,.27,110,.006,62,r*Math.sin(phi))
  }
  ripple(x,y,r*1.46,h*.19,t,3,.81*p);
  lamp(x,y-87,402,water,p,91,1.13);
  glow(x,y,r*2.12,137,0,t,6,.8*p,water,.16)
 }
 function freeze(x,y,h,t,thaw,k,z){
  let p=flowOut(t/.389)*alpha((thaw+.38)/.44);
  let fade=alpha(1+thaw/.49);
  if(!fade)return;
  let burst=Math.max(0,-thaw),release=flowOut(burst/.45);
  const fracturing=thaw<.27?alpha(1-thaw/.27):0;
  for(let j=0;j<13;j++){
   const r=k+19*j;
   let a=2*PI*(j*.618+k);
   const dx=Math.sin(a),depth=Math.cos(a);
   const reach=h*(.29+hash(r)*.34);
   const len=(.27+hash(r+1)*1.17)*h*flowOut((t-.088*hash(r+4))/.31);
   const out=(.34+hash(r+7)*.98)*h*release;
   const X=x+dx*(reach+out*1.71),Y=y-out*1.35+burst*burst*886+depth*26*z;
   env.put.ice(X,Y,depth*(34+.46*out),len*(1-.63*release),h*(.083+hash(r+11)*.109),
    a+.32*t,dx*(.25+.36*hash(r+5))+.58*release,depth*.19+release*.94,
    fade*(depth>.07?.63:.97),fracturing,0,0,...frost)
  }
  lamp(x,y-h*.37,312*z,frost,.58*p+.91*fracturing*fade,h*.37,.88);
  glow(x,y-8,203*z,71*z,0,t,6,.62*p,frost,.17);
  if(p>0)particles(x,y-h*.43,t%.88,111,-1.57,6.2,-129,frost,3.8*p,k+17,57,.79,4,0,h*1.83,0,.3,130,.003,h);
  if(fracturing>0)flare(x,y-h*.54,196*z,t,frost,fracturing*fade,-.66);
  if(thaw<=0)particles(x,y-h*.36,burst,748*z,-1.61,5.1,1190,frost,8.7*z,32+k,76,.61,4,y,124,0,.07,323,.013)
 }
 function impactLight(x,y,t,seed,size,c,d=1,block=false){
  if(t<0||t>.43)return;
  let p=alpha(1-t/.26);
  lamp(x,y,234*size,c,p*p*1.37,65*size,.79);
  flare(x,y,174*size,t,c,1.54*p*p,-.46*d);
  particles(x,y,t,656*size,d===1?-.29:3.42,3.96,1329,c,3.3*size,seed,37,.33,0,y+67*size,18,0,.039,136,.023);
  if(block)ring(x,y,size*(61+139*flowOut(t/.36)),c,t,.82*p,.92,.04,.48)
 }
 function eclipse(x,y,t,dir,power){
  const rise=flowOut(t/.77),blaze=peakEase((t-1.25)/.34);
  const align=peakEase(t/.72)*(1-blaze);
  const move=-(1-align)*.681*dir*(t<.91?1:-1);
  const r=(.33+.67*rise+blaze*.23)*424;
  mood(.42*power,.39*power,0,0,align*power);
  glow(x,y,r,r,0,t,2,power,ember,0,move,-.014);
  let shine=power*(.21+1.25*(1-align));
  lamp(x,y,r*1.61,hot,shine,269,1,2.1);
  glow(x+82*dir,y+128,r*1.2,r*1.33,-.31*dir,t,5,shine*.81,ember,0,4);
  if(t>1.44){
   const a=t-1.44;
   flash(hot,Math.sin(PI*alpha(a/.45))*.27);
   shock(x,y,74+1093*flowOut(a/.71),alpha(1-a/.73));
   flare(x,y,564,t,ember,1.33*alpha(a/.11)*power,-.21*dir,0);
   particles(x,y,a,1125,1.57,6.28,662,hot,5.1,81,96,.62,0,0,181,0,.11,300,.031)
  }
 }


 function shell(x,y,z,t,p,c){
  glow(x,y-68*z,133*z,128*z,0,t,1,p,c,.66);
  lamp(x,y-71*z,218*z,c,.51*p,79*z,.46)
 }
 // 传承招式只在 peakLights 中选画法。所有回调按游戏时间重画，暂停和倒拖都不累积状态。
 // 预兆用当前目标，命中后用战斗记录的位置。两段共用高度与种子，闪电才不会突然换路。
 function contact(m,n,j,z,height=peakHitHeight(m)){
  const {x,y}=at(m.x,m.y-height);
  return {x,y,foot:at(m.x,m.y),height:height*z,seed:59*n+17*j+3}
 }
 function impactHit({z,col,dir},{x,y,v,seed,fin,empty}){
  if(!empty)impactLight(x,y,v,seed,z*(fin?1:.79),col,dir)
 }
 function blade(frame,hit,count,base=hit.n%2?-.62:.62){
  const {z,dir,col}=frame,{x,y,fin,v}=hit;
  const g=alpha(1-v/.36),span=flowOut((v+.04)/.26);
  for(let j=0;j<count;j++){
   slash(x,y+(j-.5*(count-1))*27*z,(fin?199:147)*z,base*dir,(dir<0?PI:0)-dir*(1.51-span),dir*span*2.62,.52,.21,v,dir,col,g)
  }
 }
 function sparks({z,t,col},{x,y,v,seed,foot,fin}){
  let k=flowOut(v/.58);
  ring(foot.x,foot.y,(fin?447:259)*z*k,col,t,1-k,.39,.17);
  particles(x,y,v,639,-1.6,3.18,1371,ember,8.4*z,seed,51,.6,4,foot.y,97,0,.093,344,.011)
 }
 function slam(frame,hit){
  sparks(frame,hit);
  impactHit(frame,hit)
 }
 function splash(frame,hit){
  const {x,y,v,seed,foot,fin}=hit;
  particles(x,y,v,514,-1.56,3.65,1680,frost,4.62,seed,48,.45,1,foot.y,79,0,.079,282,.008);
  if(fin)impactHit(frame,hit)
 }
 function quake({p,z},{v,fin},center=p,speed=1098){
  shock(center.x,center.y-69*z,36+v*z*speed,alpha(1-v/.52)*(fin?1.18:.81))
 }
 function burn({z,dir},{foot,v,seed,fin},size=.85,power=1){
  ignition(foot.x,foot.y,v,seed,z*(fin?1.17:size),power,dir)
 }
 function echoes(f){
  for(const b of f.bursts)if(f.age-b.at<.56)flowEcho(f,b,f.age-b.at)
 }
 // 山号沿用 peakArts。每帧调用 cast 画整招，beat 逐击画余效，hit 逐个画落点，brush 补人物笔锋。
 // t 是出招秒数，v 是距本击的秒数，fin 表示最后一击。f 与 spirit 保留战场坐标。
 // 光影使用屏幕坐标。o 是起点，p 是主角，z 是镜头倍率，hit 的 x/y 与 foot 已换算。
 // 只选本招需要的部分。空挥会留下轨迹落点（empty），默认受击光和回春都跳过它。
 const peakLights={
  0:{ // 踏风惊尘
   tint:jade,brush:echoes,
   hit(frame,h){blade(frame,h,1);impactHit(frame,h)}
  },
  1:{tint:hot,beat:quake,hit:slam}, // 玄甲镇山
  2:{ // 双泉映月
   tint:water,hit:splash,
   cast({x,ground,z,t,life,dir}){
    mood(.48*life,0,0,.97*life);
    for(let j=0;j<2;j++){
     const b=t-.06-j*.32,w=flowOut(b/.27)*alpha((.81-b)/.38);
     funnel(x+(j?172:-51)*dir*z,ground-57*j,259*z*w,87*z,b,w,j?1:-1)
    }
    if(t>.88)breaker(x+dir*flowOut((t-.88)/.6)*602*z,ground,319*z*life,dir,t,life)
   }
  },
  3:{ // 九焰追魂
   tint:[1,.089,.067],
   cast({f,t,z,dir,col,life}){
    const {hero,times}=f;
    mood(.53*life,.94*life);
    for(let j=f.beat;j<times.length;j++){
     const a=j*2*PI/times.length+t*2.5-PI*.55,r=61+135*flowOut(t/.23);
     const source=at(hero.x+Math.cos(a)*r,hero.y-163+Math.sin(a)*r*.69);
     const target=flowTargets(f,j)[0]||f.aim,b=at(target.x,target.y-63);
     const u=1-alpha((times[j]-t)/.238),q=flowCurve(source,flowPt(flowMix(source,b,.5),0,-104+32*(j%3)),b,u*u);
     const g=flowOut(t/.18);
     plume(q.x,q.y,dir*(-31-129*u),-114+69*u,53*z,t,j,g,2,.52);
     flare(q.x,q.y,96*z,t,col,g*.94,.37);
     lamp(q.x,q.y,129*z,col,.71*g,48,.35)
    }
   },
   hit(frame,h){burn(frame,h,.54,.73)}
  },
  4:{ // 青羽返生
   tint:jade,brush:flowCharge,
   beat({p,z},{v,n}){
    particles(p.x,p.y-64*z,v,651*z,-1.53,4.17,459,jade,11.3*z,17+n,33,.75,5,0,164,0,.087,473,.015,83);
    lamp(p.x,p.y-104*z,311*z,jade,.87*alpha(1-v/.44),98*z,.81)
   }
  },
  5:{ // 夔雷震野 · 雷雨跟整招走，预闪只跟下一击走。
   tint:thunder,
   cast({f,t,life,z}){
    stormSky(t,life);
    const n=f.beat;
    if(n>=f.times.length||f.times[n]-t>=.14)return;
    for(const [j,m] of flowTargets(f,n).entries()){
     const {x,y,seed,height}=contact(m,n,j,z);
     strike(x,y,t-f.times[n],seed,z,1,height)
    }
   },
   hit({z},{x,y,v,seed,fin,height}){
    strike(x,y,v,seed,z,fin?1.14:.94,height)
   }
  },
  6:{ // 四影崩云
   tint:ember,brush:echoes,hit:slam,
   beat(frame,b){const h=b.hits[0];quake(frame,b,at(h.x,h.y))}
  },
  7:{ // 飞鳞逐浪
   tint:water,hit:splash,
   cast({o,x,ground,z,t,life,dir}){
    mood(.48*life,0,0,.97*life);
    const u=flowOut(t/.85),v=flowOut((t-.76)/.61);
    const k=flowOut(t/.31)*alpha((1.57-t)/.41);
    breaker(o.x+dir*(81+603*u-627*v)*z,ground,268*z*k,t<.79?dir:-dir,t,k,51,265);
    ripple(x,ground,(122+399*u)*z,76*z,t,8,life*.56)
   }
  },
  8:{ // 玄豹掠影
   tint:violet,brush:echoes,
   hit(frame,h){blade(frame,h,2);impactHit(frame,h)}
  },
  9:{ // 丹凤燎原 · 喙尖跟姿势走，回春每一击只画一次。
   tint:fire,
   cast({f,t,dir,o,ground,life,z,spirit}){
    const {last}=f;
    mood(.53*life,.94*life);
    // 火墙从施术者脚下向前卷去。每次命中再向上炸出一轮独立火舌。
    let front=flowOut((t-.16)/.76),n=inkFX.coarse?5:8;
    let tip=o.x+dir*(111+465*front)*z;
    for(let j=0;j<n;j++){
     const u=j/n,h=t-.18-.43*u,d=hash(374+j),g=flowOut(h/.25)*alpha((last+.57-t-.22*(1-u))/.39);
     if(g<=.02||u>front+.04)continue;
     const px=o.x+dir*(108+453*u)*z,py=o.y+(d-.48)*111*z;
     plume(px,py,dir*(79+59*d)*z*g,-(161+155*d)*g*z,(79+32*d)*z,t*.79,34+j*.41,.94*g,0,.04);
     if(j%2===0)lamp(px,py-31,242*z,fire,.43*g,32,.63)
    }
    lamp(tip,ground-26,275*z,ember,.66*life,40,.88);
    if(t>.17){
     const dest=at(f.aim.x+57*dir,f.aim.y-58);
     const mouth=at(spirit.mouth.x,spirit.mouth.y);
     const v=alpha((t-.17)/.13);
     jet(mouth,flowMix(mouth,dest,v),t,.94*life,123*z,113)
    }
   },
   beat({f,t,dir,z},{hits,v}){
    if(v>=.43||hits[0].empty)return;
    const {hero}=f;
    // 命中回春，光点从第一位中招者飞回沈砚手中。
    const a=at(hits[0].x,hits[0].y-hits[0].height),q=at(hero.x+dir*47,hero.y-83);
    const mid=flowPt(flowMix(a,q,.52),0,-166*z),u=peakEase(v/.43);
    const life=alpha(v/.079)*alpha((.43-v)/.14);
    for(let j=0;j<19;j++){
     const b=flowCurve(a,mid,alpha(u-j*.012));
     flare(b.x,b.y,(j===0?94:26-j)*z,t,jade,life*(j===0?1:.5-j*.026),-.21,.43)
    }
    lamp(q.x,q.y,168*z,jade,life*u*.88)
   },
   hit(frame,h){if(h.v<.33||h.fin)burn(frame,h)}
  },
  10:{tint:hot,beat:quake,hit:slam,brush:echoes}, // 金犀破阵
  11:{ // 毕方天火
   tint:fire,hit:burn,
   cast({f,t,z,life}){
    const {times}=f;
    mood(.53*life,.94*life);
    for(const [j,m] of f.marks.entries()){
     let a=at(m.x,m.y),q=alpha((t-.1*j)/.34)*alpha((times[j]+.092-t)/.091);
     ring(a.x,a.y,152*z,ember,t,q,.34,.19);
     glow(a.x,a.y-133*z,91*z,199*z,.04,t,5,q*1.28,fire,0,3+j);
     lamp(a.x,a.y-18,235*z,fire,.69*q,24,1)
    }
   }
  },
  12:{ // 龙卷沧澜
   tint:water,hit:splash,
   cast({x,ground,z,t,life,dir}){
    mood(.48*life,0,0,.97*life);
    let rise=flowOut(t/.55)*alpha((1.57-t)/.32);
    funnel(x,ground,391*z*rise,(77+136*rise)*z,t,rise,dir);
    if(t>1.17)for(const side of [-1,1]){
     let b=t-1.17,k=flowOut(b/.3)*alpha((.74-b)/.32);
     breaker(x+side*b*1169*z,ground+26,331*z*k,side,t,k,2+side,214)
    }
   },
   beat(frame,b){if(b.fin)quake(frame,b)}
  },
  13:{ // 狻猊震魄
   tint:hot,
   cast({o,t,z}){
    for(let j=0;j<3;j++){
     const u=alpha((t-.21-.087*j)/.53);
     ring(o.x,o.y-53*z,z*853*flowOut(u),hot,t,(1-u)*1.43,.53,.069,.32)
    }
   },
   beat(frame,b){quake(frame,b,frame.p,1472)}
  },
  14:{ // 白虎断雪
   tint:frost,
   hit(frame,h){blade(frame,h,3);impactHit(frame,h)}
  },
  15:{ // 重明破晓
   tint:hot,beat:quake,brush:flowCharge,
   cast({x,ground,z,t,life}){
    const h=flowOut(t/.58);
    glow(x,ground-87-223*h,351*z,351*z,0,t,2,life,hot,0,-1);
    glow(x,ground-164,489*z,544*z,.26,t,5,1.22*life,hot,0,3);
    lamp(x,ground-278,685*z,hot,life*.96,267,.81)
   }
  },
  16:{ // 玄武凝霜
   tint:frost,
   cast({p,f,t,z,life}){
    const {bursts,times,last}=f;
    mood(.5*life,0,.24*life,.83*life);
    if(bursts.length)for(let [j,h] of bursts[0].hits.entries()){
     if(h.empty)continue;
     const m=at(h.x,h.y);
     freeze(m.x,m.y,Math.max(h.height*2,125)*z,t-times[0],last-t,39+j,z)
    }
    let frostA=flowOut(t/.33)*alpha((1.58-t)/.52);
    shell(p.x,p.y,z,t,frostA*.71,frost)
   }
  },
  17:{ // 烛龙开天
   tint:ember,
   cast({x,dir,o,z,t,life}){eclipse(x+39*dir,Math.max(261,o.y-264*z),t,dir,life)},
   hit(frame,h){
    blade(frame,h,1,-.2);
    if(h.fin)sparks(frame,h);
    impactHit(frame,h)
   }
  }
 }
 function peak(f,spirit){
  if(!running)return;
  const move=peakLights[f.i],col=move.tint;
  const {i,age:t,last,origin,hero,dir,times,bursts}=f;
  const z=scale(),o=at(origin.x,origin.y),s=at(spirit.x,spirit.y),p=at(hero.x,hero.y);
  const life=flowFade(t,last+.62,.16,.44);
  const size=spirit.size*z,a=spirit.strength;
  mood(.37*life);
  lamp(s.x,s.y,size*1.39,col,.67*a,Math.max(66,o.y-s.y),.65,.67);
  glow(s.x,s.y,size,size*.85,0,t,4,.47*a,col,0,3,.23);
  particles(s.x,s.y,t%.82,123,dir>0?-2.48:-.64,1.82,-142,col,3.8*a,4+i,76,.74,2,0,size,0,.27,191,.018,size*.68);
  const frame={f,spirit,t,z,dir,o,p,col,life,x:o.x+dir*143*z,ground:o.y+11};
  move.cast?.(frame);
  for(const {n,hits,at:time} of bursts){
   const v=t-time,fin=n===times.length-1;
   if(v<0||v>.8)continue;
   move.beat?.(frame,{v,n,fin,hits});
   const hit=move.hit||impactHit;
   for(const [j,h] of hits.entries()){
    hit(frame,{...contact(h,n,j,z,h.height),v,n,fin,empty:h.empty})
   }
  }
  actors(()=>flowSpirit(f,spirit));
  if(move.brush){
   inkFX.begin();move.brush(f,spirit);inkFX.flush()
  }
 }

 // 召灵以战斗的嘴部、虎扑路径、潮头判定为准，和空战、地面战斗共用。
 function phoenix(f,beak,goal,x,y,dir){
  const t=f.age,g=f.grand?1.22:1;
  const a=flowFade(t,f.life,.37,.46);
  mood(.52*a,.94*a);
  lamp(x,y,396,fire,.86*a,233,.79);
  glow(x,y,382,316,0,t,4,.44*a,ember,0,77,.2);
  particles(x,y+137,t%.73,323,dir===1?-2.18:-.96,2.08,-283,ember,5.3*a,71,83,.69,2,0,417,0,.13,182,.008,176);
  const {start,end,hits}=phoenixBreath;
  const breath=alpha((t-.51)/.28)*alpha((end-t)/.17);
  flare(beak.x,beak.y,137*breath,t,hot,breath*1.33,.08);
  lamp(beak.x,beak.y,299,ember,breath*.99,109,.77);
  if(t>start&&t<end){
   const u=alpha((t-start)/(hits[0]-start)),pulse=.85+.15*Math.cos((t-hits[0])*PI*6);
   const r=Math.min(186,67+.139*dist(beak,goal))*g;
   jet(beak,flowMix(beak,goal,u),t,pulse*breath,r*pulse,38);
  }
  for(const [j,hit] of hits.entries()){
   const age=t-hit;
   if(age<0||age>.56)continue;
   ignition(goal.x,goal.y+76,age,j+18,g*1.06,.89,dir);
   if(f.grand)for(let k=0;k<Math.min(f.list.length,7);k++){
    const m=f.list[k];
    if(m===f.at)continue;
    const pos=f.air?m:toScreen(m);
    ignition(pos.x,pos.y+(f.air?41:0),age,54*k+j,.68,.76,dir)
   }
  }
 }
 function tiger(f,line){
  const t=f.age,a=flowFade(t,f.life,.26,.34);
  stormSky(t,a);
  const start=line[0];
  if(t<.65){
   flare(start.x,start.y,213,t,thunder,a*.81,.03);
   lamp(start.x,start.y,389,thunder,a,87,1.37)
  }
  for(let j=1;j<line.length;j++){
   const p=line[j-1],q=line[j],dt=t-q.t,d=q.x>p.x?1:-1;
   if(j<line.length-1&&dt<.56){
    strike(q.x,q.y,dt,89+13*j,f.grand?1.17:1.05,1,65);
    if(dt>=0&&dt<.32)for(let k=0;k<3;k++){
     slash(q.x+(k-1)*32,q.y,163,-.97*d,PI*.55,2.81,.23,.39,t,d,frost,alpha(1-dt/.32))
    }
   }
   if(t<p.t||dt>.31)continue;
   const u=alpha((t-p.t)/(q.t-p.t)),off=alpha(1-dt/.31);
   const x=mix(p.x,q.x,u),y=mix(p.y,q.y,u)-408*u*(1-u);
   if(u<1){
    lamp(x,y,371,thunder,1.03,91,1.18);
    flare(x+d*135,y+34,108,t,frost,.73,.21)
   }
   channel(p.x,p.y,x,y,2.21,.87*off,73+j,t,thunder,0,.12);
   particles(x,y,alpha((t-p.t)*1.4),453,d>0?PI:0,1.79,221,bolt,3.6*off,j,44,.52,0,0,157,0,.11,225,.014,64)
  }
 }
 function dragon(f,p,x,y,d){
  const t=f.age,fade=flowFade(t,f.life,.36,.47);
  const groundY=f.air?clamp(p.y+149,442,622):p.y;
  const k=f.grand?1.21:1;
  mood(.46*fade,0,0,.98*fade);
  lamp(x,y,472,water,.92*fade,groundY-y,1.56);
  const lift=flowOut(t/.59)*alpha((1.19-t)/.51);
  funnel(x,groundY,313*lift,137*lift,t,lift*.67,1);
  ripple(x,groundY,323*flowOut(t/.76),89*fade,t,113,fade*.66);
  for(const dir of [-1,1]){
   let px=p.x+dir*d;
   const height=(337+Math.sin(t*11+dir)*23)*k*flowOut(d/449);
   if(d>0)breaker(px,groundY+34,height,dir,t,fade,137+dir,237,-43);
   if(d>306)breaker(px-dir*299,groundY+96,206*k*flowOut((d-306)/318),dir,t+.19,fade*.93,41-dir,152,74)
  }
 }
 function flight(){
  if(!running)return;
  const {element:k,cd}=hero;
  const form=rides[hero.flight.index];
  if(form.nozzles){
   const boost=jetRush(hero),throttle=hero.flight.throttle;
   const x=hero.flight.change?alpha(1-(elapsed-hero.flight.change.at)/.44):0;
   const a=wakeSource(hero,form);
   lamp(a.x,a.y,84+51*boost,form===jets[2]?jade:ember,.24+.28*throttle+.61*boost+.8*x,42,.35,.34)
  }
  if(ult){
   const {age:t,x,y,dir}=ult,v=flowFade(t,2.38,.31,.41),c=elements[ult.k];
   mood(.57*v);
   lamp(x,y,426,c,v*.96);
   ring(x,y,flowOut(t/.62)*841,c,t,v*alpha(1-t/.67),.57,.24,.18);
   const thunderAge=t-1.54,seaAge=t-1.91;
   if(t>1.32&&t<1.98){
    const a=flowFade(t-1.32,.66,.22,.31);
    mood(.51*a,0,a,.46*a);
    if(thunderAge>=0)flash(bolt,.38*alpha(1-thunderAge/.23))
   }
   if(seaAge>0){
    const u=alpha(seaAge/.47);
    mood(.41*v,0,0,v);
    ripple(x,y+53,flowOut(u)*1028,263*Math.sin(PI*u),t,72,v);
    for(const side of [-1,1])breaker(x+side*(120+u*1291),y+136,285*Math.sin(PI*u),side,t,v,37+side)
   }
  }
  if(cd>.039){
   const a=windTip();
   lamp(a.x,a.y,157,elements[k],.89*alpha(cd/.18));
  }
  for(let b of bolts){
   const c=b.enemy?violet:elements[b.k],angle=Math.atan2(b.vy,b.vx);
   const size=b.heavy?1.28:b.ally?.74:1;
   lamp(b.x,b.y,(b.enemy?87:127)*size,c,b.enemy?.37:.68);
   if(b.enemy)continue;
   if(b.k===0)plume(b.x,b.y,-139*size*Math.cos(angle),-139*size*Math.sin(angle),25*size,b.life,3,.91,0,.16);
   if(b.k===1)channel(b.x,b.y,b.x-107*size*Math.cos(angle),b.y-107*size*Math.sin(angle),2.1*size,1.29,73,b.life);
   if(b.k===2)particles(b.x,b.y,.119,416,angle+PI,.69,698,frost,4*size,19,23,.189,1,0,9,0,.093,66,.01);
   flare(b.x,b.y,64*size,b.life,c,1,angle)
  }
  for(const m of mobs)if(m.burn>0){
   const a=alpha(m.burn*3),z=m.boss?1.55:1;
   plume(m.x,m.y+42,-29*z,-167*z,63*z,elapsed,m.x*.001,a,0,.21);
   lamp(m.x,m.y,194*z,fire,.83*a)
  }
  for(const e of fx){
   const v=e.life-e.t;
   if(e.type==='arc'){
    const b=e.nodes.at(-1);
    // 追击雷已按白虎的落点演出。连锁电击直接沿两个敌人之间放电。
    if(e.y===0){
     if(!visions.some(f=>f.k===1)&&!(ult&&ult.age<1.54))strike(b.x,b.y,v,e.x*.037,.9,.86)
    }else{
     channel(e.x,e.y,b.x,b.y,3.2,1.47*alpha(e.t/e.life),e.x*.1,v,bolt,1,.35);
     lamp(b.x,b.y,254,bolt,e.t/e.life)
    }
   }else if(e.type==='impact'){
    const c=elements[e.c]||hot;
    impactLight(e.x,e.y,v,e.seed||7,.71,c,Math.cos(e.angle)>0?1:-1)
   }else if(e.type==='swish'){
    const tip=e.nodes[0];
    lamp(tip.x,tip.y,235,elements[e.c],e.t/e.life)
   }
  }
 }
 function melee(d){
  if(!running)return;
  const z=scale();
  if(d.guard||d.riposte){
   let q=at(runner.x,runner.y);
   if(d.guardDuration>2&&d.guard)guard(runner,2.45-d.guard);
   else shell(q.x,q.y,z,clock,alpha((d.guard||d.riposte)*4),jade)
  }
  if(d.palm){
   const a=at(runner.x+runner.dir*49,runner.y-87);
   lamp(a.x,a.y,214*z,ember,1-d.palm.t/d.palm.delay)
  }
  for(let f of d.effects){
   const t=f.age,u=t/f.life,g=1-u,v=f.dir||runner.dir;
   const {x,y}=at(f.x,f.y),r=f.r*z;
   const c=f.kind==='block'?jade:f.swing===3?jade:hot;
   if(f.kind==='contact'||f.kind==='block'){
    impactLight(x,y,t,f.seed||19,z*(f.heavy?1.26:.78),c,Math.cos(f.angle)<0?-1:1,f.kind==='block');
    if(f.heavy||f.kind==='block')shock(x,y,(33+987*t)*z,.83*alpha(1-t/.34))
   }else if(f.kind==='bolt'&&!visions.some(q=>q.k===1)){
    strike(x,y-61*z,t,51+f.x*.1,.79*z,.78,61*z)
   }else if(f.kind==='arc'&&f.swing!=null){
    const [dx,dy]=strikeTips[f.swing];
    const tilt=(f.swing===1?-.08:-.51)*v;
    const p=at(f.x+v*dx,f.y-dy),turn=flowOut(u*1.49);
    lamp(p.x,p.y,238*z,c,.92*g,89*z,.73);
    slash(p.x,p.y,z*(62+64*turn),tilt,(v>0?0:PI)-v*(.46+turn),v*(.8+1.87*turn),f.swing===1?.26:.83,.24,t,v,c,.87*g);
    if(f.heavy)particles(p.x,p.y,t,596*z,v===1?-.47:3.61,1.52,1171,hot,3.3*z,21,52,.36,0,y,29,0,.087)
   }else if(f.kind==='wind'){
    const q=at(f.end.x,f.end.y-66);
    lamp(mix(x,q.x,u),mix(y-65*z,q.y,u),214*z,jade,g)
   }else if(f.kind==='shock'&&r){
    ring(x,y,r*flowOut(u)*1.41,fire,t,.86*g,.64,.2);
    lamp(x,y-39,241*z,fire,g,41)
   }
  }
 }

 function guard(p,t){
  if(!running)return;
  const a=at(p.x,p.y);
  shell(a.x,a.y,scale(),t,flowFade(t,2.45,.27,.41),hot)
 }
 return {prepare,begin,actors,body,composite,finish,peak,peakLights,guard,phoenix,tiger,dragon,flight,melee,
  get active(){return enabled},get ready(){return !!stage?.ready&&!failed&&inkFX.ready},
  stats:()=>stage?.stats()||{ready:false,failed,frames:0}
 }
})();
