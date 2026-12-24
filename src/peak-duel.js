// 每座峰顶只放一位守峰者。沿用拳场的前摇、破架、卸势和半血山鸣。
const keeperTypes=[0,1,2,2,2,1,0,2,0,2,1,2,2,1,0,2,1,2];
function makePeakKeeper(s,den,k){
 let i=s.i,level=peakPart(i),hp=385+i*29+level*54+(i===17?145:0);
 let m=makeOpponent(den,keeperTypes[i],true,hp,0);
 return Object.assign(m,{den,level,beast:k,peak:i,peakBoss:true,alias:peakArts[i].beast,alert:false,wait:.74})
}
function keeperPrepare(m,chain){
 let type=m.type;
 if(!chain)m.combo=type===0?(m.enraged?2:1):type===2&&m.cycle%2?1:0;
 let speed=(m.enraged?.075:0)+m.level*.025;
 m.wind=m.totalWind=chain?.49-speed*.4:[.73,1.09,.93][type]-speed;
 m.radius=[111,155,102][type]+m.level*7;
 if(type===2&&m.peak===17)m.radius+=15
}
// 追星落点先亮后爆。以卸势截断收招，可阻止守峰者布阵。
function keeperAfterblow(m){
 if(m.combo||duel.guard&&dist(m.aim,runner)<m.radius)return;
 let total=m.level+1+(m.enraged?1:0),v=unit(m,runner);
 let angle=Math.atan2(v.y,v.x),radius=[76,111,88][m.type];
 for(let n=0;n<total;n++){
  let a=angle+(n%2?1:-1)*(m.type===0?.46:1.54),r=Math.ceil(n/2)*132;
  let p=point(m.aim.x+Math.cos(a)*r,m.aim.y+Math.sin(a)*r);
  (duel.peakHazards??=[]).push({p,m,radius,age:-n*.2,wind:.92-m.level*.06})
 }
}
function advanceKeeperMarks(d,dt){
 if(!d.peakHazards?.length)return;
 d.peakHazards=d.peakHazards.filter(h=>{
  let {p,radius,m}=h;
  if(!m.hp||!m.alert||m.bound>0||d.hp<=0)return false;
  if((h.age+=dt)<h.wind)return true;
  let col=peakArts[m.peak].color;
  impact(p,'',col,radius,.4,m.type===2?'bolt':m.type===1?'shock':'arc');
  if(dist(p,runner)<radius){
   if(d.guard>0){
    counterFlow(p);d.inv=.5;d.cd[2]=.5;impact(runner,'化劲',col,142)
   }else if(!d.inv){
    let damage=10+4*m.level;
    d.hp=Math.max(0,d.hp-damage);d.shock=6;d.inv=.5;d.chain=0;
    impact(runner,'−'+damage,'#ff845e');tone(149,.24,.05,58,'triangle')
   }
  }
  return false
 });
 if(!d.hp)duelMenu(true)
}
// 数字 5 独立于原来的四招。换装沿用本轮冷却，出手后按落点时间结算。
const peakTimings=[
 [.23,.45,.7],[.42],[.22,.58,1.02],[.28,.41,.54,.67,.8,.93,1.06,1.19,1.32],[.26,.81],[.31,.64,1.01],
 [.23,.43,.63,.9],[.32,1.02],[.19,.45,.71,.97],[.3,.58,.86,1.14],[.22,.64],[.63,.92,1.21,1.55],
 [.23,.47,.71,.95,1.3],[.36],[.22,.53,.86],[.38],[.25,3.26],[.26,.54,.82,1.1,1.57]
];
function castPeakSkill(){
 let d=duel,art=equippedPeak();
 if(!d||overlay||!d.hp||d.wait>0||d.prisoners.length)return;
 if(!art){
  if(d.trail)noticeTrail('击败峰顶神兽，领悟绝学后按 5 施展　·　V 传承谱');
  return
 }
 if(d.peakWait>0||d.peakCast||visions.some(f=>f.age<1.45))return;
 let i=art.i;
 let targets=d.foes.filter(m=>m.hp&&(!d.trail||dist(runner,m)<620)).sort((a,b)=>dist(runner,a)-dist(runner,b));
 let aim=targets[0]||point(runner.x+runner.dir*158,runner.y);
 runner.dir=Math.sign(aim.x-runner.x)||runner.dir;
 d.peakMax=d.peakWait=artDelay(i);
 d.peakCast=newPeakFlow(i,runner,targets);
 d.move=6;d.pose=d.moveTime=.48;d.recover=.27;
 d.inv=Math.max(d.inv,[0,8,10].includes(i)?peakTimings[i].at(-1)+.16:.34);
 if(i===1)d.guard=d.guardDuration=2.45;
 if(i===16)d.inv=Math.max(d.inv,1.5);
 if(i===15)d.cd[2]=d.cd[3]=0;
 flowChord(d.peakCast,-1)
}
function newPeakFlow(i,hero,targets){
 let origin=point(hero.x,hero.y),dir=hero.dir;
 let marks=Array.from({length:3},(_,j)=>{
  let p=targets[j%Math.max(1,targets.length)]||point(origin.x+dir*158,origin.y);
  return point(p.x+(j-1)*51,p.y)
 });
 let aim=targets.length?flowPt(targets[0]):flowPt(origin,dir*221);
 return {i,hero,origin,aim,dir,age:0,beat:0,times:peakTimings[i],targets,marks,bursts:[],last:peakTimings[i].at(-1)}
}
// 出手前的瞄准和真正的落点共用选敌逻辑，原目标倒下后会追向下一人。
function flowTargets(f,n){
 let {i,hero,targets,marks}=f;
 let foes=targets.filter(m=>m.hp&&dist(hero,m)<(duel?.trail&&!f.stage?813:1400));
 if(!foes.length)return [];
 if(i===8)return [foes.reduce((weak,m)=>m.hp<weak.hp?m:weak)];
 if(i===3)return [foes[n%foes.length]];
 if([0,6,10].includes(i))return [foes[0]];
 if(i===11&&n<f.times.length-1)return foes.filter(m=>dist(m,marks[n])<180);
 if(i===1)return foes.filter(m=>dist(m,hero)<340);
 return foes
}
// 预兆、实战与演招共用受击高度和位移。演招不触发伤害、掉落和存档。
const peakHitHeight=m=>m.peakBoss?peakBodyHeight(m)*.48:62;
function peakImpulse(i,n,last){
 let pull=i===2&&!last||i===7&&last||(i===12||i===17)&&!last;
 let force=pull?0:i===7?154:last?[54,163,136,35,124,32,126,0,67,42,171,64,159,18,71,134,91,184][i]:i===4?58:4;
 return {pull,force}
}
function peakPulse(d,f,n){
 let {i,dir,times}=f,c=peakArts[i].color,last=n===times.length-1;
 let {pull,force}=peakImpulse(i,n,last);
 let foes=flowTargets(f,n),mark=foes[0];
 let from=point(runner.x,runner.y);
 if(mark&&[0,8,10].includes(i)){
  runner.dir=Math.sign(mark.x-runner.x)||dir;
  pushMartial(runner,unit(runner,mark),clamp(dist(runner,mark)-66,0,475));
 }
 let heal=i===4&&!n?48:i===9&&foes.length?9:i===15?38:0;
 if(heal){d.hp=Math.min(160,d.hp+heal);impact(runner,'回春 +'+heal,'#a5ffcb',155)}

 let hits=[];
 for(let m of foes){
  let damage=[last?79:49,146,last?99:39,24,79,64,last?88:46,91,56,52,n?139:91,last?78:53,
   last?128:32,166,71,149,n?164:74,last?175:35][i];
  if(i===14&&m.hp<m.max*.3)damage*=2;
  let start=point(m.x,m.y);
  if(pull)pushMartial(m,unit(m,runner),clamp(dist(runner,m)-96,0,i===7?390:154));
  if([5,6,10,13,16,17].includes(i)){
   m.guard=m.armor=m.combo=m.wind=0;
   if(i===5)m.wait=.46
  }
  let hit={x:m.x,y:m.y,start,height:peakHitHeight(m)};
  martialStrike(m,Math.round(damage*artPower(i)),last?.52:.12,force,c,true);
  if(m.hp&&(i===13||i===16&&!n)){
   m.bound=i===13?2:3;m.ice=i===16;m.wind=m.combo=m.guard=0;
   impact(m,'',c,77)
  }
  hit.end=point(m.x,m.y);hits.push(hit)
 }
 if(i===13){d.rings=[];d.peakHazards=[]}
 if(!f.freeHands&&[0,6,8,10,14,17].includes(i)){
  d.pose=d.moveTime=.26;d.move=last?1:0;d.sequence=n%3
 }
 recordPeakBeat(f,n,from,hits);
 if(last)d.shock=Math.max(d.shock,6)
}
function recordPeakBeat(f,n,from,hits,silent=false){
 let center=point(f.hero.x,f.hero.y);
 if(!hits.length){
  let p=f.i===11&&n<3?f.marks[n]:point(center.x+f.dir*160,center.y);
  hits.push({...p,start:p,end:p,height:62,empty:true})
 }
 // 一帧可能跨过击点，余光从招式规定的时刻开始算，和拖动演招时一致。
 f.bursts.push({n,at:f.times[n],from,hits,center});
 if(!silent)flowChord(f,n)
}
function advancePeakSkill(d,dt,rate=1){
 d.peakWait=Math.max(0,d.peakWait-dt);
 let f=d.peakCast;
 if(f){
  f.age+=dt;
  while(f.beat<f.times.length&&f.age>=f.times[f.beat])peakPulse(d,f,f.beat++);
  cueKui(f,rate);
  if(f.age>f.times.at(-1)+.64)d.peakCast=null
 }
 if(!guild.pendingPeaks)advanceKeeperMarks(d,dt)
}
