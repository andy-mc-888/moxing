// 先经历两次遭遇，再单独完成航路事件。不同任务共用动作规则，各有自己的线索、路线和对白。
const encounters=[
 ['gates','枫林引航','风口','第一架飞机的罗盘坏了。陆掌柜，你信我认得路么？','我只认得你围巾上的结。洪水那夜，系着这个结的人来回背了十七趟。','过了枫岭，风小了。那夜的第十八趟，咱们今天补上。'],
 ['light','寒星问路','星灯','岸上的人说，山君收走了旧稻。可云里怎么还有人替咱们点灯？','那是借粮时留下的信号。你看，三种颜色都还亮着。','灯下有一只破草斗，斗底刻着两个字，留种。'],
 ['guard','双翼同归','领航机','旧种那架落了单。要是现在把它留下，另一架准能进城。','我当年给两架飞机都系了红绳。少一根，沿河的人都会数出来。','两条红绳都在。山君，这回该你守约了。'],
 ['salvage','峡中捞证','账册','有册子从船上抛出来了！掷册的人往相反方向走，替咱们引开了追兵。','那人穿着老船长的蓑衣。我去接账册，你把船靠近些。','账册夹层里有个木印样子。江船长，靠岸后请林捕头来。'],
 ['lens','云中辨盗','飞贼','三处云里都响了铜铃。林捕头，飞贼是把铃铛也偷了三份？','铃铛可以仿，通关印上那缕紫穗却会拖出一道光。盯紧它。','两次都拍到了紫穗。林捕头，准备好接人！'],
 ['guard','药香渡岭','药师机','师父说药不能分贵贱。可只剩一瓶药，先送哪一家？','先送最远的那一家。近处的病人，咱们还能背过来。','苏药师给最远那户留下了药，自己背着空篓往回走。'],
 ['gates','茶烟探水','茶烟','茶农在旧窑边埋了几罐茶。谁都不明白，荒地里种茶做什么？','不是种茶，是辨水。用同一罐叶子泡开，就知道哪处水变了。','前三盏茶还清亮，最后一盏却泛蓝。记住这道水痕。'],
 ['lens','竹影寻踪','窃卷者','有人往三团云里各扔了一筒竹纸。咱们只能追上一筒。','师父做过记号。装正本的竹筒缠着紫线，风一吹就散开。','找到紫线了。图卷落雨之前，得把它送回寺里。'],
 ['salvage','云桥拾索','铁扣','鲁师傅说，这桥重修了七回，头六回都没在桥上刻名。','他说桥板窄，留点地方给过路人写信。你看，那儿又多了只小手印。','铁扣都捡回来了。那只小手印旁边，还差一个大手印。'],
 ['salvage','鸿雁传书','家书','邮袋破了。那封画着小桥的信，怎么连一个字都没有？','小姑娘还不会写字。她说爹爹看得懂，还特意多折了一张白纸。','白纸也收好了。等白都尉画完，还得托咱们送回去。'],
 ['light','雪岭传烽','烽灯','守军疑心桥下有埋伏，想把桥拆了。白都尉已经举起了令旗。','告诉他先别拆。孩子画的桥洞是空的，旁边多了条黑线。','三盏烽灯照出了黑线的影子。铁隼号就在桥下！'],
 ['light','莲灯照夜','河灯','灯船上有个孩子问我，河灯为什么会往家里漂？','他把愿望写在灯上，河水大概也想回封信。点亮灯，再瞧瞧。','有盏灯转了三圈，还是不走。灯座下藏着半枚铜令。'],
 ['lens','双令留影','伪令使','两张令纸，各盖半个印。把它们叠起来，才见得出是谁的手笔。','那就替水署留两幅影。追紫色的光，别被假令上的金粉晃花眼。','印纹合上了。轮廓像一只睁眼的夜枭。'],
 ['guard','梨园护送','戏班机','云班主说，戏台上演了半辈子大侠，真有难时，连嗓子都发抖。','把消息藏在莲花灯里时，她手抖不抖？我看这出戏，早就唱成了。','孩子们接上了最后一句。等过了夜枭号这一关，咱们也去听戏。'],
 ['light','十八盏灯','山灯','山道口一盏灯忽明忽暗。是缺灯油了么？','那是船家催我们照着颜色回信。红火、紫雷、碧水，别回错了。','山门开了。那十七条船正把灯挑得更高。'],
 ['gates','风中问泉','山口','窑烟被风吹成五道。怎么找出暗堰？','顺风穿过五道缺口。哪一处有水汽，哪一处就是。','找着了，烧砖的灶边满是水印！'],
 ['salvage','雪下铁契','桥契','有两点铁光，一点在山腰，一点快落进河里了。','分两趟捞。每捡一片，先送回编队。','两片合起来，连当年立契的日期都对上了。'],
 ['guard','孤灯引渡','领航机','领航员看不到沙洲。那一星火光也快没了。','和他并肩飞一段。让他看着咱们机翼，别去看水里的倒影。','老人已上船，船上多了一盏灯。'],
 ['gates','茶路乘风','风门','船帆都鼓起来了。咱们怎么过峡？','依次穿过风门，借这阵风送茶船一程。','已过峡口，准备接镖！'],
 ['light','点雪成灯','驿灯','雪把沿途的驿灯都盖住了。','切换同色灵力，把灯芯点着，给镖队开路。','驿站回信了，等我们把冬衣送进去。']
];
const eventIndex=()=>job?job+2:ch;
const encounter=()=>voyage?voyageEncounter():encounters[eventIndex()];
const airGrade=()=>voyage?jobs[job].grade:job===0?ch:job<3?job+1:job===12?4:chapterNo(job);
const eventHelp={
 gates:'WASD 驶入金色风门，按光迹依次穿行',
 light:'按 1 火、2 雷、3 水切换同色，再飞进灯心',
 guard:'飞近友机，留在青色光圈内为它领航',
 salvage:'飞近拾取，再返回左侧金色编队交付',
 lens:'按住左键追拍紫光，也可飞近后按住 F'
};
let trial=null,trialDone=false,raid=null;
function resetJourney(){visions=[];trial=null;trialDone=false;raid=null}
function beginTrial(){
 const [kind,name,label]=encounter();
 let total={gates:5,guard:6,light:4,salvage:2,lens:2}[kind];
 trial={kind,name,label,total,time:0,count:0,value:0,carrying:false,flash:0,cursor:0,exposed:0,focus:0};
 bannerTime=0;bolts=[];wall=null;drawing=null;pen=false;
 arrangeTrial();
 tone(392,.6);tone(587,.8,.045,587,'sine',.18)
}
function arrangeTrial(){
 let t=trial,k=eventIndex();
 if(t.kind==='lens'){
  let prev=t.real;
  t.real=prev==null?Math.floor(rand(0,3)):(prev+1+Math.floor(rand(0,2)))%3;
  t.value=0
 }
 t.element=(t.count+k)%3;
 let route=[[1110,299],[632,606],[1320,516],[806,275],[430,486]];
 let [x,y]=route[(t.count+k)%route.length];
 t.start=point(x,y);t.target=point(x,y)
}
function nextMark(){
 let t=trial;t.count++;
 t.flash=.43;shake=2;
 tone(470+t.count*67,.45,.065);
 effect('ring',t.target.x,t.target.y,'#ffce63',.48,167);
 particle(t.target.x,t.target.y,'#fff5aa',36,240,6);
 if(t.count>=t.total){
  t.finished=2.8;t.flash=.68;bannerTime=0;
  tone(990,.9,.057,1110,'sine',.17)
 }else arrangeTrial()
}
function updateTrial(dt){
 let t=trial;
 t.time+=dt;t.flash=Math.max(0,t.flash-dt);
 if(t.finished!=null){
  t.finished-=dt;
  if(t.finished<=0){trialDone=true;trial=null;delay=.65;firing=false}
  return
 }
 let a=t.time,p=t.target;
 if(t.kind==='lens'){
  t.clouds=[0,1,2].map(i=>point(428+385*i+112*Math.sin(a*.94+i*2),445+151*Math.sin(a*1.27+2.3*i)));
  if(t.exposed>0){
   t.exposed-=dt;
   if(t.exposed<=0)nextMark();
   return
  }
  t.target=t.clouds[t.real];
  let locked=firing&&dist(mouse,t.target)<104||keys.KeyF&&dist(hero,t.target)<145;
  t.value=clamp(t.value+(locked?dt/1.4:-dt*.21),0,1);
  if(t.value>=1){
   t.exposed=1;t.flash=.35;tone(1150,.12,.1,130);
   lightning(t.target,point(t.target.x-75,t.target.y-108))
  }
 }else if(t.kind==='guard'){
  p.x=878+359*Math.sin(.83*a);p.y=444+169*Math.sin(1.39*a);
  if(dist(hero,p)<143)t.count+=dt;
  if(t.count>=t.total){t.count=t.total-1;nextMark()}
 }else if(t.kind==='salvage'){
  if(t.carrying){
   t.target=point(cart.x+42,cart.y-25);
   if(dist(hero,t.target)<124){t.carrying=false;nextMark()}
  }else{
   p.x=1135+160*Math.cos(a*1.2);p.y=423+158*Math.sin(a*1.32+t.count*3);
   if(dist(hero,p)<88){t.carrying=true;tone(720,.4);burstParcel(p)}
  }
 }else{
  p.y=t.start.y+44*Math.sin(2*a);p.x=t.start.x+55*Math.sin(1.72*a);
  if(dist(hero,p)<86&&(t.kind==='gates'||hero.element===t.element))nextMark()
 }
}
function burstParcel(p){particle(p.x,p.y,'#ffc258',25,185,6);effect('ring',p.x,p.y,'#ffba38',.44,119)}
function focusBrackets(p,r,c){
 for(let a of [-1,1])for(let b of [-1,1]){
  let pts=[point(p.x+a*r*.6,p.y+b*r*.7),point(p.x+a*r,p.y+b*r*.7),point(p.x+a*r,p.y+b*r*.31)];
  path(pts,ink,8);path(pts,c,4)
 }
}
function airRing(p,r,c){
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(clock*1.8);
 ellipse(0,0,r,r,'#351e1a99',9);
 ctx.setLineDash([25,7]);ellipse(0,0,r,r,c,6);
 ctx.setLineDash([]);ellipse(0,0,r-10,r-10,cream,1.8);
 for(let i=0;i<6;i++){ctx.rotate(PI/3);halo(0,r,20,c+'ee');ellipse(0,r,4,4,cream)}
 ctx.restore()
}
function drawTrial(){
 let t=trial;if(!t||t.finished!=null)return;
 let p=t.target,c=t.kind==='light'?tones[t.element]:'#ffce55';
 if(t.kind==='lens'){
  ctx.save();ctx.fillStyle='rgba(19,26,45,.31)';ctx.fillRect(0,0,W,H);
  for(let [i,q] of (t.clouds||[]).entries()){
   let found=t.exposed>0&&i===t.real;
   for(let j=0;j<5;j++){
    ctx.globalAlpha=.65;
    ctx.drawImage(mist,q.x-201+Math.sin(clock+j)*37,q.y-91+j*23,406,105)
   }
   ctx.globalAlpha=1;
   if(i===t.real){
    for(let n=0;n<13;n++){
     let u=(clock*.92+n*.083)%1,x=q.x+135*u-29,y=q.y+18*Math.sin(u*6+clock*3);
     halo(x,y,18,'#b44effdd');ellipse(x,y,4,3,'#f1ceff')
    }
   }
   ctx.globalAlpha=found?1:.18+.08*Math.sin(clock*5+i);
   if(voyage&&jobs[job].quarry!=null)flyingCreature(jobs[job].quarry,q.x,q.y,160,1,clock);
   else sprite(4,q.x,q.y,167,-1);
   ctx.globalAlpha=1;
   if(found)sign(q.x,q.y+104,'已留影 · '+t.label,239,true)
  }
  ctx.restore();
  let cursor=keys.KeyF?hero:mouse;
  focusBrackets(cursor,108,dist(cursor,p)<111?'#9fffd3':'#ffeac3');
  path([point(cursor.x-13,cursor.y),point(cursor.x+13,cursor.y)],cream,2);
  path([point(cursor.x,cursor.y-13),point(cursor.x,cursor.y+13)],cream,2);
  ctx.beginPath();ctx.arc(cursor.x,cursor.y,66,-PI/2,TAU*t.value-PI/2);ctx.lineWidth=7;ctx.strokeStyle='#70ffcb';ctx.stroke()
 }else{
  let r=t.kind==='guard'?143:t.carrying?118:85;
  if(t.kind==='guard')c='#54eacb';
  ctx.save();ctx.lineDashOffset=-clock*58;ctx.setLineDash([15,11]);path([hero,p],ink,4);path([hero,p],c,2);ctx.restore();
  halo(p.x,p.y,r*1.5,c+'95');airRing(p,r,c);
  if(t.kind==='guard')jet(1,p.x,p.y,159,1,.05*Math.cos(clock),'','#ffb342');
  if(t.kind==='light')drawLamp(p.x,p.y);
  if(voyage&&job===valleyJob&&t.kind==='gates')guildPicture(ctx,'floraMove0',playFrame('floraMove0',clock),p.x,p.y,111,111);
  if(t.kind==='salvage'){
   if(!t.carrying){
    drawCrate(p.x,p.y+22);
    path([point(p.x-20,p.y-11),point(p.x-34,p.y-48),point(p.x+34,p.y-48),point(p.x+20,p.y-11)],ink,2);
    ctx.beginPath();ctx.arc(p.x,p.y-48,36,PI,TAU);ctx.fillStyle=cream;ctx.fill();ctx.stroke()
   }else drawCrate(hero.x,hero.y+68)
  }
  let label=t.kind==='light'?(t.element+1)+' · '+elements[t.element]+'灵':t.carrying?'交付 '+t.label:t.label;
  sign(p.x,p.y>490?p.y-r-26:p.y+r+28,label,182,true)
 }
}
function eventHud(){
 let t=trial;
 if(t){
  ctx.drawImage(black,283,120,1034,100);
  if(t.finished!=null)textAt(encounter()[5],800,170,24,cream,'center','serif');
  else{
   let qty=t.kind==='guard'?t.count.toFixed(1)+' / 6 秒':t.count+' / '+t.total;
   textAt(t.name+'　'+qty,800,151,30,'#ffe4a1');
   textAt(eventHelp[t.kind],800,190,23,cream,'center','serif')
  }
  if(t.flash>0){
   ctx.fillStyle='rgba(255,243,204,'+t.flash*.69+')';ctx.fillRect(0,0,W,H)
  }
 }
 if(raid){
  ctx.drawImage(portRed,405,118,790,86);
  textAt('护盾 '+Math.ceil(raid.remaining)+' 秒　·　落弹无法击碎　移出红圈',800,162,28)
 }
}
