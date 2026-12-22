"use strict";
const $=id=>document.getElementById(id), W=1600,H=900,PI=Math.PI,TAU=2*PI,
 ctx=$('world').getContext('2d'), imgs={}, cream='#fff1ce', ink='#201f1e', red='#ab301f',
 clamp=(v,l,h)=>Math.min(h,Math.max(l,v)),rand=(a,b)=>a+Math.random()*(b-a),
 dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),unit=(a,b)=>{let d=dist(a,b)||1;return {x:(b.x-a.x)/d,y:(b.y-a.y)/d}},
 point=(x,y)=>({x,y}),mix=(a,b,t)=>a+(b-a)*t,
 soundIcon='M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14',
 icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
let clock=0,mode='menu',overlay='',sound=true,ac,bgm=0,note=0,highest=0,finished=false;
let ch=0,wave,route,hero,cart,mobs,bolts,fx,wall,drawing,ult,spawnList,delay,elapsed,shake,hurt,mouse=point(1220,540),firing=false,keys={},dlg=0,lines,ending=false,kills,banner,bannerTime,travel,joystick;
const iz=['壹','贰','叁','肆'],names=['枫岭云海','月隐长空','朝阳天际'],scenes=['field','night','town'],
elements=['火','雷','水'],skills=['焚川','惊蛰','回澜'],tones=['#ff5928','#b585ff','#28d8ed'],
colors=['#b93419','#653bab','#08798c'],
stories=[
[['陆掌柜 · 商队领航机','飞墨一号，听得到吗？山洪冲垮了粮仓。两架运输机装的是朝阳城明年的稻种，全靠你护航了。'],['沈砚 · 飞墨一号','收到。青羽跟我飞，商队保持编队。右上方发现黑色截击机！'],['青羽 · 僚机','用 WASD 升降和加减速，按住左键瞄准连射，或按住 J 自动瞄准。我会跟着你开火。']],
[['陆掌柜 · 商队领航机','有敌机从后方追上来了！它们只盯着装旧稻种的那架飞机。'],['沈砚 · 飞墨一号','旧种的封条是山君的印记。去年城里借粮，答应还它第一斗新稻。'],['青羽 · 僚机','紫翼机在蓄力！按住右键划线布下墨墙，或画个圈封住它。']],
[['陆掌柜 · 商队领航机','朝阳城就在云层下面。山君的指挥机封住了进场航线。'],['沈砚 · 飞墨一号','山君，洪水冲走了今年的收成。放我们过去，明年两岸的第一斗稻，照约定还你。'],['山君 · 玄天号','那就守好你身后的机群。让我看看，这些种子能不能飞过最后一片云。']],
[['山君 · 玄天号','航线已开。记住，第一斗稻要留在地里，让它年年都能发芽。'],['陆掌柜 · 商队领航机','两架运输机都已降落，稻种一袋不少！'],['沈砚 · 飞墨一号','青羽，收队。等到明年春天，咱们再飞一次这条航线，看看两岸的秧苗。']]
];
const waves=[
 ['ww','wwmw','gmwww'],
 ['mwwaw','gwammw','gwmmawg'],
 ['gwmmwa','wmgawgwm','Bmmawwmg']
];
try{highest=clamp(+localStorage.getItem('moxingAirStage')||0,0,2);finished=localStorage.getItem('moxingAirEnd')==='1'}catch{}
function resize(){
 let s=Math.min(innerWidth/W,innerHeight/H);
 $('stage').style.transform='scale('+s+') translate(-50%,-50%)';
}
onresize=resize;resize();
function tune(){
 if(!sound)return;
 if(!ac)try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch{return}
 if(ac.state==='suspended')ac.resume();
}
function tone(f,d=.2,v=.05,to=f,type='sine',wait=0){
 if(!sound||!ac)return;
 let o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+wait;
 o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+d);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+d+.02)
}
function song(dt){
 if(!sound||!ac||mode==='fight'&&sky?.puzzle?.kind==='bells')return;
 if((bgm-=dt)>0)return;
 let n=[0,7,12,14,16,14,7,2,5,9,12,17,16,12,9,7,0,4,7,12,14,16,21,19,16,12,9,7,5,4,2,0][note%32];
 let f=146.83*2**(n/12);tone(f,1.75,.048,f*.998);tone(2*f,.75,.012);
 if(note%4===0)tone(f/2,2.7,.04);
 bgm=(mode==='fight'?.38:.6)*[1.5,.5,1,1,2,1,1,2][note++%8]
}
const tap=()=>{tune();tone(587,.28);tone(880,.42,.034,880,'sine',.06)}
function paintStrip(w,h,c){
 const cv=document.createElement('canvas');cv.width=w;cv.height=h;let g=cv.getContext('2d');
 g.fillStyle=c;
 for(let i=0;i<1100;i++){
  let y=rand(.09,.90)*h,e=Math.abs(y/h-.5)*2;
  g.globalAlpha=rand(.12,.46);
  g.fillRect(w*rand(.035,.123)+e*w*.044,y,w*rand(.77,.87)-e*.075*w,rand(1,5))
 }
 for(let i=0;i<1400;i++){
  g.globalAlpha=rand(.05,.23);g.fillRect(rand(0,w),rand(.07,.94)*h,rand(1,12),rand(.5,2))
 }
 return cv
}
let black,portRed;
function logo(){
 const g=$('logo').getContext('2d');g.scale(2,2);
 g.textAlign='center';g.fillStyle='#181815';
 for(let [s,x,y,angle,size] of [['墨',194,251,-.105,282],['行',433,255,.018,280]]){
  g.save();g.translate(x,y);g.rotate(angle);g.font=size+'px wild';g.fillText(s,0,0);g.restore();
 }
 for(let [x,y,r] of [[107,211,55],[478,89,45],[283,231,44],[162,81,33],[473,250,26]]){
  for(let i=0;i<42;i++){
   let a=rand(0,TAU),l=rand(.08,1.5)*r;
   g.globalAlpha=rand(.34,.95);g.beginPath();g.arc(x+l*Math.cos(a),y+l*Math.sin(a),rand(.4,3.8)/(l/r+.6),0,TAU);g.fill()
  }
 }
 g.globalAlpha=1;g.save();g.translate(569,185);g.rotate(.045);
 g.fillStyle='#ae2617';g.fillRect(-20,-36,40,72);g.strokeStyle='#ae2617';g.lineWidth=2;g.strokeRect(-23,-39,46,78);
 g.fillStyle='#ffe9c6';g.font='32px brush';g.fillText('空',0,-4);g.fillText('战',0,28);g.restore();
 g.globalCompositeOperation='destination-out';
 for(let i=0;i<12500;i++){
  g.globalAlpha=rand(.1,.8);g.fillRect(rand(42,601),rand(25,300),rand(.4,2),rand(.4,1.7))
 }
}
function resetInputs(){if(duel)duel.pressed=-1;activePointer=null;pen=false;firing=false;drawing=null;joystick=null;keys={}}
function home(){
 voyage=null;sky=null;duel=null;errand=null;clearRoute();
 mode='menu';resetInputs();overlay='';$('shade').hidden=true;$('talk').hidden=true;$('menu').hidden=false;$('pause').hidden=true;
 $('portNav').hidden=true;$('start').textContent='踏入江湖';
 $('back').style.backgroundImage='var(--paper)';$('back').className='';
 $('world').style.cursor='default'
}
function closePanel(){overlay='';$('shade').hidden=true;resetInputs()}
function panel(id){
 if(sky&&id==='pause'){skyPause();return}
 resetInputs();overlay=id;
 let title='',body='',close=true;
 if(id==='guide'){
 title='招式谱';
 body=`<div id="guide">
 <div><h3><kbd>W A S D</kbd> 飞行 · 冲刺</h3>上下升降，左右加减速。空格冲刺闪避，保护金色运输机编队。</div>
 <div><h3><kbd>左键</kbd> 飞墨三连</h3>瞄准连射，第三击贯穿，僚机同步开火。按住 J 可自动瞄准最近敌机。</div>
 <div><h3><kbd>右键</kbd> 凌空画封</h3>按住右键，围着敌机画圈再松开。圈内敌机定身，无法攻击，持续 5 秒。</div>
 <div><h3><kbd>右键</kbd> 落笔成墙</h3>按住右键横划或竖划，松开筑墙，挡住敌机和攻击 5 秒。与封圈共用冷却。</div>
 <div><h3><kbd>1 / 2 / 3</kbd> 换灵</h3>切换火、雷、水，改变飞墨与招式。按 Q 使用当前招式，可点下方图标。</div>
 <div><h3><kbd>E</kbd> 泼墨</h3>命中敌机积攒墨意，满时召来当前神兽，三重墨浪横扫全场，灼烧、落雷、回春。每章开场可用。</div>
 <footer><strong style="color:#b93419">一 · 火</strong>朱雀定空吐焰，连续灼烧目标周围的敌机。<br><strong style="color:#653bab">二 · 雷</strong>白虎逐敌奔袭，打断蓄力并眩晕。<br><strong style="color:#08798c">三 · 水</strong>青龙掀浪击退敌机，修复战机与护送目标。</footer></div>`;
 }else if(id==='map'){
 title='委托簿';body=directory()
 }else{
  close=id==='pause';
  ({title,body}=resultCard(id))
 }
 $('panel').innerHTML='<h2 class="orn"><i></i>'+title+'<i></i></h2>'+body+(close?'<button class="icon" id="close" aria-label="关闭">'+icon('M5 5 19 19 M5 19 19 5')+'</button>':'');
 $('shade').hidden=false;if(id==='map')showClients()
}
function dismiss(){if(overlay==='treasury'||overlay==='skyPause'){closePanel();return}
 if(overlay==='stall'){leaveStall();return}
 if(overlay==="jianghu"){closePanel();return}
 if(overlay==="duelPause"){closePanel();return}
 if(overlay==='guide'&&mode==='fight')panel('pause');else if(['pause','map','guide','offer','garage','delivery','locked','bag'].includes(overlay))closePanel()}
