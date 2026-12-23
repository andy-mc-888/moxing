// 末波领队在头几轮落弹时有护盾。落点只在预警开始时取样，留出移动与冲刺时间。
function openShield(m){
 let rounds=4+Math.min(2,airGrade());
 raid={leader:m,age:0,drop:0,rounds,remaining:rounds*1.44+1.15,bombs:[]};
 m.shield=true;m.x=1390;m.y=324;bannerTime=0;
 tone(127,1,.075,430,'triangle')
}
function shieldTick(dt){
 let r=raid;if(!r)return;
 let m=r.leader;
 r.age+=dt;r.remaining=Math.max(0,r.remaining-dt);
 if(!m.sealed&&!m.stun){
  m.x=1310+80*Math.cos(r.age*1.42);m.y=376+139*Math.sin(r.age*1.25);
  m.dir=1;m.pitch=.11*Math.cos(r.age)
 }
 if(r.drop<r.rounds&&r.age>=.7+r.drop*1.44){
  let n=r.drop++;if(!m.sealed&&!m.stun){
   let angle=n*1.22+.23;
   for(let i of [0,-1,1]){
    let x=hero.x+i*Math.cos(angle)*325,y=hero.y+i*Math.sin(angle)*325;
    if(x<45||x>1555||y<110||y>776)continue;
    r.bombs.push({x,y,start:point(m.x,m.y),life:1.13,r:i?114:137})
   }
   tone(560,.85,.06,105,'triangle')
  }
 }
 for(let b of r.bombs){
  b.life-=dt;
  if(b.life<=0){
   if(dist(b,hero)<b.r)strike(hero,19+airGrade()*2+Math.round(hero.max*.045));
   shake=Math.max(5,shake);
   effect('ring',b.x,b.y,'#ff6624',.54,b.r*1.33);
   particle(b.x,b.y,'#ed4214',31,395,10);particle(b.x,b.y,'#ffcf47',23,318,7);
   tone(127,.5,.08,34,'triangle')
  }
 }
 r.bombs=r.bombs.filter(b=>b.life>0);
 if(!r.remaining){
  m.shield=false;m.cool=.92;raid=null;
  particle(m.x,m.y,'#26cee8',76,496,8);effect('ring',m.x,m.y,'#33cde5',.5,215);
  announce('护盾消散　·　反击',1.7)
 }
}
function drawRaid(){
 if(!raid)return;
 let m=raid.leader;
 ctx.save();ctx.translate(m.x,m.y);
 for(let j=0;j<3;j++){
  ctx.rotate(j%2?clock*1.4:-clock*1.6);
  ctx.beginPath();ctx.arc(0,0,132+j*11,.3,5.6);
  ctx.strokeStyle=j===1?'#fcf0b7':'#166b88';ctx.lineWidth=5;ctx.stroke()
 }
 ctx.restore();
 for(let b of raid.bombs){
  let u=clamp(1-b.life/1.13,0,1);
  let x=mix(b.start.x,b.x,u),y=mix(b.start.y,b.y,u)-Math.sin(u*PI)*184;
  ellipse(b.x,b.y,b.r,b.r,'#db29133d');ellipse(b.x,b.y,b.r,b.r,'#9b2015',5);
  ellipse(b.x,b.y,b.r*u,b.r*u,'#ffcb80',5);
  for(let i=0;i<8;i++){
   let a=i*PI/4+u;
   let pt=r=>point(b.x+Math.cos(a)*r,b.y+Math.sin(a)*r);
   path([pt(b.r-15),pt(b.r+7)],'#ffe8a1',4)
  }
  halo(x,y,46,'#ff5932da');ellipse(x,y,19,19,ink);ellipse(x,y,13,13,'#fc6c32',4);
  ellipse(x-5,y-5,4,4,'white')
 }
}
function firePattern(m){
 let k=m.volley.index++,aim=m.aim;
 if(m.action==='dive'){
  enemyShot(m,aim,0,10,413);
  if(!k){m.v=unit(m,aim);m.dive=.62}
 }else if(m.action==='rain'){
  for(let j=-2;j<=2;j++)enemyShot(m,point(m.x+j*155,m.y+410),Math.sin(k*1.4)*.19,11,312)
 }else{
  let count=m.boss?4:m.caster?2:1;
  let turn=(k%2?1:-1)*(m.boss?.12:.084);
  for(let i=-count;i<=count;i++)enemyShot(m,aim,i*.19+turn,m.boss?11:8,318+13*k)
 }
 m.volley.delay=m.interceptor?.28:m.boss?.47:.53;
 if(m.volley.index===m.volley.count)m.volley=null;
 tone(287+26*k,.23,.024,94,'triangle');
 effect('ring',m.x,m.y,m.caster?'#b24dde':'#feab45',.27,57)
}
function startPattern(m){
 let count=m.boss?(m.hp<m.max*.5?6:5):m.caster||m.action==='rain'?4:3;
 m.volley={index:0,delay:0,count};
 m.cycle++;m.cool=m.boss?1.2:m.caster?1.57:1.18;firePattern(m)
}
function drawPattern(m){
 if(m.shield){
  ellipse(m.x,m.y,159,159,'#30d3ee45');ellipse(m.x,m.y,158,158,'#adeefc',4)
 }
 if(m.volley){
  let v=m.volley;
  for(let j=0;j<v.count;j++)ellipse(m.x+(j-(v.count-1)/2)*14,m.y+49,5,5,j<v.index?'#62474c':'#ffde6c')
 }
}
// 御风等级越高，赶来增援的追兵越多。保留原任务的首领和追捕目标顺序。
function formation(){
 let lines=rehearsal?['wm','gaw','B']:job?jobs[job].waves:waves[ch];
 let types=[...lines[wave]];
 if(rank()>=6)types.push(wave===1?'a':'m');
 if(rank()>=12)types.push(wave===0?'g':'a');
 if(rank()>=15&&wave===2)types.push('m','w');
 return types.map((type,idx)=>({type,idx,at:elapsed+idx*(ch===0?1.19:1.13)-(idx%2)*.32}))
}
function royalFan(m){
 m.fury=true;m.cool=0;
 effect('ring',m.x,m.y,'#f4581b',.76,300);
 particle(m.x,m.y,'#ffb84e',35,330);
 announce('首领变阵　·　避开旋翼弹幕',1.6);
 m.spiral=3.7;m.ripple=0
}
function spiralStep(m,step){
 m.spiral-=step;m.ripple-=step;
 if(m.ripple>0)return;
 m.ripple=.39;
 for(let k=0;k<9;k++){
  let a=k*TAU/9+m.spiral*1.35;
  enemyShot(m,point(m.x+Math.cos(a),m.y+Math.sin(a)),0,10,244)
 }
 tone(248,.1,.025,170);
 effect('ring',m.x,m.y,'#ff7232',.36,105)
}
