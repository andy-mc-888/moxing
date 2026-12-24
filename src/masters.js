// 拳场的三路敌手分别擅长追步、架势和换位。收招间隙可以卸势，重击能破架。
function makeOpponent(p,type,master,hp,i){
 return {x:p.x,y:p.y,type,master,hp,max:hp,dir:1,step:0,stride:0,wind:0,wait:(master?.48:.83)+i*.52,stun:0,
   hit:0,attack:0,dead:0,cycle:0,armor:0,guard:0,combo:0,side:i%2?1:-1,evade:0,echoes:[]}
}
function startRound(){
 let d=duel;d.wave++;
 const finale=d.wave===d.total&&(d.training||d.level===2);
 const masterType=[0,2,1,2][city];
 let group=finale?[masterType,(masterType+1)%3]:d.wave===1?[0,1]:d.level?[2,0,1]:[2,0];
 d.foes=group.map((type,i)=>{
  let p=[point(492,496),point(1100,590),point(798,398)][i];
  if(dist(p,runner)<144)p=point(765,630);
  let master=finale&&!i,hp=([136,195,145][type]+d.level*24)*(master?2.6:1);
  const foe=makeOpponent(onSquare(p),type,master,Math.round(hp),i);
  if(master)foe.style=masterStyles[city];
  return foe
 });
 d.banner=finale?3.8:1.32;
 d.master=finale;d.info=finale?guardians[city][1]:'';
 d.sequence=0;
 tone(166,.45,.06,77,'triangle')
}
function trailOf(m){
 m.echoes.push({x:m.x,y:m.y,t:.32,dir:m.dir});
 if(m.echoes.length>8)m.echoes.shift()
}
function prepareBlow(m,chain=false){
 m.wind=m.totalWind=chain?.46:[.66,1.04,.87][m.type]-(m.master?.09:0);
 m.aim=point(runner.x,runner.y);
 m.radius=[99,144,103][m.type]+(m.master?19:0);
 if(!chain){
  m.cycle++;m.combo=m.type===0?(m.master?2:1):m.type===2&&m.cycle%2===1?1:0
 }
 if(m.beast===2&&!chain)m.combo=2;
 if(m.beast===0&&!chain)m.combo=1;
 if(m.beast===3){m.radius=164;m.wind=m.totalWind=1.04}
 if(m.peakBoss)keeperPrepare(m,chain);
 m.guard=0;m.dir=Math.sign(runner.x-m.x)||m.dir;
 tone(chain?366:160,.34,.031,310)
}
function releaseBlow(m){
 let d=duel;
 m.attack=.27;m.wait=[1.07,1.48,1.02][m.type];
 if(m.type!==2){
  trailOf(m);pushMartial(m,unit(m,m.aim),Math.max(0,dist(m,m.aim)-65))
 }
 impact(m.aim,'',m.type===2?'#cca7ff':'#fa954b',m.radius,.35,m.type===2?'bolt':'shock');
 tone(144,.21,.058,48,'triangle');
 if(m.peakBoss)keeperAfterblow(m);
 else if(m.beast===3)d.rings.push({...m.aim,age:-.22,hit:false});
 if(dist(m.aim,runner)<m.radius){
  if(d.guard>0){
   counterFlow(m);d.inv=.5;d.cd[2]=.6;d.freeze=.095;m.guard=0;m.armor=0;m.combo=0;
   impact(runner,'借力反击','#76ffea',222,.71);clash(runner,'#ffc258',true);
   martialStrike(m,78,1.32,86,'#5eeeda');tone(820,.67,.08,414);return
  }
  if(!d.inv){
   let damage=[16,28,19][m.type]+(m.master?6:0);
   d.hp=Math.max(0,d.hp-damage);d.inv=.48;d.shock=9;d.chain=0;
   impact(runner,'−'+damage,'#ff845e');pushMartial(runner,unit(m,runner),32);tone(124,.24,.065,45,'triangle');
   if(!d.hp){duelMenu(true);return}
  }
 }
 if(m.combo>0){m.combo--;prepareBlow(m,true)}
 else if(m.type===2)m.evade=.33
}
function opponentStep(m,dt){
 m.moving=false;
 for(let k of ['hit','attack','wait','stun','dead','armor','guard','evade'])m[k]=Math.max(0,m[k]-dt);
 for(let f of m.echoes)f.t-=dt;
 m.echoes=m.echoes.filter(f=>f.t>0);
 if(m.hp&&m.thunderEcho&&(m.thunderEcho-=dt)<=0){
  m.thunderEcho=0;impact(m,'惊雷引','#efbbff',90,.38,'bolt');martialStrike(m,20,0,5,'#f1baff')
 }
 if(m.bound>0){m.bound=Math.max(0,m.bound-dt);return}
 if(!m.hp||m.stun||duel.trail&&!m.alert)return;
 let v=unit(m,runner),range=dist(m,runner);
 if(m.wind>0){
  m.wind-=dt;
  if(m.wind<=0)releaseBlow(m);
  return
 }
 m.dir=Math.sign(v.x)||m.dir;
 if(m.evade>0){
  trailOf(m);pushMartial(m,point(-v.y*m.side-v.x*.33,v.x*m.side-v.y*.33),dt*486);return
 }
 if(m.type===1&&m.wait>.42&&range<279)m.guard=.21;
 let reach=[148,137,254][m.type];
 if(m.wait<=0&&range<reach){prepareBlow(m);return}
 if(range>reach*.7){
  let flank=m.type===0&&range>175?m.side*.52:0;
  let dir=unit(point(0,0),point(v.x-flank*v.y,v.y+flank*v.x));
  const x=m.x,y=m.y;
  pushMartial(m,dir,[208,123,174][m.type]*dt*(m.master?1.17:1));m.step+=dt*13;
  const moved=Math.hypot(x-m.x,y-m.y);
  m.moving=moved>.01;
  m.stride+=moved/[151,158,143][m.type]
 }
 for(let other of duel.foes)if(other!==m&&other.hp&&dist(m,other)<82)pushMartial(m,unit(other,m),dt*105)
}
function guardBlow(m,damage,stun,force,c,peak=false){
 let d=duel,heavy=damage===45,counter=damage===78;
 if(!heavy&&!counter&&damage<=29&&!m.guard&&!m.stun&&d.level>0){
  m.lightHits=(m.lightHits||0)+1;
  if(m.lightHits>=3){m.guard=.89;m.lightHits=0}
 }else if(heavy||counter)m.lightHits=0;
 if(m.guard>0&&!heavy&&!counter){
  damage=Math.max(2,Math.round(damage*.22));stun=0;force=2;
  if(!peak&&inkFX.ready)clash(m,'#efb44d',false,true);
  impact(m,'格挡','#ffdfa2');tone(315,.14,.04,472)
 }else if(m.guard>0&&heavy){
  m.guard=0;m.armor=0;damage+=21;stun=1.04;impact(m,'破架','#ffe66b',110);d.freeze=.075
 }
 if(m.armor>0&&!counter){stun=0;force*=.23}
 if(stun){
  m.combo=0;m.evade=0;
  stun=Math.min(stun,m.master?.65:1.08);m.armor=stun+(m.master?2.1:1.36)
 }
 if(damage>=20){
  if(!peak)clash(m,c,heavy||counter);
  d.freeze=Math.max(d.freeze,heavy?.059:.024)
 }
 damage=Math.round(damage*(1+guild.runes[3]*.07+.06*Math.min(3,guild.vaultRounds)));
 m.hp=Math.max(0,m.hp-damage);m.hit=.14;if(d.trail)m.alert=true;
 if(stun||!m.hp){m.wind=0;m.stun=stun;m.wait=.27}
 pushMartial(m,unit(runner,m),force);
 if(peak)flowNumber(m,damage,c);
 else{
  if(!inkFX.ready)burstAt(m,c);
  const f=impact(m,'−'+damage,c);
  f.side=Math.sign(m.x-runner.x)||runner.dir;
  if(m.surge)f.rising=m;
  f.y-=Math.max(0,opponentHeight(m)-132)
 }
 d.hits++;d.chain=1.7;d.shock=Math.max(d.shock,force*.105);
 if(m.hp&&m.master&&!m.enraged&&m.hp<=m.max*.58)breakStance(m);
 if(!m.hp){
  if(d.trip||!d.training&&escortJob(job)){m.alias=m.alias||banditNames[m.type];tripDrop(m)}
  m.dead=.47;
  if(!peak||d.peakCast?.i!==5)tone(196,.38,.055,55,'triangle')
 }
}
function opponentHeight(m){
 return m.peakBoss?peakBodyHeight(m):[119,144,121][m.type]*(m.master?1.13:1)
}
function opponentArt(m){
 let h=opponentHeight(m);
 if(m.machine==null&&m.beast==null)for(let f of m.echoes){
  ctx.save();ctx.globalAlpha=.26*f.t/.32;fighterArt(m.style??schools[m.type],f,h,f.dir);ctx.restore()
 }
 if(!m.hp){
  ctx.globalAlpha=m.dead/.47;let t=1-ctx.globalAlpha;
  ctx.translate(m.x,m.y);ctx.rotate(m.dir*t*1.03);ctx.translate(-m.x,-m.y);
  h*=.65+.35*ctx.globalAlpha
 }
 if(m.master)halo(m.x,m.y-57,127,'#ffba4794');
 if(m.guard){ellipse(m.x,m.y-61,82,86,'#ffce6c55');ellipse(m.x,m.y-61,82,86,'#ffec9a',4)}
 if(m.hit>0){
  if(m.hit>.077)ctx.filter='brightness(1.37)';
  if(!m.peakBoss&&!m.guard){
   ctx.save();ctx.translate(m.x,m.y);
   ctx.rotate(-.18*m.dir*Math.sin(Math.PI*m.hit/.14));ctx.translate(-m.x,-m.y)
  }
 }
 let lunge=m.attack?Math.sin(m.attack/.27*PI):0;
 let body=point(m.x+lunge*m.dir*27,m.y-(m.wind?0:Math.sin(m.step)**2*6));
 if(m.peakBoss)drawPeakKeeper(m,body,h,lunge);
 else if(m.machine!=null)machineArt(m,body,h,lunge);
 else if(m.beast!=null)beastArt(m,body,h,lunge);
 else schoolFighter(m,h);
 if(m.hit>0&&!m.peakBoss&&!m.guard)ctx.restore();
 ctx.filter='none'
}
function opponentBar(m,h){
 if(m.hp){
  let y=m.y-h-24,w=m.master?154:112;
  ctx.fillStyle=ink;ctx.fillRect(m.x-w/2,y,w,12);ctx.fillStyle=red;ctx.fillRect(m.x-w/2+3,y+2,(w-6)*m.hp/m.max,8);
  ctx.strokeStyle=ink;ctx.lineWidth=5;ctx.font='23px brush';ctx.textAlign='center';ctx.textBaseline='middle';
  let title=m.stun?'晕眩':m.wind>0?['连环掌','撼山劲','移影掌'][m.type]:m.guard?'重击破架':m.master?guardians[city][0]:['疾行客','铁臂客','紫衣客'][m.type];
  if(m.alias&&!m.stun&&!m.guard)title=m.wind>0&&m.beast!=null?myths[m.beast][2]:m.alias;
  if(m.peakBoss&&!m.stun&&!m.guard)title=m.wind>0?peakArts[m.peak].name:'守峰 · '+m.alias;
  if(m.bound>0)title=m.ice?'冰封':'震慑';
  ctx.strokeText(title,m.x,y-15);textAt(title,m.x,y-15,23,m.wind||m.master?'#ffca78':cream)
 }
}
const secretArts=['惊涛掌','碧落钟','雪崩劲','流灯舞'];
function breakStance(m){
 let d=duel;
 m.enraged=true;m.combo=0;m.wind=0;m.armor=2.25;m.stun=0;m.guard=.64;m.wait=1.15;
 d.rings=[{x:m.x,y:m.y,age:-.51,hit:false},{x:m.x,y:m.y,age:-1.72,hit:false}];
 d.shock=8;impact(m,m.peakBoss?peakArts[m.peak].name:m.machine!=null?'机枢震荡':secretArts[city],m.peakBoss?peakArts[m.peak].color:moveColors[city],145,.8);tone(109,.75,.07,49,'triangle')
}
function tickRings(dt){
 let d=duel;
 for(let a of d.rings){
  a.age+=dt;
  if(a.age<0||a.hit||Math.abs(dist(runner,a)-a.age*518)>26)continue;
  a.hit=true;
  if(d.guard>0){
   counterFlow(a);d.cd[2]=.55;d.inv=.42;clash(runner,'#ffd766',true);impact(runner,'化劲','#ffe098',166);tone(786,.48)
  }else if(!d.inv){
   d.hp=Math.max(0,d.hp-25);d.shock=7;d.inv=.56;impact(runner,'−25','#ff845e');
   if(!d.hp){duelMenu(true);return}
  }
 }
 d.rings=d.rings.filter(a=>a.age<1.93)
}
function paintRings(){
 if(!duel.rings.length)return;
 ctx.save();
 for(let a of duel.rings){
  let r=Math.max(5,a.age*518);
  ellipse(a.x,a.y,r,r,'#95201180',22);
  ellipse(a.x,a.y,r,r,'#ffda8a',5);
  for(let k=0;k<32;k++){
   let theta=k*TAU/32+clock;
   let x=a.x+r*Math.cos(theta),y=a.y+r*Math.sin(theta);
   if(!duel.trail&&(x<0||x>W||y<0||y>H))continue;
   ellipse(x,y,5,5,cream)
  }
 }
 ctx.restore()
}