$('panel').onclick=e=>{
 let b=e.target.closest('button');if(!b)return;
 tap();
 if(b.dataset.side!=null)sideClick(b.dataset.side);
 else if(b.dataset.bag!=null)satchel(+b.dataset.bag);
 else if(b.dataset.walk!=null)walkTo(+b.dataset.walk);
 else if(b.dataset.place!=null){selectedTown=+b.dataset.place;panel('map')}
 else if(b.id==='mapTravel')openWayMap()
 else if(b.id==='keep'){closePanel();if(ready())visitGarage();else if(errand.kind==='duel')startDuel()}
 else if(b.id==='duelResume'){if(overlay==='duelLost')startDuel(duel.training,duel.trip);else closePanel()}
 else if(b.id==='duelBack')duelBack()
 else if(b.id==='launch')takeoff()
 else if(b.id==='cancelJob'){errand=null;checkpoint();closePanel();townBackground()}
 else if(b.dataset.chapter!=null){
  chosenChapter=+b.dataset.chapter;$('itinerary').textContent=itinerary();
  for(let row of document.querySelectorAll('[data-chapter]'))row.setAttribute('aria-pressed',+row.dataset.chapter===chosenChapter);
  $('pay').textContent=bounty(0,chosenChapter);$('difficulty').textContent=difficulty(0,chosenChapter)
 }
 else if(b.dataset.tune!=null){focusMod=+b.dataset.tune;garage()}
 else if(b.id==='upgrade')upgrade();
 else if(b.id==='accept')accept();
 else if(b.id==='close')dismiss();
 else if(b.id==='leave')home();
 else if(b.id==='reset')retryFromGarage();
 else if(b.id==='learn')panel('guide');
 else if(b.id==='dock')goPort();
 else if(b.id==='toGarage'){goPort();visitGarage()}
 else if(b.id==='primary'){
  if(overlay==='pause')closePanel();
  else if(overlay==='win'&&!job){chosenChapter=ch+1;goPort();startErrand()}
  else if(overlay==='loss')retryFromGarage();
  else goPort()
 }
}
$('shade').onclick=e=>{if(e.target===$('shade'))dismiss()}
$('guideBtn').innerHTML=icon('M12 6Q6 2 2 5v15q4-3 10 0 6-3 10 0V5q-4-3-10 1v14 M5 9l4 1 M15 10l4-1')+'招式谱';
$('mapBtn').innerHTML=icon('M2 6l6-3 8 3 6-3v15l-6 3-8-3-6 3z M8 3v15 M16 6v15')+'委托簿';
$('audio').innerHTML=icon(soundIcon);
$('pause').innerHTML=icon('M8 5v14m8-14v14');
$('full').innerHTML=icon('M3 9V3h6 M15 3h6v6 M3 15v6h6 M15 21h6v-6');
$('start').onclick=()=>{tap();goPort(true)}
$('guideBtn').onclick=()=>{tap();panel('guide')}
$('mapBtn').onclick=()=>{tap();book()}
$('pause').onclick=()=>{tap();panel('pause')}
$('audio').onclick=()=>{
 sound=!sound;$('audio').innerHTML=icon(sound?soundIcon:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m-6 0 6-6');
 if(!sound)ac?.suspend();else tap()
}
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('full').hidden=true}}
function prepareAircraft(i){
 resetJourney();supplyCD=0;
 $('portNav').hidden=true;craft=flightStats();earned=0;unlocked=undefined;closePanel();ch=i;wave=0;route=0;kills=0;elapsed=0;travel=0;delay=1;banner='';bannerTime=shake=hurt=0;
 hero={x:622,y:403,vx:0,vy:0,pitch:0,wing:{x:487,y:497},trail:[],hp:craft.hull,max:craft.hull,element:0,ifr:0,cd:0,q:0,dash:0,drawing:0,combo:0,power:100,dir:1,step:0};
 cart={x:288,y:jobs[job].kind==='boat'?654:438,hp:craft.cargo,max:craft.cargo,ifr:0};
 mobs=[];bolts=[];fx=[];spawnList=[];wall=ult=null;mouse=point(1200,510);
}
function begin(i){
 prepareAircraft(i);beginVoyage();
 $('menu').hidden=true;$('back').className='dim';$('back').style.backgroundImage='url('+imgs[missionScene()].src+')';
 dialogue(false)
}
function dialogue(end){
 resetInputs();ending=end;mode='talk';dlg=0;lines=job?(end?jobs[job].farewell:jobs[job].radio):stories[end?3:ch];
 if(voyage&&!end)lines=passageBrief();
 else if(!end){
  const [kind,title,label,question,reply]=encounter();
  lines=[...lines,['青羽 · '+title,question],['沈砚 · 飞墨一号',reply],['青羽 · 航路提示','第二波后，'+eventHelp[kind]+'。末波敌机开启护罩时，避开红圈，等护罩消散再反击。']]
 }
 $('world').style.cursor='default';$('talk').hidden=false;$('pause').hidden=true;showLine()
}
function showLine(){
 const [who,line]=lines[dlg],g=$('face').getContext('2d');
 g.fillStyle='#e8cfa3';g.fillRect(0,0,322,322);
 let id=who.startsWith('沈砚')?0:who.startsWith('青羽')?2:who.startsWith('陆')?1:who.startsWith('林')?2:5;
 let r=rects[id];let h=300*r[3]/r[2];
 if(job&&who.startsWith(jobs[job].npc))faceOf(jobs[job].actor,g,317,161,163);
 else if(!id)modelArt(g,tier(),161,161,300);
 else if(who.startsWith('江'))g.drawImage(imgs.boat,20,67,282,188);
 else g.drawImage(imgs.cast,...r,11,161-h/2,300,h);
 $('who').textContent=who;$('line').textContent=line;
 $('next').textContent=dlg<lines.length-1?'继续　▸':ending?'收卷　▸':sky?'入云　▸':'迎战　▸';
}
function nextLine(skip=false){
 tap();if(!skip&&++dlg<lines.length)return showLine();
 $('talk').hidden=true;
 if(ending){mode='result';panel('end');return}
 mode='fight';$('pause').hidden=false;$('world').style.cursor='crosshair';
 if(sky){enterForgeAirspace();return}
 announce(job?jobs[job].name:'护航商队 · '+names[ch],2.2)
}
$('talk').onclick=e=>nextLine(!!e.target.closest('#skip'))
function announce(s,t=1.7){banner=s;bannerTime=t}

