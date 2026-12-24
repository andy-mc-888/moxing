let duel=null;
const moves=['连拳','重击','卸势','踏风','震雷','回春','泼墨'];
const moveKeys=['左键','右键','E','1','2','3','4'];
const intervals=[.28,.85,1.65,3.4,5.6,10,13];
const moveColors=['#ffe3a0','#ff9945','#60ffec','#97fafa','#ddafff','#72ffae','#ffc561'];
const threats=['守住稻种','夺回收条','拦下接应的盗伙','护住药材','守住头春茶','守住藏经阁','保卫关桥','夺回家书','击退探子','护住引路灯','捉拿伪令使','掩护戏班','保住借种名册','解救窑工','护住桥碑','救出纤夫','击退茶盗','应对雪夜伏击'];
function startDuel(training=false,trip=null,entry=null){
 if(outside&&trip?.kind!==0||mode!=='port'||training&&errand)return;
 changeArtScene();
 warmArt('fastWalk','ironWalk','shenPunch','shenFaces','shenIdle','shenWard','toolsBag','skillIcons',
  'shenPalm','shenKick','shenLeap','fastPalm','ironFist',...shenGait.sheets);
 if(!trip)warmArt(towns[city].art,'windGate');
 if(equippedPeak())warmArt(keeperStride(equippedPeak().i));
 warmSpirits();
 if(artBudget>64*1024*1024)warmArt('keeperIcons','mountaltar','flowCourt');
 wayFlash=null;
 if(trip){
  trip.returnPoint??=point(runner.x,runner.y);
  trip.returnOutside??=outside;outside=false;
  Object.assign(runner,point(800,568))
 }
 clearRoute();closePanel();noticeLife=0;sparks=[];
 const level=trip?trip.level:training?2:Math.min(2,job?chapterNo(job):chosenChapter);
 supplyCD=0;visions=[];
 duel={training,level,trip,prisoners:[],herbs:[],loot:[],assist:2,slowTime:0,riposte:0,title:trip?trip.name:training?'武场切磋':threats[job],wave:0,total:trip?trip.rounds:level===2?3:2,freeze:0,
 hp:160,peakWait:0,peakMax:0,peakCast:null,cd:moves.map(()=>0),guard:0,inv:0,recover:0,pose:0,step:0,hits:0,chain:0,shock:0,
 foes:[],effects:[],rings:[],banner:0,wait:.15,pressed:-1};
 if(trip?.kind===0)startRange(duel,entry);
 $('portNav').hidden=true;paintPort()
}
function exitDuel(){
 wayFlash=null;
 if(duel.trip){Object.assign(runner,duel.trip.returnPoint);outside=duel.trip.returnOutside}
 if(duel.trail){landTiles.clear();sparks=[]}
 resetInputs();duel=null;visions=[];closePanel();$('portNav').hidden=false;shenGait.reset();townBackground()
}
function duelMenu(lost=false){
 if(resolveBandit())return;
 let d=duel;d.pressed=-1;resetInputs();overlay=lost?'duelLost':'duelPause';
 $('panel').innerHTML='<h2 class="orn"><i></i>'+(lost?'暂退一步':'武场 · '+d.title)+'<i></i></h2><div id="results">WASD 移动　左键连拳　右键重击<br>红圈收拢时按 E 卸势反击<br>1 踏风突进　2 白虎惊雷　3 朱雀回春　4 青龙泼墨<br><em>右键破架　·　R 回春丸　·　T 醒神茶</em></div><button class="stroke" id="duelResume">'+(lost?'重新挑战':'继续交手')+'</button><div class="links"><button id="duelBack">返回城镇</button></div>';
 if(d.trail){
  if(d.trip.returnOutside)$('duelBack').textContent='返回驿道';
  $('panel').querySelector('.orn').textContent=lost?'暂退山口':'探山 · '+d.title;
  if(!lost)$('duelResume').textContent='继续探山';
  $('results').innerHTML='登顶 '+bits18(guild.crowned)+' 座　·　平定 '+bits18(guild.won)+' 座　·　秘匣 '+bits18(guild.chests)+' / 18<br>神兽传承 '+bits18(guild.peakArts)+' / 18　·　V 传承谱　·　5 施展绝学<br>M 山图　P 传送　按住 G 循路　Shift 疾行　F 调息或开匣<br>左键连拳　右键重击　E 卸势　1–4 招式　R 回春丸<br><em>战利品与传送点已记录。离山后再进山，敌人与药灵会刷新。</em>';
  if(lost)$('duelResume').textContent='重返山口'
 }
 $('shade').hidden=false
}
function duelBack(){
 if(!duel)return;
 let active=!duel.training&&!duel.trip;exitDuel();
 if(active&&errand)flashGround('按 F 重新挑战　·　按 M 查看任务')
}
function impact(p,label,color,r=0,life=.58,kind='ring'){
 const f={x:p.x,y:p.y,label,color,r,life,age:0,kind,dir:runner.dir,side:p===runner&&label.startsWith('−')?-runner.dir:0};
 duel.effects.push(f);
 return f
}
function pushMartial(p,v,d){
 if(duel?.trail){trailMove(p,v,d);return}
 let b=onSquare(point(p.x+v.x*d,p.y+v.y*d));p.x=b.x;p.y=b.y
}
function martialStrike(m,damage,stun,force,c,peak=false){
 if(m.hp<=0)return;
 guardBlow(m,damage,stun,force,c,peak)
}
function martialAction(i,aim){
 let d=duel;
 if(!d||overlay||d.prisoners.length||d.hp<=0||d.wait>0||d.cd[i]>0||i<2&&d.recover>.01)return;
 let foes=d.foes.filter(m=>m.hp>0&&(!d.trail||dist(m,runner)<622)).sort((a,b)=>dist(runner,a)-dist(runner,b));
 let target=foes.find(m=>aim&&dist(aim,m)<105)||foes[0];
 if(!target&&d.trail&&(i===2||i===5))target=runner;
 if(!target||i>=4&&(d.peakCast||visions.some(f=>f.age<1.45)))return;
 if(d.peakCast)d.peakCast.freeHands=true;
 if(!d.trip&&!d.master)d.banner=0;
 let v=unit(runner,target),c=moveColors[i];
 runner.dir=Math.sign(v.x)||runner.dir;
 d.cd[i]=intervals[i]-(i===3?.2*guild.tonics[1]:0);d.recover=i===0?.22:i===1?.44:.3;d.pose=d.moveTime=d.recover;d.move=i;
 if(i===0)d.sequence=(d.sequence+1)%3;
 if(i>=4){
  if(i===5){
   d.hp=Math.min(160,d.hp+62+guild.tonics[0]*6);burstAt(runner,c);impact(runner,'回春',c,140,.86)
  }
  invokeSpirit([1,0,2][i-4],target,i===6);return
 }
 if(i===2){
  if(d.guard<.52)d.guard=d.guardDuration=.52;
  impact(runner,'卸势',c,0,.55);tone(290,.34,.06,730);return
 }
 if(i===3){
  let start=point(runner.x,runner.y);
  pushMartial(runner,v,clamp(dist(runner,target)-62,0,350));d.inv=Math.max(d.inv,.45);
  if(guild.xp>=1)d.echo={t:.21,at:point(runner.x,runner.y)};
  d.effects.push({...start,end:point(runner.x,runner.y),age:0,life:.43,kind:'wind',color:c})
 }else if(i<2)pushMartial(runner,v,clamp(dist(runner,target)-75,0,i?78:34));
 const delay=i===1?.115:.052;
 d.palm={i,t:delay,delay,dir:runner.dir,sequence:d.sequence}
}
function palmContact(d){
 let {i,dir,sequence}=d.palm;
 d.palm=null;d.contactLeft=d.pose;
 let foes=d.foes.filter(m=>m.hp>0),c=moveColors[i];
 let r=[157,213,0,183][i];
 const arc=impact(runner,i===3?moves[i]:'',c,r,i===0?.26:.36,'arc');
 arc.swing=i===3?3:i===1?2:sequence;arc.heavy=i===1;arc.dir=dir;
 for(let m of foes)if(dist(m,runner)<r&&(i===3||(m.x-runner.x)*dir>=-36)){
  arc.landed=true;
  martialStrike(m,[sequence===0?29:21,45,0,34][i],[0,.57,0,.31][i],i===0?7:39,c)
 }
 tone(i?244:176,.2,.05,68,'triangle')
}
function martialPointer(e,p){
 e.preventDefault();tap();
 if(supplyClick(p))return;
 if(duel.prisoners.length)return;
 if(e.button===0&&pickPeakControls(p))return;
 if(duel.trail&&e.button===0&&p.x>=298&&p.x<468&&p.y>125&&p.y<191){openWayMap();return}
 if(duel.trail&&p.x>1230&&p.y>=75&&p.y<262){trailChart();return}
 if(p.x>1170&&p.x<1390&&p.y<130){duelMenu();return}
 if(p.y>741){
  let n=Math.round((p.x-252)/182);
  if(n>=0&&n<7)martialAction(n);return
 }
 duel.pressed=e.button===2?1:0;
 $('world').setPointerCapture(e.pointerId);martialAction(duel.pressed,fromScreen(p))
}
function tickDuel(dt){
 let d=duel;
 if(d.trail&&pendingRite())return;
 supplyCD=Math.max(0,supplyCD-dt);
 if(resolveBandit())return;
 if(d.freeze>0){d.freeze-=dt;return}
 const rate=d.slowTime>0?.27:1;
 if(d.slowTime>0){d.slowTime-=dt;dt*=rate}
 advanceSpirits(dt);
 if(d.trail&&pendingRite())return;
 advancePeakSkill(d,dt,rate);
 if(overlay||d.trail&&pendingRite())return;
 if(resolveBandit())return;
 d.riposte=Math.max(0,d.riposte-dt);
 for(let k of ['guard','inv','recover','pose','chain','banner'])d[k]=Math.max(0,d[k]-dt);
 d.shock*=Math.exp(-dt*11);if(!d.chain)d.hits=0;
 d.cd=d.cd.map(n=>Math.max(0,n-dt));
 for(let f of d.effects)f.age+=dt;
 d.effects=d.effects.filter(f=>f.age<f.life);
 if(d.trail)rangeTick(d,dt);
 else if(!inkFX.reduced){
  // 敌人聚近才推镜，边缘仍留出角色与预警的位置。
  let fit=1.41,top=runner.y-128,bottom=runner.y;
  for(const m of d.foes)if(m.hp){
   top=Math.min(top,m.y-opponentHeight(m)-(m.lift||0));bottom=Math.max(bottom,m.y);
   fit=Math.min(fit,659/(Math.abs(m.x-runner.x)+99))
  }
  const z=Math.max(1.1,Math.min(fit,548/(bottom-top)));
  d.zoom=mix(d.zoom||1.1,z,1-Math.exp(-dt*(z<d.zoom?7:3.8)));
  const y=Math.max(bottom-716/d.zoom,Math.min(runner.y-504/d.zoom,top-184/d.zoom));
  d.lookY=mix(d.lookY??y,y,1-Math.exp(-dt*8))
 }
 if(d.wait>0){
  d.wait-=dt;
  if(d.wait<=0){
   if(d.wave<d.total)startRound();
   else{
    let training=d.training;exitDuel();
    if(training)flashGround('切磋得胜　·　'+martialReward(),3);else completeStep()
   }
  }
  return
 }
 let v=motion();
 if(d.trail&&keys.KeyG&&!v.x&&!v.y)v=guidedDirection(d.trail);
 if(v.x||v.y){
  let sprint=keys.ShiftLeft||keys.ShiftRight;
  let speed=d.trail?(sprint?608:355):(sprint?397:301);
  if(d.trail?.grade){
   let slope=d.trail.grade;
   speed*=1-.2*(slope.x*v.x+slope.y*v.y)
  }
  const x0=runner.x,y0=runner.y;
  pushMartial(runner,v,dt*speed);
  if(v.x&&!d.pose)runner.dir=Math.sign(v.x);
  shenGait.track(runner.x-x0,runner.y-y0,dt,128,!!sprint,d.trail?355:301)
 }else if(shenGait.moving)shenGait.reset();
 if(d.pressed>=0||keys.KeyJ)martialAction(d.pressed>=0?d.pressed:0);
 if(d.palm&&(d.palm.t-=dt)<=0)palmContact(d);
 if(d.echo&&(d.echo.t-=dt)<=0){
  impact(d.echo.at,'穿云步','#b0ffed',186,.37,'arc');
  for(let m of d.foes)if(dist(m,d.echo.at)<186)martialStrike(m,18,0,16,'#c0fff6');
  d.echo=null
 }
 assistAttack(d,dt);
 if((d.trail&&pendingRite())||resolveBandit())return;
 tickRings(dt);if(overlay)return;
 for(let m of d.foes){
  carryWave(m,dt);opponentStep(m,dt);if(overlay||(d.trail&&pendingRite())||resolveBandit())return
 }
 if(!d.trail&&!visions.length&&(!d.peakCast||d.peakCast.beat===d.peakCast.times.length)&&d.foes.every(m=>!m.hp)){d.rings=[];d.wait=1.18;
  impact(runner,d.wave===d.total?'得胜':'破阵','#ffe18b',180,1.16)}
}
// 每路武者有完整的交替步和出招动作。蓄力末段加速，判定落在拳掌完全伸展时。
const schools=[
 {hit:'fastPalm',walk:'fastWalk',power:8,scale:1.055,base:.97,walkScale:1.12},
 {hit:'ironFist',walk:'ironWalk',power:8,scale:1.055,base:.984,walkScale:1.124},
 {hit:'veilPalm',walk:'veilWalk',power:8,scale:1.104,base:.967,walkScale:1.165}
];
const masterStyles=[
 {portrait:'masterFerry',power:8,scale:1.061,base:.987,walkScale:1.113,walkBase:.954},
 {portrait:'masterSpring',power:7,scale:1.044,base:.987,walkScale:1.097,walkBase:.96},
 {portrait:'masterBridge',power:8,scale:1.076,base:.97,walkScale:1.1,walkBase:.955},
 {portrait:'masterStage',power:8,scale:1.065,base:.965,walkScale:1.098,walkBase:.952}
].map(a=>({...a,walk:a.portrait+'Walk',hit:a.portrait+'Hit'}));
function fighterArt(a,p,h,dir,k=0,walk=false,shadow=true){
 const sheet=walk?a.walk:a.hit;
 if(shadow)ellipse(p.x,p.y-2,h*.42,h*.091,'#28150856');
 drawFigure(sheet,k,p.x,p.y,h*(walk?a.walkScale:a.scale),dir,.48,walk?(a.walkBase??.95):a.base)
}
function schoolFighter(m,h){
 const a=m.style??schools[m.type],walking=m.moving&&!m.attack&&!m.stun;
 let k=0;
 if(m.attack)k=a.power+Math.round((figures[a.hit].rects.length-1-a.power)*sat(1-m.attack/.27));
 else if(m.wind>0){
  const u=sat(1-m.wind/m.totalWind);
  k=u<.78?Math.floor(u*5.12):Math.floor(4+(a.power-4)*(u-.78)/.22)
 }else if(walking){
  k=strideFrame(a.walk,m.stride)
 }else if(m.guard)k=3;
 fighterArt(a,m,h,m.dir,k,walking)
}
function duelScene(){
 let d=duel;
 ctx.save();if(!inkFX.reduced)ctx.translate(d.shock*Math.cos(clock*110),d.shock*Math.sin(clock*95));
 if(!d.trail){ctx.fillStyle='#2f160d26';ctx.fillRect(0,0,W,H)}
 showHelpers(d);
 if(d.peakCast||visions.length||d.effects.length||d.guard||d.riposte||d.palm){
  if(lightPlay.begin('ground',clock))lightPlay.melee(d)
 }
 if(d.peakCast)flowBackdrop(d.peakCast,camera);
 if(visions.length){ctx.save();ctx.resetTransform();showApparitions();ctx.restore()}
 postureArt(d);
 paintKeeperWarnings(d);
 for(let m of d.foes)if(m.wind>0&&m.hp){
  let a=m.aim,r=m.radius;
  ellipse(a.x,a.y,r,r*.78,'#c12c1e41');ellipse(a.x,a.y,r,r*.78,'#a32c14',inkFX.ready?1.5:3);
  let t=m.wind/m.totalWind;ellipse(a.x,a.y,r*t,r*t*.78,'#ffefae',5);
 }
 // 守峰神兽体型大，近身时以肩背处作为遮挡分界，始终看得清沈砚出拳与卸势。
 lightPlay.composite(()=>{
  const depth=a=>a.peakBoss?a.y-peakBodyHeight(a)*.8:a===runner&&(d.pose||d.riposte)?a.y+65:a.y;
  for(let a of [...d.foes,runner].sort((a,b)=>depth(a)-depth(b))){
   ctx.save();
   if(a===runner||a.hp)lightPlay.body(a.x,a.y,a===runner?141:opponentHeight(a),undefined,a.lift||0);
   if(a===runner){
    if(d.guard||d.riposte)taijiArt(d);
    if(d.guard)halo(a.x,a.y-47,77,'#5de2d65a');
    let form=flowStance(d);
    if(d.inv&&!form&&!visions.length&&!d.riposte&&!inkFX.reduced&&Math.sin(clock*33)<0)ctx.globalAlpha=.78;
    if(d.riposte>.29||!form&&(d.guard||d.pose||!shenGait.moving))drawMartialHero(d,a);
    else if(form)drawFlowHero(d.peakCast,form);
    else groundPerson(a,0,a.dir,128);
    if(d.guard)ellipse(a.x,a.y-54,77,79,'#b9f5e1ac',2);
    ellipse(a.x,a.y,39,8,'#0a7858b0',2)
   }else if(a.hp||a.dead){
    if(a.lift)ctx.translate(0,-a.lift);opponentArt(a);
   }
   ctx.restore()
  }
 });
 paintFlowFront(d);
 duelStrikes(d);
 for(let f of d.effects){
  if(f.kind==='spark'||f.kind==='crack'){clashArt(f,f.age/f.life);continue}
  if(inkFX.ready&&(f.kind!=='arc'||f.swing!=null))continue;
  let t=f.age/f.life,x=f.x,y=f.y-60,r=f.r*Math.sqrt(t);
  ctx.save();ctx.globalAlpha=1-t**2;
  if(f.kind==='wind'){
   let tx=f.end.x,ty=f.end.y-54;
   for(let i=-1;i<=1;i++){
    let u=sat(t*1.26-.08*i);
    ctx.beginPath();ctx.moveTo(mix(x,tx,u),mix(y,ty,u)+i*17);
    ctx.quadraticCurveTo(mix(x,tx,.7+.3*u),mix(y,ty,.7+.3*u)+i*8-6,tx,ty+i*9);
    ctx.lineWidth=(i?2:4)*(1-u);ctx.strokeStyle=i?'#429b9bc9':'#ffeed2ce';ctx.stroke()
   }
  }else if(f.kind==='bolt'){
   let pts=Array.from({length:16},(_,i)=>point(x+Math.cos(i*27+Math.floor(clock*24))*22,y-295+i*20));
   path(pts,'#7136c5',14);path(pts,'#fff8ff',5)
  }else if(f.kind==='shock'){
   ellipse(x,y+60,r,r*.72,'#ef7735',6)
  }else if(f.kind==='arc'){
   // 弧线从拳端起笔，沿出手方向拉长再收细。
   ctx.translate(x,y-18);ctx.scale(f.dir,1);
   const radius=46+(f.r*.84-46)*(1-(1-t)**2);
   const angle=-.52+1.04*t,span=.17+.59*Math.sin(PI*t);
   ctx.globalAlpha*=1-t;
   for(let j=0;j<2;j++){
    const rr=radius-j*4;
    ctx.beginPath();ctx.arc(0,0,rr,angle-span,angle+span);
    ctx.quadraticCurveTo(rr*Math.cos(angle)*(1+span*span*.46)-9+j*6,rr*Math.sin(angle),rr*Math.cos(angle-span),rr*Math.sin(angle-span));
    ctx.fillStyle=j?'#fff9de':f.color;ctx.fill()
   }
  }else if(f.kind==='ink'){
   ctx.translate(x,y);ctx.rotate(t*3);
   for(let i=0;i<48;i++){
    ctx.rotate(2.4);let v=r*(.35+i%9*.095);
    ellipse(v,0,v*.34,2+i%19,i%4===0?'#e8b041':'#14151be6')
   }
   ellipse(0,0,r*.58,r*.58,'#ffe5a1',4)
  }else if(r)ellipse(x,y,r,.71*r,f.color,6);
  ctx.restore();
 }
 lightPlay.finish();
 if(visions.length){ctx.save();ctx.resetTransform();spiritTitles();ctx.restore()}
 townEffects();paintRings();
 const labels=paintFlowBars(d);
 duelCaptions(d,labels);
 ctx.restore()
}
function duelHud(){
 let d=duel;
 martialHealth(d);
 ctx.drawImage(black,518,0,559,134);textAt(d.trail?trailRegion(d.trail.here.i)+' · '+d.title:d.title+'　'+d.wave+' / '+d.total,800,47,34);
 textAt(d.trail?ridgeStatus(d.trail):'WASD 移动　·　红圈收拢时按 E 反击',800,89,20,'#ffdb89','center','serif');
 sign(1250,d.trail?40:61,'Esc 暂停',206);
 if(d.rings.length)sign(800,177,(d.trip?'山鸣':secretArts[city])+'　·　按 E 化解气浪',499,true);
 else if(d.banner>0){
  if(d.trip){sign(800,183,d.info,624,true)}else if(d.master){
   ctx.drawImage(black,272,135,1056,77);
   textAt(guardians[city][0]+'　'+d.info,800,173,22,cream,'center','serif')
  }else sign(800,192,'第 '+iz[d.wave-1]+' 阵',313,true)
 }
 martialShelf(d);supplyHud();
 comboRibbon(d);
 paintPeakControls(d);
 if(d.trail)sign(383,158,'P  传送',170);
}
