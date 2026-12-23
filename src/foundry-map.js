// 机殿和暗匣编号与旧版存档一致。云路只作引导，飞行可自由穿越整片空域。
const forgeRooms=[],forgeWays=[],forgeNiches=[],forgeTraps=[];
const forgeNames=[
 '玄武台','北斗廊','听漏阁','浑天仪','青龙台',
 '凝霜坊','冰轮殿','鸣钟阁','折镜阁','悬丝院',
 '破阵楼','阴阳桥','天枢炉心','观星楼','百巧宫',
 '百炼院','烧云台','机簧殿','风雷池','浮灯渡',
 '白虎台','沉金坊','南门驿','朱砂坊','朱雀台'
];
const sealRooms=[0,4,20,24],entranceForge=22,heartForge=12;
const forgeMask=i=>1<<i;
const forgeTaken=i=>!!(guild.vaultLoot&forgeMask(i));
const forgeSafe=i=>!!(guild.vaultCleared&forgeMask(i));
const forgeCount=(mask,count=25)=>Array.from({length:count},(_,i)=>mask>>i&1).reduce((a,b)=>a+b,0);
const sealCount=()=>forgeCount(guild.vaultSeals,4);
const hearthOpen=()=>sealCount()===4;
const trapNames=['巡空齿轮','流火云眼','横空雷网','落星涡流'];
const forgeCenter=point(800,438);
function makeFoundry(){
 if(forgeRooms.length)return;
 const random=ridgeRandom(83781);
 for(let i=0;i<25;i++){
  let x=(i%5-2)*3950+Math.round((random()-.5)*610),y=(Math.floor(i/5)-2)*3100+Math.round((random()-.5)*420);
  let isSeal=sealRooms.includes(i);
  let r=i===heartForge?870:isSeal?752:i===entranceForge?693:596+random()*94;
  let room={x,y,i,r,name:forgeNames[i],seal:sealRooms.indexOf(i),theme:i===heartForge?4:(x<0?0:1)+(y<0?0:2)};
  forgeRooms.push(room)
 }
 // 使用与原地宫相同的种子与布局，旧驻点和宝匣一一对应。
 for(let a of forgeRooms){
  if(a.i%5!==4&&![5,8,15,18].includes(a.i))skyLane(a,forgeRooms[a.i+1],random);
  if(a.i<20&&![1,3,16,18].includes(a.i))skyLane(a,forgeRooms[a.i+5],random)
 }
}
function skyLane(a,b,random){
 let dx=b.x-a.x,dy=b.y-a.y,l=dist(a,b);
 let nx=-dy/l,ny=dx/l;
 let main=forgeWays.length,mask=(a.i===heartForge||b.i===heartForge);
 let width=148+random()*47,curve=320+random()*271,sign=main%2?1:-1;
 let bends=Math.abs(dx)>Math.abs(dy)?22:18;
 let points=[a];
 for(let j=1;j<bends;j++){
  let f=j/bends,s=Math.sin(f*PI),h=(curve*(.6+.5*Math.cos(f*TAU*1.35+main)))*s*sign;
  points.push({x:mix(a.x,b.x,f)+nx*h,y:mix(a.y,b.y,f)+ny*h})
 }
 points.push(b);
 let w={a,b,mask,points,width,index:main};
 forgeWays.push(w);
 let center=points[bends/2];
 for(let [idx,f] of [ .32,.68 ].entries()){
  let k=Math.round(bends*f),p=points[k],u=unit(points[k-1],points[k+1]);
  let type=(main*3+idx)%4;
  forgeTraps.push({x:p.x,y:p.y,w,type,dx:-u.y,dy:u.x,phase:random()*TAU,period:[3.6,3.8,4.6,4.4][type]})
 }
 // 云路外侧保留十二座孤岛。
 if(!mask&&(a.i<5&&b.i<5||a.i>=20&&b.i>=20||a.i%5===b.i%5&&[0,4].includes(a.i%5)&&[5,10,9,14].includes(a.i))){
  let side=Math.abs(dx)>Math.abs(dy)?(a.i<5?-1:1):(a.i%5===0?1:-1);
  let tip={x:center.x+nx*side*1110,y:center.y+ny*side*1110,r:277,i:forgeNiches.length};
  let mid={x:mix(center.x,tip.x,.52)+dx/l*232,y:mix(center.y,tip.y,.52)+dy/l*232};
  forgeNiches.push(tip);
  forgeWays.push({a:center,b:tip,mask:false,points:[center,mid,tip],width:115,index:main,hidden:true})
 }
}
function forgeNear(p){
 let room=forgeRooms[0],d=Infinity;
 for(let r of forgeRooms){
  let dd=dist(p,r);
  if(dd<d){room=r;d=dd}
 }
 return room
}
const forgeCamp=()=>forgeRooms[guild.vaultCamp-1]||forgeRooms[entranceForge];
const skyWorld=(p=hero)=>point(p.x+sky.scroll.x,p.y+sky.scroll.y);
const skyScreen=p=>point(p.x-sky.scroll.x,p.y-sky.scroll.y);
const skyVisible=(p,x=1130,y=820)=>Math.abs(p.x-sky.scroll.x-800)<x&&Math.abs(p.y-sky.scroll.y-438)<y;
const nearAirDock=(p,r)=>Math.hypot((p.x-r.x)/508,(p.y-r.y)/207)<1;
const skyCacheDone=n=>!!(guild.secretLoot&1<<n.i);
const skyDockName=r=>r.name||'云外暗匣';
const skyColours=['#97e3ff','#82f0cd','#ffcf74','#ff8a60','#efb4ff','#95fbee'];
const skySchools=['玄武','青龙','白虎','朱雀','天枢','南门'];
function skyIsland(r){
 return r.i===entranceForge?5:r.i===heartForge?4:r.seal>=0?r.seal:r.theme
}
function chooseSkyGoal(){
 let p=skyWorld();
 let choices=sealRooms.map(i=>forgeRooms[i]).filter(r=>!(guild.vaultSeals&1<<r.seal));
 if(!choices.length&&!forgeTaken(heartForge))choices.push(forgeRooms[heartForge]);
 if(!choices.length)choices=[...forgeRooms.filter(r=>!forgeTaken(r.i)),...forgeNiches.filter(n=>!skyCacheDone(n))];
 sky.goal=choices.sort((a,b)=>dist(a,p)-dist(b,p))[0]||null
}
function forgeHeading(){
 if(sky.focus||sky.interlude>0||sky.victory>0)return point(0,0);
 let v=motion();
 if(sky.room){
  // 机关之间的间距较近。解阵时小幅降低巡航速度，保留冲刺和完整战斗操控。
  let q=sky.puzzle;
  if(q){
   if(v.x||v.y)q.flyTo=-1;
   if(q.flyTo>=0)v=unit(hero,q.nodes[q.flyTo]);
   v.boost=.79
  }
  return v
 }
 let steer=keys.ShiftLeft||keys.ShiftRight;
 if(!v.x&&!v.y&&steer&&sky.goal){
  let p=skyWorld();
  v=unit(p,sky.goal);v.boost=Math.min(1.89,dist(p,sky.goal)/106);
  return v
 }
 v.boost=steer?1.86:1.42;
 return v
}
// 空域坐标与沈砚的屏幕坐标分开。镜头平移时，墨墙、尾迹和飞墨留在原地。
function panSky(dx,dy){
 if(!dx&&!dy)return;
 sky.scroll.x+=dx;sky.scroll.y+=dy;
 function shift(p){p.x-=dx;p.y-=dy}
 shift(hero);shift(hero.wing);
 for(let a of hero.trail)shift(a);
 shiftFlight(shift);
 for(let b of bolts)shift(b);
 for(let e of fx){shift(e);if(e.nodes)e.nodes.forEach(shift)}
 if(wall){shift(wall);if(wall.circle)wall.pts.forEach(shift);else{shift(wall.a);shift(wall.b)}}
}
function focusDock(r){
 let t=sky;
 t.room=r;t.hazards=[];t.alarms=[];t.interlude=0;t.pausedAt=null;t.puzzle=null;
 t.focus={at:point(t.scroll.x,t.scroll.y),time:0};
 hero.vx=hero.vy=0;bannerTime=0;bolts=[];wall=null;hero.drawing=0;
 resetInputs();tone(222,.66,.049,671);
 if(!(guild.vaultSeen&forgeMask(r.i))){guild.vaultSeen|=forgeMask(r.i);saveGuild()}
}
function driftSky(dt){
 let t=sky,p=skyWorld();
 let x=clamp(p.x,-10200,10200),y=clamp(p.y,-8310,8260);
 if(x!==p.x||y!==p.y){
  hero.x+=x-p.x;hero.y+=y-p.y;p=point(x,y);
  if(t.noteTime<=0)skyNote('已到天机坊边界　·　按 M 查看舆图',1.5)
 }
 let ease=1-Math.exp(-dt*7);
 panSky((hero.x-800+hero.vx*.06)*ease,(hero.y-438+hero.vy*.023)*ease);
 let r=t.nearest=forgeNear(p);
 let within=nearAirDock(p,r);
 if(t.pausedAt&&dist(t.pausedAt,p)>695)t.pausedAt=null;
 if(within&&!(guild.vaultSeen&forgeMask(r.i))){guild.vaultSeen|=forgeMask(r.i);saveGuild()}
 if(within&&!forgeTaken(r.i)&&r!==t.pausedAt&&(r.i!==heartForge||hearthOpen())){
  focusDock(r);return
 }
 t.cache=forgeNiches.find(n=>!skyCacheDone(n)&&dist(n,p)<164);
 t.refuel=forgeTaken(r.i)&&dist(r,p)<233?r:null;
 if(t.goal===r&&t.refuel&&dist(r,p)<79){t.goal=null;skyNote('已抵达'+r.name+'　·　按 F 修整或按 M 选路')}
 t.hazards=forgeTraps.filter(e=>skyVisible(e,1170,762)).map(e=>airHazard(e,t.time));
 for(let h of t.hazards){
  if(!h.on||!h.touch||hero.ifr>0)continue;
  strike(hero,[18,25,22,24][h.e.type]);
  skyNote(trapNames[h.e.type]+'　·　空格冲刺可避开',1.68);
  if(hero.hp<=0)return
 }
}
function airHazard(e,time){
 let u=(time*(1+.052*Math.min(guild.vaultRounds,5))/e.period+e.phase)%1;
 let offset=e.type===0?Math.sin(u*TAU)*171:0;
 let p=skyScreen(point(e.x+e.dx*offset,e.y+e.dy*offset));
 let on=e.type===0||u>.69,warning=!on&&u>.35;
 let span=[70,113,31,126][e.type];
 let x=hero.x-p.x,y=hero.y-p.y;
 let touch=e.type===2?Math.abs(x*e.dy-y*e.dx)<span&&Math.abs(x*e.dx+y*e.dy)<e.w.width+25:Math.hypot(x,y)<span;
 return {e,p,u,span,on,warning,touch}
}