const vfxNoise=(i,t=clock)=>.5+.5*Math.sin(i*12.9898+t*7.31+Math.sin(i*3.17+t*1.73));
function particle(x,y,c,n=12,speed=200,r=5){
 const seed=Math.round((clock*1000+x*3+y*5+fx.length*17)%100000);
 for(let i=0;i<n;i++){
  let a=TAU*vfxNoise(seed+i,clock*.71),v=20+speed*vfxNoise(seed+i+31,clock*.43),life=.22+.44*vfxNoise(seed+i+61,clock*.37);
  fx.push({type:'dot',x,y,vx:v*Math.cos(a),vy:v*Math.sin(a)-speed*.22,r:1+(r-1)*vfxNoise(seed+i+91,clock*.19),c,t:life,life,stroke:i%3===0})
 }
}
function effect(type,x,y,c,life=.45,r=90,str=''){
 let e={type,x,y,c,life,t:life,r,str};fx.push(e);return e
}
function lightning(a,b){
 let chain=effect('arc',a.x,a.y,tones[1],.32);chain.nodes=[];
 for(let i=0;i<=12;i++){
  let j=i===0||i===12?0:30,seed=Math.round(a.x+b.y+i*17);
  chain.nodes.push(point(mix(a.x,b.x,i/12)+(vfxNoise(seed,clock*.4)-.5)*2*j,mix(a.y,b.y,i/12)+(vfxNoise(seed+9,clock*.4)-.5)*2*j))
 }
}
function popup(o,s,c){effect('text',o.x+rand(-18,18),o.y-50,c,.78,29,s)}
function hurtMob(m,damage,k=-1,charge=0){
 if(m.hp<=0||m.shield)return;
 m.hp-=damage;m.hit=.13;hero.power=Math.min(100,hero.power+charge);
 if(k===0){m.burn=2.6;m.tick=.48}
 if(k===2)m.slow=2.8;
 particle(m.x,m.y,k<0?ink:tones[k],6,185,6);
 if(m.hp<=0){
  if(m.thief){announce((jobs[job].target||'飞贼')+'座机已迫降',2)}
  kills++;particle(m.x,m.y,ink,29,310,11);effect('ring',m.x,m.y,ink,.34,95);
  tone(128,.3,.06,42,'triangle')
 }
}
function strike(o,d){
 if(o.ifr>0||ult||o.hp<=0)return;
 if(voyage&&escortJob(job))d=Math.round(d*(job===17?1.47:1.29));
 o.hp=Math.max(0,o.hp-d);o.ifr=o===hero?.65:.28;
 shake=8;hurt=.24;particle(o.x,o.y,red,17);popup(o,'−'+d,'#9b210e');tone(145,.22,.1,48,'triangle')
}
function heal(n,station=false){
 if(!station&&voyage&&escortJob(job))n=Math.max(1,Math.round(n*(job===17?.22:.29)));
 for(let o of sky?[hero]:[hero,cart]){
  const value=Math.min(o.max-o.hp,n);
  if(value>0){o.hp+=value;popup(o,'+'+value,'#006970')}
  effect('ring',o.x,o.y,tones[2],.8,170);particle(o.x,o.y,tones[2],35,190)
 }
}
function nearest(a){return mobs.filter(m=>m.hp>0).sort((m,n)=>dist(a,m)-dist(a,n))[0]}
function attack(){
 if(trial)return;
 let p=hero,k=p.element,auto=keys.KeyJ&&!firing;
 let m=nearest(auto?p:mouse);
 if(auto&&!m)return;
 let aim=m&&(auto||dist(mouse,m)<craft.aim)?m:mouse;
 if(dist(p,aim)<1)aim=point(p.x+p.dir,p.y);
 p.dir=aim.x<p.x?-1:1;p.combo=(p.combo+1)%3;p.cd=.175;
 function fire(from,ally){
  let v=unit(from,aim),start=Math.min(dist(from,aim)*.34,ally?29:59);
  bolts.push({x:from.x+v.x*start,y:from.y+v.y*start,vx:v.x*1180,vy:v.y*1180,k,ally,heavy:!ally&&!p.combo,hit:new Set(),life:1.7,aim:m===aim?aim:null});
 }
 fire(p,false);if(!p.combo)fire(p.wing,true);
 tone(540+90*k,.115,.033,119,'triangle')
}
function switchTo(i){hero.element=i;tone([392,494,587][i],.36);effect('ring',hero.x,hero.y,tones[i],.4,110)}
function cast(){
 if(trial)return;
 let p=hero,k=p.element;if(p.q>0||ult)return;
 let target=nearest(mouse);
 if(k!==2&&!target){announce('静候来敌',1);return}
 p.q=craft.cooldown;announce(skills[k],1.1);
 tone([180,840,370][k],.65,.09,[52,74,880][k],'triangle');
 invokeSpirit(k,target)
}
function dash(){
 let p=hero;if(p.dash>0||ult)return;
 let v=motion();if(!v.x&&!v.y)v=unit(p,mouse);
 p.ifr=.58;p.dash=craft.dash;p.trail=[];tone(280,.19,.06,60,'triangle');
 for(let i=0;i<8;i++){
  effect('ghost',p.x,p.y,ink,.13+i*.025,0,p.dir);
  particle(p.x,p.y,ink,3);
  p.x=clamp(p.x+v.x*29,96,1504);p.y=clamp(p.y+v.y*29,160,712)
 }
}
function flood(){
 if(ult)return;
 if(hero.power<100){announce('墨意未满',1);return}
 if(!mobs.some(m=>!m.shield)){if(!raid&&!trial)announce('静候来敌',1);return}
 hero.power=0;drawing=null;bannerTime=0;
 invokeSpirit(hero.element,nearest(mouse),true);
 ult={age:0,step:1,x:hero.x,y:hero.y,dir:hero.dir,strokes:[]};
 for(let i=0;i<44;i++){
  ult.strokes.push({a:rand(-1.9,1.9),off:rand(0,TAU),w:rand(4,32),len:rand(.72,1.34),lag:rand(0,.32),color:i<33?'#121518':[tones[i%3],'#ffeb99','#f9ac2a',ink][i%4]})
 }
 tone(50,1.6,.16,135,'triangle');tone(330,2,.06,165)
}
function ultimateStep(dt){
 ult.age+=dt;
 if(ult.step<3&&ult.age>[0,1.54,1.91][ult.step]){
  let k=ult.step++;shake=15;
  tone([150,940,240][k],.65,.14,[40,70,940][k],'triangle');tone(66,.65,.19,26);
  for(let m of mobs){
   if(m.shield)continue;
   if(k===1){lightning(point(m.x+rand(-200,200),0),m);m.stun=2;m.wind=m.dive=0}
   hurtMob(m,Math.round([76,72,68][k]*craft.skill),k);
   particle(m.x,m.y,tones[k],40,600,12);
   effect('ring',m.x,m.y,tones[k],.57,228)
  }
  if(k===2)heal(Math.round(32*craft.skill))
 }
 if(ult.age>2.38)ult=null
}
function nearSegment(p,a,b){
 let x=b.x-a.x,y=b.y-a.y,t=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1);
 return dist(p,point(a.x+x*t,a.y+y*t))
}
function blocked(a,b,r=0){
 if(!wall||wall.circle)return false;
 let c=wall.a,d=wall.b;
 let cross=(o,p,q)=>(p.x-o.x)*(q.y-o.y)-(p.y-o.y)*(q.x-o.x);
 if(nearSegment(a,c,d)<=r+9||nearSegment(b,c,d)<=r+9)return true;
 return cross(c,d,a)*cross(c,d,b)<0&&cross(a,b,c)*cross(a,b,d)<=0
}
function inside(p,pts){
 let result=false;
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){
  let a=pts[i],b=pts[j];
  if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)result=!result
 }
 return result
}
function shape(pts){
 let a=pts[0],b=pts[pts.length-1],xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
 let w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys),cx=Math.min(...xs)+w/2,cy=Math.min(...ys)+h/2;
 if(Math.max(w,h)<35)return;
 if(w>39&&h>39&&dist(a,b)<.49*Math.max(w,h))return {circle:true,pts,x:cx,y:cy};
 if(w>h)return {a:point(cx-w/2,cy),b:point(cx+w/2,cy),x:cx,y:cy};
 return {a:point(cx,cy-h/2),b:point(cx,cy+h/2),x:cx,y:cy}
}
function finishDrawing(){
 let s=shape(drawing);drawing=null;
 if(!s){announce('按住右键画圈或划线',1);return}
 wall=s;wall.t=5;hero.drawing=6;
 for(let p of wall.circle?s.pts:[s.a,s.b])if(!wall.circle||Math.random()<.24)particle(p.x,p.y,ink,4,125)
 tone(195,.42,.1,60,'triangle');tone(523,.6,.057)
 if(s.circle)for(let m of mobs)seal(m)
}
function seal(m){
 if(wall?.circle&&inside(m,wall.pts)){
  m.sealed=wall.t;m.volley=null;m.wind=m.dive=0;m.cool=Math.max(m.cool,.4)
 }
}
function motion(){
 let x=+(keys.KeyD||keys.ArrowRight||0)-(keys.KeyA||keys.ArrowLeft||0),
 y=+(keys.KeyS||keys.ArrowDown||0)-(keys.KeyW||keys.ArrowUp||0);
 if(joystick){x=joystick.dx;y=joystick.dy}
 return unit(point(0,0),point(x,y))
}
function secondPlane(){if(jobs[job].kind==='boat')return point(cart.x-164,cart.y+9+Math.cos(clock*2)*2);return point(cart.x-158,cart.y-110+Math.sin(clock*1.9)*10)}
function createEnemy(type,idx,shield=false){
 let rawType=type;
 if(voyage){
  if(type==='X')type='B';
  else if(/^[0-5]$/.test(type))type='m'
 }
 let rear=type==='a',boss=type==='B',caster=type==='m'||type==='T',interceptor=type==='w'||rear;
 if(rear)announce('后方有敌机！',1.3)
 let max=(boss?1180:caster?132:interceptor?97:248)+ch*19;
 let y=[245,620,355,681,499,218,559,292][idx%8];
 if(boss)y=400;
 if(type==='T'){max=430;announce('锁定'+(jobs[job].target||'飞贼')+'座机',1.8)}
 max=Math.round(max*(1.34+.095*airGrade()+.037*(rank()-1)));
 mobs.push({type,thief:type==='T',x:rear?-58:1610,y,hp:max,max,boss,caster,interceptor,rear,
  r:boss?93:interceptor?41:caster?46:57,dir:rear?-1:1,speed:boss?116:caster?193:interceptor?241:159,
  hit:0,age:0,wind:0,cool:.66,burn:0,tick:0,slow:0,stun:0,sealed:0,dive:0,cycle:0,idx,alt:y,pitch:0});
 if(voyage)shapeGuildEnemy(mobs.at(-1),rawType);
 if(voyage?shield:wave===3&&idx===0)openShield(mobs.at(-1))
}
function enemyShot(m,target,offset=0,damage=9,speed=326){
 let a=Math.atan2(target.y-m.y,target.x-m.x)+offset;
 bolts.push({x:m.x,y:m.y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,k:1,enemy:true,life:5.8,damage})
}
function updateEnemy(m,dt){
 for(let key of ['cool','hit','slow','stun','burn','sealed'])m[key]=Math.max(0,m[key]-dt);
 if(m.burn>0&&(m.tick-=dt)<=0){m.tick=.52;hurtMob(m,5)}
 if(m.hp<=0)return;
 seal(m);
 if(m.shield)return;
 carryWave(m,dt);
 if(m.stun>0||m.sealed>0){m.volley=null;return}
 let step=dt*(m.slow>0?.43:1);
 if(m.skyKind!=null)skySpell(m,step);
 m.age+=step;
 if(m.boss&&!m.fury&&m.hp<=m.max*.55)royalFan(m);
 if(m.spiral>0){spiralStep(m,step);return}
 let targets=[hero,cart,hero,secondPlane()];
 let target=targets[(m.idx+m.cycle)%4];
 if(m.volley){
  m.volley.delay-=step;
  if(m.volley.delay<=0)firePattern(m);
  if(!m.interceptor)return
 }else if(m.wind>0){
  m.wind-=step;
  if(m.wind<=0)startPattern(m);
  return
 }
 let dx=0,dy=0;
 if(m.dive>0){
  m.dive=Math.max(0,m.dive-step);
  dx=m.v.x*735;dy=m.v.y*735;
  if(dist(m,hero)<60)strike(hero,12);
  if(Math.min(dist(m,cart),dist(m,secondPlane()))<77)strike(cart,12);
 }else{
  let tx,ty;
  if(m.interceptor){
   tx=m.rear?513:825+Math.cos(m.age*1.4)*176;
   ty=clamp(m.alt+170*Math.sin(2.1*m.age+m.idx),175,700)
  }else if(m.caster||m.boss){
   tx=(m.boss?1210:1270)+Math.sin(m.age*1.55)*122;
   ty=440+Math.sin(m.age*1.42+m.idx)*(m.boss?155:223)
  }else{
   tx=335+Math.sin(m.age*.89)*158;ty=215+Math.sin(m.age*1.3)*44
  }
  let v=unit(m,point(tx,ty)),speed=Math.min(dist(m,point(tx,ty))*2.9,m.speed);
  dx=v.x*speed;dy=v.y*speed;
  if(!m.volley&&m.cool<=0&&m.x>80&&m.x<(m.interceptor?1300:1460)){
   m.action=m.interceptor?'dive':m.boss||m.caster||m.x>680?'fan':'rain';
   m.aim=point(target.x,target.y);
   if(target===hero&&m.interceptor){m.aim.x+=hero.vx*.16;m.aim.y+=hero.vy*.16}
   m.dir=m.aim.x<m.x?1:-1;
   m.wind=m.interceptor?.54:.84;return
  }
  for(let n of mobs)if(n!==m&&dist(n,m)<(m.r+n.r)*1.7){
   let repel=unit(n,m);dx+=repel.x*127;dy+=repel.y*151
  }
 }
 m.pitch=mix(m.pitch,clamp(dy*.0013,-.45,.45),Math.min(1,step*9));
 m.dir=dx<0?1:-1;
 let b=point(m.x+dx*step,clamp(m.y+dy*step,177,707));
 if(m.age>1)b.x=clamp(b.x,71,1528);
 if(!blocked(m,b,19)){m.x=b.x;m.y=b.y}
 else if(m.dive){m.dive=0;particle(m.x,m.y,ink)}
}

