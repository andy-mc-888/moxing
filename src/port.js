const folks=[[0,0,414,887],[446,31,411,846],[853,13,433,873],[1353,3,407,883]];
folks.push(
 [126,3,213,389],[502,2,232,390],[920,6,197,386],
 [142,402,186,407],[494,401,233,408],[890,400,248,410],
 [78,813,280,435],[511,813,210,435],[890,813,252,435]
);
const runFrames=[[4,6,555,461],[517,11,455,470],[1018,20,448,478],[0,511,579,430],[500,517,480,500],[1017,527,461,488]];
const boatCrop=[0,0,510,340];
const worldW=3200,worldH=1800;
// 外出时切换到可步行的驿道；城内与驿道分别使用各自的地图坐标。
const towns=[
 {name:'云津港',art:'port',hint:'西市商队　北门巡捕　东岸船队',stops:[[374,524],[1181,527],[805,377]]},
 {name:'青竹镇',art:'bamboo',hint:'西坡药圃　竹林古寺　南岸茶帮',stops:[[458,432],[1137,621],[856,374]]},
 {name:'雁回关',art:'pass',hint:'西炉铁坊　北城守军　东驿马厩',stops:[[385,578],[1160,554],[737,373]]},
 {name:'灯河城',art:'lantern',hint:'西市灯棚　北街戏台　东岸水署',stops:[[467,462],[1180,564],[805,375]]}
];
// 云津港按可进入区域拆分。每个区域使用独立高细节背景，运行时对象和碰撞仍由游戏逻辑控制。
const yunjinZones={
 central:{name:'中央广场',art:'zoneYunjinCentral',spawn:[800,558],bounds:[62,1538,84,820]},
 north:{name:'北门城墙',art:'zoneYunjinNorth',spawn:[800,786],bounds:[62,1538,84,820]},
 market:{name:'西市街巷',art:'zoneYunjinMarket',spawn:[1455,456],bounds:[62,1538,84,820]},
 dock:{name:'东岸码头',art:'zoneYunjinDock',spawn:[145,456],bounds:[62,1538,84,820]},
 south:{name:'南市街巷',art:'zoneYunjinSouth',spawn:[800,135],bounds:[62,1538,84,820]}
};
const yunjinPortals={
 central:[{x:800,y:76,target:'north',label:'北门 · 城墙'},{x:1520,y:456,target:'dock',label:'东岸 · 码头'},{x:80,y:456,target:'market',label:'西市 · 街巷'},{x:800,y:820,target:'south',label:'南市 · 街巷'}],
 north:[{x:800,y:824,target:'central',label:'回中央广场'}],
 market:[{x:1520,y:456,target:'central',label:'回中央广场'}],
 dock:[{x:80,y:456,target:'central',label:'回中央广场'}],
 south:[{x:800,y:76,target:'central',label:'回中央广场'}]
};
const stops=towns.flatMap(t=>t.stops.map(([x,y])=>point(x,y)));
stops.push(...towns.map(()=>point(615,676)));
const townFor=i=>i<12?Math.floor(i/3):i>=19?i-19:guildFlight(i)?city:i-12;
const totalDone=()=>jobs.slice(0,storyCount).filter((j,i)=>jobDone(i)).length+' / '+storyCount;
const stateKey='moxingTown1';
const gate=point(800,779),runner={x:800,y:558,dir:1,step:0,dest:null};
let townZone='central';
let city=0,outside=false,selectedTown=0,errand=null,routeTo=null,markers=[],camera={x:0,y:0,z:1};
let townCache=null,townCacheKey='';
try{city=clamp(parseInt(localStorage.getItem(stateKey),10)||0,0,towns.length-1)}catch{}
const indices=t=>[3*t,3*t+1,3*t+2,12+t];
const completed=t=>indices(t).filter(jobDone).length;
const nearby=()=>outside||errand?-1:indices(city).find(i=>dist(runner,stops[i])<125)??-1;
const nearTown=()=>entranceTown[entrances.findIndex(p=>dist(runner,p)<100)]??-1;
const nearGate=()=>!outside&&dist(runner,gate)<112;
const inYunjinZone=()=>!outside&&city===0&&!!yunjinZones[townZone];
const activeYunjinZone=()=>inYunjinZone()?yunjinZones[townZone]:null;
function nearZonePortal(){
 if(!inYunjinZone()||errand)return null;
 return yunjinPortals[townZone].find(p=>dist(runner,p)<108)||null
}
function enterYunjinZone(target){
 if(!yunjinZones[target]||target===townZone)return;
 townZone=target;townCacheKey='';clearRoute();
 let zone=yunjinZones[target];runner.x=zone.spawn[0];runner.y=zone.spawn[1];runner.step=0;runner.dest=null;
 townBackground();flashGround('云津港 · '+zone.name,1.35);tone(392,.22);tone(587,.34,.05,587,'sine',.1)
}
function zoneWalkPoint(p){
 let b=activeYunjinZone()?.bounds||[62,1538,84,820];
 return point(clamp(p.x,b[0],b[1]),clamp(p.y,b[2],b[3]))
}
function zoneClick(p){
 if(!inYunjinZone()||errand)return false;
 let q=zoneWalkPoint(fromScreen(p));runner.dest={x:q.x,y:q.y,action:'zone'};return true
}
function walkYunjinZone(dt){
 let a=runner,v=motion(),speed=260*(keys.ShiftLeft||keys.ShiftRight?1.78:1),length=speed*dt;
 if(a.dest){
  let d=a.dest,q=zoneWalkPoint(d),r=dist(a,q);
  if(r<=length){a.x=q.x;a.y=q.y;a.dest=null}else{let u=unit(a,q);a.x+=u.x*length;a.y+=u.y*length}
 }else if(v.x||v.y){let q=zoneWalkPoint(point(a.x+v.x*length,a.y+v.y*length));a.x=q.x;a.y=q.y}
 if(Math.abs(v.x)>.1)a.dir=Math.sign(v.x);a.step+=(v.x||v.y||a.dest)?dt*11:0;
 let portal=nearZonePortal();if(portal&&keys.KeyF){enterYunjinZone(portal.target);keys.KeyF=false}
}
const toScreen=p=>point((p.x-camera.x)*camera.z,(p.y-camera.y)*camera.z);
const fromScreen=p=>point(p.x/camera.z+camera.x,p.y/camera.z+camera.y);
function townBackground(){
 if(!outside&&!errand){
  let p=clearOfPost(runner);runner.x=p.x;runner.y=p.y
 }
 let art=outside?'realm':(inYunjinZone()?activeYunjinZone().art:towns[city].art);
 townCacheKey='';
 $('back').className='dim';$('back').style.backgroundImage='url('+imgs[art].src+')';
 $('travel').textContent=outside?'进城':'出城';
 $('portNav').classList.toggle('busy',!!errand);
 $('jianghu').hidden=false;$('jianghu').textContent=outside?'商铺 N':'江湖 N';
 $('travel').hidden=!!errand;$('dojo').hidden=!!errand||outside;
 $('book').textContent=errand?'任务详情':'委托簿'
}
function townBackgroundCache(){
 let art=outside?'realm':(inYunjinZone()?activeYunjinZone().art:towns[city].art);
 let key=art+'|'+city+'|'+townZone+'|'+outside;
 if(townCache&&townCacheKey===key)return townCache;
 let canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 let layer=canvas.getContext('2d');
 layer.imageSmoothingEnabled=true;layer.imageSmoothingQuality='high';
 layer.drawImage(imgs[art],0,0,W,H);
 townCache=canvas;townCacheKey=key;return townCache;
}
function positionAt(p){
 wayFlash=null;
 runner.x=p.x;runner.y=p.y;runner.step=0;runner.dest=null;runner.dir=1;
 townBackground()
}
function goPort(reset=false){
 voyage=null;sky=null;
 closePanel();mode='port';routeTo=null;runner.dest=null;runner.step=0;
 if(reset){outside=false;errand=null;townZone='central';townCacheKey='';positionAt(point(800,559));resumePrep();restoreWaymarks()}
 $('menu').hidden=$('pause').hidden=$('talk').hidden=true;
 $('portNav').hidden=false;$('world').style.cursor='pointer';
 townBackground();updateWallet();paintPort();
 if(reset)pendingRite()
}
function leaveTown(){
 outside=true;
 positionAt(nodes[city]);tone(330,.28)
}
function enterTown(i,arrival=point(800,651)){
 city=i;outside=false;townZone=i===0?'central':townZone;townCacheKey='';
 try{localStorage.setItem(stateKey,city)}catch{}
 positionAt(arrival);tone(523,.4);lightWaymark(roadMarks[i])
}
function clearRoute(){marketRoute=null;seekGarage=false;runner.dest=null;routeTo=null;runner.step=0}
function aimFor(p,action='stop',n=-1){
 let route=outside?roadPath(runner,p):plazaRoute(p);
 let first=route.shift();
 runner.dest={x:first.x,y:first.y,action,n,via:route}
}
function travelButton(){
 if(errand)return;
 clearRoute();
 if(inYunjinZone()&&townZone!=='central'){enterYunjinZone('central');return}
 if(outside){
  let n=nearTown();
  if(n>=0)enterTown(n);else book()
 }else if(nearGate())leaveTown();else aimFor(gate,'exit')
}
function walkTo(i){
 if(mode!=='port')goPort(mode==='menu');else closePanel();
 if(errand){errandInfo();return}
 clearRoute();routeTo=i;nextLeg()
}
function travelToTown(n){
 let choices=entrances.filter((p,i)=>entranceTown[i]===n);
 let target=choices.reduce((a,b)=>dist(runner,a)<=dist(runner,b)?a:b);
 aimFor(target,'enter',n)
}
function nextLeg(){
 if(routeTo==null)return;
 const i=routeTo,t=townFor(i);
 if(outside){
  travelToTown(t);return
 }
 if(city!==t){aimFor(gate,'exit');return}
 if(nearby()===i){clearRoute();offer(i);return}
 let p=stops[i],v=unit(p,point(800,559));
 aimFor(point(p.x+v.x*87,p.y+v.y*87),'meet',i)
}
function arrive(d){
 if(d.via?.length){
  Object.assign(d,d.via.shift());return
 }
 runner.step=0;runner.dest=null;
 if(d.action==='leaveForMark'&&nearGate()){
  leaveTown();followRoadMark(roadMarks[d.n]);return
 }
 if(d.action==='exit'&&nearGate())leaveTown();
 else if(d.action==='enter'&&nearTown()===d.n)enterTown(d.n);
 else if(d.action==='meet'){clearRoute();offer(d.n);return}
 if(d.action==='board'){openPost();return}
 if(d.action==='shop'){openStall();return}
 if(d.action==='foundry'||d.action==='higher'){garage('',d.action);return}
 if(marketRoute!=null){
  if(marketRoute===8&&outside){aimFor(stallPoint,'shop');return}
  let n=marketRoute%4;
  if(outside)travelToTown(n);
  else if(city===n){
   let toBoard=marketRoute>=4;marketRoute=null;
   if(toBoard)visitPost();else wholesale()
  }
  return
 }
 if(d.action==='garage'){garage();return}
 if(seekGarage&&!outside){visitGarage();return}
 if(routeTo!=null)nextLeg()
}
function interact(){
 if(beatNear()){hitBeat();return}
 if(errand?.kind==='duel'){startDuel();return}
 let zonePortal=nearZonePortal();
 if(zonePortal){enterYunjinZone(zonePortal.target);return}
 if(hangarNear()){clearRoute();garage();return}
 if(errand){if(ready())visitGarage();return}
 clearRoute();
 if(nearBoard()){openPost();return}
 if(nearStall()){openStall();return}
 if(outside){let n=nearTown();if(n>=0)enterTown(n)}
 else if(nearGate())leaveTown();
 else if(nearby()>=0)offer(nearby())
}
function groundClick(p){
 if(p.y>795&&p.x>360&&p.x<1240&&((outside&&nearTown()>=0)||(!outside&&(nearGate()||nearby()>=0||nearZonePortal()))||nearBoard()||nearStall()||ready()||hangarNear()||beatNear()||errand?.kind==="duel")){interact();return}
 if(inYunjinZone()&&zoneClick(p))return;
 clearRoute();
 let dest=fromScreen(p);
 if(outside){
  if(stallClicked(p,dest)){visitStall();return}
  let n=markers.findIndex(m=>Math.abs(p.x-m.x)<102&&Math.abs(p.y-m.y)<44);
  if(n<0)n=entranceTown[entrances.findIndex(q=>dist(q,dest)<86)]??-1;
  if(n>=0){travelToTown(n);return}
  if(p.x<313&&p.y>700){aimFor(point(clamp((p.x-37)*worldW/264,110,worldW-110),clamp((p.y-712)*worldH/148,105,worldH-105)));return}
  aimFor(dest);return
 }
 if(prepClick(dest))return;
 let post=boardSite();
 if(!errand&&Math.abs(post.x-dest.x)<96&&dest.y>post.y-175&&dest.y<post.y+24){visitPost();return}
 if(Math.abs(dest.x-hangarDoor.x)<130&&dest.y>175&&dest.y<435){visitGarage();return}
 if(!errand){
  let i=indices(city).find(i=>{
   let s=stops[i],labelX=chapterNo(i)===1?1263:s.x;
   let byActor=Math.abs(dest.x-s.x)<65&&dest.y>s.y-115&&dest.y<s.y+25;
   return byActor||Math.abs(dest.x-labelX)<115&&Math.abs(dest.y-(s.y-150))<42
  });
  if(i!=null){walkTo(i);return}
  if(dist(dest,gate)<100){aimFor(gate,'exit');return}
 }
 aimFor(dest)
}
function walk(dt){
 if(inYunjinZone()){walkYunjinZone(dt);return}
 let a=runner,v=motion();
 if(v.x||v.y){marketRoute=null;a.dest=null;routeTo=null;seekGarage=false}
 let speed=(outside?425:260)*(keys.ShiftLeft||keys.ShiftRight||routeTo!=null||marketRoute!=null?1.78:1);
 let length=speed*dt*(errand?.carrying?.77:1);
 if(!length)return;
 let next;
 if(a.dest){
  let d=a.dest;
  while(dist(a,d)<=length){
   length-=dist(a,d);
   if(d.x!==a.x)a.dir=Math.sign(d.x-a.x);
   a.x=d.x;a.y=d.y;
   if(outside)checkWaymarks(roadMarks);
   arrive(d);
   if(errand)collect();
   if(a.dest!==d)return
  }
  v=unit(a,d)
 }else if(!v.x&&!v.y){a.step=0;return}
 if(outside&&!a.dest)next=followRoad(v,length);
 else{
  next=point(a.x+v.x*length,a.y+v.y*length);
  if(!outside&&!a.dest){
   for(let i of indices(city)){
    let s=stops[i];
    if(dist(s,next)<53){let n=unit(s,next);next=point(s.x+53*n.x,s.y+53*n.y)}
   }
   if(!errand)next=clearOfPost(next);
   next=onSquare(next)
  }
 }
 if(dist(a,next)<.001){a.step=0;return}
 if(Math.abs(next.x-a.x)>.1)a.dir=Math.sign(next.x-a.x);
 a.step+=dt*(speed>420?14:11);
 a.x=next.x;a.y=next.y;
 if(outside)checkWaymarks(roadMarks);
 if(errand)collect()
}
function book(){
 if(errand){errandInfo();return}
 selectedTown=city;panel('map')
}
function groundPerson(o,id,facing,height){
 let moving=o===runner&&o.step>0,frame=Math.floor(o.step||0)%6;
 let r=moving?runFrames[frame]:folks[id];
 let h=moving?height*[.87,.89,.93,.85,.95,.92][frame]:height;
 let w=h*r[2]/r[3];
 let y=moving?o.y-4*Math.sin(frame*Math.PI/3)**2:o.y+Math.sin(clock*2.4+id)*1.4;
 ellipse(o.x,o.y-3,height*.34,height*.083,'#3826113c');
 ellipse(o.x,o.y-3,height*.21,height*.046,'#21170f38');
 ctx.save();ctx.translate(o.x,y);ctx.scale(facing,1);
 if(moving){
  ctx.translate(-w*.57,-h);
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(frame%3===0?w*.86:w,0);ctx.lineTo(frame%3===0?w*.86:w,h*.56);ctx.lineTo(w,h*.74);ctx.lineTo(w,h);
  ctx.lineTo(frame%3===1?w*.19:0,h);if(frame%3===1)ctx.lineTo(w*.19,h*.63);ctx.lineTo(0,h*.56);ctx.closePath();ctx.clip();
  ctx.drawImage(imgs.runner,...r,0,0,w,h)
 }else ctx.drawImage(actorSheet(id),...r,-w*.54,-h,w,h);
 ctx.restore()
}
function actorSheet(id){return id>=4?imgs.extras:imgs.villagers}
function faceOf(id,g,h,x,y){
 let r=folks[id],w=h*r[2]/r[3];
 g.drawImage(actorSheet(id),...r,x-w/2,y-h/2,w,h)
}
function directory(){
 const saga=sagas[selectedTown];
 const tabs=towns.map((t,i)=>`<button data-place="${i}" aria-pressed="${i===selectedTown}">${t.name}　<small>${completed(i)}/4</small></button>`).join('');
 const cards=indices(selectedTown).map(i=>{
  const j=jobs[i],part=finished?0:highest,done=jobDone(i),open=jobOpen(i);
  const status=done?'已完成':open?'当前主线':'未解锁';
  const detail=!open?'完成「'+jobs[previousJob(i)].name+'」后开启':!i&&!finished?'商队 · 第'+iz[part]+'章　'+names[part]:j.team+' · '+j.place;
  return `<button data-walk="${i}" ${open?'':'disabled'} class="${!done&&open?'current':''}">
   <label>${iz[chapterNo(i)]}</label><canvas width="168" height="196" data-portrait="${j.actor}"></canvas>
   <div><b>${j.name}</b><em>${status}</em><small>${detail}</small></div>
   <strong>${bounty(i,part)} 银铢<small>${i?difficulty(i,part):"难度 1–3"}</small></strong><span>${done?'重游 〉':open?'引路 〉':'待续'}</span></button>`
 }).join('');
 return `${mode==='port'?'<button id="mapTravel">P　传送图</button>':''}<div class="places">${tabs}</div>
 <div class="inTown"><b>${saga.name}</b>${saga.theme}</div>
 <section class="contracts">${cards}</section><div class="legend">各城主线独立推进　·　选中任务自动引路　·　全境完成 ${totalDone()}</div>`
}
function showClients(){
 for(let cv of document.querySelectorAll('[data-portrait]'))faceOf(+cv.dataset.portrait,cv.getContext('2d'),188,84,98)
}
function sign(x,y,t,w=250,selected=false){
 ctx.drawImage(selected?portRed:black,x-w/2,y-33,w,66);
 textAt(t,x,y+1,26,cream)
}
function dust(){
 for(let i=0;i<34;i++){
  let t=clock+i*81.27,x=(t*53+i*171)%1770-60+35*Math.sin(t),y=(t*28+i*13)%930;
  if(city===3){halo(x,900-y,5+i%4,'#ffd278cc');continue}
  if(city===2){ellipse(x,y,2+i%3,2+i%3,'#ffffffe0');continue}
  ctx.save();ctx.translate(x,y);ctx.rotate(t);
  ellipse(0,0,6,2.4,city===1?'#5b871ca8':i%2?'#b5351ba1':'#ba572d82');ctx.restore()
 }
}
function drawTown(){
 if(duel?.trip){ctx.drawImage(imgs.peaks,0,0,W,H);duelScene();return}
 let zoneScene=inYunjinZone()&&townZone!=='central';
 ctx.drawImage(townBackgroundCache(),0,0);
 if(zoneScene){
  drawYunjinZonePortals();
  if(runner.dest)ellipse(runner.dest.x,runner.dest.y,19,7,'#963120',2);
  ellipse(runner.x,runner.y,40,10,'#b02518',3);groundPerson(runner,0,runner.dir,110);townEffects();return
 }
 dust();drawDepot();
 if(duel){duelScene();return}
 if(!errand)drawWaymark(roadMarks[city],.82);
 let ids=indices(city),near=nearby();
 if(!errand){
  path([point(780,763),point(800,774),point(820,763)],cream,5);
  if(!nearGate())sign(800,729,'南门 · 出城',224);
 }
 for(let i of ids){
  let p=stops[i],on=near===i;
  ellipse(p.x,p.y,on?66:48,on?16:11,on?'#ffe9a59e':'#f7d27759');
  ellipse(p.x,p.y,on?66:48,on?16:11,on?'#fffbcd':'#ad621a',2)
 }
 if(errand)drawErrand();
 if(runner.dest)ellipse(runner.dest.x,runner.dest.y,19,7,'#963120',2);
 ellipse(runner.x,runner.y,40,10,'#b02518',3);
 let people=[...ids.map(i=>stops[i]),runner];
 if(!errand)people.push(boardSite());
 for(let o of people.sort((a,b)=>a.y-b.y)){
  if(o===boardSite()){boardArt();continue}
  let i=stops.indexOf(o);
  if(i<0)groundPerson(o,0,o.dir,110);
  else groundPerson(o,jobs[i].actor,(i%3===0?1:-1),102)
 }
 townEffects();
 if(!errand)for(let i of ids){
  let p=stops[i],j=jobs[i],focus=near===i;
  let x=chapterNo(i)===1?1263:p.x,y=p.y-150+Math.sin(clock*2+i)*2;
  if(Math.abs(runner.x-x)<126&&runner.y<p.y-33&&runner.y>y-38)y=p.y+51;
  if(!jobOpen(i))ctx.globalAlpha=.8;
  ctx.drawImage(focus||nextJob(city)===i?portRed:black,x-117,y-38,234,78);
  ctx.globalAlpha=1;
  textAt(j.name,x,y-8,26,jobOpen(i)?cream:'#e0d4bd');
  textAt(j.team+(jobDone(i)?' · 已完成':jobOpen(i)?' · 主线':' · 未解锁'),x,y+15,16,'#ffd486','center','serif')
 }
}
function drawYunjinZonePortals(){
 for(const p of yunjinPortals[townZone]){
  let active=dist(runner,p)<120;
  ellipse(p.x,p.y,56,16,active?'#ffe9a59e':'#f7d27759');
  ellipse(p.x,p.y,56,16,active?'#fffbcd':'#ad621a',2);
  sign(p.x,clamp(p.y-58,64,782),p.label,220,active)
 }
}
function drawWorld(){
 ctx.drawImage(imgs.realm,0,0,worldW,worldH);drawStall();
 for(let a of roadMarks)if(!a.town&&inRange(a.p,980,614))drawWaymark(a,.77);
 if(runner.dest){
  ctx.save();ctx.setLineDash([6,14]);path([runner,runner.dest,...(runner.dest.via||[])],'#a33120ca',5);ctx.restore()
 }
 for(let p of entrances){
  ellipse(p.x,p.y,42,13,'#ffe8a562');
  ellipse(p.x,p.y,42,13,'#fff2c2',3)
 }
 ellipse(runner.x,runner.y,23,7,'#ad241a',3);groundPerson(runner,0,runner.dir,67)
}
function drawMarkers(){
 let focus=nearTown();
 markers=nodes.map((p,i)=>{
  let a=toScreen(p),x=clamp(a.x,132,1468),y=clamp(a.y-155,165,731);
  let arrow=a.x<0?'← ':a.x>W?'→ ':a.y<0?'↑ ':a.y>H?'↓ ':'';
  if(p.y>900)y=Math.max(310,y);
  if(y>666&&x<355)y=640;
  if(Math.abs(x-800)<174&&y>340&&y<552)x+=x<800?-180:180;
  sign(x,y,arrow+towns[i].name+' '+completed(i)+'/4',249,i===focus||runner.dest?.n===i);
  return point(x,y)
 });
 ctx.fillStyle='#231b13';ctx.fillRect(33,708,272,156);
 ctx.drawImage(imgs.realm,37,712,264,148);
 textAt('铺',37+stallPoint.x/worldW*264,712+stallPoint.y/worldH*148-10,23,red);
 let x=37+runner.x/worldW*264,y=712+runner.y/worldH*148;
 for(let p of nodes){ellipse(37+p.x/worldW*264,712+p.y/worldH*148,5,5,ink)}
 ctx.lineWidth=2;ctx.strokeStyle='#fff3db';ctx.strokeRect(37+camera.x/worldW*264,712+camera.y/worldH*148,264*W/worldW,148*H/worldH);
 ellipse(x,y,8,8,'white');ellipse(x,y,6,6,red)
}
function paintPort(){
 if(duel?.trail){paintRange(duel);return}
 let z=overlay==='stall'?1.25:outside?1:1.1;
 camera={z,x:clamp(runner.x-W*.5/z,0,(outside?worldW:W)-W/z),y:clamp(runner.y-H*.56/z,outside?0:53,(outside?worldH:H)-H/z)};
 if(overlay==='stall')camera={z,x:stallPoint.x-570/z,y:stallPoint.y-354/z};
 ctx.save();ctx.scale(z,z);ctx.translate(-camera.x,-camera.y);
 if(outside)drawWorld();else drawTown();
 ctx.restore();
 if(duel){showApparitions();duelHud();return}
 if(overlay==='stall')return;
 if(outside){
  drawMarkers();
  let action=nearTown()>=0?'进城':'选城';
  if($('travel').textContent!==action)$('travel').textContent=action
 }
 let t=towns[city],n=nearby(),at=nearTown(),zone=activeYunjinZone();
 ctx.drawImage(black,-48,6,447,128);
 textAt(outside?'四境驿道':zone&&city===0?'云津港 · '+zone.name:t.name,55,58,outside?40:45,cream,'left');
 textAt(outside?'全境 '+totalDone():'主线 '+completed(city)+'/4',245,61,22,'#e9c17b','left','serif');
 textAt(outside?'路口转向　点击城名可自动进城':sagas[city].name+'　·　'+(nextJob(city)==null?'全卷完成':jobs[nextJob(city)].name),53,97,18,'#eddabc','left','serif');
 let msg='',active=false;
 if(errand){
  prepHud();msg=groundHint();active=ready()||beatNear()||errand.kind==='duel';
 }else if(zone&&townZone!=='central'){
  let portal=nearZonePortal();msg=portal?'F  '+portal.label+'　·　进入分区':'W A S D  探索当前区域　·　走到边界传送';active=!!portal
 }else if(hangarNear()){
  msg='F  进入机库　·　整备战机';active=true
 }else if(nearBoard()){msg='F  揭榜 · 山海悬赏录 / 世界难题榜';active=true
 }else if(nearStall()){msg='F  '+(guild.shop?'招呼客商':'开张 · 江南商行');active=true
 }else if(routeTo!=null){
  msg='前往 '+towns[townFor(routeTo)].name+' · '+jobs[routeTo].team+'　　 方向键取消寻路'
 }else if(outside){
  active=at>=0;msg=active?'F  进入'+towns[at].name:'W A S D  沿路走　 Shift  加速　 路口转向'
 }else if(nearGate()){msg='F  出城 · 前往四境驿道';active=true}
 else if(n>=0){msg=jobOpen(n)?'F  与'+jobs[n].npc+'交谈':'F  查看前置任务　·　'+jobs[n].name;active=true}
 else msg='W A S D  跑动　 F  交谈　 南门出城　 M  委托簿'
 let width=Math.max(510,msg.length*30+96);
 ctx.drawImage(active?portRed:black,800-width/2,783,width,96);
 textAt(msg,800,832,active?31:26,cream,'center',active?'brush':'serif');
 paintWayArrival()
}
$('goHome').onclick=()=>{tap();home()}
$('travel').onclick=()=>{tap();travelButton()}
$('book').onclick=()=>{tap();book()}
$('garage').onclick=()=>{tap();visitGarage()}
$('dojo').onclick=()=>{tap();startDuel(true)}
