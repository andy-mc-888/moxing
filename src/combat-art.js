// 一种颜色负责落在纸上的墨，一种负责锋尖。所有计时都来自战斗或演招本身。
const spiritInk=[['#b11c08','#ffbd44'],['#4f238a','#d4acff'],['#075574','#57f9ef']];
const qiInk=['#095866','#95fff1'],goldInk=['#952a0b','#ffd671'];
// 前后脚交替落地，只有疾跑时才在身后留下细长风痕。
function stepInk(h){
 const {x,y,step,stepX:dx,stepY:dy}=runner;
 if(!step||dx==null)return;
 const q=inkFX,run=keys.ShiftLeft||keys.ShiftRight;
 const angle=Math.atan2(-dy,-dx),t=step*2;
 for(let i=0;i<2;i++){
  const n=Math.floor(t)-i,u=(t-n)*.68;
  if(n<0||u>=1)continue;
  const r=h*.72*u,side=(n%2?1:-1)*h*.083;
  q.spray(x-dx*r-dy*side,y-dy*r+dx*side-3,u,angle,2.8,h*.42,2.7,19,run?8:4,'#61331c','#ffda91',.75,n%17)
 }
 if(!run)return;
 for(const sign of [-1,1]){
  const z=h*(.17+.036*Math.cos(step*TAU+sign));
  const c=point(x-dx*h*.2,y-dy*h*.2-h*.34);
  const a=flowPt(c,-dx*h*1.16-dy*sign*z,-dy*h*1.16+dx*sign*z+12);
  const b=flowPt(c,-dx*h*.82+dy*sign*z,-dy*h*.82-dx*sign*z-17);
  q.stroke(a,b,c,h*.079,'#7a3325','#ffecae',.76,step,sign+4,.7)
 }
}
function inkImpact(x,y,angle,u,size,palette,seed=1){
 const [lo,lit]=palette,q=inkFX,power=(1-u)**2;
 q.wash(x,y,size*.85,size*.48,angle,u,'#100f20',lo,power*.86,seed);
 q.star(x,y,size*(1.2-u),size*(.62-.46*u),angle-.28,lit,power*1.28);
 q.spray(x,y,.19+.81*u,angle,2.97,size*1.64,4.1,78,23,lo,lit,1,seed,9);
 q.spray(x,y,.14+.86*u,angle+PI,4.12,size*.85,2.6,93,14,'#151128','#ffebaf',.93,seed+.71,4);
}
function inkArc(a,b,t,seed,strength=1){
 const q=inkFX,alpha=1-t*t;
 q.bolt(a,b,t,seed,alpha,strength);
 q.star(b.x,b.y,128*(1-t),75*(1-t),-.37,'#8d59ff',alpha);
 q.glow(b.x,b.y,114,'#7a32e0',alpha*.72)
}
// 御风时沿真正的飞行历史采样，不把掉头前后的轨迹接成一条折线。
function flyingBrush(p){
 if(!wakeVisible(p))return;
 const form=rides[p.flight.index],tail=wakePoints(p);
 if(tail.length<3)return;
 const q=inkFX,jet=!!form.nozzles,boost=jetRush(p),dir=p.dir;
 const [lo,lit]=jet?[form.ink,form.light]:spiritInk[p.element];
 const a=tail.at(-1),m=tail[tail.length>>1],c=tail[0];
 const b=point(2*m.x-(a.x+c.x)*.5,2*m.y-(a.y+c.y)*.5);
 const size=(jet?24+7*p.flight.throttle:18)+boost*18;
 const wave=Math.sin(elapsed*6)*8;
 q.stroke(a,b,c,size,form.ink,jet?lit:'#e0ad78',.86,elapsed,21,.25);
 q.stroke(flowPt(a,0,16+wave),flowPt(b,0,-12-wave),c,size*.52,lo,lit,.83,elapsed,9);
 q.stroke(flowPt(a,0,-9),flowPt(b,0,14+wave),c,size*.16,'#ffb762','#fffacf',.81,elapsed,13);
 if(!q.reduced){
  const now=elapsed*1.8;
  for(let j=0;j<2;j++){
   const t=(now+j*.5)%1;
   q.spray(m.x,m.y,t,dir>0?PI:0,.57,118,2.35,-27,8,lo,lit,.84,j+Math.floor(now+j*.5))
  }
 }
}
function missileArt(b){
 const q=inkFX,s=Math.hypot(b.vx,b.vy)||1;
 const enemy=b.enemy,k=b.k,l=enemy?55:b.heavy?177:b.ally?79:117;
 const dx=b.vx/s,dy=b.vy/s;
 const [lo,lit]=enemy?['#241126',b.orb!=null?flightBeastColors[b.orb]:'#e966ff']:spiritInk[k];
 const a=point(b.x-dx*l,b.y-dy*l);
 const bend=Math.sin(b.life*18)*(enemy?6:13);
 const mid=point(b.x-dx*l*.47+dy*bend,b.y-dy*l*.47-dx*bend);
 q.stroke(a,mid,b,b.heavy?23:enemy?12:14,lo,lit,enemy?.6:.98,b.life,11);
 if(!enemy){
  if(k===1&&b.heavy)q.bolt(a,b,b.life,3,.82,.66);
  else if(k===0)q.spray(b.x,b.y,.42,Math.atan2(-dy,-dx),.45,l*1.43,2.6,-47,7,lo,lit,.83,7);
  else if(k===2)q.stroke(flowPt(a,0,15),flowPt(mid,0,-25),b,6,'#087381','#d7fffa',.87,b.life,7);
  q.star(b.x,b.y,b.heavy?78:44,b.heavy?36:19,Math.atan2(dy,dx),lit,.78)
 }
}
function sealingInk(s){
 const q=inkFX,t=5-s.t,opacity=sat(s.t*2),u=sat(t/.55);
 if(s.circle){
  const pts=s.pts,lens=s.lengths;
  // 按画出的实际周长匀速运笔，即使手绘采样点有疏有密，金光也不跳帧。
  for(let j=0;j<2;j++){
   const arc=((q.reduced?0:t*.57)+j*.5)%1*lens.at(-1);
   const i=lens.findIndex(len=>len>=arc),prev=lens[i-1]||0;
   const p=flowMix(pts[i],pts[(i+1)%pts.length],(arc-prev)/(lens[i]-prev||1));
   q.glow(p.x,p.y,73,'#ffa32d',opacity);
   q.star(p.x,p.y,53,53,t*2,'#ffbb3d',opacity)
  }
  if(u<1){
   q.ring(s.x,s.y,flowOut(u)*Math.min(lens.at(-1)/TAU,180),.96,u*3,'#a02c18','#ffdb63',1-u*u);
   q.spray(s.x,s.y,u,-1.57,5.8,157,4,89,26,'#8d3116','#ffec8a',1,13)
  }
  return
 }
 const {a,b}=s,mid=flowMix(a,b,.5);
 q.stroke(a,mid,b,63,'#0a1524','#f8c460',opacity,t,7,.48);
 for(const e of [a,b]){
  const p=flowMix(e,mid,(t*1.56)%1);
  q.glow(p.x,p.y,71,'#ffe07c',opacity);
  q.star(e.x,e.y,67,65,t,'#ffc14a',opacity);
  q.spray(e.x,e.y,u,-1.57,4.83,137,4,89,22,'#3d2f1a','#fff399',opacity,9)
 }
}
function airBrushwork(){
 if(!inkFX.begin())return;
 flyingBrush(hero);
 jetLight(hero);
 for(let b of bolts)missileArt(b);
 if(!lightPlay.active)for(let m of mobs)if(m.burn>0)inkFX.fire(m.x,m.y+38,m.boss?86:43,117,m.age,'#d52c0d',sat(m.burn*3));
 if(hero.cd>.045){
  const tip=windTip(),[lo,lit]=spiritInk[hero.element],s=(hero.cd-.045)/.13;
  inkFX.star(tip.x,tip.y,hero.combo?47:82,hero.combo?28:43,hero.pitch-.14,lit,s);
  inkFX.spray(tip.x,tip.y,1-s,hero.dir===1?0:PI,1.61,83,2.7,21,8,lo,lit,.77,hero.combo)
 }
 if(wall)sealingInk(wall);
 if(drawing?.length){
  const p=drawing.at(-1);
  inkFX.star(p.x,p.y,41,34,clock,'#eb6b23',1)
 }
 inkFX.flush()
}
function flightEffect(e,u){
 const q=inkFX,{x,y,c,r}=e;
 if(e.type==='swish'){
  const b=e.nodes[0],a=point(x,y),mid=flowMix(a,b,.5),angle=Math.atan2(b.y-y,b.x-x);
  const [low,lit]=spiritInk[c];
  for(const side of [-1,1]){
   const offset=side*81*(1-u),cx=-Math.sin(angle)*offset,cy=Math.cos(angle)*offset;
   q.stroke(flowPt(a,cx*.31,cy*.31),flowPt(mid,cx,cy),b,side<0?38:23,low,lit,1-u*u,u,side+2,.86,u,1)
  }
  q.spray(x,y,u,angle,.6,dist(a,b)*1.45,3.6,53,26,low,lit,1,11,16);
  q.star(b.x,b.y,103,41,angle-.32,lit,(1-u)**2)
 }else if(e.type==='spray'){
  q.spray(x,y,u,-PI/2,5.88,e.speed*.36,r*.54,117,e.count,'#1c1622',c,1,e.seed);
 }else if(e.type==='ring'){
  q.ring(x,y,r*flowOut(u),.69,3*u,c,'#fff5cb',1-u*u,1.16-.65*u)
 }else if(e.type==='arc'&&!lightPlay.active)inkArc(e,e.nodes.at(-1),u,9);
 else if(e.type==='impact')inkImpact(x,y,e.angle,u,r,spiritInk[c]||goldInk,e.seed);
}
// 三重泼墨从起笔处散开，先掠过天幕，再落雷、回潮。原画和笔浪均在人物后方。
function splash(){
 const {age:t,x,y,dir,k}=ult,q=inkFX;
 const fade=flowFade(t,2.38,.18,.41),[lo,lit]=spiritInk[k];
 ctx.save();
 ctx.globalAlpha=fade;
 const shade=ctx.createRadialGradient(x,y,35,x,y,1020);
 shade.addColorStop(0,'#09122082');shade.addColorStop(1,'#081327d7');
 ctx.fillStyle=shade;ctx.fillRect(-36,-36,W+72,H+72);
 ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
 const span=flowOut(t/.87),shift=flowOut((t-.65)/1.73);
 ctx.globalAlpha*=.82*(1-peakEase((t-1.04)/.92));
 ctx.drawImage(prepared(imgs.burst),shift*628,-451,1520*span,873);
 ctx.restore();
 if(q.begin()){
  q.wash(x,y,639,361,-.18*dir,t,'#060a17',lo,.94,11);
  // 为正中的召灵与射弹留白。主笔先沉后扬，另外两笔沿同一方向收锋。
  const up=k===0?-1:1;
  for(let i=0;i<3;i++){
   const z=(t-i*.104)*.92;
   if(z<=0||z>1.36)continue;
   const sign=(i===2?-1:1)*up,reach=[1475,1194,1230][i]*dir;
   const start=point(x-48*dir,y+sign*17);
   const bend=point(x+reach*(i===2?.24:.37),y+sign*[513,489,381][i]);
   const tip=point(x+reach,y+sign*[-431,-211,294][i]);
   const tail=peakEase((z-.32)/.99),head=flowOut(z*1.46);
   const alpha=flowFade(z,1.33,.13,.41);
   const p=flowCurve(start,bend,tip,head);
   const width=[172,82,105][i];
   q.stroke(start,bend,tip,width,'#040810','#383542',alpha,t,i*9,.19,tail,head);
   q.stroke(flowPt(start,0,19*sign),flowPt(bend,0,-67*sign),tip,width*.36,lo,lit,alpha*.93,t,i*7,.93,tail,head);
   q.stroke(flowPt(start,0,-32*sign),flowPt(bend,0,88*sign),tip,16,'#9b461b','#ffd580',alpha*.89,t,2+i,.93,tail,head);
   q.spray(p.x,p.y,z*.68,dir>0?PI:0,2.33,305,6.4,105,29,'#0d111b',i?lit:'#ffdb98',.96,i,11)
  }
  for(let j=0;j<3;j++){
   const u=(t-[.08,1.54,1.91][j])/[.87,.49,.48][j];
   if(u<0||u>=1)continue;
   const [low,light]=spiritInk[j?j:k],r=64+flowOut(u)*1130;
   q.ring(x,y,r,.46,t*4,low,light,(1-u)*.85,1.34);
   q.spray(x,y,u,dir>0?0:PI,2.39,1020,5,192,32,lo,light,1,17+j,17)
  }
  q.flush()
 }
 ctx.restore()
}
function floodSignature(){
 const {age:t,dir,k}=ult;
 const a=flowFade(t,1.76,.13,.45);
 if(!a)return;
 ctx.save();ctx.globalAlpha=a;
 ctx.translate((dir>0?208:1392)-dir*83*(1-flowOut(t/.26)),203);
 ctx.rotate(-.08);
 ctx.drawImage(black,-210,-72,420,157);
 textAt('泼墨',-18,-4,86,'#ffedb7','center','wild');
 ctx.drawImage(portRed,67,-47,62,94);
 textAt('三',98,-18,25);textAt('灵',98,12,25);
 textAt(spiritNames[k],-11,49,25,spiritInk[k][1]);
 ctx.restore()
}