function updateBolt(b,dt){
 if(b.orb!=null)spellBolt(b,dt);
 b.life-=dt;
 if(b.aim&&b.aim.hp>0){
  let v=unit(b,b.aim);b.vx=v.x*1100;b.vy=v.y*1100
 }
 let a=point(b.x,b.y);b.x+=dt*b.vx;b.y+=dt*b.vy;
 if(b.enemy){
  if(blocked(a,b,6)){particle(b.x,b.y,ink,15);b.life=0;return}
  for(let o of sky?[hero]:[hero,cart,secondPlane()]){
   if(nearSegment(o,a,b)<(o===hero?35:o===cart?52:40)){strike(o===hero?hero:cart,b.damage);b.life=0;break}
  }
 }else for(let m of mobs){
  if(m.hp<=0||b.hit.has(m)||nearSegment(m,a,b)>m.r+(b.heavy?26:12))continue;
  if(m.shield){b.life=0;particle(b.x,b.y,'#99f6fe',7,170);break}
  b.hit.add(m);b.aim=null;hurtMob(m,Math.round((b.ally?10*craft.wing:b.heavy?20:12)*craft.power),b.k,b.ally?1:3);
  if(b.k===1){
   let other=mobs.find(n=>n!==m&&n.hp>0&&dist(n,m)<295);
   if(other){lightning(m,other);hurtMob(other,Math.round(11*craft.power),1)}
  }
  if(!b.heavy){b.life=0;break}
 }
}
function complete(){
 if(mode!=='fight')return;
 if(voyage){settleVoyage();return}
 errand=null;checkpoint();
 const firstClear=!jobDone(job);
 earned=bounty(job,ch)+escortBonus(job);ship.money+=earned;saveShip();receiveGift();
 if(job){
  doneBits|=1<<job;
  try{localStorage.setItem('moxingAirJobs',doneBits)}catch{}
 }else{
  highest=Math.max(highest,Math.min(2,ch+1));if(ch===2)finished=true;
  try{localStorage.setItem('moxingAirStage',highest);if(finished)localStorage.setItem('moxingAirEnd',1)}catch{}
 }
 if(!escortJob(job)&&firstClear&&jobDone(job))unlocked=nextJob(townFor(job));
 resetInputs();mode='result';$('pause').hidden=true;
 flightScene(false)
}
function update(dt){
 advanceSpirits(dt);
 let p=hero;
 if(wall&&(wall.t-=dt)<=0){
  wall=null;
  for(let m of mobs)m.sealed=0
 }
 if(ult){ultimateStep(dt);dt*=.24}
 if(drawing)dt*=.3;
 elapsed+=dt;supplyCD=Math.max(0,supplyCD-dt);
 for(let k of ['ifr','cd','q','dash','drawing'])p[k]=Math.max(0,p[k]-dt);
 cart.ifr=Math.max(0,cart.ifr-dt);hurt=Math.max(0,hurt-dt);bannerTime-=dt;

 if(!ult){
  let v=sky?forgeHeading():motion(),blend=1-Math.exp(-craft.response*dt);
  let speed=craft.speed*(v.boost||1);
  p.vx=mix(p.vx,v.x*475*speed,blend);p.vy=mix(p.vy,v.y*440*speed,blend);
  p.x=clamp(p.x+p.vx*dt,96,1504);p.y=clamp(p.y+p.vy*dt,160,712);
  p.pitch=mix(p.pitch,p.vy*.0007,blend);
  if(!firing&&!keys.KeyJ&&p.cd<=0)p.dir=sky?(Math.sign(v.x)||p.dir):1;
  if((firing||keys.KeyJ)&&!drawing&&!p.cd)attack()
 }
 let wing=p.wing;
 wing.x=mix(wing.x,clamp(p.x-132*p.dir,52,1548),1-Math.exp(-7*dt));
 wing.y=mix(wing.y,p.y+(p.y>586?-76:76)+Math.sin(elapsed*4)*9,1-Math.exp(-7*dt));
 if(!p.trail.length||elapsed-p.trail[0].time>.022){
  p.trail.unshift({x:p.x-61*p.dir,y:p.y-p.pitch*52,time:elapsed,dir:p.dir});
  if(p.trail.length>22)p.trail.pop()
 }
 if(sky){tickSkyForge(dt);return}
 if(voyage){voyageStep(dt);if(mode!=='fight')return}
 else if(trial)updateTrial(dt);
 else if(!mobs.length&&!spawnList.length&&!ult&&!visions.length){
  if(wave===2&&!trialDone){beginTrial();return}
  if(wave>=3){
   route=Math.min(1,route+dt*.14);
   if(route>=1){complete();return}
  }else if((delay-=dt)<=0){
   spawnList=formation();wave++;
   announce((ch===2||jobs[job].leader)&&wave===3?(jobs[job].leader||'玄天号')+' · 逼近':'第'+iz[wave-1]+'波 · 敌袭',1.6);delay=3
  }
 }
 if(raid){
  for(let next of spawnList)next.at+=dt;
  shieldTick(dt)
 }
 if(!raid&&spawnList.length&&spawnList[0].at<=elapsed){
  let next=spawnList.shift();createEnemy(next.type,next.idx,next.shield)
 }
 if(!voyage&&(wave<3||spawnList.length||mobs.length))route=Math.min((wave+.5)/3.65,route+.035*dt);
 travel+=dt*(325+p.vx*.33);
 cart.x=288+route*62+Math.sin(elapsed*.55)*35;cart.y=jobs[job].kind==='boat'?654+Math.sin(elapsed*2)*3:438+Math.sin(elapsed*.63)*92;
 for(let m of mobs)updateEnemy(m,dt);
 stepProjectiles(dt);
 if(hero.hp<=0||cart.hp<=0){mode='result';$('pause').hidden=true;panel('loss')}
}
function stepProjectiles(dt){
 for(let b of bolts)updateBolt(b,dt);
 mobs=mobs.filter(m=>m.hp>0);bolts=bolts.filter(b=>b.life>0&&b.x>-80&&b.x<1710&&b.y>0&&b.y<900)
}

