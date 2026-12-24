// 存档只记已点亮的地点。第 0 组是四城和驿道，后面按山号分组，落点始终取自当前路网。
const roadMarks=towns.map((town,slot)=>({
 group:0,slot,name:town.name,p:point(800,559),map:nodes[slot],town:true
}));
for(let [name,p,r=96] of [
 ['十字驿',stallPoint,105],['北岭驿',roadPoints.get('801,216')],['西岔口',roadPoints.get('331,437')],
 ['东岔口',roadPoints.get('1248,433')],['南桥驿',roadPoints.get('798,673')],
 ['云津渡',entrances[4]],['灯河渡',entrances[5]]
]){
 roadMarks.push({group:0,slot:roadMarks.length,name,p,map:p,r})
}
function mountainMarks(s){
 return [
  ['山脚',s.base,234],['歇脚亭',s.rest,261],['飞瀑栈道',s.fall,206],
  ['藏珍径',s.tip,153],['山门',s.gate,209],['峰顶',s.peak,152]
 ].map(([name,p,r],slot)=>({group:s.i+1,slot,name,p,r}))
}
const markKnown=a=>!!(guild.waymarks[a.group]&(1<<a.slot));
const markName=a=>a.group?mountainNames[a.group-1]+' · '+a.name:a.name;
function atMark(a){
 if(!a.group)return !duel&&(a.town?!outside&&city===a.slot:outside&&dist(runner,a.p)<a.r);
 let t=duel?.trail;
 return !!t&&(t.arrival?.mark===a||dist(runner,a.p)<a.r)
}

