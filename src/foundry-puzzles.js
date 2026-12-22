// 同一张表驱动机殿提示、舆图和实际遇到的阵法。空项是纯空战据点。
const forgeTrials=[
 'stars',null,'bells','beam','beam',
 'stars','stars','bells','beam',null,
 null,'ink','compass','beam',null,
 'ink',null,null,'stars','bells',
 'bells',null,'beam',null,'ink'
];
const hasGuard=r=>![2,6,8,13,15,19,22].includes(r.i);
const forgeTrial=r=>forgeTrials[r.i];
const runeNamesSky={stars:'玄冰连星',beam:'折光入环',bells:'飞钟留音',ink:'三灵织阵',compass:'四象归位'};
const runeSchool={stars:'每次翻转一颗星与上下左右的邻星，让九星齐亮',
 beam:'转动浮空铜镜，把金色光束引入青玉环',bells:'记住钟声次序，飞到对应的钟旁依次敲响',
 ink:'用火、雷、水填满阵眼。每条线两端的属性必须不同',compass:'交换四方星印的位置，使它们与方位吻合，解除兽王护盾'};
const bellScale=['宫','商','角','徵','羽'],bellNotes=[392,440,494,587,660];
const cardinal=['北','东','南','西'],compassOrder=[0,1,3,2];
const runeRadius=100;
function nearestRune(q,p=hero){
 let best=-1,d=runeRadius;
 q.nodes.forEach((n,i)=>{let r=dist(n,p);if(r<d){best=i;d=r}});
 return best
}
function ringBell(q,i){
 q.echo=i;q.flash=.51;
 let f=bellNotes[i];tone(f,1.33,.091);tone(f*2.01,.81,.032);tone(f*3.07,.37,.021);
 tone(f*.499,1.66,.033);
 effect('ring',q.nodes[i].x,q.nodes[i].y,'#fac949',.53,138)
}
function buildStars(q,seed,hard){
 q.pattern=511;q.steps=0;q.masks=[];
 for(let i=0;i<9;i++){
  let col=i%3,row=Math.floor(i/3);
  q.nodes.push(point(488+col*312,264+row*164));
  q.masks.push((1<<i)|(col?1<<(i-1):0)|(col<2?1<<(i+1):0)|(row?1<<(i-3):0)|(row<2?1<<(i+3):0))
 }
 // 由全亮状态逆推。每一次操作用同一个异或掩码更新提示，因此误触后仍然有解。
 let steps=(hard?4:2)+Math.min(2,guild.vaultRounds);
 for(let i=0;i<steps;i++)flipStar(q,(seed+i*5)%9)
}
function flipStar(q,i){q.pattern^=q.masks[i];q.steps^=1<<i}
function buildInk(q,seed,hard){
 let spots=[[293,425],[547,280],[547,566],[946,280],[946,566],[1265,425]];
 q.nodes=spots.slice(0,hard?6:5).map(([x,y])=>point(x,y));
 q.links=[];
 q.answer=[];q.inks=[];
 for(let i=0;i<q.nodes.length;i++){
  if(i>0)q.links.push([i-1,i]);
  if(i>1)q.links.push([i-2,i]);
  q.answer.push((seed+i*(seed%2+1))%3);
  q.inks.push(i<2?q.answer[i]:-1)
 }
}
function inkClash(q,a,b){return q.inks[a]>=0&&q.inks[a]===q.inks[b]}
function buildBells(q,seed,hard){
 q.nodes=[point(296,437),point(541,307),point(800,472),point(1059,307),point(1304,437)];
 q.tune=[];q.cursor=0;q.echo=-1;
 let random=ridgeRandom(3293+seed*789);
 for(let i=0;i<(hard?5:3)+Math.min(2,guild.vaultRounds);i++){
  let note=Math.floor(random()*5);
  q.tune.push(q.tune.at(-1)===note?(note+2)%5:note)
 }
 replayBells(q)
}
function replayBells(q){
 q.playback=0;q.wait=.65;q.flyTo=-1;q.hint=-1;q.echo=-1;q.flash=0;sky.noteTime=0
}
function buildMirrors(q,r,seed){
 // 镜面有两种斜向。每一束光沿水平或垂直方向寻找最近的镜子。
 let flip=seed%2;
 if(r.i===entranceForge){
  q.source=point(375,447);q.nodes=[point(841,447)];q.finish=point(841,235);q.answer=[0];q.faces=[1]
 }else{
  let pattern=r.seal>=0?[[0,1,0],[0,0,0],[2,0,1],[2,2,1],[3,2,0],[3,1,0]]:
   [[0,1,0],[0,0,0],[3,0,1],[3,1,1]];
  q.source=point(236,424);q.finish=point(1364,424);q.answer=[];q.faces=[];
  for(let [i,[x,y,k]] of pattern.entries()){
   q.nodes.push(point(437+x*242,424+(y-1)*(flip?-166:166)));
   q.answer.push(k^flip);
   q.faces.push(q.answer[i]^(i===0||(i+seed)%3!==0?1:0))
  }
 }
 rayTrace(q)
}
function rayTrace(q){
 let p=q.source,dx=1,dy=0,steps=new Set();
 q.ray=[p];q.visited=[];q.lit=false;
 while(steps.size<4*q.nodes.length+1){
  let d=Infinity,idx=-1;
  for(let [i,n] of [...q.nodes,q.finish].entries()){
   let x=n.x-p.x,y=n.y-p.y,len=x*dx+y*dy;
   if(x*dy===y*dx&&len>0&&len<d){d=len;idx=i}
  }
  if(idx<0){q.ray.push(point(dx?(dx<0?207:1393):p.x,dy?(dy<0?177:669):p.y));break}
  if(idx===q.nodes.length){q.ray.push(q.finish);q.lit=true;break}
  p=q.nodes[idx];q.ray.push(p);q.visited.push(idx);
  let key=idx+','+dx+','+dy;
  if(steps.has(key))break;
  steps.add(key);
  let s=q.faces[idx]?1:-1;[dx,dy]=[s*dy,s*dx]
 }
}
function buildCompass(q,seed){
 q.nodes=[point(800,258),point(1180,437),point(800,594),point(420,437)];
 q.plates=compassOrder.map((_,i)=>compassOrder[(i+1+seed%3)%4]);q.first=-1
}
function startRune(kind){
 let r=sky.room,hard=r.seal>=0,seed=5*r.i+guild.vaultRounds*7;
 let q=sky.puzzle={kind,nodes:[],age:0,hint:-1,hintTime:0,flyTo:-1,flash:0,done:0};
 if(kind==='stars')buildStars(q,seed,hard);
 else if(kind==='ink')buildInk(q,seed,hard);
 else if(kind==='bells')buildBells(q,seed,hard);
 else if(kind==='beam')buildMirrors(q,r,seed);
 else buildCompass(q,seed);
 hero.vx=hero.vy=0;hero.drawing=0;wall=null;sky.noteTime=0;bannerTime=0;
 resetInputs();if(kind!=='bells')tone(391,.39,.04,785)
}
function tickRune(q,dt){
 q.age+=dt;q.flash=Math.max(0,q.flash-dt);q.hintTime=Math.max(0,q.hintTime-dt);
 if(!q.hintTime)q.hint=-1;
 if(q.done>0){
  q.done-=dt;
  if(q.done<=0){
   sky.puzzle=null;
   if(q.kind==='compass'&&mobs.length){
    let king=mobs[0];king.shield=false;king.cool=1.24;king.wind=0;king.age=0;
    bolts=[];sky.alarms=[];hero.ifr=2.35;hero.power=100;hero.q=0;celebrateSky(king);
    skyNote('四象归位　·　护盾已破，按 J 反击！',2.28)
   }else winSkyRoom(sky.room)
  }
  return
 }
 if(q.playback!=null&&(q.wait-=dt)<=0){
  if(q.playback===q.tune.length){q.playback=null;skyNote('轮到你了　·　飞近编钟按 F 依次敲响',1.66)}
  else{ringBell(q,q.tune[q.playback++]);q.wait=.76}
 }
 if(q.flyTo>=0&&dist(hero,q.nodes[q.flyTo])<52){
  q.flyTo=-1;hero.vx=hero.vy=0;useRune(q)
 }
}
function solveRune(q){
 q.done=.94;q.hint=-1;q.flyTo=-1;sky.noteTime=0;
 for(let n of q.nodes)particle(n.x,n.y,'#ffda70',16,237);
 for(let [i,f] of [493,659,988].entries())tone(f,.49,.059,f,'sine',i*.12)
}
function useRune(q){
 if(q.done>0)return;
 if(q.playback!=null){skyNote('先听一遍钟声，看清发亮的钟',1.1);return}
 let i=nearestRune(q);
 if(i<0){skyNote('飞近阵眼按 F　·　也可以点击阵眼飞过去',1.74);return}
 let n=q.nodes[i];
 q.flyTo=-1;q.hint=-1;sky.noteTime=0;
 effect('ring',n.x,n.y,'#ffdf8b',.4,111);
 if(q.kind==='stars'){
  flipStar(q,i);q.flash=.34;q.echo=i;
  tone(349+forgeCount(q.pattern,9)*42,.44,.043);
  if(q.pattern===511)solveRune(q)
 }else if(q.kind==='ink'){
  if(i<2){skyNote('金钉固定的阵眼不能更换。用它推断邻近的颜色。');return}
  q.inks[i]=hero.element;q.echo=i;q.flash=.48;tone([392,494,588][hero.element],.45);
  if(q.links.some(([a,b])=>inkClash(q,a,b)))skyNote('红线两端同色　·　换灵后按 F 可重新注入',1.9);
  else if(!q.inks.includes(-1))solveRune(q)
 }else if(q.kind==='bells'){
  ringBell(q,i);
  if(i===q.tune[q.cursor]){
   q.cursor++;if(q.cursor===q.tune.length)solveRune(q)
  }else{tone(116,.26,.07,74);skyNote('钟声不合　·　已敲对的音保留，按 Z 重听',2)}
 }else if(q.kind==='beam'){
  q.faces[i]^=1;rayTrace(q);tone(548,.27,.05,831);
  q.echo=i;q.flash=.22;
  if(q.lit)solveRune(q)
 }else{
  if(q.first===-1){q.first=i;tone(510,.43);return}
  let a=q.first;
  [q.plates[i],q.plates[a]]=[q.plates[a],q.plates[i]];q.first=-1;tone(670,.48,.053,994);
  if(i!==a){q.swap=[i,a];q.flash=.42;lightning(n,q.nodes[a])}
  if(q.plates.every((p,j)=>p===compassOrder[j]))solveRune(q)
 }
}
function hintRune(q){
 if(q.done)return;
 let i=-1,tip='';
 if(q.kind==='beam'){
  i=q.visited.find(j=>q.answer[j]!==q.faces[j])??-1;
  tip='将金光经过的这面镜子转向，再观察下一段光路'
 }else if(q.kind==='stars'){
  i=q.nodes.findIndex((_,j)=>q.steps&1<<j);
  tip='翻转金圈内的星，可再按 C 查看下一步'
 }else if(q.kind==='ink'){
  i=q.answer.findIndex((v,j)=>v!==q.inks[j]);
  tip='切到 '+(q.answer[i]+1)+' · '+elements[q.answer[i]]+'灵，飞近金圈按 F'
 }else if(q.kind==='bells'){
  if(q.playback!=null){skyNote('听完后按 C，可以查看下一个音');return}
  i=q.tune[q.cursor];tip='下一个音是「'+bellScale[i]+'」　·　按 Z 可重听'
 }else{
  i=q.first<0?q.plates.findIndex((v,j)=>v!==compassOrder[j]):q.plates.indexOf(compassOrder[q.first]);
  tip=q.first<0?'先选取金圈里的星印':'再选这一枚，让第一枚归位'
 }
 if(i>=0){q.hint=i;q.hintTime=5;skyNote(tip,3.34)}
}
function runeAction(q){
 if(q.done)return '阵法已解';
 if(q.playback!=null)return '听钟辨音　·　'+Math.min(q.playback,q.tune.length)+' / '+q.tune.length;
 let i=nearestRune(q);
 if(q.kind==='bells')return '已响 '+q.cursor+' / '+q.tune.length+'　·　F 敲钟　Z 重听';
 if(q.kind==='stars')return '已亮 '+forgeCount(q.pattern,9)+' / 9　·　靠近按 F 翻转';
 if(q.kind==='ink')return '1 火　2 雷　3 水　·　F 注入当前属性';
 if(q.kind==='compass')return q.first<0?'飞近星印按 F 选取':'飞近另一枚星印按 F 交换';
 return i>=0?'按 F 旋转铜镜':sky.room.i===entranceForge?'WASD 飞近按 F　·　或直接点击铜镜':'WASD 飞近铜镜　·　F 旋转'
}
