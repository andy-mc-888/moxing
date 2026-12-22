// 动作和判定共用时间轴，暂停时都停下。地面坐标只在绘制时转换。
let visions=[];
const spiritSheets=['firebird','whitetiger','tide'];
const spiritNames=['朱雀焚川','白虎惊蛰','青龙回澜'];
// 四帧图集内的口腔开口像素坐标，原点是各 768×512 精灵格的左上角。
const phoenixMouthSource=[[224,186],[233,153],[224,174],[244,176]];
const poses={
 crags:[[0,0,766,503],[779,0,757,513],[0,520,762,504],[779,524,757,500]],
 wildprops:[[0,0,507,490],[520,0,494,488],[1031,0,505,494],[0,495,512,529],[516,490,501,534],[1032,520,504,504]],
 herbwalk:[[68,122,387,351],[535,77,406,392],[1053,42,387,425],[47,529,391,434],[543,529,393,434],[1016,484,431,435]],
 herbcrawl:[[76,39,404,357],[581,38,561,356],[1165,0,608,396],[0,442,677,400],[680,442,468,412],[1153,414,621,450]],
 crawlbeast:[[0,0,754,454],[776,0,760,454],[51,531,651,417],[712,531,804,417]],
 kungstrike:[[0,0,450,490],[511,0,472,490],[1011,0,525,490],[0,586,450,430],[475,527,526,490],[1008,520,524,496]],
 firebird:[[0,0,768,512],[768,0,768,512],[0,512,768,512],[768,512,768,512]],
 whitetiger:[[0,0,768,512],[768,0,768,512],[0,512,768,512],[768,512,768,512]],
 tide:[[0,0,768,512],[768,0,768,512],[0,512,768,512],[768,512,768,512]],
 bestiary:[[0,0,740,483],[785,0,751,457],[0,483,797,541],[797,460,739,564]]
};
const sat=x=>clamp(x,0,1);
function spiritSprite(sheet,i,x,y,width,dir=1,angle=0){
 let r=poses[sheet][i],h=width*r[3]/r[2];
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(dir,1);
 ctx.drawImage(imgs[sheet],...r,-width/2,-h/2,width,h);ctx.restore()
}
function invokeSpirit(k,target,grand=false){
 const source=duel?runner:hero;
 let list=(duel?duel.foes:mobs).filter(m=>m.hp>0&&!m.shield&&(!duel?.trail||dist(m,runner)<622));
 let at=target||source;
 if(k===1)list.sort((a,b)=>dist(a,at)-dist(b,at));
 let f={k,grand,air:!duel,age:0,life:[2.38,1.92,2.13][k],origin:point(source.x,source.y),at,list,hits:new Set(),marks:[],pulses:0};
 visions.push(f);
 tone([170,116,74][k],.54,.065,46,'triangle');tone(216,.56,.045,773,'sine',.1);
 if(duel){duel.inv=Math.max(duel.inv,k===2?1.38:.78);duel.pose=.55}
}
function surgeEnemy(m,f){
 if(m.sealed||m.shield)return;
 let v=unit(f.origin,m);
 m.surge={t:0,dx:Math.sign(v.x||1)*(.54+.46*Math.abs(v.x)),dy:v.y*.72};
 if(f.air){m.dive=0;m.wind=0;m.stun=Math.max(m.stun,.58)}
}
function carryWave(m,dt){
 if(!m.surge)return;
 let s=m.surge,u=sat(s.t/.47);s.t+=dt;
 let v=sat(s.t/.47),len=((1-u)**2-(1-v)**2)*(duel?174:257);
 if(duel){pushMartial(m,point(s.dx,s.dy),len);m.lift=Math.sin(PI*v)*86}
 else if(!m.sealed&&!m.shield){
  let b=point(clamp(m.x+s.dx*len,78,1522),clamp(m.y+s.dy*len,170,709));
  if(!blocked(m,b,19)){m.x=b.x;m.y=b.y}
 }
 if(v>=1)m.surge=null
}
function spiritHit(f,m){
 if(!m.hp||m.hp<0||m.shield)return;
 let k=f.k;
 if(k===1){
  if(f.air){lightning(point(m.x-54,0),m);m.stun=1.9;m.volley=null;m.wind=m.dive=0}
  else impact(m,'',tones[1],121,.46,'bolt');
  tone(702,.19,.057,64,'triangle')
 }
 if(k===2)surgeEnemy(m,f);
 if(f.air){
  if(f.grand)hurtMob(m,Math.round((k===0?[25,25,26][f.pulses-1]:76)*craft.skill),0);
  else hurtMob(m,Math.round([28,59,24][k]*craft.skill),k,k===0?2:4);
  if(k===2)m.slow=5;
  particle(m.x,m.y,tones[k],15,320,8);shake=Math.max(shake,k===0?3:7)
 }else{
  if(k===1&&guild.xp>=3)m.thunderEcho=.28;
  martialStrike(m,[12,41,69][k],[0,1.65,.92][k],k===2?0:7,tones[k])
 }
}
function advanceSpirits(dt){
 for(let f of visions){
  f.age+=dt;
  let t=f.age;
  if(f.k===0){
   if(f.pulses<3&&t>=[.94,1.27,1.61][f.pulses]){
    f.pulses++;tone(132,.43,.07,40,'triangle');
    if(f.at.hp<=0)f.at=f.list.find(m=>m.hp>0)||f.at;
    for(let m of f.list)if(f.grand||dist(f.at,m)<255)spiritHit(f,m);
    if(f.air)effect('ring',f.at.x,f.at.y,tones[0],.41,222)
   }
  }else if(f.k===1){
   let n=f.list.length;
   while(f.pulses<n&&t>=.65+.82*f.pulses/Math.max(1,n-1)){
    let m=f.list[f.pulses++];f.marks.push({x:m.x,y:m.y,t});spiritHit(f,m)
   }
  }else{
   if(t>.49&&!f.pulses){
    f.pulses=1;
    if(f.air&&!f.grand)heal(Math.round(24*craft.skill)+5*guild.tonics[2]);
    tone(60,.98,.11,196,'triangle')
   }
   for(let m of f.list)if(!f.hits.has(m)&&Math.abs(m.x-f.origin.x)<(t-.49)*1540){
    f.hits.add(m);spiritHit(f,m)
   }
  }
 }
 visions=visions.filter(f=>f.age<f.life)
}
function flameJet(a,b,t){
 let d=dist(a,b),ang=Math.atan2(b.y-a.y,b.x-a.x);
 ctx.save();ctx.translate(a.x,a.y);ctx.rotate(ang);
 let glow=ctx.createLinearGradient(0,0,d,0);
 glow.addColorStop(0,'#ffffdb');glow.addColorStop(.48,'#ffb428');glow.addColorStop(1,'#e94e1100');
 let spread=sat((t-.73)*5)*sat((1.96-t)*6),len=Math.max(25,d)*spread;
 for(let layer=0;layer<4;layer++){
  let edge=[1,.82,.51,.2][layer],pts=[];
  for(let sign of [1,-1])for(let i=0;i<=38;i++){
   let u=sign===1?i/38:1-i/38,v=u*15-t*30+sign;
   let r=(7+u*102)*(1+.21*Math.sin(v)+.15*Math.cos(v*2.7))*edge*spread;
   pts.push(point(len*u+Math.sin(v*3)*u*36-89*u**6*Math.cos(i*27+t*11),r*sign+Math.sin(u*13-t*19)*u*27))
  }
  path(pts,['#ab1d0d96','#f4410cdb',glow,'#fffac2'][layer],0,true,true)
 }
 for(let i=0;i<42;i++){
  let u=(i*.618+t*1.18)%1,v=Math.sin(i*7.48);
  let x=u*len,y=v*u*117*spread;
  ctx.beginPath();ctx.moveTo(x,y);
  ctx.quadraticCurveTo(x-42,y+Math.sin(i+t*16)*27*u,x-138*u,y*.63);
  ctx.lineWidth=2+i%6;ctx.strokeStyle=['#fff4aacc','#ff9518cf','#f84d0abb'][i%3];ctx.stroke()
 }
 for(let i=0;i<48;i++){
  let u=(i*.618+t*1.46)%1,y=(Math.sin(i*143)*u*145+Math.cos(12*u+i)*19)*spread;
  let w=1.2+(1-u)*(i%4+1);path([point(u*len-w*4,y),point(u*len+w*3,y-(1-u)*9)],i%3===0?'#fa4411':i%3===1?'#ffbf1c':'#fff7af',w)
 }
 ctx.restore();halo(a.x,a.y,54,'#ffdb6678');
 if(spread>.8){
  halo(b.x,b.y,188,'#ff701778');
  for(let j=0;j<30;j++){
   let u=(t*1.56+j*.618)%1,x=b.x+Math.cos(j*27)*(50+u*125),y=b.y-u*183+Math.sin(43*j)*39;
   ctx.save();ctx.translate(x,y);ctx.rotate(.52*Math.cos(j+t*7));
   ctx.scale(1-u,1-u);ctx.beginPath();ctx.moveTo(0,-62);
   ctx.bezierCurveTo(10,-12,-38,0,1,40);ctx.bezierCurveTo(4,12,35,0,0,-62);
   ctx.fillStyle=['#ffe374','#ff6012','#ffb512'][j%3];ctx.fill();ctx.restore()
  }
 }
}
function phoenixScene(f,screen){
 let t=f.age,u=1-(1-sat(t/.56))**3;
 let x=269-(1-u)*560,y=296+(1-u)*214+Math.sin(t*7)*8;
 let pose=t<.54?[1,0,1,0][Math.floor(t/.135)]:t<.76?2:t<1.96?3:0;
 let w=[462,498,407,516][pose];
 let goal=screen(f.at);if(!f.air)goal.y-=55;
 // 原图头部朝左。根据目标所在方向翻转图像，火焰始终从朝向目标一侧的嘴部发出。
 let faceDir=Math.sign(goal.x-x)||1;
 halo(x,y,260,'#ff661968');
 if(t>.52&&t<.78)halo(x+87,y-108,85*sat((t-.52)*5),'#ffff90ee');
 spiritSprite('firebird',pose,x,y,w,-faceDir);
 if(pose===3){
  let source=phoenixMouthSource[pose],scale=w/poses.firebird[pose][2];
  let localX=(source[0]-poses.firebird[pose][2]/2)*scale,localY=(source[1]-poses.firebird[pose][3]/2)*scale;
  let mouth=point(x-faceDir*localX,y+localY);
  halo(mouth.x,mouth.y,22,'#fff0a366');
  flameJet(mouth,goal,t)
 }
 let fall=sat((t-1.91)*2.2);
 for(let i=0;i<49;i++){
  let u=(i*.71+t*.7)%1;
  ctx.save();ctx.translate(x+Math.cos(i*2.4)*(170+fall*470)-u*103,y+Math.sin(i*1.7)*100+u*119+fall*288);
  ctx.rotate(i+t*5);ellipse(0,0,2+fall*4,4+10*fall,i%2?'#ffd358':'#ff6933');ctx.restore()
 }
}
function tigerScene(f,screen){
 let t=f.age,start=screen(f.origin),a=point(start.x,start.y-82),p=point(a.x-93,a.y);
 let size=sat(t*3.8)*sat((1.47-t)*2.4);
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(.66,1);
 halo(0,0,190*size,'#5b13c978');
 for(let i=0;i<4;i++){
  ctx.rotate((i+1)*t);ctx.beginPath();ctx.arc(0,0,(134+10*i)*size,i,i+4.85);
  ctx.lineWidth=i%2?3:10;ctx.strokeStyle=i%2?'#fffbd2':'#be91ff';ctx.stroke()
 }
 ctx.restore();
 let line=[{...p,t:.25},...f.list.map((m,i)=>{let q=screen(m);return {x:q.x,y:q.y-(f.air?0:61),t:.65+.82*i/Math.max(1,f.list.length-1)}})];
 let end=line.at(-1);
 line.push({x:end.x+(end.x>800?514:-514),y:end.y-118,t:end.t+.45});
 for(let i=1;i<line.length;i++){
  let b=line[i],a=line[i-1];if(t<a.t)break;
  let u=sat((t-a.t)/(b.t-a.t)),v=unit(a,b),dir=v.x>=0?1:-1;
  let x=mix(a.x,b.x,u),y=mix(a.y,b.y,u)-55*Math.sin(PI*u);
  if(t-b.t<.4){
   let pts=Array.from({length:16},(_,j)=>point(mix(a.x,x,j/15),mix(a.y,y,j/15)+Math.sin(j*93+Math.floor(t*23))*22*Math.sin(j*PI/15)));
   ctx.save();ctx.globalAlpha*=sat(1-(t-b.t)/.4);
   path(pts,'#602ba472',20);path(pts,'#b77cff',9);path(pts,'#f9f8ffcc',2.6);ctx.restore()
  }
  if(u<1){
   let w=425*sat((t-.23)*6);
   for(let j=3;j>=0;j--){
    ctx.save();if(j)ctx.globalAlpha*=.22/j;
    spiritSprite('whitetiger',(Math.floor((t-.25)*15)+4-j)%4,x-j*v.x*63,y-j*v.y*40,w,dir,v.y*dir*.3);
    ctx.restore()
   }
   break
  }
 }
 for(let mark of f.marks){
  let s=(t-mark.t)/.37;if(s>=1)continue;
  let {x,y}=screen(mark);if(!f.air)y-=60;
  halo(x,y,132*(1-s),'#e1bcff9c');
  for(let j=-1;j<=1;j++){
   let dx=x+j*32;
   path([point(dx+77,y-104),point(dx-7,y-7),point(dx-87,y+114),point(dx+11,y+8)],'#fef6ff',2,true,true)
  }
 }
}
function breaker(x,y,t,dir,scale){
 ctx.save();ctx.translate(x,y);ctx.scale(dir*scale,scale);
 let g=ctx.createLinearGradient(0,-340,0,80);
 g.addColorStop(0,'#f1ffff');g.addColorStop(.13,'#79e8ec');g.addColorStop(.47,'#1389a3db');g.addColorStop(1,'#09346225');
 ctx.beginPath();ctx.moveTo(-609,64);
 ctx.bezierCurveTo(-230,47,-249,-370,38,-342);
 ctx.bezierCurveTo(132,-326,164,-259,105,-198);
 ctx.bezierCurveTo(108,-286,-50,-242,-19,-113);
 ctx.quadraticCurveTo(8,0,260,71);ctx.fillStyle=g;ctx.fill();
 for(let i=0;i<24;i++){
  let z=i/24,r=18*Math.sin(7*t+i);
  ctx.beginPath();ctx.moveTo(-590+z*480,48+r);
  ctx.bezierCurveTo(-235+z*160,30,-248+z*110,-359+z*130,36,-342+z*91);
  ctx.quadraticCurveTo(156-z*88,-329+z*96,108-z*88,-220+z*58);
  ctx.lineWidth=i<3?7:1+i%3;ctx.strokeStyle=i%4?'#d6fffca1':'#03547ab0';ctx.stroke()
 }
 for(let i=0;i<54;i++){
  let u=(i*.618+t*1.7)%1,v=Math.sin(i*43.5),dx=v*140+u*118;
  let dy=-296+v*v*69-(1-v*v)*57+u*u*240-u*(172+Math.cos(i)*164);
  path([point(dx,dy),point(dx-8*(1-u),dy-18*(1-u))],i%4?'#ecffffb5':'#84eef6',1.4+(1-u)*2)
 }
 ctx.restore()
}
function dragonScene(f,screen){
 let t=f.age,p=screen(f.origin),u=sat(t/.65),d=(t-.49)*1540;
 let x=clamp(p.x,368,1220),y=592-u*211;
 let pose=t<.27?0:t<.61?1:t<.97?2:3;
 for(let dir of [-1,1]){
  if(d>0)breaker(p.x+dir*d,578,t,dir,1.17*sat(d/183));
  breaker(p.x+dir*Math.max(0,d-285),737,t,dir,.82*sat(t*4))
 }
 ctx.save();ctx.globalAlpha*=sat((1.95-t)*2.6);
 let turn=pose===2?(t-.61)*3.6-.55:0;
 let dive=sat((t-.97)*1.22);
 spiritSprite('tide',pose,x+dive*184,y+dive*dive*302,[379,431,504,598][pose]*sat(t*5),1,turn);
 ctx.restore();
 for(let i=0;i<81;i++){
  let v=(i*.618+t*.93)%1;
  ellipse(x+Math.cos(i*42)*(120+287*v),681-Math.sin(PI*v)*(i%6)*75,3,8,'#affdff')
 }
}
function showApparitions(){
 for(let f of visions){
  let alpha=sat(Math.min(f.age*7,(f.life-f.age)*3.35));
  ctx.save();ctx.globalAlpha=alpha;
  ctx.fillStyle=f.grand?'#06182533':'#06182523';ctx.fillRect(0,0,W,H);
  let screen=f.air?p=>point(p.x,p.y):toScreen;
  [phoenixScene,tigerScene,dragonScene][f.k](f,screen);
  if(f.age<1.2){
   ctx.globalAlpha*=sat((1.2-f.age)*3);ctx.translate(1421,duel?.trail?352:252);ctx.rotate(-.1);
   ctx.drawImage(black,-150,-60,300,120);textAt(spiritNames[f.k],0,0,46,['#ffbe55','#eecfff','#94fbff'][f.k])
  }
  ctx.restore()
 }
}
function counterFlow(m){
 let d=duel;
 if(guild.xp>=2){d.hp=Math.min(160,d.hp+12);impact(runner,'回风诀','#91ffb5',116)}
 d.riposte=.67;d.slowTime=.19;d.shock=8;runner.dir=Math.sign(m.x-runner.x)||runner.dir;
 d.effects.push({kind:'wind',x:runner.x,y:runner.y,end:point(m.x,m.y),life:.37,age:0,color:'#ffe38e'})
}
function taijiArt(d){
 let strong=d.riposte>0,t=strong?1-d.riposte/.67:1-d.guard/d.guardDuration;
 ctx.save();ctx.translate(runner.x,runner.y-5);
 ctx.globalAlpha=sat((1-t)*3);ctx.scale(1,.49);ctx.rotate(t*TAU+(strong?1.7:0));
 let r=strong?105+155*Math.sqrt(t):46+91*Math.sqrt(t);
 for(let j=0;j<2;j++){
  let c=j?'#fff4cf':'#10252b';
  ctx.beginPath();ctx.arc(0,0,r,-PI/2,PI/2);ctx.arc(0,r/2,r/2,PI/2,-PI/2);ctx.arc(0,-r/2,r/2,PI/2,-PI/2,true);ctx.fillStyle=c;ctx.fill();
  ellipse(0,r/2,r*.102,r*.102,j?ink:cream);
  ctx.rotate(PI)
 }
 for(let i=0;i<24;i++){
  ctx.rotate(TAU/24);ctx.beginPath();ctx.arc(0,0,r+11+i%3,i%2?.03:0,.22);
  ctx.lineWidth=i%2?5:9;ctx.strokeStyle=strong?'#ffcd52':'#55ffdb';ctx.stroke();
  if(strong)ellipse(r+34+82*t,0,28,4,'#fffabe')
 }
 ctx.restore()
}
function clash(m,color,heavy){
 let d=duel;
 for(let i=0;i<(heavy?17:8);i++){
  d.effects.push({x:m.x,y:m.y,life:rand(.16,.43),age:0,kind:'spark',a:rand(0,TAU),len:rand(45,heavy?199:105),color:i%2?color:'#fff2b2'})
 }
 if(heavy)d.effects.push({x:m.x,y:m.y,age:0,life:.53,kind:'crack',color})
}
function clashArt(f,t){
 ctx.save();ctx.translate(f.x,f.y-58);ctx.globalAlpha=1-t;
 if(f.kind==='spark'){
  ctx.rotate(f.a);let x=f.len*(1-(1-t)**2);
  path([point(x-23,0),point(x,3),point(x+14,0),point(x,-3)],f.color,0,true,true)
 }else{
  ctx.translate(0,58);ctx.scale(1,.46);
  for(let j=0;j<7;j++){
   ctx.rotate(2.4);let r=164*Math.sqrt(t);
   path([point(0,0),point(r*.36,6),point(r*.53,-6),point(r,4)],ink,3);
   ellipse(r,-Math.sin(t*PI)*77,6,10,'#825939')
  }
 }
 ctx.restore()
}
function heroEcho(d){
 let f=d.pose?d.move:-1;
 if(f===1||f===3||f===0){
  for(let i=3;i>0;i--){
   let p=point(runner.x-runner.dir*i*16,runner.y+4*i);
   ctx.save();ctx.globalAlpha=.21*d.pose/.35*(1-i*.2);
   fighterArt(f===1?1:0,p,114,runner.dir,f===1?24:0);ctx.restore()
  }
 }
}
