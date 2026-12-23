// 天机坊空域图也使用世界坐标。选中一处地标只改变航向，不跳过正在进行的战斗或解谜。
const forgeChartPoint=p=>point(615+p.x*.055,456+p.y*.0405);
const skyLayer=()=>guild.vaultRounds+(forgeTaken(heartForge)?0:1);
const skyDone=p=>p.name?forgeTaken(p.i):skyCacheDone(p);
function skyPursuitLabel(){
 let t=sky;
 if(t.cache)return 'F 开启云外暗匣';
 if(t.pausedAt&&nearAirDock(skyWorld(),t.pausedAt))return 'F 再入'+t.pausedAt.name+'　·　M 另选航向';
 if(t.nearest.i===heartForge&&!hearthOpen()&&nearAirDock(skyWorld(),t.nearest))return '天枢尚未开放　·　先取得四方星印';
 if(t.refuel)return 'F 修整并设为驻点　·　按住 Shift 循航';
 return t.goal?'按住 Shift 飞向'+skyDockName(t.goal)+'　·　WASD 躲避机关':'WASD 飞行　·　M 选择航向　·　空格冲刺'
}
function skyKey(code){
 let t=sky,q=t.puzzle;
 if(code==='KeyM'){
  if(!drawing&&!ult)openSkyChart();
  return true
 }
 if(t.focus||t.interlude||t.victory)return code!=='Escape';
 if(code==='KeyF'){skyInteract();return true}
 if(code==='KeyC'||code==='KeyZ'){
  if(q&&!q.done&&!drawing&&!ult){
   if(code==='KeyC')hintRune(q);
   else if(q.kind==='bells')replayBells(q);
   else startRune(q.kind)
  }
  return true
 }
 return false
}
function skyPointer(p){
 let t=sky,q=t.puzzle;
 if(!drawing&&(p.x>1090&&p.x<1360&&p.y<116||!t.room&&p.x>1257&&p.y>128&&p.y<310)){
  openSkyChart();return true
 }
 if(t.focus||t.interlude||t.victory)return true;
 if(p.y>=678&&p.y<=746&&p.x>190&&p.x<1410){
  if(q&&p.x>=1140){skyKey(p.x<1278?'KeyC':'KeyZ');return true}
  if(q||!t.room){
   if(!t.room&&!t.refuel&&!t.cache&&!t.pausedAt)openSkyChart();
   else skyInteract();
   return true
  }
 }
 if(q&&!drawing&&!q.done&&!pen){
  let i=nearestRune(q,p);
  if(i>=0&&dist(p,q.nodes[i])<77){
   if(q.playback!=null){skyNote('先听完整段钟声',1.24);return true}
   if(nearestRune(q)===i)useRune(q);
   else q.flyTo=i;
   return true
  }
 }
 return false
}
function openSkyChart(){
 resetInputs();overlay='skyChart';$('pause').hidden=true;
 $('world').style.cursor='pointer';paintSkyChart()
}
function closeSkyChart(){
 resetInputs();overlay='';$('pause').hidden=false;$('world').style.cursor='crosshair';render(0)
}
function skyChartPick(p){
 if(p.y>779&&p.x>842){
  if(p.x<1155)sky.goal=null;
  closeSkyChart();return
 }
 let target=forgeNiches.find(h=>dist(forgeChartPoint(h),p)<25);
 if(!target)target=forgeRooms.find(r=>{
  let a=forgeChartPoint(r);return Math.abs(p.x-a.x)<76&&Math.abs(p.y-a.y)<55
 });
 if(!target)return;
 if(target===forgeRooms[heartForge]&&!hearthOpen()){
  paintSkyChart('先解四方星台　·　尚缺 '+(4-sealCount())+' 枚星印');return
 }
 if(!target.name&&skyCacheDone(target)){paintSkyChart('这只暗匣已经开启');return}
 sky.goal=target;closeSkyChart();
 skyNote(sky.room?'已标记'+skyDockName(target)+'　·　离阵后可按住 Shift 前往':'已标记'+skyDockName(target)+'　·　按住 Shift 循航',2.7);
 tone(556,.36,.04,890)
}
function skyRouteLine(map,small){
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 for(let w of forgeWays){
  let locked=w.mask&&!hearthOpen(),line=w.points.map(map);
  if(w.hidden)ctx.setLineDash([3,6]);
  path(line,locked?'#d56552':w.hidden?'#e8c88696':'#7ccece94',small?1.4:w.hidden?2:4);
  if(!w.hidden&&!small)path(line,'#fcf4cfa1',1.1);
  ctx.setLineDash([])
 }
 if(sky.goal){
  let a=map(skyWorld()),b=map(sky.goal);
  path([a,b],'#0b382d69',small?5:10);ctx.setLineDash(small?[5,6]:[12,12]);
  path([a,b],skyJade,small?2.6:5)
 }
 ctx.restore()
}
function skyMarker(p,small){
 let x=p.x,y=p.y;
 ctx.save();ctx.translate(x,y);ctx.scale(small?.66:1,small?.66:1);
 halo(0,0,37,'#ff7450e6');
 let shape=[point(-13,-7),point(0,16),point(13,-7),point(0,-2)];
 path(shape,'#ffe6a4',4,true);path(shape,'#be2615',1,true,true);ctx.restore()
}
function chartDock(r){
 let p=forgeChartPoint(r),x=p.x,y=p.y;
 let goal=sky.goal===r,large=r.seal!==-1||r.i===heartForge,done=forgeTaken(r.i);
 let color=done?skyJade:r.i===heartForge&&!hearthOpen()?'#ff9274':large?skyGold:'#d5e8de';
 let w=r.i===heartForge?142:130;
 if(large||goal||done)halo(x,y-10,66,color+'77');
 guildPicture(ctx,'tianPalaces',skyIsland(r),x,y-10,large?92:78,large?79:69);
 if(goal){
  skyTicks(x,y-10,49,32,skyJade);
  ellipse(x,y-10,50,50,skyJade,2.8)
 }
 let h=y+22;
 ctx.fillStyle=done?'#124037':large?'#512e25':'#10262b';ctx.fillRect(x-w/2,h-17,w,34);
 ctx.strokeStyle=goal?skyJade:color;ctx.lineWidth=goal?3:large?2:1;
 ctx.strokeRect(x-w/2,h-17,w,34);
 textAt(r.name,x,h+1,24,color);
 if(done)skySpark(x-w/2+12,h,7,skyJade);
 if(r.seal>=0&&!done)skySpark(x+w/2-14,h,9,skyGold);
 if(r===forgeCamp()){
  ellipse(x+41,y-23,14,14,'#137568');ellipse(x+41,y-23,14,14,'#fff1b1',1.6);textAt('驻',x+41,y-22,17,cream)
 }
}
function paintSkyChart(msg=''){
 ctx.save();ctx.drawImage(imgs.tianCloud,0,0,W,H);
 ctx.fillStyle='#07212ee0';ctx.fillRect(0,0,W,H);
 ctx.lineWidth=1.4;ctx.strokeStyle='#dbb576a6';ctx.strokeRect(34,29,1532,840);
 ctx.save();ctx.globalAlpha=.11;ctx.translate(616,451);ctx.drawImage(imgs.starDeck,-377,-377,754,754);ctx.restore();
 textAt('天机坊 · 空域图',73,82,48,skyGold,'left');
 textAt('第 '+skyLayer()+' 层　　星印 '+sealCount()+' / 4　　机殿 '+forgeCount(guild.vaultLoot)+' / 25　　暗匣 '+forgeCount(guild.secretLoot,12)+' / 12',534,82,23,cream,'left','serif');
 path([point(69,122),point(1529,122)],'#d4b37a9a',1.6);
 skyRouteLine(forgeChartPoint,false);
 for(let h of forgeNiches){
  let a=forgeChartPoint(h),done=skyCacheDone(h);
  ellipse(a.x,a.y,17,17,done?'#294247':'#af621d');ellipse(a.x,a.y,17,17,done?'#58908f':skyGold,2);
  if(h===sky.goal)ellipse(a.x,a.y,23,23,skyJade,3.4);
  textAt(done?'空':'匣',a.x,a.y+2,20,done?'#8dacac':cream)
 }
 for(let r of forgeRooms)chartDock(r);
 let a=forgeChartPoint(skyWorld());skyMarker(point(a.x,a.y-11),false);
 let goal=sky.goal||sky.room||sky.nearest;
 let x=1359;
 ctx.fillStyle='#061b21a6';ctx.fillRect(1176,153,350,591);
 ctx.strokeStyle='#d5ae6d87';ctx.lineWidth=1.5;ctx.strokeRect(1176,153,350,591);
 textAt(sky.goal?'循航所向':'当前位置',x,195,31,skyGold);
 if(goal.name)guildPicture(ctx,'tianPalaces',skyIsland(goal),x,301,269,173);
 else skyWheel(x,300,72,.25);
 textAt(skyDockName(goal),x,418,39,cream);
 let what='';
 if(goal.name){
  let battle=hasGuard(goal)&&!forgeSafe(goal.i),kind=forgeTrial(goal);
  what=skyDone(goal)?'已点灯　·　修整驻点':(battle?'守兽'+(kind?'　·　':'空战'):'')+(kind?runeNamesSky[kind]:'');
  if(!what)what='入殿领取奖励'
 }else what=skyDone(goal)?'已开启':'机芯、异宝与松烟墨';
 textAt(what,x,467,21,skyJade,'center','serif');
 path([point(1203,505),point(1498,505)],'#d8b87589',1.5);
 for(let [i,[color,label]] of [[skyGold,'金框　四方星台'],[skyJade,'青框　机殿已开'],['#ffab83','红标　沈砚位置'],[cream,'点选机殿或暗匣定向']].entries()){
  textAt(label,x,548+i*48,22,color,'center','serif')
 }
 skyStrip(997,817,256,67,'取消循航',26,cream,'brush');
 skyStrip(1356,817,315,71,'M　收起空域图',28,cream,'brush',true);
 textAt(msg||(sky.room?'选好航向后，完成当前机殿或按 Esc 退出此阵。':'按住 Shift 飞向标记，途中可用 WASD 手动避开机关。'),78,816,22,msg?skyGold:cream,'left','serif');
 ctx.restore()
}
function forgeMini(){
 let p=skyWorld(),map=n=>point(1412+(n.x-p.x)*.028,211+(n.y-p.y)*.019);
 ctx.save();
 ctx.fillStyle='#102631d8';ctx.fillRect(1263,131,296,166);
 ctx.lineWidth=1.3;ctx.strokeStyle='#ffe5a4c4';ctx.strokeRect(1268,136,286,156);
 ctx.beginPath();ctx.rect(1269,137,285,154);ctx.clip();
 skyRouteLine(map,true);
 for(let r of forgeRooms){
  let a=map(r);
  if(a.x<1250||a.x>1580||a.y<117||a.y>303)continue;
  ellipse(a.x,a.y,14,14,forgeTaken(r.i)?'#22614c':r.seal>=0?'#96501e':'#614737');
  ellipse(a.x,a.y,14,14,r===sky.goal?skyJade:skyGold,1.2);
  textAt(r.name[0],a.x,a.y+2,18,cream)
 }
 for(let h of forgeNiches)if(!skyCacheDone(h)){let a=map(h);skySpark(a.x,a.y,8,skyGold)}
 for(let h of forgeTraps){let a=map(h);ellipse(a.x,a.y,2.4,2.4,'#f68f69')}
 skyMarker(map(p),true);ctx.restore()
}
function skyCompassArrow(){
 let t=sky,goal=t.goal;
 if(!goal||t.room)return;
 let p=skyWorld(),n=dist(p,goal);
 if(n<195)return;
 let v=unit(p,goal),s=Math.min(552/Math.abs(v.x),215/Math.abs(v.y),n);
 let x=hero.x+v.x*s,y=hero.y+v.y*s;
 ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(v.y,v.x));
 let pts=[point(20,0),point(-10,-14),point(-3,0),point(-10,14)];
 path(pts,'#153b33',7,true);path(pts,skyJade,1,true,true);
 ctx.restore();
 skyStrip(clamp(x,222,1351),y+(y<435?41:-41),278,56,skyDockName(goal)+'　'+Math.ceil(n/10)+' 丈',20,skyJade)
}
function skyHud(){
 let t=sky,r=t.room||t.nearest,q=t.puzzle;
 ctx.save();
 if(t.victory)paintGateOpening();
 ctx.drawImage(black,-65,-5,593,143);statusBar(42,46,'沈砚',hero,'#d44c35');
 textAt('机芯 '+guild.cores+'　　机殿 '+forgeCount(guild.vaultLoot)+' / 25　　暗匣 '+forgeCount(guild.secretLoot,12)+' / 12',42,87,21,skyGold,'left','serif');
 let title=q?(q.kind==='compass'?'天枢兽王':r.name)+' · '+runeNamesSky[q.kind]:'天机坊 · '+r.name;
 let desc=q?runeSchool[q.kind]:t.victory?'引航灯重明':t.interlude?'空中阵眼正在浮现':t.focus?'驶入机殿':
  t.room?'机关兽　'+mobs.length+'　·　'+(r.i===heartForge?'击败天枢兽王':forgeTrial(r)?'击退守兽，开启阵眼':'击退守兽，点亮引航灯'):t.goal?'循航目标　'+skyDockName(t.goal):'自由探云　·　第 '+skyLayer()+' 层';
 ctx.drawImage(black,438,-11,702,146);
 textAt(title,790,42,34);textAt(desc,790,86,desc.length>24?19:21,skyGold,'center','serif');
 ctx.drawImage(black,1077,-5,319,134);textAt('M　空域图',1229,41,27);
 textAt('星印　'+sealCount()+' / 4',1229,84,21,skyGold,'center','serif');
 if(!t.room){forgeMini();skyCompassArrow()}
 if(q)runeFocus(q);
 let s=t.noteTime>0?t.note:bannerTime>0?banner:q?runeAction(q):t.focus?'进入 '+r.name:
  t.room?'按住 J 连射　·　右键画封　·　Q 招式　·　E 泼墨':skyPursuitLabel();
 if(t.victory){
  let n=t.victory;
  ctx.save();ctx.globalAlpha=sat(n*3);
  let name=r.i===heartForge?'天枢重明':r.seal>=0?skySchools[r.seal]+'星印 · 已得':r.name+' · 已点亮';
  skyStrip(800,187,680,101,name,47,skyGold,'brush');
  skyStrip(800,684,1028,94,t.prize,25,cream);ctx.restore()
 }else if(!ult&&!drawing){
  let w=clamp(s.length*25+176,536,945);
  skyStrip(q?709:800,713,w,75,s,s.length>=29?21:23,t.noteTime>0||q?.done?skyGold:cream);
  if(q){
   skyStrip(1215,713,156,60,'C 提示',21,skyGold);
   skyStrip(1358,713,169,60,q.kind==='bells'?'Z 重听':'Z 重置',21,cream)
  }
 }
 flightBar();ctx.restore()
}
