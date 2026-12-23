// 翻阅和回看都冻结当前山场。每列对应一段山脉，可直接把峰顶设为循路目标。
let peakBook=null;
function openPeakBook(i=duel?.trail?.here.i??equippedPeak()?.i??0){
 if(!duel)clearRoute();
 peakScreen('peakBook');warmArt('flowCourt',keeperStride(i));
 peakBook={i,age:0,shine:0,tip:'',tipTime:0};tickPeakBook(0)
}
function bookPick(i){
 warmArt(keeperStride(i));
 peakBook.i=i;peakBook.shine=0;peakBook.tipTime=0;
 tone(392+i*19,.19,.024);tickPeakBook(0)
}
function bookNote(line){
 peakBook.tip=line;peakBook.tipTime=2.55
}
function bookDo(action){
 let i=peakBook.i,art=peakArts[i],rank=guild.artRanks[i];
 if(action==='back'){leavePeakScreen();return}
 if(action==='trail'){
  if(!duel?.trail){bookNote('在城中按 N，进入连绵十八山。');return}
  let s=summits[i];setTrail(duel.trail,s.peak,mountainNames[i]+'峰顶');leavePeakScreen();return
 }
 if(!artKnown(i)){bookNote('击败'+mountainNames[i]+'峰顶的'+art.beast+'，即可习得。');return}
 if(action==='play'){beginRite(i,true);return}
 if(action==='equip'){
  guild.peakEquip=i+1;saveGuild();tone(494,.31,.053,784);
  leavePeakScreen();
  if(duel?.trail)noticeTrail('已装备「'+art.name+'」　·　按 5 施展');
  else if(!duel)flashGround('已装备「'+art.name+'」　·　地面战斗按 5 施展');
  return
 }
 if(action==='upgrade'){
  if(rank>=3){bookNote('已臻化境');return}
  if(!cultivatePeak(i)){bookNote('重新进山再胜'+art.beast+'，可得'+art.relic+'。');return}
  peakBook.shine=1.15;bookNote('精进成功　·　威力 +15%　冷却缩短 0.4 秒')
 }
}
function peakPageKey(code){
 if(overlay==='ritual'){
  let f=peakMovie;
  if(f.age>=peakReadAt){
   if(['Enter','Space','Escape','KeyV'].includes(code))endRite(code==='KeyV')
  }else if(code==='Space')skipRite();
  else if(['KeyP','Escape'].includes(code)){f.paused=!f.paused;drawRite(f)}
  return
 }
 if(peakBook.stage){flowStageKey(code);return}
 if(code==='Space'){startFlowStage(peakBook.i);return}
 if(['KeyV','Escape'].includes(code)){bookDo('back');return}
 let i=peakBook.i;
 if(code==='ArrowDown'||code==='ArrowUp')bookPick((i+(code==='ArrowDown'?1:17))%18);
 if(code==='ArrowRight'||code==='ArrowLeft')bookPick((i+(code==='ArrowRight'?6:12))%18);
 if(code==='Enter')bookDo(artKnown(i)?'equip':'trail');
 if(code==='KeyG')bookDo('trail');
 if(code==='KeyR')bookDo('play');
 if(code==='KeyU')bookDo('upgrade')
}
function peakPageClick(p){
 let hit=(x,y,w,h=65)=>Math.abs(x-p.x)<w/2&&Math.abs(y-p.y)<h/2;
 if(overlay==='ritual'){
  let f=peakMovie;
  if(f.age>=peakReadAt){
   if(f.replay&&hit(800,812,342))endRite();
   else if(!f.replay&&hit(635,812,277))endRite(true);
   else if(!f.replay&&hit(964,812,294))endRite()
  }else if(hit(1481,841,174))skipRite();
  else if(hit(1318,841,142)||f.paused&&hit(800,468,332)){f.paused=!f.paused;drawRite(f)}
  return
 }
 if(peakBook.stage){flowStageClick(p);return}
 if(hit(1439,451,157)){startFlowStage(peakBook.i);return}
 if(hit(1342,63,166)){bookDo('back');return}
 for(let a of peakArts)if(hit(188+peakPart(a.i)*269,230+a.i%6*104,259,95)){bookPick(a.i);return}
 if(hit(454,838,388))bookDo('trail');
 if(!artKnown(peakBook.i)){
  if(hit(1216,821,357))bookDo('trail');
  return
 }
 if(hit(1000,821,170))bookDo('play');
 if(hit(1194,821,195))bookDo('upgrade');
 if(hit(1418,821,226))bookDo('equip')
}
function bookDescription(s,x,y,width,size=24){
 let line='',n=0;ctx.font='bold '+size+'px "Songti SC",serif';
 for(let ch of s){
  if(ctx.measureText(line+ch).width>width&&!/[，。；、]/.test(ch)){
   textAt(line,x,y+n*35,size,'#ebddbf','center','serif');line='';n++
  }
  line+=ch
 }
 if(line)textAt(line,x,y+35*n,size,'#ebddbf','center','serif')
}
function drawBookRows(t){
 for(let j=0;j<3;j++){
  let x=188+j*269;
  goldRule(x,158,233);textAt(trailRegion(j*6),x,137,29,'#f7cb82')
 }
 for(let art of peakArts){
  let i=art.i,x=188+269*peakPart(i),y=230+104*(i%6);
  let active=i===peakBook.i,known=artKnown(i),equipped=guild.peakEquip===i+1;
  riteBox(x-129,y-47,258,94,active,known?'#123333dc':'#121f2ad8');
  ctx.save();if(!active&&!known)ctx.globalAlpha=.84;
  if(active||known)halo(x-80,y,60,art.color+'70');
  keeperPortrait(i,x-80,y+34,76,71);
  textAt(mountainNames[i],x-24,y-17,25,active?'#fff5db':'#edcd92','left');
  textAt(known?art.name:art.beast,x-24,y+18,21,known?'#aeefd8':'#e3d9c1','left','serif');
  ctx.restore();
  if(known){
   if(equipped){ctx.drawImage(portRed,x+69,y-36,52,38);textAt('佩',x+95,y-18,21,cream)}
   else starLight(x+98,y-19,10,'#ffdb79')
  }
 }
 if(duel?.trail&&artKnown(peakBook.i))riteButton(454,838,388,'G　标记'+mountainNames[peakBook.i]+'峰顶',false,true,23);
 else if(duel?.trail)textAt('选中山峰并标记，回到山中按住 G 循路登峰。',454,839,22,'#f6e1b7','center','serif');
 else textAt(duel?'切换招式会保留当前冷却。':'城中按 N 进入连绵十八山，登峰挑战神兽。',454,839,22,'#f6e1b7','center','serif')
}
function tickPeakBook(dt){
 if(peakBook.stage){tickFlowStage(dt);return}
 let b=peakBook,i=b.i,art=peakArts[i],known=artKnown(i),rank=guild.artRanks[i],c=art.color;
 b.age+=dt;b.tipTime-=dt;b.shine=Math.max(0,b.shine-dt);
 let t=b.age,x=1216;ctx.save();ctx.lineJoin='round';
 altarView(t,1.07,'#04121f',.79);
 textAt('十八山传承谱',58,64,51,'#ffdf9e','left');
 textAt('领悟  '+bits18(guild.peakArts)+' / 18',413,66,25,'#f9d084','left','serif');
 textAt(equippedPeak()?'当前携带「'+equippedPeak().name+'」  ·  地面战斗按 5':'击败守峰神兽，领悟独门绝学',674,65,24,cream,'left','serif');
 riteButton(1342,63,166,'V　返回',false,true,23);
 drawBookRows(t);
 riteBox(894,120,643,647,false,'#071523ce');
 textAt(mountainNames[i]+' · '+peakNames[i]+'　 '+art.beast,x,164,31,'#ffe4ad');
 let h=2*Math.sin(t*2);halo(x,332,238,c+'71');
 peakWheel(x,338,135,t,'#efc078');
 peakWheel(x,469,185,-t,'#ffcc67',.11);
 if(b.shine>0)sunRays(x,344,471,t,Math.sin(PI*b.shine/1.15));
 keeperPortrait(i,x,462,351,258+h);
 riteButton(1439,451,157,'空格  演招',false,true,22);
 if(b.shine>0)for(let j=0;j<39;j++){
  let u=1-b.shine/1.15,a=j*2.4,r=192*Math.sqrt(u);
  starLight(x+Math.cos(a)*r,341+Math.sin(a)*r,14*(1-u))
 }
 riteText(art.name,x,523,48,known?'#ffda89':'#f9e4bd');
 textAt((known?['初悟','一重','二重','化境'][rank]:'未领悟')+'　·　威力 '+Math.round(artPower(i)*100)+'%　·　冷却 '+artDelay(i)+' 秒',x,573,23,'#e5c28e','center','serif');
 bookDescription(art.info,x,619,543,23);
 goldRule(x,681,555);
 let note=known?art.relic+' × '+guild.relics[i]+'　·　'+(rank===3?'已臻化境':'精进消耗 '+(rank+1)+' 件'):'首胜宝匣　·　'+art.relic+' × 3　银铢 × '+peakBounty(i).silver;
 if(b.tipTime<=0)peakMaterial(i,970,724,66);
 textAt(b.tipTime>0?b.tip:note,x+(b.tipTime>0?0:32),724,22,b.tipTime>0?'#ffdb81':'#aee5d1','center','serif');
 if(known){
  riteButton(1000,821,170,'R　回看',false,true,23);
  riteButton(1194,821,195,rank===3?'已臻化境':'U　精进',false,rank<3&&guild.relics[i]>rank,23);
  riteButton(1418,821,226,guild.peakEquip===i+1?'Enter　用此招':'Enter　装备',true,true,23)
 }else if(duel?.trail)riteButton(x,821,357,'Enter　标记峰顶',true);
 else textAt('击败'+art.beast+'后开启传承宝匣',x,821,24,'#ffc971','center','serif');
 ctx.restore()
}
