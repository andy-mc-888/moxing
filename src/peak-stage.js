// 传承谱演招只驱动一组临时身影。招式、落点、镜头和击中时的声音与实战共用。
const lightDemos=[[9,'烈火'],[5,'天雷'],[12,'水龙卷'],[16,'寒冰'],[17,'日蚀']];
const flowRail={x:235,y:767,width:1130};
function startFlowStage(i){
 // 用下一式起势前的留白收掉上一轮的余雷。
 stopKui(.045);
 changeArtScene();
 warmArt(keeperStride(i),flowMoves[flowStyles[i]].sheet,'flowCourt','fastPalm','veilPalm','ironFist','shenWard');
 if(!lightPlay.ready||peakBook.stage?.compare){
  if([2,7,12].includes(i))warmArt('riverBreak');
  if([4,7,9].includes(i))warmArt(i===9?'mountrelic1':'mountrelic0')
 }
 const count=peakArts.length;
 warmArt(keeperStride((i+1)%count),keeperStride((i+count-1)%count));
 let rate=peakBook.stage?.rate??1;
 let f=demoFlow(i);
 peakBook.i=i;peakBook.tipTime=0;
 // 起势稍留白。护体、震慑和冰封都放完再回到开头。
 let length=Math.max(f.last+.76,i===1?2.45:i===13?2.36:0);
 peakBook.stage={f,rate,time:-.34,length,paused:false,compare:!!peakBook.stage?.compare};
 tickFlowStage(0)
}
function demoFlow(i){
 let hero={x:595,y:577,dir:1};
 let spots=[[898,544],[1042,423],[1105,611]];
 if(i===1){hero.x=691;spots=[[985,595],[876,428],[507,556]]}
 if([0,6,10].includes(i))spots=[[985,578]];
 let targets=spots.map(([x,y],j)=>({x,y,hp:800+j,type:[0,2,1][j]}));
 let f=newPeakFlow(i,hero,targets);f.stage=true;
 return f
}
function flowScrub(e,down=false){
 const s=peakBook?.stage;
 if(!s||overlay!=='peakBook')return false;
 const p=locate(e),{x,y,width}=flowRail;
 if(down){
  if(e.button!==0||Math.abs(p.y-y)>23||p.x<x-13||p.x>x+width+13)return false;
  stopKui();
  s.seekId=e.pointerId;
  $('world').setPointerCapture(e.pointerId)
 }else if(s.seekId!==e.pointerId)return false;
 // 每次由起手姿势计算准确击点，不积累位移，不触发实战和音效。
 const f=s.f=demoFlow(peakBook.i);
 s.paused=s.started=true;
 s.time=sat((p.x-x)/width)*s.length;
 sampleFlow(f,s.time,true);
 drawFlowStage(s);
 return true
}
function sampleFlow(f,t,silent=false){
 while(f.beat<f.times.length&&t>=f.times[f.beat]){
  f.age=f.times[f.beat];flowStagePulse(f,f.beat++,silent)
 }
 f.age=t
}
function flowStageButtons(s){
 return [
  ...lightDemos.map(([,name],j)=>[487+j*111,63,105,(j+1)+' '+name,'Digit'+(j+1)]),
  ...(lightPlay.ready?[[1078,63,157,s.compare?'L 光影版':'L 笔墨版','KeyL']]:[]),
  [1301,63,236,peakBook.fromMenu?'V　返回主界面':'V　返回传承谱','KeyV'],
  [326,830,184,'←  上一式','ArrowLeft'],
  [542,830,207,s.rate===1?'S　慢放':'S　恢复原速','KeyS'],
  [800,830,251,'空格　重演','Space'],
  [1058,830,207,s.paused?'P　继续':'P　暂停','KeyP'],
  [1274,830,184,'下一式  →','ArrowRight']
 ]
}
function flowStageKey(code){
 let s=peakBook.stage;
 if(code==='Escape'||code==='KeyV'){
  stopKui();
  if(peakBook.fromMenu){peakBook=null;home();return}
  peakBook.stage=null;tickPeakBook(0);return
 }
 const demo=lightDemos.findIndex((_,j)=>code==='Digit'+(j+1));
 if(demo>=0){startFlowStage(lightDemos[demo][0]);return}
 if(code==='KeyL'&&lightPlay.ready)s.compare=!s.compare;
 if(code==='Space'||code==='ArrowLeft'||code==='ArrowRight'){
  let step=code==='Space'?0:code==='ArrowLeft'?-1:1;
  startFlowStage((peakBook.i+peakArts.length+step)%peakArts.length);
  return
 }
 if(code==='KeyS')s.rate=s.rate===1?.4:1;
 if(code==='KeyP'){
  s.paused=!s.paused;
  if(s.paused)stopKui()
 }
 drawFlowStage(s)
}
function flowStageClick(p){
 for(let [x,y,w,,code] of flowStageButtons(peakBook.stage)){
  if(Math.abs(x-p.x)<w/2&&Math.abs(y-p.y)<32){flowStageKey(code);return}
 }
}
function flowStagePulse(f,n,silent=false){
 let {hero,i}=f,last=n===f.times.length-1;
 let {pull,force}=peakImpulse(i,n,last);
 let hits=[],from=flowPt(hero),targets=flowTargets(f,n);
 if(targets.length&&[0,8,10].includes(i)){
  let m=targets[0],u=unit(hero,m);
  Object.assign(hero,flowPt(m,-u.x*66,-u.y*66))
 }
 for(let m of targets){
  let start=flowPt(m),v=unit(hero,m);
  let travel=pull?-clamp(dist(hero,m)-96,0,i===7?390:154):force;
  let end=flowPt(m,v.x*travel,v.y*travel);
  end.y=clamp(end.y,397,627);
  // 劲风向内收时以吸入处为落点，向外震时以受击处为落点。
  hits.push({...(pull?end:start),start,end,height:peakHitHeight(m)});
  if(i===13||i===16&&!n){
   m.ice=i===16;m.release=f.age+(m.ice?3:2)
  }
  Object.assign(m,end,{start,at:f.age,force});
 }
 recordPeakBeat(f,n,from,hits,silent)
}
function tickFlowStage(dt){
 let s=peakBook.stage;
 if(s.paused)return;
 let {f,rate}=s;
 s.time+=dt*rate;
 if(s.time>s.length+.87*rate){startFlowStage(f.i);return}
 if(s.time>=0){
  if(!s.started){s.started=true;flowChord(f,-1)}
  // 小步采样跨过命中点时，先按准确时刻留下轨迹再绘制当前帧。
  sampleFlow(f,s.time);
  cueKui(f,rate)
 }
 drawFlowStage(s)
}
function flowStageActor(m,t,hero){
 let dt=t-(m.at??-3),u=flowBeat(dt,0,.26);
 let p=m.start?flowMix(m.start,m,flowOut(dt/.18)):m;
 let strength=sat((m.force||0)/136);
 let lift=(strength*40+6)*Math.sin(u*PI);
 let dir=p.x<hero.x?1:-1,tilt=-(.12+strength*.4)*dir*Math.sin(PI*Math.sqrt(u));
 let h=[119,144,121][m.type]+3*Math.sin(t*4+m.type);
 lightPlay.body(p.x,p.y,h,undefined,lift);
 ellipse(p.x,p.y,51-13*strength*Math.sin(PI*u),10,'#160f20a3');
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(tilt);
 ctx.translate(-p.x,-p.y);
 if(dt<.076)ctx.filter='brightness(1.58)';
 fighterArt(schools[m.type],point(p.x,p.y-lift),h,dir,0,false,false);ctx.restore();
 if(m.release>t)flowBind({...m,...p,bound:m.release-t},t)
}
function drawFlowStage(s){
 let {f,time:t,length}=s,{i,hero,age}=f,art=peakArts[i],c=flowPalettes[i][0];
 let since=age-(f.bursts.at(-1)?.at??-3),hit=sat(1-since/.21)**2;
 let intro=peakEase((t+.34)/.64),fade=1-peakEase((t-length+.23)/.58);
 let z=inkFX.reduced?1.155:1.116+intro*fade*.089+hit*.022;
 let view={z,x:800-800/z,y:427-425/z};
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 altarView(t+1,1.025+intro*fade*.044,'#06162c',.22,imgs.flowCourt);
 ctx.save();
 if(inkFX.reduced)ctx.translate(800,425);
 else ctx.translate(800+Math.sin(108*age)*hit*5,425+Math.sin(76*age)*hit*4);
 ctx.scale(z,z);ctx.translate(-800,-427);
 const casting=t>0&&t<f.last+.64;
 if(casting||i===1&&t>0&&t<2.45)lightPlay.begin('stage',t);
 if(casting)flowBackdrop(f,view);
 // 让陪练化入山雾，再回到起手位置，循环时不瞬移。
 ctx.globalAlpha*=peakEase((t+.34)/.26)*(1-peakEase((t-length)/(.73*s.rate)));
 let state=t>0?flowStance({peakCast:f}):null;
 if(i===1)lightPlay.guard(hero,t);
 lightPlay.composite(()=>{
  lightPlay.body(hero.x,hero.y,141,173,state?.lift||0);
  for(let m of f.targets)if(m.y<hero.y-21)flowStageActor(m,age,hero);
  if(state)drawFlowHero(f,state);
  else{
   ellipse(hero.x,hero.y,50,10,'#170f1a71');
   martialCel(shenMoves.ward,0,hero.x,hero.y+Math.sin(3*t)*1.6,1,141)
  }
  for(let m of f.targets)if(m.y>=hero.y-21)flowStageActor(m,age,hero);
 });
 if(i===1&&age<2.45)flowShell(hero,2.45-age);
 flowContact(f);lightPlay.finish();
 ctx.restore();
 // 书签与击点留在画框，镜头推进时也可随时切换、慢放或暂停。
 let g=ctx.createLinearGradient(0,0,0,H);
 g.addColorStop(0,'#031022ec');g.addColorStop(.24,'#04132700');
 g.addColorStop(.7,'#04132700');g.addColorStop(.86,'#041125e6');g.addColorStop(1,'#030e20fa');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.drawImage(portRed,41,32,139,59);
 textAt('演招',110,63,30,cream);
 riteText(mountainNames[i]+'　·　'+art.beast,193,64,27,'#fdd591','left');
 riteText(art.name,57,143,73,c,'left');
 riteText(String(i+1).padStart(2,'0')+' / '+peakArts.length,1450,829,23,'#ffe4ad','center','serif');
 if(s.rate<1||s.paused)riteText((s.paused?'已暂停　':'')+(s.rate<1?'慢放 × 0.4':''),800,112,23,'#ffe19f','center','serif');
 riteText(art.info,800,715,28,'#fff2cf','center','serif');
 let {x:start,width:span,y:rail}=flowRail,u=sat(age/length);
 riteText('拖动细看',154,rail,22,'#e8c684','center','serif');
 path([point(start,rail),point(start+span,rail)],'#ffdf994d',3);
 path([point(start,rail),point(start+span*u,rail)],'#ffdf94',3);
 for(let t of f.times){
  let x=start+span*t/length;
  ctx.save();ctx.translate(x,rail);ctx.rotate(.7854);
  ctx.fillStyle=age<t?'#1b2834':c;ctx.fillRect(-5,-5,10,10);
  ctx.strokeStyle='#ffe4b1';ctx.lineWidth=1.4;ctx.strokeRect(-5,-5,10,10);ctx.restore()
 }
 starLight(start+span*u,rail,12+hit*11,'#ffedb9');
 ellipse(start+span*u,rail,7,7,'#ffdf94');
 riteText(age.toFixed(2)+' 秒',1450,rail,22,'#e8c684','center','serif');
 for(let [x,y,w,title,code] of flowStageButtons(s)){
  const selected=code==='Space'||code==='KeyL'&&s.compare||code==='Digit'+(lightDemos.findIndex(q=>q[0]===i)+1);
  riteButton(x,y,w,title,selected,true,w<=105?21:24)
 }
 ctx.restore()
}
