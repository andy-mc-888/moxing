// 选中地点只看详情。确认传送或选择引路时才替换之前的路线。
let wayMap=null;
$('warp').onclick=()=>{tap();openWayMap()};
function openWayMap(mark){
 if(mode!=='port'||duel&&!duel.trail)return;
 if(errand&&!duel){flashGround('委托进行中，完成或放弃后可传送');return}
 let from=overlay,t=duel?.trail;
 makeRange();
 let home=from==='map'?roadMarks[selectedTown]:roadMarks[city];
 if(outside&&from!=='map')home=nearestMark(roadMarks.filter(a=>!a.town));
 let s=t?.here||summits.findLast(m=>m.waymarks.some(markKnown))||summits[0];
 let target=t?.goal&&s.waymarks.find(a=>dist(a.p,t.goal.p)<28);
 let ridge=t?target||s.waymarks.find(atMark)||nearestMark(s.waymarks):s.waymarks.findLast(markKnown)||s.waymarks[0];
 wayMap={from,home,ridge,selected:mark||(t?ridge:home),time:0};
 if(mark)wayMap.ridge=mark;
 peakScreen('waymap');drawWayMap(0)
}
function nearestMark(list){
 return list.reduce((a,b)=>dist(runner,a.p)<dist(runner,b.p)?a:b)
}
function closeWayMap(){
 let from=wayMap.from;
 leavePeakScreen();
 if(from==='atlas'){overlay='atlas';paintAtlas(duel)}
 if(from==='map')panel('map')
}
function pickWaymark(a){
 let w=wayMap;
 if(w.selected===a)return;
 w.selected=a;
 if(a.group)w.ridge=a;else w.home=a;
 tone(424+a.slot*17,.21,.024,579);drawWayMap(0)
}
function pickMarkGroup(i){
 let sites=summits[(i+18)%18].waymarks;
 pickWaymark(sites.find(atMark)||sites.findLast(markKnown)||sites[0])
}
function followRoadMark(a){
 if(!outside)aimFor(gate,'leaveForMark',a.slot);
 else if(a.town)travelToTown(a.slot);
 else aimFor(a.p)
}
function canGuideMark(a){
 if(a.group)return !duel||dist(runner,a.p)>52;
 return !duel&&!errand&&!atMark(a)
}
function guideToMark(a){
 if(!canGuideMark(a))return;
 clearRoute();leavePeakScreen();
 if(!a.group){followRoadMark(a);return}
 if(!duel)startDuel(false,{kind:0,name:titles[0],level:0});
 setTrail(duel.trail,a.p,markName(a))
}
function wayMapKey(code){
 let w=wayMap,a=w.selected;
 if(code==='KeyP'||code==='Escape'||code==='KeyM'){closeWayMap();return}
 if(code==='Tab')pickWaymark(a.group?w.home:w.ridge);
 if(code==='Enter')travelByMark(a);
 if(code==='KeyG')guideToMark(a);
 if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(code))return;
 let step=code==='ArrowUp'||code==='ArrowLeft'?-1:1;
 if(a.group&&(code==='ArrowLeft'||code==='ArrowRight')){pickMarkGroup(a.group-1+step);return}
 let sites=a.group?summits[a.group-1].waymarks:roadMarks;
 pickWaymark(sites[(a.slot+step+sites.length)%sites.length])
}
function wayMapClick(p){
 for(let b of wayMap.buttons){
  if(Math.abs(b.x-p.x)<=b.w/2&&Math.abs(b.y-p.y)<=b.h/2){b.run();return}
 }
}
function wayButton(x,y,w,title,run,hot=false,enabled=true){
 riteButton(x,y,w,title,hot,enabled,24);
 if(enabled)wayMap.buttons.push({x,y,w,h:64,run})
}
// 俯瞰图使用和驿道碰撞相同的坐标。偏移标签以免挡住城门和相邻的岔路。
const wayOffsets=[[-86,79],[105,-68],[-114,-55],[97,86],[0,-57],[0,-66],[-106,-25],[107,-24],[0,58],[-104,51],[104,58]];
function drawRoadMap(w){
 const view=p=>point(63+996*p.x/worldW,159+560*p.y/worldH);
 riteBox(54,149,1014,580,false,'#071623');
 ctx.drawImage(imgs.realm,63,159,996,560);
 ctx.fillStyle='#09272543';ctx.fillRect(63,159,996,560);
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 for(let [j,a] of roadMarks.entries()){
  let p=view(a.map),x=p.x+wayOffsets[j][0],y=p.y+wayOffsets[j][1];
  let selected=w.selected===a,known=markKnown(a),here=atMark(a);
  let line=[p,point(x,y)];
  path(line,'#1c201c',5);path(line,known?'#9bfade':'#f2dfb3',2);
  if(selected||here){
   halo(p.x,p.y,48,here?'#ff993fd8':'#ffefafc2');
   ellipse(p.x,p.y,24+3*Math.sin(w.time*4),24+3*Math.sin(w.time*4),'#ffe897',2)
  }
  riteBox(x-76,y-24,152,48,selected,known?'#103d38f5':'#192531e3');
  textAt(a.name,x,y+1,27,selected?'#fff1c9':known?'#b9ffef':'#ede4cf');
  if(here)atlasPin(p);else wayJewel(p.x,p.y,16,known);
  w.buttons.push({x,y,w:157,h:51,run:()=>pickWaymark(a)},{...p,w:46,h:46,run:()=>pickWaymark(a)})
 }
 if(outside&&!duel&&!roadMarks.some(atMark))atlasPin(view(runner));
 ctx.restore();
 let a=w.selected,x=1312;
 riteBox(1084,149,460,580,false,'#081b29d8');
 let pic=a.town?imgs[towns[a.slot].art]:imgs.realm;
 if(a.town)ctx.drawImage(pic,1101,166,426,234);
 else{
  let cx=clamp(pic.width*a.p.x/worldW-311,0,pic.width-622);
  let cy=clamp(pic.height*a.p.y/worldH-171,0,pic.height-342);
  ctx.drawImage(pic,cx,cy,622,342,1101,166,426,234)
 }
 ctx.strokeStyle='#d8b371';ctx.lineWidth=1;ctx.strokeRect(1101,166,426,234);
 textAt(a.name,x,462,55,'#ffde9f');
 let detail=a.town?sagas[a.slot].name+'　·　主线 '+completed(a.slot)+' / 4':
  ['江南商行','北路 · 雁回关与青竹镇之间','西路 · 云津港以北','东路 · 灯河城以北','南路 · 两渡之间','云津港南渡口','灯河城南渡口'][a.slot-4];
 textAt(detail,x,521,23,cream,'center','serif');
 goldRule(x,565,365);
 let known=markKnown(a);
 wayJewel(x-73,619,15,known);
 textAt(atMark(a)?'所在位置':known?'已经点亮':'尚未点亮',x+22,619,28,known?'#a6f3da':'#e9c795');
 let hint=a.town?'进城后点亮广场传送点':'沿驿道走到此处即可点亮';
 if(known)hint=a.town?'传送至城中广场':a.slot===4?'到达后按 F 招呼客商':'传送至驿道上的路口';
 if(atMark(a))hint='选另一处已点亮的地点前往';
 textAt(hint,x,676,23,'#f0dfc1','center','serif')
}
// 三段山脉沿用全图的方位。每座山脚下六枚小点与右边的六行一一对应。
function drawMountainMap(w){
 let current=w.selected.group-1;
 for(let layer=0;layer<3;layer++){
  let y=149+(2-layer)*196;
  riteBox(54,y,1014,187,false,'#071523');
  ctx.save();ctx.globalAlpha=.38;
  let img=ridgeBackdrop(layer);
  ctx.drawImage(img,0,img.height*.39,img.width,img.height*.35,61,y+6,1000,175);
  ctx.restore();
  ctx.drawImage(black,56,y+6,87,176);
  for(let [n,ch] of [...trailRegion(layer*6)].entries())textAt(ch,99,y+54+39*n,29,'#ffe0a5');
  for(let j=0;j<6;j++){
   let i=layer===1?11-j:layer*6+j,s=summits[i],x=217+j*153;
   let on=i===current,visited=s.waymarks.some(markKnown);
   riteBox(x-70,y+13,140,161,on,visited?'#0d3f39e8':'#081b29cc');
   ctx.save();if(!visited&&!on)ctx.globalAlpha=.61;
   keeperPortrait(i,x,y+102,109,80);ctx.restore();
   if(duel?.trail?.here===s)atlasPin(point(x-48,y+35));
   textAt(mountainNames[i],x,y+122,28,on?'#fff5cc':visited?'#bbffeb':'#ecdbb9');
   for(let a of s.waymarks){
    let u=x-42+16.8*a.slot;
    ellipse(u,y+152,4.5,4.5,markKnown(a)?'#85ffda':'#e4dbbe80',markKnown(a)?0:1.4)
   }
   w.buttons.push({x,y:y+94,w:144,h:164,run:()=>pickMarkGroup(i)})
  }
 }
 let x=1314,s=summits[current];
 riteBox(1084,149,460,580,false,'#081b29e0');
 textAt(mountainNames[current],1110,204,43,'#ffe0a5','left');
 textAt('点亮 '+s.waymarks.filter(markKnown).length+' / 6',1517,207,22,'#c1eddd','right','serif');
 for(let a of s.waymarks){
  let y=283+a.slot*77,on=a===w.selected,lit=markKnown(a);
  riteBox(1100,y-32,427,64,on,lit?'#123e3bdc':'#0c202eb0');
  wayJewel(1132,y,14,lit);
  textAt(a.slot===5?'峰顶 · '+peakNames[current]:a.name,1161,y+1,26,on?cream:lit?'#baffeb':'#e0cdad','left');
  let status=atMark(a)?'在此':lit?'已点亮':'未到访';
  textAt(status,1507,y+1,21,on?'#fff0c5':lit?'#99e2cb':'#cabb9e','right','serif');
  w.buttons.push({x,y,w:427,h:66,run:()=>pickWaymark(a)})
 }
}
function drawWayMap(dt){
 let w=wayMap,a=w.selected,mountain=!!a.group;
 w.time+=dt;w.buttons=[];
 ctx.save();
 altarView(w.time,1.055,'#041322',.82);
 textAt('传送图',54,71,56,'#ffdf9c','left');
 let total=mountain?summits.flatMap(s=>s.waymarks):roadMarks;
 textAt('已点亮  '+total.filter(markKnown).length+' / '+total.length,266,76,23,'#ffe7b9','left','serif');
 wayButton(621,75,205,'四境驿道',()=>pickWaymark(w.home),!mountain);
 wayButton(842,75,205,'连绵十八山',()=>pickWaymark(w.ridge),mountain);
 textAt('Tab　切换',977,76,22,'#ddc7a7','left','serif');
 wayButton(1323,75,192,'P　返回',closeWayMap);
 if(mountain)drawMountainMap(w);else drawRoadMap(w);
 let reason=travelBlock(a),canGuide=canGuideMark(a);
 let note=reason||'已点亮，可直接传送';
 if(!reason&&duel&&!mountain)note='此次传送将离山，重新进山时山敌和药灵会刷新';
 else if(!reason&&mountain)note='传送至'+markName(a)+'附近的山道';
 else if(mountain&&atMark(a)&&canGuide)note='已在附近，可按 G 引路至'+a.name;
 else if(!markKnown(a)&&canGuide)note=mountain?'选「引路」，再按住 G 沿山道前往':'按 G 自动走到这里，抵达后点亮';
 else if(!markKnown(a)&&duel)note='离山后沿驿道前往此处点亮';
 textAt(note,61,786,27,reason&&markKnown(a)?'#ffd28b':'#b4f2d9','left','serif');
 textAt(mountain?'← → 选山　　↑ ↓ 选地点　　青色圆点代表已点亮':'方向键选择地点　　青玉印已点亮　　红印为所在位置',62,834,22,'#e8d7ba','left','serif');
 wayButton(1178,810,189,'G　引路',()=>guideToMark(a),false,canGuide);
 wayButton(1417,810,247,'Enter　传送',()=>travelByMark(a),true,!reason);
 ctx.restore()
}