// 下面三种召灵笔墨只在场景光影关闭时使用。姿势、落点和绘制分流统一在 spectacle.js。
function phoenixLight(f,beak,goal,x,y,dir){
 const t=f.age,q=inkFX;
 if(!q.begin())return;
 const {start,end,hits}=phoenixBreath;
 q.wash(x,y,457,363,-.3*dir,t,'#3e121b','#ab2615',.94,7);
 q.glow(x+dir*35,y,349,'#ff751a',.63);
 const v=sat((t-.22)/.61);
 q.ring(x,y,203*v,.91,-t,'#af3113','#ffd370',.71*(1-sat((t-hits[1])/.63)),.48);
 for(let i=0;i<3;i++){
  const s=(t*1.56+i/3)%1;
  q.spray(x,y+82,s,-1.54,3.41,330,3.2,-94,23,'#aa3413','#ffd968',.91,i)
 }
 if(t>.44&&t<end){
  const power=flowFade(t-.44,end-.44,.28,.19);
  q.star(beak.x,beak.y,84,45,t*.66,'#ffb522',power);
  if(t>start){
   const mid=flowMix(beak,goal,.52),arrive=sat((t-start)/(hits[0]-start));
   q.stroke(beak,flowPt(mid,0,-41),goal,86,'#b52113','#ffcc41',power*.81,3*t,13,.83,0,arrive);
   for(const [j,hit] of hits.entries()){
    const u=(t-hit)/.52;
    if(u<0||u>=1)continue;
    const a=1-u*u;
    q.wash(goal.x,goal.y,251,164,0,u,'#461529','#ec2906',a*.75,j);
    q.fire(goal.x,goal.y+35,84*a,242*(1-u),t,'#ff3d05',a);
    q.spray(goal.x,goal.y,u,-1.6,4.9,267,5.7,141,31,'#b91a0f','#ffc539',.99,8+j,8);
    q.star(goal.x,goal.y,156*a,69*a,-.16,'#ff9c1f',a)
   }
  }
 }
 q.flush()
}
function tideLight(f,p,x,y,d){
 const q=inkFX,t=f.age;
 if(!q.begin())return;
 const a=flowFade(t,1.96,.27,.57);
 q.wash(x,y,565,364,.04,t,'#051629','#147582',.9*a,67);
 q.glow(x,y-47,364,'#0fb1c6',.77*a);
 q.ring(x,y-31,186*flowOut(t/.66),.94,t*1.62,'#0b7794','#bafffa',.8*a,.67);
 for(let j=0;j<3;j++){
  const u=sat((t-j*.09)*1.27);
  q.ring(p.x,565+j*32,105+410*u,.2,t*3+j,'#034769','#c2ffff',.92*(1-u))
 }
 if(d>0)for(const dir of [-1,1]){
  const dx=p.x+d*dir;
  if(dx<-590||dx>W+590)continue;
  const amp=sat(d/178);
  q.wash(dx-dir*114,546,406,182,.1*dir,t,'#052450','#008486',.82*amp,4);
  for(let i=0;i<4;i++){
   const s=(t*2.3+i*.25)%1;
   q.spray(dx-dir*(66+57*i),424+36*i,s,dir>0?-1.02:-2.12,2.35,169+19*i,4.6,162,20,'#1789a2','#edffff',amp,40+i);
   q.stroke(point(dx-dir*533,598+i*24),point(dx-dir*251,682-i*50),point(dx+dir*33,439+i*38),43-5*i,'#067a9c','#adffff',.9*amp,t,i)
  }
 }
 q.flush()
}
function thunderPounce(f,line){
 const q=inkFX,t=f.age;
 if(!q.begin())return;
 for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i],u=sat((t-a.t)/(b.t-a.t));
  if(t<a.t||t-b.t>.42)continue;
  const power=sat(1-(t-b.t)/.42);
  const mid=flowPt(flowMix(a,b,.5),0,-204),p=flowCurve(a,mid,b,u);
  q.wash(p.x,p.y,297,152,0,t,'#1d0b29','#65249d',.8*power,i);
  q.stroke(a,mid,b,61,'#281844','#dcc6ff',power,t,i,.8,0,u);
  q.stroke(flowPt(a,0,-23),flowPt(mid,0,65),b,19,'#482096','#fff7ff',power,t,i+2,.91,0,u);
  q.spray(p.x,p.y,t*3%1,p.x>a.x?PI:0,1.91,219,3.8,76,21,'#4c2376','#e0bcff',power,i,8)
 }
 for(let i=0;i<f.marks.length;i++){
  const s=(t-f.marks[i].t)/.37;
  if(s>=1)continue;
  const {x,y}=line[i+1];
  for(let j=-1;j<=1;j++){
   let dx=x+j*41;
   q.stroke(point(dx+112,y-133),point(dx-19,y-14),point(dx-83,y+129),24,'#823ee5','#fffacc',1-s*s,t,j+3,1,s*.83,flowOut(.45+s))
  }
  q.star(x,y,184,106,-.67,'#c47bff',1-s);
  q.spray(x,y,s,1.92,3.31,227,4.7,47,26,'#422891','#e6b6ff',.97,11+i,9)
 }
 q.flush()
}