function textAt(str,x,y,size,c=cream,align='center',font='brush',g=ctx){
 g.font=(font==='serif'?'bold ':'')+size+'px '+(font==='serif'?'"Songti SC",serif':font);g.textAlign=align;g.textBaseline='middle';g.fillStyle=c;g.fillText(str,x,y)
}
function ellipse(x,y,a,b,c,line=0,g=ctx){
 g.beginPath();g.ellipse(x,y,a,b,0,0,TAU);
 if(line){g.lineWidth=line;g.strokeStyle=c;g.stroke()}else{g.fillStyle=c;g.fill()}
}
function path(pts,c,w=2,close=false,fill=false,g=ctx){
 if(!pts.length)return;g.beginPath();g.moveTo(pts[0].x,pts[0].y);for(let p of pts.slice(1))g.lineTo(p.x,p.y);
 if(close)g.closePath();if(fill){g.fillStyle=c;g.fill()}else{g.strokeStyle=c;g.lineWidth=w;g.stroke()}
}
function halo(x,y,r,c){
 let s=ctx.createRadialGradient(x,y,1,x,y,r);s.addColorStop(0,c);s.addColorStop(1,c.slice(0,7)+'00');ellipse(x,y,r,r,s)
}
const rects=[[14,149,487,252],[511,123,524,255],[1074,185,446,195],[19,628,435,265],[519,592,454,353],[1006,607,513,285]];
function sprite(i,x,y,w,dir=1,hit=false){
 let r=rects[i],h=w*r[3]/r[2];
 if(i===0&&tier()){
  ctx.save();if(hit)ctx.filter='brightness(1.9)';
  modelArt(ctx,tier(),x,y,w,dir);ctx.restore();return
 }
 ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
 if(hit)ctx.filter='brightness(1.9) sepia(.45)';
 ctx.drawImage(imgs.cast,...r,-w/2,-h/2,w,h);ctx.restore()
}
function jet(i,x,y,w,facing,pitch,hit,c,boost=1){
 ctx.save();ctx.translate(x,y);ctx.rotate(pitch*facing);ctx.scale(facing,1);
 let engine=-w*(i===1?.36:.41),h=i===1?6:i===0?10:7;
 let flame=(.72+.14*Math.sin(clock*57+i))*w*.53*boost;
 let glow=ctx.createLinearGradient(engine-flame,0,engine,0);
 glow.addColorStop(0,c+'00');glow.addColorStop(.74,c+'dc');glow.addColorStop(1,'#fffbd9');
 let offsets=i===4||i===5?[-w*.105,w*.105]:i===1?[-13,14]:[0];
 for(let z of offsets){
  let y0=z+(i===0?5:0);
  path([point(engine-flame,y0),point(engine+4,y0-h),point(engine+5,y0+h)],glow,0,true,true);
  halo(engine,y0,h*2.55,c+'c4');
 }
 sprite(i,0,0,w,i>=3?-1:1,hit);
 ctx.restore()
}
function caravan(){
 if(jobs[job].kind==='boat'){drawBoats();return}
 let b=secondPlane();
 for(let a of [b,cart]){
  let w=a===cart?225:153,x=a.x,y=a.y+Math.sin(clock*2.6)*3;
  for(let z of [-10,10]){
   let end=x-w*.31;
   let grad=ctx.createLinearGradient(end-245,0,end,0);grad.addColorStop(0,'#ffffff00');grad.addColorStop(1,'#fff9dfd9');
   path([point(end-245,y+z),point(end,y+z)],grad,4)
  }
  if(voyage&&escortJob(job)){
   ctx.save();if(cart.ifr>.15)ctx.filter='brightness(1.56)';
   guildPicture(ctx,'bizprops',3,x,y,w,w*.55,-1);ctx.restore()
  }else jet(jobs[job].kind==='patrol'?2:1,x,y,w,1,.029*Math.sin(clock*1.6),cart.ifr>.15,'#ffb643',.88);
  if(cart.hp<85&&mode==='fight')halo(x-w*.3,y+10,30,'#ff3104d6')
 }
}
function drawHero(){
 let p=hero,x=p.x,y=p.y+Math.sin(clock*3.7)*2,k=p.element,c=tones[k],v=p.dir;
 let w=p.wing;
 for(let i=1;i<p.trail.length;i++){
  let a=p.trail[i-1],b=p.trail[i];if(a.dir!==v||b.dir!==v||dist(a,b)>90)continue;
  let q=1-i/p.trail.length;
  ctx.save();ctx.globalAlpha=q*.54;
  for(let z of [-8,8]){
   path([point(a.x-(elapsed-a.time)*418*v,a.y+z),point(b.x-(elapsed-b.time)*418*v,b.y+z)],z<0?'#fff8df':c,5*q)
  }
  ctx.restore()
 }
 if(guild.runes.some(n=>n)){
  let color=['#ff8834','#ffeab6','#4aeae0','#bc8bff'][guild.runes.indexOf(Math.max(...guild.runes))];
  for(let s of [-1,1]){
   let a=point(x-v*41,y+s*24),b=point(x-v*87,y+s*38);
   halo(b.x,b.y,25,color+'bb');
   path([a,b,point(x-v*180,y+s*(36+Math.sin(clock*9)*9))],color,3);
   ellipse(b.x,b.y,7,4,cream)
  }
 }
 jet(2,w.x,w.y,91,v,p.pitch*.52,false,'#3fe2eb',1.42);
 ctx.save();if(p.ifr>.4)ctx.globalAlpha=.67;
 jet(0,x,y,184,v,p.pitch,p.ifr>.54,c,p.dash>craft.dash-.38?2.6:1.33);
 if(p.cd>.103)halo(x+v*77,y+78*p.pitch+3,25,c+'cc');
 ctx.restore();
 if(mode==="talk"||!sky&&elapsed<4&&y>265){
  ctx.fillStyle='#b82816';path([point(x-10,y-71),point(x+10,y-71),point(x,y-60)],'#b82816',1,true,true);
  ctx.drawImage(black,x-87,y-115,174,46);textAt('飞墨一号',x,y-91,23)
 }
}
function enemyArt(m){
 let w=m.boss?307:m.interceptor?141:m.caster?148:195,h=m.boss?83:m.caster?59:43;
 let x=m.x,y=m.y;
 if(m.boss)halo(x,y,180,'#fb4b1947');
 if(m.automaton!=null){
  w=m.boss?291:m.warden?213:131;h=w*.41;
  drawSkyBeast(m,w);
  if(m.shield)return
 }else if(m.skyKind!=null){
  w=m.boss?260:144;h=w*.44;
  flyingCreature(m.skyKind,x,y,w,m.dir,m.age,m.pitch,m.hit)
 }else jet(m.interceptor?3:m.caster?4:5,x,y,w,-m.dir,m.pitch,m.hit>.06,m.caster?'#b448ef':'#ff6924',m.dive?1.9:.87);

 drawPattern(m);
 if(m.burn>0)for(let j=0;j<9;j++){
  let t=(m.age*1.7+j*.27)%1;
  halo(x+Math.sin(61*j)*w*.26,y+h*.74-t*72,18*(1-t)+7,'#ff5100ed')
 }
 if(m.slow>0)ellipse(x,y,w*.58,h*1.18,'#098ea7',3)
 let by=Math.max(140,y-h-18),bw=m.boss?182:90;
 let under=m.automaton!=null&&m.warden&&by<175;
 if(under)by=y+h+9;
 ctx.fillStyle='#31221c';ctx.fillRect(x-bw/2,by,bw,9);ctx.fillStyle='#cd402a';ctx.fillRect(x-bw/2+2,by+2,(bw-4)*Math.max(m.hp/m.max,0),5);
 if(m.boss||m.thief||m.skyKind!=null||m.warden){
  let label=m.name||(m.thief?(jobs[job].target||'飞贼'):(jobs[job].leader||'玄天号'));
  let width=label.length*28+55;
  let ly=under?by+31:by-20;
  ctx.drawImage(m.thief?portRed:black,x-width/2,ly-24,width,45);textAt(label,x,ly,m.boss?26:21)
 }
 if(m.sealed||m.stun){
  ctx.save();ctx.translate(x,y);ctx.rotate(-.13);ctx.fillStyle=m.sealed?red:colors[1];ctx.fillRect(-28,-28,56,56);
  ctx.strokeStyle=cream;ctx.lineWidth=1.5;ctx.strokeRect(-24,-24,48,48);textAt(m.sealed?'封':'惊',0,2,42);ctx.restore()
 }
}
function telegraph(m){
 if(m.wind<=0)return;
 ctx.save();ctx.globalAlpha=.48+.2*Math.sin(elapsed*15);
 let color=m.caster?'#742395':'#b92b12';
 ctx.setLineDash([12,9]);
 if(m.action==='rain'){
  for(let i=-2;i<=2;i++)path([m,point(m.x+i*145,m.y+410)],color,2.4)
 }else{
  path([m,m.aim],color,2.5);ellipse(m.aim.x,m.aim.y,25+m.wind*29,25+m.wind*29,color,3)
 }
 ctx.restore()
}