function restoreWaymarks(){
 wayFlash=null;
 let marks=guild.waymarks;
 // 旧版没有逐个路口的记录。以确实留下的城市、经商、踏访、开匣及登顶记录补齐。
 if(!marks[0]){
  marks[0]=1;
  for(let i=0;i<towns.length;i++)if(completed(i)||guild.boards[i])marks[0]|=1<<i;
  if(guild.shop)marks[0]|=1<<4;
  for(let i=0;i<18;i++){
   let bit=1<<i;
   if((guild.seen|guild.won|guild.crowned|guild.chests|guild.peakArts)&bit)marks[i+1]|=1;
   if(guild.chests&bit)marks[i+1]|=1<<3;
   if(guild.crowned&bit)marks[i+1]|=1<<5
  }
  marks[0]|=1<<city;saveGuild()
 }else lightWaymark(roadMarks[city],false)
}
function lightWaymark(a,announce=true){
 if(markKnown(a))return;
 guild.waymarks[a.group]|=1<<a.slot;
 saveGuild();
 if(announce)wayArrival(a,false)
}
function checkWaymarks(list){
 for(let a of list){
  if(!a.town&&!markKnown(a)&&dist(runner,a.p)<a.r)lightWaymark(a)
 }
}
function travelBlock(a){
 if(!markKnown(a))return '首次到达后点亮';
 if(atMark(a))return '已在此处';
 if(errand&&!a.group)return '先完成或放弃当前委托';
 if(duel){
  if(!duel.trail||!duel.hp||duel.prisoners.length||guild.pendingPeaks)return '请先结束当前事件';
  if(duel.foes.some(m=>m.hp&&m.alert)||duel.rings.length||duel.peakHazards?.length)return '先击退敌人或脱离战斗';
  if(duel.peakCast||duel.palm||duel.echo||visions.length)return '招式收势后可传送'
 }
 return ''
}
// 即使落地不动，药灵也会游走。按整段活动范围保留采集距离。
function nearHerbPath(h,q){
 let x=h.x0-herbDriftX*Math.sin(h.phase);
 let dx=Math.max(0,Math.abs(q.x-x)-herbDriftX);
 let dy=Math.max(0,Math.abs(q.y-h.y0)-herbDriftY);
 return Math.hypot(dx,dy)<herbReach+5
}
// 按由近到远的顺序检查同一条山道的路面，避开敌人的巡逻范围，优先落在路中央。
function mountainLanding(d,a){
 let s=summits[a.group-1],p=a.p;
 let ways=p===s.tip?[s.spur]:p===s.fall?[s.outer]:s.legs.filter(w=>w.chain[0]===p||w.chain.at(-1)===p);
 let pack=d.trail.packs[s.i].filter(m=>m.hp),plants=d.herbs.filter(h=>!h.taken&&h.peak===s.i);
 for(let r=0;r<=1200;r+=32){
  let best,offset=Infinity,steps=Math.max(1,Math.ceil(TAU*r/36));
  for(let j=0;j<steps;j++){
   let angle=j*TAU/steps,q=point(p.x+r*Math.cos(angle),p.y+r*Math.sin(angle));
   if(pack.some(m=>dist(m,q)<(m.peakBoss?410:356)||dist(m.den,q)<(m.peakBoss?482:418)))continue;
   let f=ridgeFoot(q);
   if(!f||!ways.includes(f.e.way)||f.d>f.e.r-30||f.d>=offset)continue;
   if(insidePavilion(q)||dist(s.tip,q)<86||plants.some(h=>nearHerbPath(h,q)))continue;
   best=q;offset=f.d
  }
  if(best)return best
 }
}
function landOnMountain(d,a){
 let t=d.trail,p=mountainLanding(d,a);
 if(!p)return false;
 t.arrival={mark:a,p};
 t.goal=t.lastCheck=null;t.route=[];t.timer=0;
 d.effects=[];d.shock=0;d.banner=0;d.helper=null;
 Object.assign(runner,point(p.x,p.y),{dir:Math.sign(a.p.x-p.x)||1});shenGait.reset();
 rangeTick(d,0);wayArrival(a,true);
 return true
}
function travelByMark(a){
 if(overlay!=='waymap'||travelBlock(a))return;
 clearRoute();closePanel();sparks=[];
 if(a.group){
  if(!duel)startDuel(false,{kind:0,name:titles[0],level:0},a);
  else if(!landOnMountain(duel,a))noticeTrail('此处暂时无法安全落脚，请换一个传送点')
 }else{
  if(duel)exitDuel();
  if(a.town)enterTown(a.slot,a.p);
  else{outside=true;positionAt(roadFoot(a.p).q)}
  wayArrival(a,true)
 }
 $('portNav').hidden=!!duel;
 paintPort()
}
// 点亮时升起一枚玉印。传送时墨迹由内向外散开，行走和按键不必等待动画。
let wayFlash=null;
function wayArrival(a,travel){
 wayFlash={a,travel,start:clock,p:point(runner.x,runner.y)};
 tone(travel?196:392,.55,.045,587,'sine');
 tone(784,.69,.035,988,'sine',.095);tone(1175,.78,.018,1320,'sine',.21)
}
function wayJewel(x,y,r,lit=true){
 ctx.save();ctx.translate(x,y);
 let shade=lit?'#0c5e59':'#35393e',edge=lit?'#9dfce3':'#c8c5b9';
 path([point(0,-r*1.31),point(.94*r,0),point(0,r*1.31),point(-.94*r,0)],shade,0,true,true);
 path([point(0,-r*1.31),point(.94*r,0),point(0,r*1.31),point(-.94*r,0)],edge,2,true);
 if(lit){
  halo(0,0,r*1.62,'#44ffdc99');
  starLight(0,0,r*.86,'#fffad6')
 }else{
  ctx.strokeStyle=edge;ctx.lineWidth=1.9;
  ctx.beginPath();ctx.arc(0,-r*.11,r*.23,PI,TAU);ctx.stroke();
  ctx.fillStyle=edge;ctx.fillRect(-r*.31,-r*.1,r*.62,r*.44)
 }
 ctx.restore()
}
function drawWaymark(a,z){
 let p=a.p,lit=markKnown(a),t=clock+a.slot;
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(z,z*.37);
 let size=lit?75:56;
 ellipse(0,0,size,size,lit?'#073f44a3':'#432a2249');
 ellipse(0,0,size,size,'#fff4b7ac',3);
 if(lit){
  halo(0,0,size*1.44,'#38e6bca8');
  peakWheel(0,0,size,t*2,'#9ffff4');
  ellipse(0,0,47,47,'#e9ffdc',2)
 }
 ctx.restore();
 if(!lit||dist(runner,p)<100||a.town)return;
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(z,z);
 for(let j=0;j<9;j++){
  let k=(clock*.55+j*.618)%1;
  ellipse(Math.sin(j*29+t)*47,-93*k,1+j%2,3,'#d3fff3')
 }
 wayJewel(0,-57+8*Math.sin(2*t),16);
 ctx.restore()
}
function paintWayArrival(){
 let e=wayFlash;
 if(!e)return;
 let t=clock-e.start;
 if(t>2.35){wayFlash=null;return}
 let p=toScreen(e.p),jump=e.travel;
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 if(t<1.18){
  let u=t/1.18,r=(jump?186:114)*flowOut(u*1.42);
  ctx.save();ctx.translate(p.x,p.y);ctx.globalAlpha=1-peakEase((u-.43)/.57);
  if(!inkFX.reduced&&inkFX.begin()){
   const q=inkFX;
   q.ring(0,0,r*1.21,.37,t*3,'#075057','#affff3',.93,.7);
   q.glow(0,-27,139,'#0fb8b4',.73*(1-u));
   q.spray(0,-9,u,-PI/2,2.66,jump?261:132,3.6,-49,28,'#1a666d','#ffe8a7',1,8,11);
   if(jump)for(const side of [-1,1]){
    const tip=point(side*26,-296);
    q.stroke(point(-side*121,5),point(side*197,-63),tip,42,'#0e6a75','#a8ffee',.94,t,side+5,.94,u*.83,flowOut(u*1.92))
   }
   q.flush()
  }
  peakWheel(0,0,r,t*5,'#affff3',.36);
  halo(0,-52,97+119*u,'#55fbd7a2');
  for(let j=0;j<(inkFX.ready?7:jump?33:16);j++){
   let a=j*2.4+u*3.1,h=(73+8*(j%24))*u;
   let x=Math.cos(a)*r*.83,y=Math.sin(a)*r*.26-h;
   path([point(x,y+22*(1-u)),point(x,y)],j%2?'#9bfde5ad':'#ffe5a6ce',2);
   if(!(j%4))starLight(x,y,9*(1-u))
  }
  wayJewel(0,-114-72*flowOut(u),22);ctx.restore()
 }
 let locked=duel?.foes.some(m=>m.alert&&m.hp);
 let label=(jump?'已传送  ·  ':'点亮传送点  ·  ')+markName(e.a);
 let town=!duel&&!outside,x=town?324:800,y=town?724:locked?631:duel?177:168;
 if(!duel&&errand||duel?.rings.length){ctx.restore();return}
 ctx.globalAlpha=flowFade(t,2.35,.12,.51);
 ctx.drawImage(black,x-302,y-39,604,78);
 textAt(label,x,y,27,'#c3ffeb');ctx.restore()
}
