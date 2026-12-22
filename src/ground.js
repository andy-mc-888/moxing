// 每段航程有两项地面准备。旧存档按原任务编号继续。
const plans=[
 [['gather','稻种','清点商队的三袋稻种'],['haul','粮车','分两趟把稻种送上粮车']],
 [['escort','药船','跟随领航灯，引船队靠岸'],['timing','缆绳','收紧码头的三根缆绳']],
 [['chase','密信','截住传递密信的纸鸢'],['order','印记','按顺序比对三处通关印']],
 [['gather','药篓','在晾场收齐三只药篓'],['timing','药匣','在颠簸前锁好药匣']],
 [['haul','春茶','把两箱春茶送到茶船'],['escort','茶船','伴着领航灯送船出埠']],
 [['order','钟声','依次敲响寺门的三口钟'],['chase','经卷','追回夹着残页的纸鸢']],
 [['haul','铁索','将两捆铁索运到桥头'],['timing','桥钉','按节拍敲紧三枚桥钉']],
 [['gather','邮袋','在关内找回三只邮袋'],['escort','驿灯','跟随驿灯穿过风雪']],
 [['chase','哨信','截下敌方传信的纸鸢'],['order','烽火','依次点亮关口的烽火']],
 [['gather','河灯','在河畔点亮三盏引路灯'],['order','水闸','按灯号打开三道水闸']],
 [['order','水令','按顺序核对水令上的印记'],['timing','闸绳','卡准时机拉住闸绳']],
 [['escort','戏班','跟紧灯笼，送戏班过街'],['chase','花笺','收回孩子们的祈愿纸鸢']],
 [['order','村名','按铜钉顺序核对三处村名'],['haul','新种','把两袋新种搬到粮船']],
 [['gather','手印','收集三份分泉约拓本'],['escort','窑旗','跟随倒悬的窑旗找引水口']],
 [['chase','桥图','追上绘有旧栈道的纸鸢'],['timing','碑钉','敲松藏住桥契的三枚碑钉']],
 [['timing','灯芯','给三盏引航灯换芯'],['escort','渡灯','护送义渡灯火到码头']],

];
const relays=[
 plans[0],
 [['order','星灯','按次序点亮夜航星灯'],['chase','风信','追上带回风向的纸鸢']],
 [['escort','种车','护送最后一车稻种入站'],['timing','封签','给三份稻种压上封签']]
];
const plan=()=>guildFlight(job)?[]:job?plans[job]:relays[chosenChapter];
const hangarDoor=point(1078,389),hangarNear=()=>!outside&&dist(runner,hangarDoor)<78;
const ready=()=>!!errand&&errand.stage===plan().length;
const prepKey='moxingPrep1';
let sparks=[],notice='',noticeLife=0,seekGarage=false;
function checkpoint(){
 try{
  if(errand)localStorage.setItem(prepKey,JSON.stringify([job,chosenChapter,errand.stage,errand.leg||0,errand.herbs||0]));
  else localStorage.removeItem(prepKey)
 }catch{}
}
function resumePrep(){
 try{
  let data=JSON.parse(localStorage.getItem(prepKey));
  if(!Array.isArray(data))return;
  let [i,c,s,leg=0,herbs=0]=data;
  if(!jobs[i]||townFor(i)!==city||!jobOpen(i)||![0,1,2].includes(c)||![0,1,2,3].includes(s))return;
  job=i;chosenChapter=c;
  startErrand(guildFlight(i)?0:s);
  if(guildFlight(i)){
   if(Number.isInteger(leg)&&jobs[i].legs[leg])errand.leg=leg;
   if(i===valleyJob&&Number.isInteger(herbs))errand.herbs=clamp(herbs,0,8);
   checkpoint()
  }
 }catch{}
}
function flashGround(text,duration=1.8){
 notice=text;noticeLife=duration
}
function burstAt(p,color='#f5b534'){
 for(let i=0;i<25;i++){
  let a=TAU*i/25,v=rand(33,155);
  sparks.push({x:p.x,y:p.y-18,vx:v*Math.cos(a),vy:v*Math.sin(a)-68,t:0,color})
 }
}
function startErrand(stage=0){
 clearRoute();closePanel();
 let [kind,label,title]=plan()[stage]||['ready','机库','整备完毕，前往机库'];
 let coords=[[570,411],[1017,575],[686,670]];
 if(kind==='order'){
  coords=[[553,575],[754,448],[965,642]];
  let k=(job+chosenChapter+1)%3;coords.push(...coords.splice(0,k))
 }
 if(kind==='timing')coords=[[788,541]];
 if(kind==='haul')coords=[[522,570],[1080,603]];
 if(kind==='chase'||kind==='escort')coords=[[592,492],[935,438],[1067,617],[759,675],[485,585],[737,445],[1003,549]];
 if(kind==='ready'||kind==='duel')coords=[];
 if(kind==='duel')title=threats[job];
 errand={stage,kind,label,title,time:0,found:0,carrying:false,misses:0,index:1,joined:false,
  items:coords.map(([x,y])=>({x,y,done:false}))};
 if(kind==='chase'||kind==='escort')errand.moving={...errand.items[0]};
 flashGround(ready()?'整备完成　·　前往机库':iz[stage]+'　'+title,2.25);
 townBackground();checkpoint();tone(392,.35);tone(587,.42,.05,587,'sine',.15)
}
function completeStep(){
 burstAt(runner);startErrand(errand.stage+1)
}
function markItem(o){
 if(errand.kind!=='timing')o.done=true;
 errand.found++;burstAt(o);
 tone(392+errand.found*132,.52,.075);
 if(errand.found===3)completeStep()
}
function beatValue(){return Math.sin(errand.time*2.55)}
function beatRange(){return Math.min(.82,.32+errand.misses*.1)}
function beatNear(){return errand?.kind==='timing'&&dist(runner,errand.items[0])<116}
function hitBeat(){
 if(!beatNear())return;
 if(Math.abs(beatValue())<=beatRange()){
  errand.misses=0;errand.time=-.56;
  let o=errand.items[0];markItem(o);
  if(!ready()&&errand.kind==='timing')flashGround('正中　·　'+errand.found+' / 3',.55)
 }else{
  errand.misses++;tone(131,.2);flashGround('等指针进入金色区域',.72)
 }
}
function collect(){
 let a=errand;if(!a||ready()||duel)return;
 if(a.kind==='gather'||a.kind==='order'){
  let i=a.items.findIndex(o=>!o.done&&dist(runner,o)<65);
  if(i<0)return;
  if(a.kind==='order'&&i!==a.found){flashGround('先去第 '+(a.found+1)+' 处',.6);return}
  markItem(a.items[i])
 }else if(a.kind==='haul'){
  let target=a.items[+a.carrying];
  if(dist(target,runner)>73)return;
  burstAt(target);tone(a.carrying?740:440,.35);
  if(a.carrying)a.found++;
  a.carrying=!a.carrying;
  if(a.found===2)completeStep();
  else flashGround(a.carrying?'已装货　·　送往东侧':'再运一趟',1.1)
 }
}
function tickTown(dt){
 if(outside)tickStore(dt);
 noticeLife-=dt;
 for(let p of sparks){p.t+=dt;p.x+=dt*p.vx;p.y+=dt*p.vy;p.vy+=220*dt}
 sparks=sparks.filter(p=>p.t<.78);
 let a=errand;if(!a||overlay||duel)return;
 a.time+=dt;
 if(!a.moving)return;
 let m=a.moving,range=dist(m,runner),chase=a.kind==='chase';
 if(chase&&range<72){
  burstAt(m);tone(770,.35);
  if(++a.found===2){completeStep();return}
  a.index=(a.index+2)%a.items.length;
  Object.assign(m,a.items[a.index]);a.index=(a.index+1)%a.items.length;
  flashGround('还有一只！',1)
 }else if(!chase){
  if(range<115)a.joined=true;
  if(!a.joined||range>179)return
 }
 let d=a.items[a.index],v=unit(m,d),speed=chase?154:121;
 if(dist(m,d)<=speed*dt){
  Object.assign(m,d);a.index++;burstAt(m,'#ffd674');
  if(!chase){tone(330+50*a.index,.25);if(a.index===a.items.length){completeStep();return}}
  a.index%=a.items.length
 }else{m.x+=v.x*speed*dt;m.y+=v.y*speed*dt}
 if(runner.dest?.action==='follow')Object.assign(runner.dest,{x:m.x,y:m.y})
}
function groundHint(){
 let a=errand;
 if(ready())return hangarNear()?'F  进入机库　·　整备起飞':'跑到东北方机库　·　H 引路　·　到门口按 F';
 if(a.kind==='duel')return 'F  '+threats[job]+'　·　左键连拳　右键重击　E 卸势';
 if(a.kind==='timing')return beatNear()?'指针进入金色区按 F 或点击　'+a.found+' / 3':'前往中央的「'+a.label+'」　·　靠近后按节拍操作';
 if(a.kind==='haul')return (a.carrying?'送往东侧交货点':'到西侧取货')+'　·　已送达 '+a.found+' / 2';
 if(a.kind==='chase')return '追上纸鸢　'+a.found+' / 2　·　Shift 加速或点击追踪';
 if(a.kind==='escort')return (a.joined?'跟紧引路灯　·　离得太远它会停下':'靠近引路灯，沿虚线护送')+'　'+(a.index-1)+' / '+(a.items.length-1);
 return (a.kind==='order'?'按数字顺序激活':'靠近收集')+'「'+a.label+'」　'+a.found+' / 3'
}
function errandInfo(){
 clearRoute();resetInputs();overlay='delivery';
 let a=errand;
 if(guildFlight(job)){
  let j=jobs[job],idx=a.leg||0;
  $('panel').innerHTML='<h2 class="orn"><i></i>'+j.name+'<i></i></h2><div id="results">'+j.legs.map((l,i)=>(i<idx?'✓ ':i===idx?'◆ ':'◇ ')+l.name).join('　')+'<br>机库起飞　·　'+(j.count-flightSegment(j,idx))+' 波待战　·　分段存档<br><em>放弃会清除这次的航段进度。</em></div><button class="stroke" id="keep">前往机库</button><div class="links"><button id="cancelJob">放弃本次委托</button></div>';
  $('shade').hidden=false;return
 }
 $('panel').innerHTML='<h2 class="orn"><i></i>'+jobs[job].name+'<i></i></h2><div id="results">'+plan().map((p,i)=>(i<a.stage?'✓　':i===a.stage?'◆　':'◇　')+p[2]).join('<br>')+'<br>◇　前往东北方机库，驾驶战机起飞<br><em>'+groundHint()+'</em></div><button class="stroke" id="keep">'+(ready()?'前往机库':'继续任务')+'</button><div class="links"><button id="cancelJob">放弃本次委托</button></div>';
 $('shade').hidden=false
}
function visitGarage(){
 clearRoute();
 if(outside){
  seekGarage=true;
  let t=nodes.map((p,i)=>({i,d:dist(p,runner)})).sort((a,b)=>a.d-b.d)[0].i;
  travelToTown(t);return
 }
 if(hangarNear())garage();else aimFor(hangarDoor,'garage')
}
function prepClick(p){
 let a=errand;
 if(!a||ready())return false;
 if(a.kind==='timing'&&beatNear()&&dist(a.items[0],p)<290){hitBeat();return true}
 if(a.moving&&dist(a.moving,p)<124){aimFor(a.moving,'follow');return true}
 if(!a.moving){
  let item=a.items.find(o=>!o.done&&Math.abs(p.x-o.x)<76&&p.y>o.y-117&&p.y<o.y+45);
  if(item){aimFor(item);return true}
 }
 return false
}