function wallArt(s,preview=false){
 if(!s)return;
 ctx.save();ctx.globalAlpha=preview?.55:clamp(s.t*1.6,0,1);
 let pts=s.circle?s.pts:[s.a,s.b];
 if(s.circle){
  path(pts,'#ac321526',1,true,true);path(pts,ink,10,true);path(pts,'#f0ab58',2,true)
 }else{
  let u=s.a.x===s.b.x?1:0;
  path(pts,'#0b121139',41);path(pts,'#181c1e',24);path(pts,'#ba8a46',3);
  for(let i=0;i<dist(s.a,s.b);i+=6){
   let x=s.a.x+(1-u)*i,y=s.a.y+u*i,f=16+Math.sin(i*35+elapsed*3)*11+Math.cos(i)*6;
   path([point(x-4*u,y-4*(1-u)),point(x+f*u-5,y-f*(1-u)-5)],'#141815b0',4)
  }
  for(let p of pts){ellipse(p.x,p.y,17,17,ink);ellipse(p.x,p.y,12,12,'#f2c889',2)}
 }
 if(!preview){
  let labelY=s.circle?Math.min(...s.pts.map(p=>p.y))-22:s.y;
  ctx.drawImage(black,s.x-66,labelY-32,132,59);textAt((s.circle?'封 ':'壁 ')+Math.ceil(s.t)+'s',s.x,labelY,28,'#ffd692')
 }
 ctx.restore()
}
function drawBolt(b){
 let c=b.orb!=null?flightBeastColors[b.orb]:b.enemy?'#cd5eff':tones[b.k],r=b.enemy?15:b.heavy?18:11;
 ctx.save();ctx.translate(b.x,b.y);ctx.rotate(Math.atan2(b.vy,b.vx));
 halo(0,0,r*1.75,c+'78');
 for(let i=0;i<7;i++){
  let h=(i-3)*r*.25,jitter=.72+.58*vfxNoise(i+(b.k||0)*17,clock*1.7);
  path([point(0,h),point(-r*(2+jitter),h*1.5)],i%3?ink:c,r*.34)
 }
 ellipse(0,0,r*1.22,r*.92,ink);ellipse(3,0,r*.86,r*.58,c);ellipse(6,0,r*.43,r*.2,cream);ctx.restore()
}
function effects(dt){
 for(let e of fx){
  let t=e.t/e.life;
  ctx.save();ctx.globalAlpha=clamp(t*1.6,0,1);
  if(e.type==='dot'){
   e.x+=e.vx*dt;e.y+=e.vy*dt;e.vy+=dt*596;
   if(e.stroke){let k=Math.hypot(e.vx,e.vy)||1;path([point(e.x-e.vx/k*e.r*2,e.y-e.vy/k*e.r*2),point(e.x,e.y)],e.c,Math.max(.8,e.r*t))}
   else ellipse(e.x,e.y,e.r*t,e.r*t*.72,e.c)
  }else if(e.type==='text')textAt(e.str,e.x,e.y-(1-t)*44,e.r,e.c);
  else if(e.type==='ring'){
   let u=1-t,r=e.r*(1-t*t);ellipse(e.x,e.y,r,r*.67,e.c,Math.max(2,t*10));ellipse(e.x,e.y,r*.92,r*.61,'#fff3c9b5',1.4);ctx.globalAlpha*=u*.55;ellipse(e.x,e.y,r*.48,r*.34,e.c,3)
  }else if(e.type==='arc'){
   path(e.nodes,'#25153caa',Math.max(6,12*t+2));path(e.nodes,'#a35cff',8*t+1.5);path(e.nodes,'#fff4ff',Math.max(1.5,3*t))
  }else if(e.type==='ghost'){ctx.globalAlpha=t*.34;sprite(0,e.x,e.y,181,e.str)}
  ctx.restore();e.t-=dt
 }
 fx=fx.filter(e=>e.t>0)
}
const surge=document.createElement('canvas'),wash=surge.getContext('2d');
surge.width=1600;surge.height=900;
function splash(){
 let {age:t,x,y,strokes,dir}=ult;
 ctx.save();ctx.globalAlpha=clamp((2.38-t)*2.7,0,1);
 ctx.fillStyle='rgba(8,12,21,'+Math.min(.58,t*1.8)+')';ctx.fillRect(0,0,W,H);
 ctx.translate(x,y);ctx.scale(dir,1);
 let fade=ctx.globalAlpha;
 ctx.globalAlpha=fade*.62;
 for(let s of strokes){
  let f=(t-s.lag)*1.05;if(f<=0||f>1.65)continue;
  let start=Math.max(0,(f-.56)*1.02),end=Math.min(f*1.27,1.16);
  let points=[],widths=[];
  for(let i=0;i<=33;i++){
   let k=i/33,z=mix(start,end,k),a=s.a+Math.sin(s.off+z*5)*.55;
   let r=z*1450*s.len;
   let px=r*Math.cos(a),py=r*Math.sin(a)*.47-145*Math.sin(z*PI);
   points.push(point(px,py));widths.push(s.w*Math.pow(Math.sin(PI*k),.84)*(.32+z)*(.85+.14*Math.sin(i*23+s.off)))
  }
  let left=[],right=[];
  for(let i=0;i<points.length;i++){
   let p=points[i],v=unit(points[Math.max(i-1,0)],points[Math.min(i+1,33)]);
   left.push(point(p.x+v.y*widths[i],p.y-v.x*widths[i]));right.push(point(p.x-v.y*widths[i],p.y+v.x*widths[i]))
  }
  path(left.concat(right.reverse()),s.color,1,true,true);
  for(let i of [20,22,26,30,32]){
   let p=points[i],r=1+Math.abs(Math.sin(s.off*i))*s.w*.14;
   ellipse(p.x+Math.cos(i+s.off)*76,p.y+Math.sin(i+s.off)*113,r,r,s.color)
  }
 }
 ctx.globalAlpha=fade*clamp(t*4,0,1);
 let front=Math.min(1600,t*2130),offset=Math.max(0,t-.9)*680;
 wash.clearRect(0,0,1600,900);
 wash.drawImage(imgs.burst,0,0);
 wash.globalCompositeOperation='destination-in';
 let edge=Math.min(front+145,1600),grad=wash.createLinearGradient(edge-300,0,edge,0);
 grad.addColorStop(0,'#000');grad.addColorStop(1,'#0000');wash.fillStyle=grad;
 wash.fillRect(0,0,1600,900);wash.globalCompositeOperation='source-over';
 ctx.drawImage(surge,offset,-500);
 for(let i=0;i<88;i++){
  let l=(((i*773)%1537)+t*1338)%1550;
  if(l>front)continue;
  let a=i*1.28,r=Math.sin(a*l*.00024+t*3),py=(Math.sin(a)*.38-.12)*l+r*23;
  path([point(l,py),point(l-r*32,py-5*r)],i%2?'#ffcc65':tones[i%3],1.6+i%3)
 }
 ctx.restore();ctx.save();
 ctx.globalAlpha=clamp(Math.min(t*5,(2.38-t)*3),0,1);
 ctx.translate(793,281);ctx.rotate(-.1);let f=.85+Math.min(t*.46,.3);ctx.scale(f,f);
 ctx.shadowColor=ink;ctx.shadowBlur=8;textAt('泼墨',0,0,184,cream,'center','wild');ctx.shadowBlur=0;
 ctx.fillStyle=red;ctx.fillRect(169,-58,50,106);textAt('三',194,-28,42);textAt('灵',194,17,42);
 ctx.restore()
}
const mist=document.createElement('canvas');
mist.width=660;mist.height=145;
{
 let g=mist.getContext('2d');
 g.scale(1,.25);
 for(let i=0;i<97;i++){
  let x=rand(115,545),y=rand(156,422),r=rand(54,116);
  let grad=g.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,'#fffdf548');grad.addColorStop(1,'#fffdf500');
  ellipse(x,y,r,r,grad,0,g)
 }
}
function backdrop(){
 let pic=imgs[missionScene()],v=route||0,pan=(hero.y-428)*.09;
 if(jobs[job].kind==='boat'){
  ctx.drawImage(pic,-v*170,-14,W+185,878);
  ctx.fillStyle='#298fa2';ctx.fillRect(0,864,W,38)
 }else ctx.drawImage(pic,-26-v*226,-77-pan,W+280,H+146)
 ctx.save();
 for(let i=0;i<13;i++){
  let scale=.38+(i%4)*.19,l=travel*(.31+i%5*.11)+clock*11;
  let x=1690-((i*397+l)%2400),y=(i*311)%883-pan*(1.05+scale);
  ctx.globalAlpha=.25+i%3*.095;
  ctx.drawImage(mist,x,y,735*scale,143*scale)
 }
 for(let i=0;i<48;i++){
  let x=1660-((i*1273+travel*(1.42+i%5*.27)+clock*55)%1930),y=(i*241)%901;
  ctx.globalAlpha=.15+.22*Math.cos(i*144)**2;
  path([point(x,y),point(x+26+i%7*15,y)],ch===1?'#fff9ec':i%3?'#ffffff':'#bd8962',i%2?1.6:1)
 }
 ctx.restore()
}

