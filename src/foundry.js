// 天机坊单独记录空域中的探索进度，暂放在城里的主线、镖令和悬赏保持原状。
let sky=null;
function foundryDesk(message=''){
 makeFoundry();
 let camp=forgeCamp().name,layer=guild.vaultRounds+(forgeTaken(heartForge)?0:1);
 let info='<div class="postcard">'+guildIcon('tianPalaces',4,293,250)+'<div><h3>云上天机坊<span class="stamp">第 '+layer+' 层</span></h3><p>二十五座机殿悬在云海之上。御风击退机关兽，穿行阵眼，解开四方星印，重启天枢炉心。</p><strong>星印 '+sealCount()+' / 4　机殿 '+forgeCount(guild.vaultLoot)+' / 25　暗匣 '+forgeCount(guild.secretLoot,12)+' / 12</strong><small>空中驻点　'+camp+'　·　机芯 '+guild.cores+' 枚</small></div></div>';
 info+='<div class="rowActions">'+sideButton('foundry',guild.vaultSeen?'前往御风阁 · 续飞':'前往御风阁 · 启航',false,'redBtn')+sideButton('workbench','异宝淬炼')+sideButton('exchange','机芯换宝')+(forgeTaken(heartForge)?sideButton('descend','下一层'):'')+'</div>';
 let note=errand?'已保留当前委托「'+jobs[job].name+'」。探索天机坊后可继续。':'M 空域图　·　Shift 循航　·　飞近机关按 F　·　C 看提示';
 sidePanel(info+'<footer>'+(message||note)+'</footer>',5,'天机坊 · 空战解谜')
}
const coreOffers=[
 [2,'应急药箱','回春丸 × 4　醒神茶 × 2'],
 [3,'护航补给','回气匣 × 4　护航符 × 4　松烟墨 × 2'],
 [5,'四灵异宝','四种淬炼材料各 2 件']
];
function coreDesk(msg=''){
 let s='<div class="dispatch">'+guildIcon('toolsBag',5,68,65)+'持有 '+guild.cores+' 枚机芯　·　炉心印 '+Math.min(3,guild.vaultRounds)+' / 3</div>';
 s+=coreOffers.map(([n,title,desc],i)=>'<div class="sideRow"><div><b>'+title+'</b><small>'+desc+'</small></div>'+sideButton('relic '+i,'兑换 · '+n+' 机芯',guild.cores<n,'redBtn')+'</div>').join('');
 sidePanel(s+'<footer>'+(msg||'炉心印每重提升空战气血 20 点、地面招式伤害 6%。前三层各得一印。')+'</footer>',5,'天机坊 · 换宝')
}
function exchangeCore(i){
 let [n,title]=coreOffers[i];if(guild.cores<n)return;
 guild.cores-=n;
 if(i===0){stock[0]+=4;stock[1]+=2}
 if(i===1){stock[2]+=4;stock[3]+=4;stock[4]+=2}
 if(i===2)guild.ore=guild.ore.map(q=>q+2);
 saveGuild();saveGoods();tone(644,.55,.067,934);coreDesk('已兑换「'+title+'」')
}
function nextFoundry(confirm){
 if(!forgeTaken(heartForge))return;
 if(confirm){enterFoundry(true);return}
 sidePanel('<div class="victory"><b>前往下一层</b><p>从御风阁启程后，本层尚未开启的宝匣不再保留。所得宝物和永久强化照常保留。</p><p>新一层的谜题会变化，飞行机关兽和风暴也会更强。</p></div>'+sideButton('deeper','前往御风阁',false,'redBtn')+sideButton('tab 5','再探本层'),5)
}
function enterFoundry(higher=false){
 if(mode!=='port'||outside||duel)return;
 let dest=higher?'higher':'foundry';
 closePanel();clearRoute();
 if(hangarNear())garage('',dest);else aimFor(hangarDoor,dest)
}
function startSkyForge(higher){
 makeFoundry();
 // 在御风阁取消整备不消耗上一层。真正起飞才换层。
 if(higher&&forgeTaken(heartForge)){
  for(let key of ['vaultSeals','vaultLoot','secretLoot','vaultSeen','vaultCleared','vaultCamp'])guild[key]=0
 }
 let start=forgeCamp(),first=!guild.vaultSeen;
 voyage=null;prepareAircraft(1);
 sky={scroll:point(start.x-800,start.y-438),nearest:start,room:null,pausedAt:null,
  goal:null,cache:null,refuel:null,time:0,note:'',noteTime:0,focus:null,interlude:0,victory:0,
  puzzle:null,alarms:[],hazards:[],battle:0,loot:0};
 hero.x=474;hero.y=332;hero.wing=point(342,403);
 guild.vaultSeen|=forgeMask(start.i);
 guild.vaultCleared|=forgeMask(entranceForge);saveGuild();
 $('back').className='dim';$('back').style.backgroundImage='url('+imgs.tianCloud.src+')';
 $('world').style.cursor='default';mode='talk';dlg=0;ending=false;
 lines=first?[
  ['青羽 · 孔雀翎','沈砚，看云上！那座驿站还在发求救信号。天机坊的匠人，明明一百年前就失踪了。'],
  ['沈砚 · 御风少年','是旧日的引航灯。炉心停了，四方守兽把归航的路封死了。我们去把星印找齐。'],
  ['青羽 · 孔雀翎','先飞近南门驿的铜镜，按 F 让光照到玉环。解开第一座机殿后，按 M 选航向，按住 Shift 循航。']
 ]:[['青羽 · 孔雀翎','已抵达'+start.name+'。'+(forgeTaken(heartForge)?'天枢已经重明。剩下的云外暗匣还在等我们。':hearthOpen()?'四印已齐。去天枢炉心，把机关城唤醒。':'已取 '+sealCount()+' 枚星印。按 M 看空域图，按住 Shift 飞向标记的机殿。')]];
 $('talk').hidden=false;showLine()
}
function enterForgeAirspace(){
 chooseSkyGoal();
 let r=sky.nearest;
 if(!forgeTaken(r.i))focusDock(r);
 else skyNote('M 选择航向　·　按住 Shift 循航　·　空格冲刺',4)
}
function skyNote(s,life=2.45){sky.note=s;sky.noteTime=life}
function forgeRefill(){
 hero.hp=hero.max;hero.power=100;hero.ifr=2;
 hero.drawing=hero.q=hero.dash=0;
 particle(hero.x,hero.y,'#39efcd',32,267);
 effect('ring',hero.x,hero.y,'#0fa59b',.61,185);tone(551,.42,.045,984)
}
function skyInteract(){
 let t=sky;
 if(t.focus||t.victory||t.interlude||ult||drawing)return;
 if(t.puzzle){useRune(t.puzzle);return}
 if(t.room){skyNote('先击退机关兽　·　按住 J 射击，右键画封');return}
 if(t.cache){
  let h=t.cache;
  if(skyCacheDone(h))return;
  guild.secretLoot|=1<<h.i;guild.cores+=2;stock[4]+=2;guild.ore[h.i%4]+=2;
  saveGoods();credit(186);t.loot+=186;
  let q=skyScreen(h);celebrateSky(q);
  skyNote('暗匣  +186 银　机芯 × 2　松烟墨 × 2　'+myths[h.i%4][1]+' × 2',4);
  t.cache=null;if(t.goal===h)chooseSkyGoal();return
 }
 if(t.refuel){
  guild.vaultCamp=t.refuel.i+1;saveGuild();forgeRefill();
  skyNote('已在'+t.refuel.name+'修整　·　新驻点已记录');return
 }
 let r=t.nearest;
 if(nearAirDock(skyWorld(),r)&&!forgeTaken(r.i)){
  if(r.i===heartForge&&!hearthOpen()){skyNote('天枢封闭　·　先解开四座星台');return}
  focusDock(r);return
 }
 skyNote('飞近机殿或暗匣　·　按 M 查看空域图')
}
function beginSkyEncounter(r){
 let t=sky;
 t.focus=null;t.noteTime=0;t.battle=0;hero.ifr=1.35;
 let puzzle=forgeTrial(r);
 if(!forgeSafe(r.i)&&hasGuard(r)){
  sendGuard(r);
  if(r.i===heartForge)startRune('compass')
 }else if(puzzle)startRune(puzzle);
 else winSkyRoom(r)
}
function breakGuard(){
 let t=sky,r=t.room;
 guild.vaultCleared|=forgeMask(r.i);saveGuild();
 bolts=[];t.alarms=[];t.battle=0;hero.ifr=1.2;
 if(r.i!==heartForge&&forgeTrial(r)){
  t.interlude=1.44;skyNote('守兽退去　·　'+r.name+'阵眼显现',1.44);
  hero.hp=Math.min(hero.max,hero.hp+35);tone(565,.54,.06,1100)
 }else winSkyRoom(r)
}
function celebrateSky(p){
 for(let i=0;i<3;i++){
  let c=['#ffcb52','#58f7dc','#fffaec'][i];
  effect('ring',p.x,p.y,c,.61+i*.21,150+124*i);particle(p.x,p.y,c,24,437,9)
 }
 for(let [i,f] of [392,493,588,785,988].entries())tone(f,.65,.063,f*1.01,'sine',i*.098)
}
function roomPay(r){
 if(r.i===heartForge)return 2188;
 if(r.i===entranceForge)return 0;
 return (r.seal>=0?360:105+r.i%5*10)+Math.min(10,guild.vaultRounds)*17
}
function winSkyRoom(r){
 if(forgeTaken(r.i))return;
 let t=sky,boss=r.i===heartForge,start=r.i===entranceForge,pay=roomPay(r);
 let cores=boss?12:r.seal>=0?3:start?0:1;
 guild.vaultCleared|=forgeMask(r.i);guild.vaultLoot|=forgeMask(r.i);
 guild.vaultCamp=r.i+1;guild.cores+=cores;
 if(r.seal>=0)guild.vaultSeals|=1<<r.seal;
 if(boss){
  guild.vaultRounds++;guild.ore=guild.ore.map(q=>q+6);stock[2]+=6;stock[3]+=6;
  t.prize='天枢重明　·　四方归位'
 }else if(start){
  stock[2]+=3;stock[4]+=2;t.prize='引航灯已亮　·　回气匣 × 3　松烟墨 × 2'
 }else{
  guild.ore[r.i%4]++;stock[2]++;
  t.prize=(r.seal>=0?skySchools[r.seal]+'印　':'')+'银铢 +'+pay+'　机芯 × '+cores+'　'+myths[r.i%4][1]+' × 1　回气匣 × 1'
 }
 saveGoods();credit(pay);t.loot+=pay;forgeRefill();
 t.victory=boss?3:2.43;t.noteTime=0;t.puzzle=null;t.alarms=[];bolts=[];bannerTime=0;
 resetInputs();celebrateSky(forgeCenter)
}
function releaseDock(retreat=false){
 let t=sky,r=t.room;
 t.focus=null;t.interlude=t.victory=t.battle=0;t.room=null;t.puzzle=null;
 t.pausedAt=retreat?r:null;t.alarms=[];t.nearest=r;
 hero.ifr=2;hero.vx=hero.vy=0;
 mobs=[];bolts=[];visions=[];ult=null;wall=null;bannerTime=0;resetInputs();
 if(!retreat&&(r===t.goal||!t.goal))chooseSkyGoal();
 if(retreat)skyNote('已撤离此阵　·　原地按 F 可再战，按 M 另选航向',3.4);
 else if(r.i===heartForge)foundryTriumph();
 else skyNote(hearthOpen()&&!forgeTaken(heartForge)?'四印齐聚　·　天枢炉心已开':'已记驻点　·　M 选择目的地　·　按住 Shift 循航',3.6)
}
function tickSkyForge(dt){
 let t=sky;t.time+=dt;t.noteTime=Math.max(0,t.noteTime-dt);
 if(t.focus){
  let f=t.focus;f.time+=dt;
  let v=sat(f.time/.56),u=v*v*(3-2*v);
  panSky(mix(f.at.x,t.room.x-800,u)-t.scroll.x,mix(f.at.y,t.room.y-438,u)-t.scroll.y);
  if(v>=1)beginSkyEncounter(t.room);
  return
 }
 if(t.victory){
  t.victory=Math.max(0,t.victory-dt);
  if(!t.victory)releaseDock();
  return
 }
 if(t.interlude){
  t.interlude=Math.max(0,t.interlude-dt);
  if(!t.interlude)startRune(forgeTrial(t.room));
  return
 }
 if(!t.room)driftSky(dt);
 else{
  if(t.puzzle)tickRune(t.puzzle,dt);
  if(mobs.length)tickGuards(dt)
 }
 stepProjectiles(dt);
 if(hero.hp<=0){skyPause(true);return}
 if(t.room&&!t.focus&&!t.puzzle&&!t.victory&&t.battle&&!mobs.length&&!ult&&!visions.length)breakGuard()
}
function skyPause(lost=false){
 resetInputs();overlay=lost?'skyLost':'skyPause';
 let t=sky,r=t.room||t.nearest;
 let main=lost?sideButton('restore','从驻点复飞',false,'redBtn'):sideButton('explore','继续飞行',false,'redBtn');
 let leave=(!lost&&t.room&&!t.victory)?sideButton('undock','退出此阵'):'';
 let title=lost?'迫降 · '+forgeCamp().name:'天机坊 · '+r.name;
 let msg=lost?'沈砚气血耗尽。已取得的宝物、星印和击退的守卫均保留。':'WASD 飞行　Shift 循航　F 操作　C 提示　M 空域图';
 $('panel').innerHTML='<section class="guild"><div class="victory"><b>'+title+'</b><p>星印 '+sealCount()+' / 4　·　机芯 '+guild.cores+'　·　本次所得 '+t.loot+' 银铢</p><p>'+msg+'</p><p>J 连射　右键封印　1 / 2 / 3 换灵　Q 招式　E 泼墨</p><p>驻点　'+forgeCamp().name+'　·　未解开的阵法会在离开后重置</p></div><div class="rowActions">'+main+leave+sideButton('leaveForge','返航')+'</div></section>';
 $('shade').hidden=false
}
function skyPanelAction(op){
 if(!['treasury','skyLost','skyPause'].includes(overlay))return;
 if(op==='explore'&&overlay!=='skyLost'){closePanel();return}
 if(op==='undock'&&overlay==='skyPause'&&sky.room&&!sky.victory){closePanel();releaseDock(true);return}
 if(op==='restore'&&overlay==='skyLost'){
  let loot=sky.loot,goal=sky.room||sky.goal;
  startSkyForge(false);sky.loot=loot;nextLine(true);
  if(goal)sky.goal=goal;
  return
 }
 if(op==='leaveForge')flightScene(false,'foundry')
}
function foundryTriumph(){
 resetInputs();overlay='treasury';
 let sign=guild.vaultRounds<=3?'炉心印第 '+guild.vaultRounds+' 重　·　空战气血 +20　地面伤害 +6%':'炉心印已圆满';
 $('panel').innerHTML='<section class="guild"><div class="victory">'+guildIcon('tianPalaces',4,229,181)+'<b>天枢重明</b><p>四枚星印飞入炉心。百年前匠人留下的引航灯，终于照亮了回家的云路。</p><p>银铢 +2188　机芯 × 12　四灵异宝各 × 6<br>回气匣 × 6　护航符 × 6</p><p>'+sign+'</p></div><div class="rowActions">'+sideButton('explore','继续探云',false,'redBtn')+sideButton('leaveForge','返航')+'</div></section>';
 guildThumbnails();$('shade').hidden=false
}
