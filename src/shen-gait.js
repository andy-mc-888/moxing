// 沈砚 · 整身原画。城内手控由这里推进，寻路、驿道与战斗只传来已经走过的距离。
// 两种入口共用选格。绘制不修改状态，暂停和同帧多次绘制都不会多走一步。
const shenGait=(()=>{
 const {abs,sin,cos,hypot,atan2,round,sign,min,max}=Math;
 const base=260, height=110, tick=1/120, quarter=PI/2;
 const angle=a=>atan2(sin(a),cos(a)),cardinal=a=>(round(a/quarter)%4+4)%4;
 const gap=(p,q)=>abs((p-q+1.5)%1-.5);
 const side=a=>cardinal(a)%2===1,depth=a=>abs(cos(a))>1.65*abs(sin(a))?sign(cos(a)):0;
 const smooth=x=>{const u=sat(x);return u*u*(3-2*u)};
 const approach=(x,y,d)=>x+clamp(y-x,-d,d);
 const sheets=['shenJog','shenSprint','shenJogFront','shenSprintFront','shenJogBack','shenSprintBack',
  'shenJogStart','shenJogStop','shenSprintStart','shenSprintStop','shenReverse','shenAround','shenTurn'];
 let action,yaw,speed,phase,sprint,pose,command,elapsed,drive,remaining,motor;

 function reset(){
  runner.step=0;
  yaw=runner.view?(runner.view<0?PI:0):runner.dir*quarter;
  action={kind:'idle'};pose=command=null;
  elapsed=speed=phase=drive=remaining=0;sprint=false;motor=null
 }

 // 起跑、制动与折返从当前支撑脚切入。落点取自校准时的十二个相位，偏移只影响画面。
 // 每项是周期千分位和靴底横向位置。腾空格没有落点。
 const contact=[[0,19],[100,2],[163,-11],[239,-24],[332,-28],[414,null],
  [500,21],[577,1],[720,-10],[820,-24],[875,-29],[928,null]];
 function transition(a,old,rate){
  let k=0;
  while(k+1<contact.length&&phase*1000>=contact[k+1][0])k++;
  const part=k%6,foot=contact[k][1],running=old.kind==='run'||old.kind==='start'&&old.p>.84;
  if(a.kind==='start'){
   a.light=rate<=1.08;
   a.duration=a.light?.16:.25/1.30
  }else if(a.kind==='reverse'){
   if(running){
    if(part===1||part===2){a.source=2;a.bias=foot-14}
    else if(!part)a.bias=foot-25;
    else a.delay=part===5?.014:.029
   }else if(old.kind==='stop'&&old.p>.2||old.kind==='start'&&old.p<.62)a.source=4
  }else{
   a.light=speed<=base*1.22;
   a.duration=.285;
   if(old.kind==='start'&&old.p<.45){
    a.retrace=true;a.source=old.frame;a.duration=max(.085,old.p*.35)
   }else if(old.kind==='reverse'&&old.p>.2&&old.p<.78){
    a.source=8;a.duration*=.56
   }else if(running){
    if(!part){a.source=2;a.bias=foot-20}
    if(part===1||part===2){a.source=1;a.delay=.019}
    if(part===3)a.bias=foot+26;
    if(part===5){a.source=2;a.delay=.015}
    if(a.source===2)a.duration*=.88
   }else if(speed<95){a.source=9;a.duration*=.53}
   a.duration/=clamp(max(rate,speed/base),1,1.30);
   if(a.light&&!a.retrace)a.duration=clamp(speed/1130,.09,.24)
  }
  a.bias=clamp(a.bias,-5,5)
 }

 function enter(kind,cmd,rate,unwind=false){
  const old=action,to=cmd??yaw;
  if(kind==='start'||kind==='idle'){yaw=to;phase=0}
  if(kind==='run')yaw=to;
  const resume=unwind&&kind==='reverse'?clamp(1-old.p,0,.83):0;
  if(resume)yaw=old.to;
  const a=action={kind,from:yaw,to,entry:phase,initial:speed,resume,source:0,frame:0,
   p:0,duration:0,bias:0,delay:0,launch:['start','turn','reverse'].includes(old.kind)};
  elapsed=0;
  if(kind==='idle'||kind==='run')return;
  if(kind==='turn'){
   a.to=yaw+angle(to-yaw);a.duration=.145;return
  }
  if(kind==='reverse'){
   // 由落脚相位决定从面前或背后转过去。中途改主意，沿同一面收回。
   a.around=side(yaw)?(phase+.235)%1<.5:gap(phase,1/3)<=gap(phase,81/96);
   if(resume)a.around=side(yaw)?old.around:!old.around;
   const turn=(a.around?1:-1)*(cardinal(yaw)===3?-1:1);
   a.to=yaw+turn*PI+angle(to-yaw-PI);
   a.duration=mix(.188,.267,sat((speed-200)/(6.75*height*.902/1.78-200)))
  }else a.duration=kind==='start'?.34:speed<80?.26:.4;
  a.bridge=side(yaw)&&(kind!=='reverse'||side(a.to));
  if(a.bridge)transition(a,old,rate);
  if(resume){
   // 反向键只按了一小段，回程只走剩余的过渡，避免在支撑脚上多停半拍。
   const duration=a.bridge?.365/clamp(max(rate,speed/base),1,1.30):.57;
   a.duration=min(a.duration,duration*(1-resume));
   a.source=round(19*resume);a.delay=a.bias=0
  }
 }

 function change(cmd,rate){
  const turn=cmd==null?0:abs(angle(cmd-yaw));
  const rest=action.kind==='idle'||action.kind==='stop'&&drive<.11;
  const unwind=cmd!=null&&action.kind==='reverse'&&abs(angle(cmd-action.from))<.01;
  const kind=cmd==null?(drive<.02?'idle':'stop'):unwind?(action.p<.16?'run':'reverse'):
   rest?'start':turn>2.28?'reverse':turn>1.04?'turn':drive<.30?'start':'run';
  enter(kind,cmd,rate,unwind)
 }
 function handoff(){
  const a=action;
  if(a.kind==='turn'||a.kind==='reverse'&&!a.bridge)phase=round(2*a.entry)*.5%1;
  else if(a.kind==='start'&&a.bridge)phase=a.light?.492:.132;
  else if(a.kind==='reverse')phase=a.around?.545:.069;
  yaw=a.to;enter(command==null?'idle':'run',command,1)
 }
 function cycle(view,dist,h,boost,dt){
  const a=action,launch=a.kind==='start'||elapsed<.1&&a.launch;
  // Shift 不重置左右脚。加减速阈值分开，避免在临界速度反复换姿势。
  if(a.kind!=='stop')sprint=boost?launch||speed>base*(sprint?.8:1.26):sprint&&speed>base*1.13;
  const name=(sprint?'shenSprint':'shenJog')+(view===1?'Front':view===-1?'Back':'');
  const sheet=figures[name],span=min(dist/(h*sheet.distance),dt*2.65);
  phase=(phase+span)%1;
  runner.step+=span;
  return {name,k:strideFrame(name,phase),dir:view?1:sin(yaw)<0?-1:1}
 }
 function bridgePose(a){
  const dir=cardinal(a.from)===3?-1:1;
  const t=sat((a.p*a.duration-a.delay)/(a.duration-a.delay));
  const name=a.kind==='reverse'?(a.around?'shenAround':'shenReverse'):
   a.kind==='start'||a.retrace?'shenSprintStart':'shenSprintStop';
  const {beats,at,lift}=figures[name];
  a.frame=round(mix(a.source,a.retrace?0:beats-1,t));
  if(a.light){
   const key=a.kind==='start'||a.retrace?'shenJogStart':'shenJogStop';
   const u=a.retrace?a.source/(beats-1)*(1-a.p):a.p;
   const ms=figures[key].ms.reduce((sum,n)=>sum+n,0);
   return {name:key,k:playFrame(key,u*ms/1000,false),dir}
  }
  if(elapsed<a.delay&&pose)return pose;
  let k=0;
  while(k+1<at.length&&2*a.frame>=at[k]+at[k+1])k++;
  return {name,k,dir,dx:a.bias*max(0,1-elapsed/.082)**2/height,lift:lift[k]}
 }
 function turnPose(a,boost){
  const from=cardinal(a.from),to=cardinal(a.to),p=a.p;
  if(a.kind==='reverse'&&!(from%2||to%2)){
   if(p<.15&&depth(a.from)&&pose)return pose;
   const u=abs(1-2*p),axis=p<.5?from:to;
   return {name:axis===2?'shenAround':'shenReverse',dir:sin((a.from+a.to)/2)>0?1:-1,
    k:u<.18?0:u<.42?1:u<.72?2:3}
  }
  const axis=from%2?to:from,flank=from%2?from:to,u=from%2?p:1-p;
  if(u<.83)return {name:axis===2?'shenAround':'shenReverse',dir:flank===3?-1:1,
   k:u<.21?0:u<.4?1:u<.63?2:3};
  const name=(boost&&speed>300?'shenSprint':'shenJog')+(axis===2?'Back':'Front');
  return {name,k:strideFrame(name,from%2?round(2*a.entry)*.5:phase),dir:1}
 }
 function changed(cmd){
  return cmd===null?command!==null:command===null||abs(angle(cmd-command))>.01
 }
 function animate(cmd,dx,dy,dt,h,boost,normal){
  const distance=hypot(dx,dy),v=distance/dt*base/normal;
  elapsed+=dt;
  if(changed(cmd))change(cmd,cmd===null?0:boost?1.78:1);
  command=cmd;
  const braking=action.kind==='stop'&&v>.01;
  if(action.duration&&elapsed>=action.duration&&!braking)handoff();
  const a=action;
  speed=v;drive=sat(speed/(boost?base*1.78:base));
  if(a.duration)a.p=sat(elapsed/a.duration);
  if(braking)a.p=min(a.p,sat(1-speed/max(1,a.initial)));
  if(a.kind==='turn')yaw=mix(a.from,a.to,smooth((a.p-.015)/.93));
  if(a.kind==='reverse')yaw=mix(a.from,a.to,smooth((mix(a.resume,1,a.p)-.055)/.80));
  if(distance>.001){
   runner.stepX=dx/distance;runner.stepY=dy/distance;
   if(!duel&&abs(dx)>.001)runner.dir=sign(dx)
  }
  runner.view=depth(yaw);
  if(a.kind==='run'||!a.bridge&&!side(a.to)&&(a.kind==='start'||a.kind==='stop'&&speed>42)){
   pose=cycle(runner.view,distance,h,boost,dt)
  }else{
   runner.step=0;
   if(a.bridge)pose=bridgePose(a);
   else if(a.kind==='turn'||a.kind==='reverse')pose=turnPose(a,boost);
   else pose=null
  }
 }

 // 城内手控固定 120 Hz。速度和朝向分别追随输入，制动时允许短暂后退。
 // 沿墙滑动及绕人后，将真实位移回写速度，避免原地迈步或积攒冲力。
 const scale=base/6.75,rate=scale/(height*.902/1.78);
 function steer(v,boost,normal,confine){
  const m=motor,dt=tick,step=normal*(boost?1.78:1);
  const target=confine(point(runner.x+v.x*step*dt,runner.y+v.y*step*dt));
  const active=(v.x||v.y)&&dist(target,runner)>.16;
  const cmd=active?atan2(v.x,v.y):null;
  const tx=active?(target.x-runner.x)/dt:0,ty=active?(target.y-runner.y)/dt:0;
  const aim=active?atan2(tx,ty):m.yaw,magnitude=hypot(m.vx,m.vy);
  const delta=abs(angle(aim-atan2(m.vx,m.vy)));
  if(changed(cmd)){
   const error=cmd==null?0:angle(cmd-m.yaw);
   if(active&&magnitude<.08*scale&&m.weight<.12){
    m.yaw=cmd;m.omega=0;m.reverse=false
   }else{
    m.reverse=active&&(abs(error)>2.05||magnitude>.08*scale&&delta>2.05);
    if(active&&sign(error)!==sign(m.omega))m.omega*=.3
   }
  }
  let accel=42*(active?(boost?1:1+.25*m.fast):1+.55*m.fast);
  if(active&&m.reverse)accel=magnitude>.08*scale&&m.vx*tx+m.vy*ty<-.1*scale*scale?120:84;
  else if(active&&magnitude>.4*scale&&delta>PI/8)accel=72;
  const fraction=min(1,scale*rate*dt*accel/(hypot(tx-m.vx,ty-m.vy)||1));
  m.vx=mix(m.vx,tx,fraction);m.vy=mix(m.vy,ty,fraction);

  const ratio=sat(hypot(m.vx,m.vy)/step);
  const limit=(450+(active?(m.reverse?540*(1-.55*ratio):180*(1-ratio)):0))*PI/180;
  const error=angle(aim-m.yaw),angular=24*limit;
  m.omega=approach(m.omega,sign(error)*min(limit,Math.sqrt(2*angular*abs(error))),angular*dt);
  if(active&&sign(m.omega)===sign(error)&&abs(m.omega)*dt>=abs(error)){
   m.yaw=aim;m.omega=0
  }else m.yaw+=m.omega*dt;
  const fx=sin(m.yaw),fy=cos(m.yaw),back=min(0,m.vx*fx+m.vy*fy+2.4*scale);
  const p=confine(point(runner.x+(m.vx-back*fx)*dt,runner.y+(m.vy-back*fy)*dt));
  const dx=p.x-runner.x,dy=p.y-runner.y;
  m.vx=dx/dt;m.vy=dy/dt;
  const along=m.vx*fx+m.vy*fy;
  m.weight=approach(m.weight,sat(along>=0?along/base:-along/(2.4*scale)),dt*rate*8);
  const diff=abs(angle(aim-m.yaw));
  const fast=boost&&active?smooth((along/base-.7)/.72)*(1-smooth((diff-.18)/.95)):0;
  m.fast=approach(m.fast,fast,dt*rate*(fast>m.fast?6.5:7.5));
  if(diff<.06&&hypot(m.vx,m.vy)>hypot(tx,ty)*.985)m.reverse=false;
  runner.x=p.x;runner.y=p.y;
  animate(cmd,dx,dy,dt,height,boost,normal)
 }
 function walk(v,boost,dt,normal,confine){
  if(!motor)motor={vx:0,vy:0,yaw,omega:0,fast:0,weight:0,reverse:false};
  if(!v.x&&!v.y&&action.kind==='idle'&&!motor.vx&&!motor.vy)return;
  remaining+=dt;
  while(remaining+1e-9>=tick){
   steer(v,boost,normal,confine);remaining-=tick
  }
 }
 function track(dx,dy,dt,h,boost,normal){
  motor=null;remaining=0;
  if(dt<=0)return;
  const cmd=hypot(dx,dy)<.001?null:atan2(dx,dy);
  animate(cmd,dx,dy,dt,h,boost,normal)
 }
 function draw(x,y,facing,h){
  if(pose){
   const {name,k,dir,dx=0,lift=0}=pose;
   const [ax,ay,ratio]=figures[name].anchors[k];
   drawFigure(name,k,x+dir*dx*h,y-lift*h,h*ratio,dir,ax,ay)
  }else if(runner.view&&!duel){
   drawFigure('shenTurn',runner.view<0?1:0,x,y,h,1,runner.view<0?.51:.615)
  }else drawFigure('shenIdle',playFrame('shenIdle',clock),x,y,h*312/295,facing,167/312,299/312)
 }
 return {sheets,reset,walk,track,draw,get moving(){return !!pose},get sprinting(){return sprint}}
})();