function foliage(menu=false){
 for(let i=0;i<35;i++){
  let t=clock*.6+i*128.75,x=1750-((t*(34+i%9*11))%1880)+40*Math.sin(t*.7),y=(i*175+t*(14+i%8*4))%970-25;
  if(menu&&x<660&&y<740)continue;
  ctx.save();ctx.translate(x,y);ctx.rotate(t*.8);ctx.globalAlpha=.44+(i%5)/10;
  let r=3+i%7;
  if(!menu&&ch===1)halo(0,0,r,'#fff1a7');
  else{ctx.fillStyle=menu||ch===0?'#ae2b0f':'#ec6c58';ctx.beginPath();ctx.moveTo(-r,0);ctx.quadraticCurveTo(0,r*.86,r,0);ctx.quadraticCurveTo(0,-r*.72,-r,0);ctx.fill()}
  ctx.restore()
 }
}
function statusBar(x,y,label,o,c){
 textAt(label,x,y,29,cream,'left');
 let ratio=clamp(o.hp/o.max,0,1);
 ctx.fillStyle='#050706';ctx.fillRect(x+78,y-10,219,18);
 ctx.fillStyle=c;ctx.fillRect(x+80,y-8,215*ratio,14);
 ctx.fillStyle='#fffbde77';ctx.fillRect(x+80,y-8,215*ratio,3);
 textAt(Math.max(0,o.hp)+' / '+o.max,x+312,y,21,cream,'left','serif')
}
const controls=[
 [228,'火','1'],[321,'雷','2'],[414,'水','3'],
 [657,'飞墨','左键 / J'],[802,'封 · 壁','右键'],[947,'焚川','Q'],[1092,'冲刺','空格'],[1325,'泼墨','E']
];
function hud(){
 let p=hero;
 ctx.drawImage(black,-58,-1,582,149);statusBar(44,53,'战机',p,'#d44c35');statusBar(44,99,jobs[job].unit,cart,'#c7944a');
 ctx.drawImage(black,520,-11,560,152);
 textAt(missionTitle(),800,39,voyage?31:36);
 textAt('航程  '+Math.floor(route*100)+'%　　敌袭  '+Math.max(wave,0)+' / '+(voyage?jobs[job].count:3),800,78,21,cream,'center','serif');
 path([point(626,103),point(974,103)],'#ad996a',2);path([point(626,103),point(626+route*348,103)],'#ffcf78',5);
 let steps=voyage?jobs[job].legs.length:3;
 for(let i=0;i<=steps;i++){ctx.save();ctx.translate(626+i*348/steps,103);ctx.rotate(.785);ctx.fillStyle=route>=i/steps?'#f3c583':'#9b805b';ctx.fillRect(-5,-5,10,10);ctx.restore()}
 if(bannerTime>0&&!ult&&!raid&&!trial&&!(voyage?.order?.age>=1.6)){
  ctx.save();ctx.globalAlpha=Math.min(1,bannerTime*3);
  ctx.drawImage(black,540,119,520,76);textAt(banner,800,158,34);ctx.restore()
 }
 flightBar()
}
function flightBar(){
 let p=hero;
 let shade=ctx.createLinearGradient(0,744,0,900);shade.addColorStop(0,'#130f0c00');shade.addColorStop(1,'#130f0cb8');ctx.fillStyle=shade;ctx.fillRect(0,744,W,156);
 ctx.drawImage(black,34,756,549,145);ctx.drawImage(black,472,755,835,145);ctx.drawImage(black,1182,743,323,166);
 for(let i=0;i<8;i++){
  let [x,label,key]=controls[i],y=811,sel=p.element===i,c=i<3?colors[i]:ink;
  if(i===5)label=skills[p.element];
  let cd=[0,0,0,0,p.drawing,p.q,p.dash,0][i];
  if(i<3||i===7){
   let big=i===7,r=big?50:sel?38:31;
   if(sel||big&&p.power>=100)halo(x,y,r+27,big?'#ff9422':tones[i]+'da');
   ellipse(x,y,r,r,big?p.power>=100?'#a92d16':ink:c);
   ellipse(x,y,r-3,r-3,sel||big?'#ffdf9c':'#ddcfb9',1.4);
   if(big){
    ctx.beginPath();ctx.arc(x,y,r,-PI/2,TAU*p.power/100-PI/2);ctx.lineWidth=5;ctx.strokeStyle='#ffd17f';ctx.stroke();
    textAt(label,x,y-3,33);textAt(p.power+'%',x,y+24,17,cream,'center','serif')
   }else{textAt(label,x,y+1,sel?44:35)}
  }else{
   if(i!==3)path([point(x-73,796),point(x-73,862)],'#b294655e',1);
   textAt(cd>0?cd.toFixed(1)+' s':label,x,y+1,32,cd>0?'#cbac82':i===5?tones[p.element]:cream)
  }
  textAt(key,x,i===7?880:865,21,'#ffdfac','center','serif')
 }
 supplyHud();eventHud();if(voyage)voyageHud();
 if(joystick){
  let j=joystick;ellipse(j.x,j.y,70,70,'#211b1755');ellipse(j.x+j.dx,j.y+j.dy,28,28,'#fff0cdbb')
 }
}
function render(dt){
 ctx.clearRect(0,0,W,H);
 if(mode==='menu'){foliage(true);return}
 if(mode==='port'){paintPort();return}
 if(mode==='cinema'){drawCinema();return}
 ctx.save();if(shake>.4){ctx.translate(rand(-shake,shake),rand(-shake,shake));shake*=Math.exp(-14*dt)}
 if(sky)paintSkyForge();else backdrop();
 if(voyage)voyageSky();for(let m of mobs)telegraph(m);
 wallArt(wall);
 if(mode==="fight")drawTrial();
 let people=sky?[...mobs,hero]:[cart,...mobs,hero];
 for(let m of people)if(m===hero)drawHero();else if(m===cart)caravan();else enemyArt(m);
 if(mode==="fight")drawRaid();
 for(let b of bolts)drawBolt(b);
 if(ult){splash();ctx.save();ctx.globalAlpha=.66;for(let m of mobs)enemyArt(m);ctx.restore()}
 effects(dt);if(mode==="fight")showApparitions();ctx.restore();
 if(hurt>0){ctx.strokeStyle='rgba(170,27,10,'+hurt+')';ctx.lineWidth=32;ctx.strokeRect(0,0,W,H)}
 if(mode==='talk'){
  ctx.drawImage(black,488,21,624,137);
  textAt(sky?'云上天机坊':ending?(job?(job>=12?'终回 · ':'余韵 · ')+sagas[townFor(job)].name:'尾声 · 归种'):missionTitle(),800,92,job?47:55);
 }else if(mode==='fight'){
  if(sky)skyHud();else hud();
  if(drawing){
   path(drawing,ink,10);path(drawing,'#ffd990',2);
   let s=shape(drawing);wallArt(s,true);
   let title=s?(s.circle?'松开封印':'松开筑墙'):'画圈封印 · 划线筑墙';
   let x=clamp(mouse.x,184,1415),y=clamp(mouse.y-60,147,738);
   ctx.drawImage(black,x-180,y-30,360,61);textAt(title,x,y+2,25)
  }
 }
}

