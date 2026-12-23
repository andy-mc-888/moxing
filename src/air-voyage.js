// 支线按航段推进。闯关、战斗和返航共用原有空战循环，只有越过航段才写入新存点。
let voyage=null;
const currentLeg=()=>jobs[job].legs[voyage.leg];
const flightBeastColors=['#fc5a22','#28b3ce','#625abe','#16a6b7','#e8448a','#da8c25'];
const routeTrials={
 gates:['穿越云门','风门'],light:['三色引灯','风灯'],guard:['伴飞领航','领航舟'],
 salvage:['打捞失物','物资'],lens:['云中取景','真影']
};
function voyageEncounter(){
 let leg=currentLeg(),k=leg.challenge;
 let [name,label]=routeTrials[k]||['决战','目标'];
 if(jobs[job].valley&&k==='gates'){name='云间采露';label='灵花'}
 return [k,name,label,'','',leg.clue]
}
function beginVoyage(){
 voyage=null;
 if(guildFlight(job)){
  let j=jobs[job],index=errand?.leg||0;
  wave=flightSegment(j,index);
  voyage={leg:index,first:wave,within:0,storm:[],stormTimer:5,bloom:[],gathered:errand?.herbs||0,
   secured:0,failures:0,prize:'',crossing:0,prevScene:null};
  route=wave/j.count
 }
}
function passageBrief(){
 let j=jobs[job],l=currentLeg();
 let cargo=j.valley?'掠过发光的药花可收集灵草，抵达玉泉能带回花露。':
  escortJob(job)?'每段前三波要收旗或贴近青圈护航。至少完成两道镖令。红色雷带落下前飞离。':'目标藏在云里。看见紫色光点就按住左键取景，留影能辨出真身。';
 let intro=voyage.leg?[[j.npc+' · 接应','上段航路已经打通。我们在'+l.name+'等你，接下来的路还要小心。']]:j.radio;
 return [...intro,['青羽 · 航路提示',l.name+'起飞，余下 '+(j.count-wave)+' 波。'+cargo]]
}
function launchVoyageWave(){
 let j=jobs[job],v=voyage,l=currentLeg(),letters=[...l.waves[v.within]];
 v.within++;wave++;v.waveStart=elapsed;v.waveSize=letters.length;
 if(escortJob(job)&&v.within<l.waves.length)startConvoyOrder();
 let gap=j.valley?1.54:escortJob(job)?1.08:1.29;
 spawnList=letters.map((type,idx)=>({type,idx,at:elapsed+gap*idx,shield:!idx&&v.within===l.waves.length&&(type==='X'||type==='B')}));
 delay=1.95;
 announce(l.name+'　·　第 '+wave+' 波',1.7);
 if(j.valley){
  for(let n=0;n<2;n++){
   let x=600+((wave*193+n*401)%734),y=233+((wave*157+n*243)%404);
   v.bloom.push({x,y,y0:y,age:-n*2.3,life:13,n:(n+wave)%3})
  }
 }
}
function passLeg(){
 let v=voyage,j=jobs[job];
 v.failures=0;v.secured=0;
 v.prevScene=currentLeg().scene;v.crossing=2.6;v.leg++;v.within=0;v.first=wave;
 errand.leg=v.leg;errand.herbs=v.gathered;checkpoint();
 heal(escortJob(job)?48:67,true);
 hero.power=Math.min(100,hero.power+38);hero.drawing=0;
 announce('抵达'+currentLeg().name+'　·　进度已存',2.5);
 v.bloom=[];v.storm=[];v.stormTimer=5;
 trialDone=false;delay=3.1;
 tone(441,.43);tone(661,.46,.05,880,'sine',.16)
}
function voyageStep(dt){
 let v=voyage,j=jobs[job],l=currentLeg();
 v.crossing=Math.max(0,v.crossing-dt);
 if(trial){
  updateTrial(dt);
  if(!trial&&trialDone)passLeg();
  return
 }
 tickWeather(dt);
 if(escortJob(job))convoyOrderTick(dt);
 let clear=!mobs.length&&!spawnList.length;
 if(wave>v.first&&!clear){
  let progress=sat((elapsed-v.waveStart)/(v.waveSize*2.7+6));
  route=(wave-1+progress*.94)/j.count
 }
 if(!clear||v.order||raid||ult||visions.length||cart.hp<=0||hero.hp<=0)return;
 if(v.within===l.waves.length){
  if(l.challenge){
   v.storm=[];v.bloom=[];route=wave/j.count;beginTrial();return
  }
  route=Math.min(1,route+dt*.12);
  if((delay-=dt)<=0){route=1;complete()}
  return
 }
 if((delay-=dt)<=0)launchVoyageWave()
}
function settleVoyage(){
 let v=voyage,j=jobs[job],gift='';
 if(escortJob(job)){
  guild.escortRuns++;gift=job===16?'护航符 × 4　回气匣 × 3':'回气匣 × 5　护航符 × 5　松烟墨 × 3';
  stock[2]+=job===16?3:5;stock[3]+=job===16?4:5;
  if(job===17)stock[4]+=3
 }else if(j.valley){
  guild.runs++;guild.herb+=6+v.gathered;guild.dew+=3+Math.floor(v.gathered/4);
  gift='灵草 × '+(6+v.gathered)+'　云露 × '+(3+Math.floor(v.gathered/4))+'　·　可前往丹房炼药'
 }else{
  guild.hunts++;guild.boards[j.town]++;
  let k=(j.quarry+j.town)%4;
  guild.ore[k]+=3;stock[4]+=2;
  gift=myths[k][1]+' × 3　松烟墨 × 2　'+martialReward()
 }
 v.prize=gift;earned=j.pay+escortBonus(job);
 credit(earned);saveGoods();errand=null;checkpoint();
 resetInputs();mode='result';$('pause').hidden=true;
 flightScene(false)
}
function shapeGuildEnemy(m,type){
 let j=jobs[job],isBeast=type==='X'||/^[0-5]$/.test(type);
 let multiplier=escortJob(job)?1.49+(job===17?.28:0)+voyage.leg*.066:j.valley?1.05:1.11;
 if(isBeast){
  let k=m.skyKind=type==='X'?j.quarry:Number(type);
  m.r=m.boss?101:54;m.alt=clamp(m.alt,241,650);
  m.spell=1.8+.37*m.idx;
  m.name=m.boss?(j.valley?'守谷大鹏':j.name):skyBeasts[k][0];
  if(!m.boss)m.max=Math.round((k===2?189:152)*(1.12+j.grade*.086+(rank()-1)*.039));
  m.dir=1
 }else if(m.boss)m.name=j.leaders[voyage.leg];
 m.max=m.hp=Math.round(m.max*multiplier);
 if(escortJob(job)){
  m.speed*=1.18;m.cool=.41;
  if(m.boss)m.max=m.hp=Math.round(m.max*(1.18+voyage.leg*.086))
 }
}
function skyHazard(x,y,kind,wait,radius,damage){
 voyage.storm.push({x,y,kind,t:wait,wait,r:radius,damage})
}
function tickWeather(dt){
 let v=voyage,j=jobs[job];
 if(escortJob(job)&&!raid&&mobs.length&&(v.stormTimer-=dt)<=0){
  v.stormTimer=(job===16?7.1:5.9)-v.leg*.35;
  let x=clamp(hero.x+hero.vx*.17,125,1475);
  skyHazard(x,0,'thunder',1.38,109,job===17?41:32);
  if(job===17||v.leg>1)skyHazard((x+635)%1350+120,0,'thunder',1.38,97,29);
  tone(111,1.1,.06,315,'triangle')
 }
 for(let h of v.storm){
  h.t-=dt;
  if(h.t<=0&&!h.fired){
   h.fired=true;
   let x=h.kind==='thunder'?h.x:hero.x,y=h.kind==='gust'?h.y:hero.y;
   if(h.kind==='thunder')lightning(point(h.x,0),point(h.x,863));
   else if(h.kind==='gust')lightning(point(0,h.y),point(W,h.y));
   else{effect('ring',h.x,h.y,'#ef5626',.47,h.r*1.3);particle(h.x,h.y,'#f45414',28,380,11)}
   if(h.kind==='flame'?dist(h,hero)<h.r:dist({x,y},hero)<h.r)strike(hero,h.damage);
   tone(128,.34,.04,40,'triangle')
  }
 }
 v.storm=v.storm.filter(h=>h.t>-.27);
 for(let f of v.bloom){
  f.age+=dt;if(f.age<0)continue;
  f.x-=dt*24;f.y=f.y0+Math.sin(f.age*1.7)*31;
  if(dist(hero,f)<92){
   f.life=0;v.gathered++;
   hero.power=Math.min(100,hero.power+11);
   particle(f.x,f.y,'#69ffac',30,251,8);
   popup(f,'灵草 +1','#125942');tone(740,.37,.07,1130)
  }
 }
 v.bloom=v.bloom.filter(f=>f.age<f.life)
}
function skySpell(m,dt){
 if((m.spell-=dt)>0||m.x>1440||m.x<110)return;
 let k=m.skyKind;
 m.spell=m.boss?3.2:5.75;
 if(k===0){
  skyHazard(hero.x,hero.y,'flame',1.17,104,21);
  if(m.boss)skyHazard(clamp(hero.x+hero.vx*.5,96,1500),clamp(hero.y+hero.vy*.5,160,710),'flame',1.53,127,27)
 }else if(k===2){
  skyHazard(0,hero.y,'gust',1.41,m.boss?94:75,m.boss?34:22)
 }else{
  let total=k===5?14:k===1?5:4;
  for(let i=0;i<total;i++){
   let angle=k===5?i*TAU/total+m.age*.7:(i-(total-1)/2)*.27;
   enemyShot(m,hero,angle,m.boss?13:8,k===5?198+i%2*87:k===3?385:246);
   let b=bolts.at(-1);b.orb=k;b.time=0
  }
 }
 effect('ring',m.x,m.y,flightBeastColors[k],.45,133);
 tone(420-k*21,.27,.03,127,'triangle')
}
function spellBolt(b,dt){
 b.time+=dt;
 if(b.orb===4&&b.time<1.48){
  let v=unit(b,hero);b.vx=mix(b.vx,v.x*325,dt*2.2);b.vy=mix(b.vy,v.y*325,dt*2.2)
 }
 if(b.orb===3&&!b.back&&b.time>1.29){b.vx*=-1;b.vy*=-1;b.back=true}
 if(b.orb===1&&!b.split&&b.time>.91){
  b.split=true;
  bolts.push({...b,vx:-b.vy,vy:b.vx,life:1.71},{...b,vx:b.vy,vy:-b.vx,life:1.71})
 }
}
// 抢回飘散的镖旗，或在交战中替落后的镖舟领航。首领波专注于躲避轰击。
function startConvoyOrder(){
 let v=voyage,guard=v.within===2;
 let count=job===17?4:3;
 let flags=Array.from({length:count},(_,i)=>point(
  i%2?451+wave*71%188:1079+(wave*97+i*63)%269,
  253+((wave+2)*149+i*317)%390
 ));
 v.order={guard,flags,at:flags[0],done:0,age:0,remaining:(guard?7.3:8.8)+(job===16?1.8:0),goal:guard?(job===16?3.2:4):count}
}
function convoyOrderTick(dt){
 let v=voyage,t=v.order;
 if(!t)return;
 t.age+=dt;
 if(t.age<1.6)return;
 t.remaining-=dt;
 if(t.guard){
  t.at=point(cart.x+85,cart.y+55*Math.sin(t.age*1.2));
  if(dist(hero,t.at)<145)t.done+=dt
 }else if(dist(hero,t.at)<102){
  particle(t.at.x,t.at.y,'#ffd770',27,215,6);
  t.done++;tone(538+t.done*91,.35,.043,1206);
  if(t.done<t.goal)t.at=t.flags[t.done]
 }
 if(t.done>=t.goal){
  v.order=null;v.secured++;cart.ifr=Math.max(cart.ifr,2.1);
  cart.hp=Math.min(cart.max,cart.hp+19);
  hero.power=Math.min(100,hero.power+15);
  popup(cart,'镖队安稳 +19','#0e683f');tone(515,.54,.06,885)
 }else if(t.remaining<=0){
  let lost=Math.round((job===17?161:125)*(1-t.done/t.goal));
  cart.hp=Math.max(0,cart.hp-lost);
  popup(cart,'失镖 −'+lost,'#a91d10');
  particle(cart.x,cart.y,red,40,189,9);shake=10;hurt=.21;
  v.order=null;v.failures++;
  if(v.failures>=2){cart.hp=0}
  else announce('失去一令　·　再失一令则退回驿站',2.3);
  tone(145,.44,.07,53,'triangle')
 }
}
function convoyOrderArt(){
 let t=voyage.order;
 if(!t||t.age<1.6)return;
 let p=t.at,r=t.guard?145:99,c=t.guard?'#7cfce2':'#ffd863';
 ctx.save();ctx.setLineDash([9,12]);ctx.lineDashOffset=-clock*44;
 path([hero,p],'#3d1e15',5);path([hero,p],c,3);ctx.restore();
 halo(p.x,p.y,r*1.7,c+'6d');airRing(p,r,c);
 if(!t.guard){
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(.12*Math.sin(clock*3));
  path([point(-22,-47),point(-22,44)],'#401f16',7);
  ellipse(-22,-49,7,7,'#ffe79a');
  let flag=[point(-21,-43),point(42,-40+8*Math.sin(clock*5)),point(25,-16),point(42,10+8*Math.cos(clock*5)),point(-21,12)];
  path(flag,'#a72b10',2,true,true);path(flag,'#ffdd67',2,true);
  textAt('镖',4,-13,34,'#fff2bb');ctx.restore()
 }else{
  ctx.save();ctx.beginPath();ctx.arc(p.x,p.y,r-5,-PI/2,-PI/2+TAU*sat(t.done/t.goal));ctx.lineWidth=10;ctx.strokeStyle=c;ctx.stroke();ctx.restore()
 }
}
function convoyOrderHud(){
 let t=voyage.order;
 if(!t||t.age<1.6||ult||raid)return;
 let tip=t.guard?'贴近青圈护住镖尾　'+t.done.toFixed(1)+' / '+t.goal+' 秒':'依次飞近镖旗　'+t.done+' / '+t.goal;
 ctx.drawImage(t.remaining<3?portRed:black,431,118,738,81);
 textAt(tip+'　·　余 '+Math.ceil(t.remaining)+' 秒',800,157,26,'#fff1be')
}
