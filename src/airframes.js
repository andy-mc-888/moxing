// 战机与御风共用沈砚、青羽和同一份战斗状态。只有御风阁改变下次起飞的选择。
// 喷口、机鼻按去掉透明边后的原画宽高分别归一化，预览与实战用同一组落点。
const jets=[
 {name:'玄燕',style:'追风',art:'jetSwallow',speed:1.17,width:202,ink:'#b82615',light:'#ff9133',
  nozzles:[[.167,.418],[.105,.591]],radius:.017,nose:.59,
  skill:'双燕回旋',hint:'锁定后每三击追加两枚追踪弹'},
 {name:'白虎',style:'破阵',art:'jetFang',speed:1.04,width:204,ink:'#34273a',light:'#ffbf43',
  nozzles:[[.014,.422],[.014,.587]],radius:.029,nose:.49,
  skill:'虎翼开锋',hint:'空格冲刺，劈开飞弹并斩敌'},
 {name:'鲲鹏',style:'护航',art:'jetRoc',speed:.92,width:222,ink:'#14375a',light:'#45eeeb',
  nozzles:[[.143,.417],[.114,.529]],radius:.014,nose:.512,recessed:true,
  skill:'游鲲护阵',hint:'两架僚机替你和船队拦截来弹'}
];
const firstJet=rides.length;
rides.push(...jets);
const jetId=()=>firstJet+(ship.jet??0);
const departureForm=()=>ship.mount?(ship.ride??tier()):jetId();
const unlockedForm=i=>Number.isInteger(i)&&i>=0&&i<rides.length&&(i>=firstJet||!!rehearsal||i<=tier());
const formOrder=[...jets.map((_,i)=>firstJet+i),...Array.from({length:firstJet},(_,i)=>i)];
const formSheet=i=>rides[i].art+(i<firstJet?'Ride':'');
function makeFlight(){
 const jet=rehearsal?firstJet:jetId(),mount=rehearsal?0:(ship.ride??tier());
 return {jet,mount,index:rehearsal?jet:departureForm(),change:null,changedAt:-Infinity,echo:null,screen:null,
  edge:null,drones:[{ready:0},{ready:0}],throttle:.24}
}
function currentRide(){
 if(mode==='fight'||mode==='talk'||mode==='cinema'&&film?.out===false)return hero.flight.index;
 return departureForm()
}
function pairedForm(){
 const f=hero.flight;
 return f.index<firstJet?f.jet:f.mount
}
function chooseRide(i){
 if(overlay==='forms')closePanel();
 if(mode!=='fight'||overlay||drawing||!unlockedForm(i))return;
 const p=hero,f=p.flight,old=f.index;
 if(old===i)return;
 // 收笔只把路径交给护阵。残影仅用于转向，不能带到新机身上。
 if(old<firstJet&&i>=firstJet){
  const points=wakePoints(p);
  if(points.length>1)f.screen={points,end:elapsed+2.4}
 }
 f.echo=null;
 // 变形未完又选了新机，直接落到最后一架。泼墨慢动作也不拖慢换机。
 f.change=ult||elapsed-f.changedAt<.44?null:{old,at:elapsed};
 f.changedAt=elapsed;
 f.index=i;if(i<firstJet)f.mount=i;else f.jet=i;
 p.trail.length=0;
 warmArt(formSheet(i),formSheet(pairedForm()));
 if(rehearsal)markForm();
 tone(i<firstJet?760:184,.21,.049,i<firstJet?270:656,'sine')
}
// 机身局部坐标随朝向和俯仰一起转。转向那一帧也从真正的喷口和笔锋出墨。
function windPoint(p,dx,dy){
 const c=Math.cos(p.pitch),s=Math.sin(p.pitch);
 return point(p.x+p.dir*(dx*c-dy*s),riderHeight()+dx*s+dy*c)
}
function wakeSource(p,form){
 if(form.nozzles){
  const [[a,b],[c,d]]=form.nozzles;
  return windPoint(p,((a+c)/2-.5)*form.width,((b+d)/2-.5)*jetHeight(form,form.width))
 }
 if(form===rides[0])return windPoint(p,(9/312-.5)*riderSize,(198/312-form.center)*riderSize);
 if(form===rides[1])return windPoint(p,-85,(249/312-form.center)*riderSize);
 return windPoint(p,-55,17)
}
function updateFlight(p,dt){
 const f=p.flight,form=rides[f.index];
 f.throttle=mix(f.throttle,clamp(.26+p.vx*p.dir/735+Math.abs(p.vy)/1500,.16,1),1-Math.exp(-10*dt));
 if(f.change&&elapsed-f.change.at>.44)f.change=null;
 if(f.echo&&elapsed>=f.echo.end)f.echo=null;
 if(f.screen&&elapsed>=f.screen.end)f.screen=null;
 if(f.edge&&elapsed>=f.edge.end)f.edge=null;
 const tail=p.trail;
 if(tail.length&&tail[0].dir!==p.dir){
  f.echo={points:wakePoints(p,false),dir:tail[0].dir,end:elapsed+.34,form};
  tail.length=0
 }
 if(!tail.length||elapsed-tail[0].time>.022){
  tail.unshift({...wakeSource(p,form),time:elapsed,dir:p.dir});
  if(tail.length>22)tail.pop()
 }
}
function wakePoints(p,join=true){
 const form=rides[p.flight.index],speed=p.dash>craft.dash-.38?820:513;
 const origin=wakeSource(p,form),points=join?[origin]:[];
 for(const a of p.trail){
  const t=elapsed-a.time;
  if(t<.001||t>.64)continue;
  // 倒飞时，风仍把墨带送向机尾，不能让旧喷流穿过机身。
  const back=Math.max(t*202,(origin.x-a.x)*a.dir+t*speed);
  points.push(point(origin.x-back*a.dir,a.y+Math.sin(a.time*8)*t*24))
 }
 return points
}
// 墨锋扫到机尾后再接通新的喷流，避免让新机的火焰穿过旧形态。
function wakeVisible(p){
 return !p.flight.change||elapsed-p.flight.change.at>=.22
}
function shiftFlight(shift){
 const f=hero.flight;
 for(const trace of [f.screen,f.echo,f.edge])if(trace)trace.points.forEach(shift);
 for(const drone of f.drones)if(drone.hit)shift(drone.hit)
}
// 玄燕的两发各自离轨、折回。副弹随第三击而来，换形不会重置连击。
function swallowPair(p,m){
 if(rides[p.flight.index]!==jets[0]||p.combo||!m)return;
 const other=mobs.find(n=>n!==m&&n.hp>0&&!n.shield&&(n.x-p.x)*p.dir>0&&dist(m,n)<480);
 for(const side of [-1,1]){
  const a=windPoint(p,-33,side*24);
  bolts.push({...a,vx:525*p.dir,vy:side*455,k:p.element,swallow:true,
   hit:new Set(),life:1.7,aim:side>0&&other?other:m})
 }
}
function guideSwallow(b,dt){
 const m=b.aim;
 if(!m||m.hp<=0||m.shield){
  b.aim=null;
  for(const n of mobs)if(n.hp>0&&!n.shield&&(!b.aim||dist(b,n)<dist(b,b.aim)))b.aim=n
 }
 if(!b.aim||b.life>1.614)return;
 const v=unit(b,b.aim),k=1-Math.exp(-dt*22);
 b.vx=mix(b.vx,v.x*964,k);b.vy=mix(b.vy,v.y*964,k)
}
// 白虎的锋刃只扫过实际冲刺距离。落雷、红圈与首领护盾仍遵循各自的规则。
function flightDash(p,start){
 const f=p.flight;
 if(rides[f.index]!==jets[1]||dist(p,start)<4)return;
 f.edge={points:[start,point(p.x,p.y)],end:elapsed+.39};
 for(const b of bolts)if(b.enemy&&b.life>0&&nearSegment(b,start,p)<79){
  b.life=0;particle(b.x,b.y,'#ffd878',6,152)
 }
 for(const m of mobs)if(m.hp>0&&!m.shield&&nearSegment(m,start,p)<m.r+67){
  hurtMob(m,Math.round(45*craft.power),p.element,4)
 }
}
function dronePoint(p,index){
 const side=index?1:-1,phase=elapsed*3.4+side*1.1;
 return windPoint(p,-38+Math.cos(phase)*24,side*(62+7*Math.sin(phase)))
}
// 仅拦截正在接近目标的飞弹。护航检查两艘船，探云时守护沈砚自己。
function flightBlock(b){
 const f=hero.flight,stroke=f.screen;
 if(stroke){
  const pts=stroke.points;
  for(let i=1;i<pts.length;i++)if(nearSegment(b,pts[i-1],pts[i])<15){
   effect('ring',b.x,b.y,'#ffc861',.24,38);return true
  }
 }
 if(rides[f.index]!==jets[2])return false;
 const drone=f.drones.find(d=>d.ready<=elapsed);
 if(!drone)return false;
 function incoming(o,r){
  const dx=o.x-b.x,dy=o.y-b.y,dot=dx*b.vx+dy*b.vy;
  if(dx*dx+dy*dy>178*178||dot<=0)return false;
  // 只为能命中目标的那一发出动，擦身而过的散弹留给它飞走。
  const miss=dx*b.vy-dy*b.vx;
  return miss*miss<r*r*(b.vx*b.vx+b.vy*b.vy)
 }
 if(!incoming(hero,42)&&(sky||!incoming(cart,58)&&!incoming(secondPlane(),46)))return false;
 drone.hit=point(b.x,b.y);drone.ready=elapsed+1.6;
 effect('ring',b.x,b.y,'#5dfdf5',.27,46);return true
}