let pen=false,activePointer=null;
function action(i){
 if(i<3)switchTo(i);
 else if(i===3){let a=nearest(hero);if(a){mouse=point(a.x,a.y);if(!hero.cd)attack()}else announce('静候来敌',1)}
 else if(i===4){if(!hero.drawing){pen=!pen;announce(pen?'请在战场画圈或划线':'已收笔',1.5)}else announce('落笔冷却中',1)}
 else if(i===5)cast();else if(i===6)dash();else flood()
}
function locate(e){
 let r=$('world').getBoundingClientRect();return point((e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height)
}
$('world').onpointerdown=e=>{
 if(mode==='cinema'){if(film.t>.35)endFilm();return}
 if(overlay==='waymap'){e.preventDefault();if(e.button===0)wayMapClick(locate(e));return}
 if(overlay==='ritual'||overlay==='peakBook'){e.preventDefault();if(e.button===0)peakPageClick(locate(e));return}
 if(overlay==='skyChart'){skyChartPick(locate(e));return}
 if(overlay==='atlas'){atlasPick(locate(e));return}
 if(mode==='port'&&!overlay){if(duel)martialPointer(e,locate(e));else groundClick(locate(e));return}
 if(mode!=='fight'||overlay||ult)return;
 e.preventDefault();tune();let pos=locate(e);
 if(sky&&e.button===0&&skyPointer(pos))return;
 if(supplyClick(pos))return;
 if(e.pointerType==='touch'&&pos.x<225&&pos.y>545&&pos.y<767&&!pen){joystick={...pos,id:e.pointerId,dx:0,dy:0};$('world').setPointerCapture(e.pointerId);return}
 if(activePointer!=null)return;
 if(e.button===0&&pos.y>770){
  let index=controls.findIndex(([x],i)=>Math.abs(pos.x-x)<(i<3?46:70));if(index>=0){action(index);return}
 }
 mouse=pos;
 if(e.button===2||pen){
  pen=false;if(hero.drawing>0){announce('落笔冷却中',1);return}
  drawing=[mouse];firing=false
 }else if(!e.button){firing=true;if(!hero.cd)attack()}
 activePointer=e.pointerId;$('world').setPointerCapture(e.pointerId)
}
$('world').onpointermove=e=>{
 if(mode!=='fight'||overlay)return;
 let pos=locate(e);
 if(joystick?.id===e.pointerId){
  let j=joystick,v=unit(j,pos),d=Math.min(48,dist(j,pos));j.dx=d*v.x;j.dy=d*v.y;return
 }
 mouse=pos;
 if(drawing&&dist(mouse,drawing[drawing.length-1])>4)drawing.push(mouse)
}
$('world').onpointerup=e=>{
 if(duel){duel.pressed=-1;return}
 if(joystick?.id===e.pointerId){joystick=null;return}
 if(e.pointerId!==activePointer)return;
 activePointer=null;firing=false;
 if(drawing){mouse=locate(e);drawing.push(mouse);finishDrawing()}
}
$('world').onpointercancel=()=>resetInputs();
document.oncontextmenu=e=>e.preventDefault();
onkeydown=e=>{
 if($('stage').inert)return;
 let code=e.code;
 if(['Space','ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Enter'].includes(code))e.preventDefault();
 if((overlay==='atlas'||overlay==='waymap')&&code==='Tab')e.preventDefault();
 if(e.repeat)return;
 if(overlay==='ritual'||overlay==='peakBook'){peakPageKey(code);return}
 if(overlay==='waymap'){wayMapKey(code);return}
 if(code==='KeyP'&&mode==='port'&&(!overlay||overlay==='map'||overlay==='atlas')&&(!duel||duel.trail)){openWayMap();return}
 if(mode==='port'&&!overlay&&code==='KeyV'){openPeakBook();return}
 if(duel&&!overlay&&code==='Digit5'){castPeakSkill();return}
 if(overlay==='skyChart'){
  if(['Escape','KeyM'].includes(code))closeSkyChart();
  return
 }
 if(overlay==='atlas'){
  if(code==='Escape'||code==='KeyM')closeChart();
  if(code==='Tab')toggleAtlas();
  return
 }
 if(duel?.trail&&!overlay){
  if(code==='KeyM'){trailChart();return}
  if(code==='KeyF'){trailInteract();return}
 }
 if(mode==='cinema'){if(['Escape','Enter','Space'].includes(code))endFilm();return}
 if(sky&&mode==='fight'&&!overlay&&skyKey(code))return;
 if(!overlay&&(duel||mode==='fight')&&useGood(code))return;
 if(duel&&!overlay){
  keys[code]=true;
  if(code==='Escape'){duelMenu();return}
  let index=['KeyJ','KeyY','KeyE','Digit1','Digit2','Digit3','Digit4'].indexOf(code);
  if(index>=0)martialAction(index);return
 }
 if(code==='Escape'){
  if(overlay)dismiss();else if(mode==='fight')panel('pause');else if(mode==='port'){if(errand)errandInfo();else if(runner.dest)clearRoute();else if(outside)enterTown(city);else home()}return
 }
 if(overlay){
  if((overlay==='jianghu'||overlay==='stall')&&code==='KeyN'||overlay==='map'&&code==='KeyM'||overlay==='bag'&&code==='KeyB')dismiss();
  else if(overlay==='offer'&&['Enter','KeyF'].includes(code)){tap();accept()}
  else if(overlay==='garage'&&code==='KeyH')dismiss();
  else if(overlay==='garage'&&['Enter','KeyF'].includes(code))takeoff();
  else if(overlay==='delivery'&&['Enter','KeyF'].includes(code))$('keep').click();
  return
 }
 if(mode==='port'){
  keys[code]=true;
  if(code==='KeyF'||code==='Enter'){tap();interact()}
  if(code==='KeyH'){tap();visitGarage()}
  if(code==='KeyB'){tap();satchel()}
  if(code==='KeyN'){tap();if(outside)visitStall();else openJianghu()}
  if(code==='KeyK'&&!errand){tap();startDuel(true)}
  if(code==='KeyM'){tap();book()}
  return
 }
 if(mode==='talk'){if(['Space','Enter'].includes(code))nextLine();return}
 if(mode==='menu'){if(code==='Enter')$('start').click();return}
 if(mode!=='fight')return;
 keys[code]=true;
 if(ult||drawing)return;
 let i=['Digit1','Digit2','Digit3'].indexOf(code);if(i>=0)switchTo(i);
 if(code==='Space')dash();
 if(code==='KeyQ')cast();
 if(code==='KeyE')flood()
}
onkeyup=e=>{keys[e.code]=false}
onblur=()=>{resetInputs();if(overlay==='ritual'&&peakMovie.age<peakReadAt){peakMovie.paused=true;drawRite(peakMovie)}if(duel&&!overlay)duelMenu();if(mode==='fight'&&!overlay)panel('pause')}
let last=0;
function frame(now){
 let dt=clamp((now-last)/1000,0,.066);last=now;
 if(!overlay){
  clock+=dt;song(dt);
  if(mode==='port'){tickTown(dt);if(duel){tickDuel(dt)}else walk(dt)}
  if(mode==='cinema'){film.t+=dt;if(film.t>=film.length)endFilm()}
  if(mode==='fight'){
   let left=dt;while(left>0&&mode==='fight'&&!overlay){let step=Math.min(left,1/75);update(step);left-=step}
  }
  render(dt)
 }
 if(overlay==='ritual')tickRite(dt);
 if(overlay==='peakBook')tickPeakBook(dt);
 if(overlay==='waymap')drawWayMap(dt);
 if(overlay==='stall'){clock+=dt;tickStore(dt);paintPort()}
 if(overlay==='garage')paintGarage(dt);
 requestAnimationFrame(frame)
}

