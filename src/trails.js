// 各路口、山腰和峰顶分别驻守。未靠近的敌人与药草保留位置，不在远处追逐。
function peakPack(s){
 let i=s.i,k=mountainBeasts[i],level=Math.floor(i/6);
 let sites=s.enemySites.slice();
 if(level>=1)sites.push(s.gate);
 if(level===2)sites.push(s.outer.chain[6]);
 return sites.map((site,j)=>{
  let den=point(site.x,site.y),beast=site===s.peak?k:null;
  if(beast!=null)return makePeakKeeper(s,den,k);
  let master=site===s.fall&&i%6===5,type=(i+j)%3;
  let m=makeOpponent(den,type,master,(master?258:95)+level*31,j);
  return Object.assign(m,{beast,den,peak:i,level,alert:false,alias:master?'山寨首领':banditNames[type]})
 })
}
function startRange(d,entry=null){
 makeRange();
 let s=summits[0];
 d.wait=0;d.wave=1;d.sequence=0;
 d.trail={here:s,packs:summits.map(peakPack),time:0,route:[],goal:null,note:'',timer:0,wide:false};
 d.herbs=summits.flatMap(s=>{
  let plants=mountainFlora(s.i);
  return s.herbSites.map(({x,y},j)=>({x,y,n:plants[j%2],x0:x,y0:y,phase:j*2.39+s.i,t:0,dir:1,taken:false,peak:s.i}))
 });
 $('back').style.backgroundImage='url('+imgs.shancloud.src+')';
 if(entry&&landOnMountain(d,entry))return;
 Object.assign(runner,point(s.base.x,s.base.y));runner.step=0;
 guild.seen|=1;guild.waymarks[1]|=1;saveGuild();
 // 第一段引导走完整的盘山路。主动点山图时，再按当前位置计算捷径。
 d.trail.goal={p:s.peak,name:mountainNames[0]+'峰顶'};
 d.trail.route=s.legs.flatMap(w=>w.chain.slice(1));
 noticeTrail(entry?'目标附近没有安全落点，已从山脚入山':'按住 G 循路登峰　·　M 山图　·　P 传送　·　V 传承谱',5);
 rangeTick(d,0)
}
function noticeTrail(text,time=2.3){
 let t=duel.trail;t.note=text;t.timer=time
}
function ridgeStatus(t){
 let s=t.here,kind=t.road.kind;
 let zone=kind==='pass'?'过山道':kind==='spur'?'藏珍径':kind==='bypass'?'飞瀑栈道':
  dist(runner,s.peak)<390?peakNames[s.i]:dist(runner,s.rest)<432?'歇脚亭':dist(runner,s.gate)<380?'山门':
  t.rise<.16?'山脚':t.rise<.57?'半山腰':t.rise<.87?'云间岭':'峰顶石阶';
 return zone+'　·　海拔 '+t.altitude+' 米　·　余敌 '+t.packs[s.i].filter(m=>m.hp).length
}
function rangeTick(d,dt){
 let t=d.trail;t.time+=dt;t.timer-=dt;
 if(t.arrival&&dist(runner,t.arrival.p)>100)t.arrival=null;
 let f=ridgeFoot(runner),{a,b,way}=f.e;
 let s=t.here=summits[f.t<.5?a.i:b.i];
 t.road=way;
 let tangent=unit(a,b),steep=clamp((b.h-a.h)/dist(a,b),-.78,.78);
 t.grade=point(tangent.x*steep,tangent.y*steep);
 t.altitude=Math.round(mix(a.h,b.h,f.t));
 t.rise=sat((t.altitude-s.base.h)/(s.peak.h-s.base.h));
 d.level=Math.floor(s.i/6);d.title=mountainNames[s.i];
 let bit=1<<s.i;
 if(way.kind!=='pass'||dist(runner,s.base)<440||dist(runner,s.peak)<490){
  if(!(guild.seen&bit)){
   guild.seen|=bit;saveGuild();noticeTrail('初入'+d.title+'　·　'+floraLabel(s.i),3);
   tone(494,.55);tone(740,.64,.06,990,'sine',.13)
  }
 }
 checkWaymarks(s.waymarks);
 if(t.goal)advanceTrail(t);
 if(dist(runner,s.peak)<152&&!(guild.crowned&bit)){
  guild.crowned|=bit;
  let pay=48+s.i*8;credit(pay);
  noticeTrail('初登'+d.title+'　·　'+peakNames[s.i]+'　·　银铢 +'+pay,4);
  burstAt(runner,'#ffdf91');tone(523,.48);tone(784,.48,.06,1047,'sine',.16)
 }
 d.foes=[];
 for(let pack of t.packs)for(let m of pack){
  if(!inRange(m,1260,867)&&!m.alert)continue;
  let range=dist(runner,m);
  if(m.hp){
   if(range<(m.peakBoss?367:309)||m.hit||m.wind>0)m.alert=true;
   if(range>620||dist(m,m.den)>721){
    m.alert=false;m.wind=0;m.combo=0;m.wait=.7
   }
   if(!m.alert){
    let angle=t.time*.77+m.peak*2+m.type*3;
    let target=point(m.den.x+Math.sin(angle)*85,m.den.y+Math.cos(angle)*39);
    let v=unit(m,target);
    if(Math.abs(v.x)>.06)m.dir=Math.sign(v.x);
    trailMove(m,v,Math.min(dist(m,target),dt*108));
    m.step+=dt*7
   }
  }
  if(m.hp||m.dead)d.foes.push(m)
 }
 forage(d,dt)
}
function peakCleared(d,m){
 let i=m.peak,pack=d.trail.packs[i];
 if(pack.some(o=>o.hp))return;
 let pay=36+i*6;
 guild.won|=1<<i;credit(pay);
 noticeTrail(mountainNames[i]+' 已平定　·　赏银 +'+pay+'　·　可继续探山',3.8);
 tone(465,.46);tone(880,.66,.05,1220,'sine',.2)
}
function trailObject(){
 let spot=lookouts.find(a=>dist(runner,a.tip)<139&&!(guild.chests&(1<<a.i)));
 if(spot)return {label:'F 开启山中秘匣',chest:spot.i};
 let spring=summits.find(s=>dist(runner,s.restPlace)<175);
 if(spring)return {label:'F 在歇脚亭调息',spring:spring.i}
}
function trailInteract(){
 let d=duel,o=trailObject();if(!o)return;
 if(o.chest!=null){
  guild.chests|=1<<o.chest;
  let i=Math.floor(o.chest/6),pay=78+i*38;
  stock[[0,4,2][i]]+=2;saveGoods();credit(pay);
  noticeTrail('秘匣　·　'+goods[[0,4,2][i]][0]+' × 2　·　银铢 +'+pay);
  burstAt(runner);tone(784,.6,.07,1320);return
 }
 if(d.foes.some(m=>m.hp&&m.alert))return noticeTrail('先甩开追兵，再到亭边调息');
 if(d.hp===160)return noticeTrail('气血充盈');
 d.hp=160;impact(runner,'气血已满','#afffc1',118);tone(496,.56,.05,990)
}
function trailHint(d){
 let t=d.trail,o=trailObject();
 if(o&&t.timer<1.1)return o.label;
 if(t.timer>0)return t.note;
 let guard=d.foes.find(m=>m.hp&&m.peakBoss&&m.alert);
 if(guard)return '守峰 · '+guard.alias+'　　'+(artKnown(guard.peak)?'再胜可得'+peakArts[guard.peak].relic:'击败领悟「'+peakArts[guard.peak].name+'」')+'　·　E 卸势';
 if(d.foes.some(m=>m.alert&&m.hp))return '左键连拳　右键重击　E 卸势　1–4 招式'+(equippedPeak()?'　5 传承':'');
 if(t.goal)return '按住 G 前往'+t.goal.name+'　·　Shift 疾行　·　M 山图';
 return 'WASD 探山　Shift 疾行　靠近采药　M 选路　V 传承谱'
}
function setTrail(t,p,name){
 t.goal={p,name};t.lastCheck=null;t.route=roadPath(runner,p,t.network||trailSections);
 noticeTrail('已标记'+name+'　·　按住 G 沿路前行')
}
function advanceTrail(t){
 if(dist(runner,t.goal.p)<52){
  if(t.timer<1)noticeTrail('已抵达'+t.goal.name);
  t.goal=null;t.route=[];return
 }
 while(t.route.length>1&&dist(runner,t.route[0])<44)t.route.shift();
 // 自由探路或被击退后重新接上最近的山道。靠近山路边缘时避免反复寻路。
 if(dist(runner,t.route[0])>275&&(!t.lastCheck||dist(runner,t.lastCheck)>140)){
  t.lastCheck=point(runner.x,runner.y);
  t.route=roadPath(runner,t.goal.p,t.network||trailSections)
 }
}
function guidedDirection(t){
 if(!t.goal)return point(0,0);
 let next=t.route[0];
 return unit(runner,next)
}