// 第七格相对脚底的坐标依次为踢、拳、掌、踏风。坐标与 figures.js 中的原画枢轴一致。
const strikeTips=[[51,97],[61,91],[44,91],[60,100]];
function swingArt(f,u){
 const {x,y,dir:d,swing:i}=f,q=inkFX;
 const [dx,dy]=strikeTips[i],a=point(x+dx*d,y-dy);
 const [lo,lit]=i===3?qiInk:i===2?goldInk:['#402025','#ffe5a4'];
 const weight=f.heavy?1.36:1,alpha=(1-u*u)*(f.landed?.97:.68);
 const sweep=flowOut(u*1.87);
 const tip=sat(.43+1.75*u);
 const fade=sat((u-.18)*1.18);
 // 踢出的风向上挑，直拳贴着拳锋穿过落点，推掌向两侧翻开。
 if(i===0||i===3){
  const start=flowPt(a,-d*112,84),end=flowPt(a,d*(71+sweep*28),-59);
  const mid=flowPt(a,d*128,27);
  q.stroke(start,mid,end,41,lo,lit,alpha,u,3,1,fade,tip);
  q.stroke(flowPt(start,-d*43),flowPt(mid,d*56,21),end,13,lo,lit,alpha,u,6,1,fade,tip)
 }else if(i===1){
  const s=flowPt(a,-76*d,28),mid=flowPt(a,12*d,-8);
  const end=flowPt(a,(f.landed?127:82)*d,14);
  q.stroke(s,mid,end,26,lo,lit,alpha,u,7,1,fade,tip);
  q.stroke(flowPt(s,12*d,-52),flowPt(mid,0,18),end,9,'#a45116','#ffecaa',alpha,u,12,.87,fade,tip)
 }else{
  const r=(45+87*sweep)*weight,center=flowPt(a,(-35+71*sweep)*d,17);
  for(let j=0;j<3;j++){
   const extent=r*(.56+.16*j);
   const top=flowPt(center,-extent*.32*d,-extent),bottom=flowPt(center,-extent*.41*d,extent);
   q.stroke(bottom,flowPt(center,(.9+j*.25)*extent*d,2),top,j===1?36*weight:9,lo,lit,alpha,u,j*8,1,fade,tip)
  }
 }
 if(f.landed)q.star(a.x,a.y,61*weight,26*weight,-.06*d,lit,alpha*.73)
}
function postureArt(d){
 const q=inkFX,{x,y,dir}=runner;
 if(!q.begin())return;
 if(!q.reduced&&!d.pose&&!d.guard&&!d.riposte)stepInk(128);
 if(d.palm){
  const u=1-d.palm.t/d.palm.delay;
  q.glow(x+dir*34,y-84,d.palm.i===1?91:52,'#ff9518',.77*u);
  if(d.palm.i===1)q.ring(x,y-7,75+38*(1-u),.29,2*u,'#a63d13','#ffdb66',.85)
 }
 if(d.guard||d.riposte){
  const strong=d.riposte>0,t=strong?1-d.riposte/.67:1-d.guard/d.guardDuration;
  const a=sat((1-t)*4);
  q.wash(x,y-66,174,172,-.2,t,'#081e2d','#16b5aa',a*.82,9);
  q.ring(x,y-62,75+10*Math.sin(t*PI),.99,t*3,'#008481','#acffcc',a,1.1);
  q.ring(x,y-3,74+flowOut(t)*(strong?165:56),.37,t*5,'#096373','#fff3bb',a);
  if(strong){
   q.spray(x,y-32,t,-PI/2,4.92,233,4,168,25,'#167263','#bcffee',1,86,6);
   q.star(x+dir*48,y-74,91,42,-.38*dir,'#ffe882',a)
  }
 }
 for(const m of d.foes){
  if(!m.hp||!m.wind||m.wind<=0)continue;
  const a=m.aim,t=1-m.wind/m.totalWind;
  q.ring(a.x,a.y,m.radius,.78,1.8*t,'#921318','#ff8346',.76,.78);
  q.glow(m.x+m.dir*41,m.y-77,52+45*t,'#ed4323',.16+t*.49)
 }
 for(const f of d.effects)if(f.kind==='wind'){
  const a=flowPt(f,0,-54),b=flowPt(f.end,0,-61),u=f.age/f.life,mid=flowMix(a,b,.53);
  q.stroke(a,flowPt(mid,0,-61),b,54,'#0c292d','#b5ffef',1-u,u,4,.64,u,1);
  q.stroke(flowPt(a,0,-43),flowPt(mid,0,61),b,19,'#0e9d9d','#fafff9',1-u*u,u,11,1,u,1);
  q.spray(a.x,a.y,u,Math.atan2(b.y-a.y,b.x-a.x),.79,dist(a,b),3.9,34,21,'#0d3034','#91ffec',1-u,16,11)
 }
 q.flush()
}
function duelStrikes(d){
 const q=inkFX;
 if(!d.effects.length||!q.begin())return;
 for(const f of d.effects){
  const u=f.age/f.life,{x,y}=f;
  if(f.kind==='contact'){
   inkImpact(x,y,f.angle,u,f.size,f.palette,f.seed);
   if(f.heavy)q.ring(x,f.floor,16+139*flowOut(u),.32,u*3,'#44212a','#ffb848',.92*(1-u));
  }else if(f.kind==='block'){
   q.ring(x,y,47+u*42,.94,-3*u,'#a76618','#ffec91',1-u,1.36);
   q.spray(x,y,u,f.angle+PI,2.25,117,3.8,118,19,'#52240c','#ffc858',1,23)
  }else if(f.kind==='bolt'){
   if(!lightPlay.active)inkArc(point(x-47,y-411),point(x,y-60),u,9,1.12)
  }else if(f.kind==='arc'&&f.swing!=null){
   swingArt(f,u)
  }else if(f.r>0&&f.kind!=='arc'){
   q.ring(x,y-9,flowOut(u)*f.r,f.kind==='shock'?.72:.42,3.7*u,f.kind==='shock'?'#be230c':'#184854',f.color,1-u*u,1.04);
   if(f.label==='破架')q.spray(x,y-72,u,-PI/2,5.91,231,4.4,237,22,'#8e3712','#ffd668',1,5,11)
  }
 }
 q.flush()
}
// 反馈向交手双方的外侧漂移，为提示和血条留出正上方。
function duelCaptions(d,placed){
 for(let i=d.effects.length-1;i>=0;i--){
  const f=d.effects[i];
  if(!f.label)continue;
  const t=f.age/f.life,damage=f.label.startsWith('−');
  const size=(damage?29:f.r?34:27)+Math.round(7*(1-flowOut(t*5)));
  const half=size*(damage?.34:.5)*f.label.length;
  const side=f.side||0;
  const px=f.rising?.x??f.x,py=f.rising?f.rising.y-(f.rising.lift||0):f.y;
  let start=px+side*(116+21*flowOut(t*2));
  if(start<camera.x+half||start>camera.x+W/camera.z-half)start=px-side*114;
  const {x,y}=battleLabel(placed,start,py-(side?102:196)-42*flowOut(t),half);
  ctx.save();ctx.globalAlpha=1-peakEase((t-.55)/.45);ctx.font=size+'px brush';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=5;ctx.strokeStyle='#21131b';
  ctx.strokeText(f.label,x,y);textAt(f.label,x,y,size,f.color);ctx.restore()
 }
}
// 所有传承共用演招的时间表，兽影背后的笔触按绝学的运动方向分组。
function summonAura(f,spirit){
 const {i,age:t,dir,hero}=f,{x,y,strength:a,size}=spirit;
 const [lit,low]=flowPalettes[i],q=inkFX;
 const rush=[0,6,7,8,10,14].includes(i);
 q.wash(x,y,size*1.82,size*1.19,-dir*.18,t,'#070f23',low,a*.93,i);
 if(rush){
  for(let j=0;j<3;j++){
   const wind=spirit.face;
   q.stroke(point(x-wind*(436-j*49),y-131+j*63),point(x-wind*154,y+90-Math.sin(j+t*7)*68),point(x+wind*61,y-16+j*10),j===0?62:17,low,lit,a*.69,t*2,j,.7)
  }
 }else{
  q.ring(x,y,size*.53,.97,-t*1.63,low,lit,a*.78,.55);
  q.spray(x,y+73,t*.85%1,-1.57,5.73,size,2.9,-123,26,low,lit,a*.88,i)
 }
 // 火印和天雷先在目标处积蓄，磅礴的焰浪和雷光在击中时接手。
 if(i===9||i===11||i===3){
  const hot=flowFade(t,f.last+.52,.21,.39);
  q.wash(hero.x+dir*215,hero.y,509,117,0,t,'#571129','#ec411b',hot*.87,9);
  q.spray(hero.x+dir*299,hero.y,t*1.6%1,-PI/2,2.53,249,4.2,-84,29,'#bd2316','#ffb23c',hot,11)
 }
 if(i===5||i===16){
  for(const target of f.targets){
   const dt=(f.times[f.beat]??-1)-t;
   if(dt<=0||dt>.29)continue;
   q.wash(target.x,target.y-245,169,372,0,t,'#0a183e',low,.77*(1-dt/.29),17);
   q.glow(target.x,target.y-259,186,low,.91*(1-dt/.29))
  }
 }
}
