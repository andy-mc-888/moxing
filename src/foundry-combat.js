// 只在天机坊空域生效。复用玩家战机、飞墨、墨墙、墨圈、神兽和伤害结算。
const guardianNames=['玄武 · 驭冰','青龙 · 逐云','白虎 · 破空','朱雀 · 焚羽','天枢兽王','巡天蝉'];
const guardTip=['冰弹遇风会分裂，留意两侧','回旋水珠会折返，别停在原位','白虎蓄势时会扑向虚线落点','红圈预示火羽落点，空格冲刺','留意金雷和旋转星潮','右键画圈封住机关兽，按住 J 追击'];
function makeSkyBeast(kind,idx,elite=false){
 let boss=kind===4,drone=kind===5;
 let base=boss?2460:elite?1140:drone?148:448;
 let hp=Math.round(base*(1+.064*(rank()-1))*(1+.13*Math.min(6,guild.vaultRounds)));
 // 从哪一侧入阵，守卫就从对面切入。巡天蝉按与玩家及其他守卫的间距选择初始位置。
 let side=hero.x>800?-1:1;
 let x=boss?800:800+side*413,y=boss?432:hero.y>416?329:554;
 if(idx){
  let choices=[point(293,240),point(1307,240),point(274,629),point(1326,629),point(803,632),point(803,236)];
  let space=p=>Math.min(dist(p,hero),...mobs.map(m=>dist(p,m)));
  let pick=choices.sort((a,b)=>space(b)-space(a))[0];
  x=pick.x;y=pick.y;side=Math.sign(x-800)
 }
 let m={x,y,automaton:kind,idx,boss,elite:elite&&!boss,warden:elite||!drone,name:guardianNames[kind],
  side,max:hp,hp,r:boss?103:elite?77:drone?39:57,dir:hero.x<x?1:-1,pitch:0,cycle:0,age:0,
  hit:0,wind:0,burn:0,tick:0,slow:0,stun:0,sealed:0,dive:0,cool:1.05+idx*.56,
  wingAge:idx*.31,shield:boss,fury:false};
 mobs.push(m);return m
}
function sendGuard(r){
 let t=sky;t.battle=.01;t.alarms=[];bolts=[];
 if(r.i===heartForge){
  makeSkyBeast(4,0,true);return
 }
 let leader=r.seal>=0?r.seal:r.i===21||r.i===23?5:skyIsland(r);
 makeSkyBeast(leader,0,r.seal>=0);
 makeSkyBeast(5,1);
 if(r.seal>=0||r.i%5===0)makeSkyBeast(5,2);
 skyNote(guardianNames[leader]+'　·　'+guardTip[leader],3.3)
}
function skyFan(m,count,spread,speed,damage,orb=null){
 for(let i=0;i<count;i++){
  enemyShot(m,m.aim,spread*(i-(count-1)/2),damage,speed);
  if(orb!==null)Object.assign(bolts.at(-1),{orb,time:0})
 }
}
function skyBlast(m,x,y,seconds,r,damage,type){
 sky.alarms.push({x:clamp(x,82,1518),y:clamp(y,167,705),age:0,wait:seconds,r,damage,type,source:m})
}
function skyVolley(m){
 let k=m.automaton,wave=m.cycle++;
 m.cool=[2.55,2.29,1.94,2.42,1.63,1.95][k];
 effect('ring',m.x,m.y,skyColours[k],.39,m.warden?153:85);
 tone(264+36*k,.29,.046,94,'triangle');
 if(k===0){
  skyFan(m,m.awakened?8:5,.29,246,8,1)
 }else if(k===1){
  skyFan(m,m.awakened?9:6,.26,382,9,3)
 }else if(k===2){
  m.v=unit(m,m.aim);m.dive=Math.min(1.25,(dist(m,m.aim)+201)/880);
  skyFan(m,3,.43,311,8);
  if(m.awakened)skyBlast(m,m.aim.x,m.aim.y,1.46,126,16,'bolt')
 }else if(k===3){
  for(let n of m.awakened?[-2,-1,0,1,2]:[-1,0,1])skyBlast(m,m.aim.x+n*216,m.aim.y+Math.sin(n*1.6+wave)*86,1.01+.21*(n+1),107,17,'fire');
  skyFan(m,4,.34,291,8,0)
 }else if(k===4){
  if(wave%3===0){
   for(let j=-2;j<=2;j++)skyBlast(m,m.aim.x+235*j,m.aim.y+(j%2)*127,1.14+.13*Math.abs(j),116,19,'bolt')
  }else if(wave%3===1){
   skyFan(m,7,.225,312,8,4)
  }else skyFan(m,8,.32,264,9,3);
  if(m.fury)m.cool=1.25
 }else skyFan(m,3,.22,317,7,5);
 if(m.awakened)m.cool*=.79
}
function skyGuardTick(m,dt){
 for(let key of ['cool','hit','slow','stun','burn','sealed'])m[key]=Math.max(0,m[key]-dt);
 if(m.burn>0&&(m.tick-=dt)<=0){m.tick=.52;hurtMob(m,5)}
 if(m.hp<=0)return;
 seal(m);carryWave(m,dt);
 if(m.sealed||m.stun){m.wind=m.dive=0;return}
 let step=dt*(m.slow>0?.46:1),k=m.automaton;
 m.age+=step;m.wingAge+=step;
 if(m.shield){
  // 四象未归位时，兽王只落下低伤害的预警雷。仍然可以画圈中断它。
  if(m.age>5.6&&m.cool<=0&&sky.puzzle&&!sky.puzzle.done){
   skyBlast(m,hero.x,hero.y,2.55,98,5,'bolt');m.cool=4.68
  }
  return
 }
 if(m.boss&&!m.fury&&m.hp<m.max*.52){
  m.fury=true;m.pulse=.14;m.tempo=0;
  skyNote('兽王逆转星轮　·　从弹幕间隙穿出',2.45);
  for(let i of [1,2])makeSkyBeast(5,i);
  particle(m.x,m.y,'#ffd843',43,328);tone(110,.78,.095,410,'triangle')
 }
 if(m.elite&&!m.awakened&&m.hp<m.max*.56){
  m.awakened=true;m.cool=.27;m.dive=0;m.wind=0;
  skyNote(['玄冰裂阵　·　冰弹将在半途裂开','回风绕阵　·　水珠会从身后折返','惊雷扑阵　·　横移避开虎扑','千羽燎阵　·　避开连续火圈'][k],2.6);
  effect('ring',m.x,m.y,skyColours[k],.9,282);
  particle(m.x,m.y,skyColours[k],38,315,11);
  tone(166,.61,.058,416,'triangle')
 }
 if(m.fury&&(m.pulse-=step)<=0){
  m.pulse=1.47;m.tempo+=.45;
  for(let i=0;i<11;i++){
   let a=i*TAU/11+m.tempo;
   enemyShot(m,point(m.x+Math.cos(a),m.y+Math.sin(a)),0,7,207)
  }
 }
 if(m.wind>0){
  m.wind=Math.max(0,m.wind-step);
  if(!m.wind)skyVolley(m);
  return
 }
 let dx=0,dy=0;
 if(m.dive>0){
  m.dive=Math.max(0,m.dive-step);dx=m.v.x*880;dy=m.v.y*880;
  if(dist(m,hero)<92)strike(hero,17)
 }else{
  let a=m.age*(m.boss?.9:k===5?1.75:1.22)+m.idx*2.1;
  let tx=800+m.side*(m.idx?371+Math.cos(a)*219:376+Math.cos(a*.87)*158);
  let ty=431+Math.sin(a)*(m.boss?143:181);
  if(k===5){
   tx=800+m.side*(305+Math.cos(a)*303);
   ty=431+Math.sin(1.12*a+m.idx)*194
  }else if(k===1){
   tx=800+m.side*(218+Math.sin(a*.87)*338);
   ty=431+Math.cos(a*1.44)*182
  }else if(k===3)ty=381+Math.sin(a*1.15)*154;
  if(dist(hero,m)<224&&!m.dive){
   let v=unit(hero,m);tx=m.x+v.x*257;ty=m.y+v.y*199
  }
  let speed=m.boss?232:k===5?333:264;
  dx=clamp((tx-m.x)*2.42,-speed,speed);dy=clamp((ty-m.y)*2.42,-speed,speed);
  if(m.cool<=0){
   m.aim=point(clamp(hero.x+hero.vx*.12,96,1504),clamp(hero.y+hero.vy*.12,160,712));
   m.dir=m.aim.x<m.x?1:-1;m.wind=k===5?.53:k===2?.94:.73;
   m.action=k===2?'dive':'fan'
  }
 }
 let pos=point(clamp(m.x+step*dx,118,1481),clamp(m.y+step*dy,223,651));
 m.pitch=mix(m.pitch,clamp(dy*.00084,-.23,.23),step*9);
 m.dir=(m.dive?dx:hero.x-m.x)<0?1:-1;
 if(!blocked(m,pos,21)){m.x=pos.x;m.y=pos.y}
 else if(m.dive){m.dive=0;m.stun=1.08;particle(m.x,m.y,ink,15)}
}
function tickGuards(dt){
 sky.battle+=dt;
 for(let m of mobs)skyGuardTick(m,dt);
 for(let h of sky.alarms){
  h.age+=dt;
  if(h.age<h.wait||h.fired)continue;
  h.fired=true;
  if(h.type==='bolt')lightning(point(h.x+50,20),h);
  else particle(h.x,h.y,'#e94c18',33,459,12);
  effect('ring',h.x,h.y,h.type==='bolt'?'#9253ff':'#f97524',.51,153);
  if(dist(hero,h)<h.r)strike(hero,h.damage);
  tone(119,.3,.041,60,'triangle')
 }
 sky.alarms=sky.alarms.filter(h=>h.age<h.wait+.2)
}