function glowRing(p,r,active){
 let pulse=(clock*1.25)%1;
 ellipse(p.x,p.y,r,r*.28,active?'#ffc34a7d':'#50351f65');
 ellipse(p.x,p.y,r,r*.28,active?'#fff1ae':'#ffedb8bd',3);
 if(active){
  ctx.save();ctx.globalAlpha=1-pulse;
  ellipse(p.x,p.y,r*(1+pulse*.56),r*(.28+pulse*.16),'#fff7c9',4);ctx.restore()
 }
}
function drawDepot(){
 let x=hangarDoor.x,active=ready()||hangarNear()||runner.dest?.action==='garage';
 ellipse(x,324,113,18,'#422e1c52');
 ctx.drawImage(imgs.depot,x-132,193,264,149);
 for(let s of [-1,1])halo(x+s*50,281,19+Math.cos(clock*4)*3,'#ff922ad9');
 if(duel)return;
 sign(x,211,ready()?'机库 · 待命':'H　机库',188,active);
 glowRing(hangarDoor,48,active);
 if(ready()&&!hangarNear()){
  let a=unit(runner,hangarDoor),length=dist(runner,hangarDoor);
  for(let i=62+(clock*60)%43;i<length-40;i+=43){
   ctx.save();ctx.translate(runner.x+i*a.x,runner.y+i*a.y);ctx.rotate(Math.atan2(a.y,a.x));
   let tri=[point(-6,-7),point(3,0),point(-6,7)];path(tri,'#873214',6);path(tri,'#ffe18a',3);ctx.restore()
  }
 }
}
function drawCrate(x,y){
 ctx.fillStyle='#985126';ctx.fillRect(x-25,y-35,50,35);
 ctx.strokeStyle='#542e1e';ctx.lineWidth=3;ctx.strokeRect(x-25,y-35,50,35);
 for(let i of [-1,1])path([point(x-21,y-18+i*14),point(x+21,y-18-i*14)],'#f3b763',4);
 ellipse(x,y-18,8,8,'#bd3116')
}
function drawLamp(x,y){
 halo(x,y,52,'#ffba4488');ellipse(x,y,20,23,'#c53217');
 ellipse(x,y,11,22,'#f96c1b');halo(x,y,18,'#ffed82');
 for(let s of [-1,1])path([point(x-11,y+s*22),point(x+11,y+s*22)],'#663a16',5);
 path([point(x,y+24),point(x+5*Math.sin(7*clock),y+36)],'#dca122',4)
}
function drawErrand(){
 let a=errand;if(ready())return;
 let yoff=4*Math.sin(clock*4);
 if(a.moving){
  let m=a.moving,bird=a.kind==='chase';
  if(!bird){
   ctx.save();ctx.setLineDash([9,12]);ctx.lineDashOffset=-clock*55;
   path([m,...a.items.slice(a.index)],'#843b1feb',4);ctx.restore();
   for(let p of a.items.slice(a.index))ellipse(p.x,p.y,8,5,'#963b1b');
   if(a.joined)ellipse(m.x,m.y,179,179,'#fffcdfbb',2)
  }
  glowRing(m,37,true);
  ctx.save();ctx.translate(m.x,m.y-59+yoff*2);
  if(bird){
   ctx.rotate(.25*Math.sin(clock*5));
   let tail=Array.from({length:18},(_,i)=>point(-i*4,13+i*2+7*Math.sin(i*.52-clock*9)));
   path(tail,red,4);
   for(let s of [-1,1]){
    let wing=point(s*44,Math.sin(clock*12)*12-8);
    let tri=[point(0,-25),wing,point(s*18,9),point(0,19)];
    path(tri,s<0?'#b82d1c':'#feeab2',0,true,true);path(tri,ink,2,true)
   }
  }else drawLamp(0,0);
  ctx.restore();sign(m.x,m.y-125,bird?'纸鸢':'引路灯',154,true);return
 }
 for(let [i,o] of a.items.entries()){
  let x=o.x,y=o.y+yoff;
  if(o.done){
   if(a.label==='河灯')drawLamp(x,y-35);
   else{ellipse(x,y-13,17,17,'#236b57');textAt('✓',x,y-13,23)}
   continue
  }
  let active=a.kind==='order'?a.found===i:a.kind==='haul'?+a.carrying===i:true;
  glowRing(o,36,active);halo(x,y-24,49,active?'#ffb831ba':'#ffdfa947');
  if(a.kind==='timing'){
   ellipse(x,y-28,36,36,ink);ellipse(x,y-28,31,31,'#ffda89',2);textAt(a.label,x,y-28,23);
   if(!beatNear())sign(x,y-105,'靠近操作',174,true)
  }else if(a.kind==='order'){
   ellipse(x,y-31,27,27,active?red:ink);ellipse(x,y-31,25,25,'#fbd688',2);
   textAt(iz[i],x,y-31,31);sign(x,y-97,a.label,128,active)
  }else if(a.kind==='haul'){
   drawCrate(x,y);sign(x,y-78,i?'交货':'取货',141,active)
  }else{
   if(a.label==='河灯')drawLamp(x,y-37);
   else if(a.label==='药篓'){
    for(let k=-2;k<=2;k++)path([point(x,y-16),point(x+k*10,y-50+Math.abs(k)*5)],'#3d7336',8);
    path([point(x-24,y-31),point(x+24,y-31),point(x+14,y),point(x-14,y)],'#824722',0,true,true);
    for(let j=0;j<4;j++)path([point(x-20+j*2,y-28+7*j),point(x+20-j*2,y-28+7*j)],'#ebad58',3)
   }else if(a.label==='邮袋'){
    ctx.fillStyle='#633516';ctx.fillRect(x-26,y-38,52,37);ctx.fillStyle=cream;ctx.fillRect(x-23,y-35,46,31);
    path([point(x-23,y-35),point(x,y-17),point(x+23,y-35)],ink,2);ellipse(x,y-17,6,6,red)
   }else drawCrate(x,y);
   sign(x,y-87,a.label+' '+(i+1),148,true)
  }
 }
}
function townEffects(){
 if(!duel&&errand?.carrying)drawCrate(runner.x,runner.y-112);
 for(let p of sparks){
  ctx.save();ctx.globalAlpha=1-p.t/.78;ctx.translate(p.x,p.y);ctx.rotate(7*p.t);
  ctx.fillStyle=p.color;ctx.fillRect(-3,-6,6,12);ctx.restore()
 }
}
function prepHud(){
 if(!errand)return;
 ctx.drawImage(black,369,8,416,111);
 textAt(ready()?(guildFlight(job)?jobs[job].name+' · '+jobs[job].legs[errand.leg||0].name:'准备就绪'):('准备 '+(errand.stage+1)+' / 3　·　'+errand.label),577,45,28,'#ffd391');
 textAt(errand.title,577,84,21,cream,'center','serif');
 if(beatNear()){
  let range=beatRange()*210;
  ctx.drawImage(black,495,617,610,144);
  textAt(errand.label+'　·　'+errand.found+' / 3',800,656,26);
  ctx.fillStyle='#fff3cf77';ctx.fillRect(590,697,420,10);
  ctx.fillStyle='#e9a434';ctx.fillRect(800-range,685,2*range,34);
  let x=800+210*beatValue();halo(x,702,24,'#ffde81');ellipse(x,702,13,13,'white');ellipse(x,702,8,8,red)
 }
 if(noticeLife>0){
  ctx.save();ctx.globalAlpha=clamp(noticeLife*3,0,1);
  let x=760,y=184-12*Math.max(0,1-noticeLife);
  ctx.drawImage(portRed,x-274,y-42,548,84);textAt(notice,x,y,28);ctx.restore()
 }
}

function itinerary(){
 let steps=plan();
 return steps[0][1]+'　›　'+steps[1][1]+'　›　地面交手　›　机库起飞'
}
for(let p of [...plans,...relays.slice(1)])p.push(['duel','交手','击退拦路的江湖客']);
