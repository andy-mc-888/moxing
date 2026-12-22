// 动作和判定共用时间轴，暂停时都停下。地面坐标只在绘制时转换。
let visions=[];
const spiritNames=['朱雀焚川','白虎惊蛰','青龙回澜'];
const poses={
 crags:[[0,0,766,503],[779,0,757,513],[0,520,762,504],[779,524,757,500]],
 wildprops:[[0,0,507,490],[520,0,494,488],[1031,0,505,494],[0,495,512,529],[516,490,501,534],[1032,520,504,504]],
 herbwalk:[[68,122,387,351],[535,77,406,392],[1053,42,387,425],[47,529,391,434],[543,529,393,434],[1016,484,431,435]],
 herbcrawl:[[76,39,404,357],[581,38,561,356],[1165,0,608,396],[0,442,677,400],[680,442,468,412],[1153,414,621,450]],
 crawlbeast:[[0,0,754,454],[776,0,760,454],[51,531,651,417],[712,531,804,417]],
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
// 喷口在帧内的 (6,191)。火舌沿喙与目标的连线展开，三个峰值与灼烧判定同步。
function flameJet(a,b,t){
 const spread=sat((t-.76)/.14)*sat((1.96-t)/.22);
 const len=Math.max(25,dist(a,b))*spread;
 const pulse=.5+.5*Math.cos((t-.94)*PI*6);
 const k=Math.floor(((t-.76)*3%1)*12);
 ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));
 const span=len*1.14,h=Math.min(span*.77,347);
 ctx.drawImage(imgs.birdFlame,...figures.birdFlame.rects[k],-span*6/352,-h*191/352,span,h);
 ctx.restore();
 halo(a.x,a.y,29,'#ffdb66c2');
 halo(b.x,b.y,(105+50*pulse)*spread,'#ff972c82')
}
function phoenixScene(f,screen){
 const t=f.age,u=1-(1-sat(t/.56))**3;
 const dir=f.fireSide??=(screen(f.at).x<W*.43?-1:1);
 const x=(dir>0?275:W-275)-dir*(1-u)*521,y=326+(1-u)*179+Math.sin(t*6)*8;
 const k=playFrame('vermilionFlight',t),w=442+44*u;
 const beak=point(x+dir*w*.444,y-w*(.166+.014*Math.cos(k*PI/8)));
 halo(x,y,281,'#ff66196b');
 drawFigure('vermilionFlight',k,x,y,w,dir,.5,.5);
 if(t>.52&&t<.78)halo(beak.x,beak.y,49*sat((t-.52)*5),'#fffbaada');
 if(t>=.76&&t<1.96){
  const goal=screen(f.at);if(!f.air)goal.y-=55;
  flameJet(beak,goal,t)
 }
}
function tigerScene(f,screen){
 let t=f.age,start=screen(f.origin),a=point(start.x,start.y-82),p=point(a.x-93,a.y);
 let size=sat(t*3.8)*sat((1.47-t)*2.4);
 halo(p.x,p.y,155*size,'#643f895e');
 drawFigure('tigerWind',playFrame('tigerWind',t),p.x,p.y,268*size,1,.5,.5);
 let line=[{...p,t:.25},...f.list.map((m,i)=>{let q=screen(m);return {x:q.x,y:q.y-(f.air?0:61),t:.65+.82*i/Math.max(1,f.list.length-1)}})];
 let end=line.at(-1);
 line.push({x:end.x+(end.x>800?514:-514),y:end.y-118,t:end.t+.45});
 for(let i=1;i<line.length;i++){
  let b=line[i],a=line[i-1];if(t<a.t)break;
  let u=sat((t-a.t)/(b.t-a.t)),v=unit(a,b),dir=v.x>=0?1:-1;
  let x=mix(a.x,b.x,u),y=mix(a.y,b.y,u)-102*Math.sin(PI*u);
  if(t-b.t<.4){
   ctx.save();ctx.globalAlpha*=sat(1-(t-b.t)/.4);
   ctx.beginPath();ctx.moveTo(a.x,a.y);
   ctx.quadraticCurveTo((a.x+x)*.5,(a.y+y)*.5-91,x,y);
   ctx.lineCap='round';
   for(const [w,c] of [[18,'#482b8859'],[7,'#b092ffa6'],[2,'#f7efff']]){
    ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke()
   }
   ctx.restore()
  }
  if(u<1){
   let w=425*sat((t-.23)*6);
   ctx.save();ctx.translate(x,y);ctx.rotate(v.y*dir*.27);
   drawFigure('tigerRun',playFrame('tigerRun',t-.25),0,0,w,dir,.5,.53);
   ctx.restore()
   break
  }
 }
 for(let mark of f.marks){
  let s=(t-mark.t)/.37;if(s>=1)continue;
  let {x,y}=screen(mark);if(!f.air)y-=60;
  halo(x,y,182*(1-s),'#e1bcffff');
  for(let j=-1;j<=1;j++){
   let dx=x+j*32;
   path([point(dx+77,y-104),point(dx-7,y-7),point(dx-87,y+114),point(dx+11,y+8)],'#fef6ff',2,true,true)
  }
 }
}
function breaker(x,y,t,dir,scale){
 if(scale<=0)return;
 const k=playFrame('riverBreak',t+(dir<0?.2:0));
 drawFigure('riverBreak',k,x,y,384*scale,dir,.74,.86)
}
function dragonScene(f,screen){
 const t=f.age,p=screen(f.origin),u=sat(t/.65),d=(t-.49)*1540;
 const x=clamp(p.x,362,1220),y=544-peakEase(u)*187;
 const dive=peakEase((t-.97)*1.22);
 ctx.save();ctx.globalAlpha*=sat((1.95-t)*2.6);
 ctx.translate(x+dive*184,y+dive*dive*302);ctx.rotate(-.18*(1-u)+dive*.63);
 drawFigure('azureRise',playFrame('azureRise',t),0,0,(390+112*u)*sat(t*4),1,.5,.5);
 ctx.restore();
 for(const dir of [-1,1]){
  if(d>0)breaker(p.x+dir*d,578,t,dir,1.17*sat(d/183));
  if(d>210)breaker(p.x+dir*(d-210),699,t+.18,dir,.73*sat((d-210)/200))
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
 ctx.globalAlpha=.49*sat((1-t)*3);ctx.scale(1,.375);ctx.rotate(t*TAU+(strong?1.7:0));
 let r=strong?82+135*Math.sqrt(t):43+62*Math.sqrt(t);
 for(let j=0;j<2;j++){
  let c=j?'#fff4cf':'#10252b';
  ctx.beginPath();ctx.arc(0,0,r,-PI/2,PI/2);ctx.arc(0,r/2,r/2,PI/2,-PI/2);ctx.arc(0,-r/2,r/2,PI/2,-PI/2,true);ctx.fillStyle=c;ctx.fill();
  ellipse(0,r/2,r*.102,r*.102,j?ink:cream);
  ctx.rotate(PI)
 }
 ctx.globalAlpha=sat((1-t)*3)*.83;
 for(let i=0;i<2;i++){
  ctx.rotate(PI);ctx.beginPath();ctx.arc(0,0,r+6,.18,2.93);
  ctx.lineWidth=3;ctx.strokeStyle=strong?'#e8b45f':'#b3efdf';ctx.stroke()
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
  for(let j=0;j<11;j++){
   ctx.rotate(2.4);let r=164*Math.sqrt(t);
   path([point(0,0),point(r*.36,6),point(r*.53,-6),point(r,4)],ink,4);
   ellipse(r,-Math.sin(t*PI)*77,8,13,'#825939')
  }
 }
 ctx.restore()
}
