// 兽影与沈砚的每一帧都是独立动作。坐标与特效使用同一份命中时间表，世界暂停时一起停下。
const flowPalettes=[
 ['#82ffe6','#127d82'],['#ffdc76','#257364'],['#a0faff','#087db2'],['#ffcc88','#de3244'],
 ['#92ffcb','#008a83'],['#d6c6ff','#623cdc'],['#ffcd81','#d35b28'],['#78faff','#0376b6'],
 ['#e4c2ff','#8337c5'],['#ffdb68','#f13614'],['#ffe583','#cc671f'],['#ffc48a','#d42a37'],
 ['#b5f5ff','#145bba'],['#ffe896','#c47d24'],['#f7fcff','#589edf'],['#fff6ab','#f09135'],
 ['#bbfaff','#4070ca'],['#ffd469','#ec3d29']
];
const flowPt=(p,x=0,y=0)=>point(p.x+x,p.y+y);
const flowMix=(a,b,u)=>point(mix(a.x,b.x,u),mix(a.y,b.y,u));
const flowFade=(t,life,rise=.12,fall=.29)=>peakEase(t/rise)*peakEase((life-t)/fall);
const flowOut=t=>1-(1-sat(t))**3;
const flowBeat=(t,a,b)=>sat((t-a)/(b-a));
function flowChord(f,n){
 if(f.i===5){
  if(kuiCue!==f)playKui(n);
  kuiCue=null;
  return
 }
 let i=f.i,base=[392,110,330,440,523,93,147,293,220,247,98,196,165,123,392,523,659,82][i];
 if(n<0){
  tone(base,.67,.043,base*1.5,'sine');tone(base*.5,.7,.039,base*.48,'triangle');
  tone(base*2,.24,.022,base*3.02,'sine',.055);
  return
 }
 let end=n===f.times.length-1,hard=[1,6,10,13,17].includes(i);
 if(hard||end)tone(hard?145:176,end?.48:.29,end?.063:.042,46,'triangle');
 if(i===14||i===8)tone(986,.175,.033,114,'triangle');
 else if(i===16&&end)for(let j=0;j<6;j++)tone(1200+149*j,.47,.022,895+139*j,'sine',j*.029);
 else if(i===13){tone(109,.92,.059,82);tone(326,1.1,.04,260,'triangle')}
 else{
  let p=base*[1,1.125,1.5,1.68,2,1.5,2,2.25,3][n];
  tone(p,.31,.029,p*(end?.51:1.24),hard?'triangle':'sine');
  if(end)tone(p*2,.63,.019,p*1.98,'sine',.09)
 }
}
// 每个关键点依次为秒、沿出手方向的偏移、离地高度、朝敌人移动的比例。
// 旋龟的落地与破阵、夔的踏地与三道雷、白虎的左右爪均直接卡在对应判定上。
const flowTracks=[
 [[0,-350,162],[.1,-285,226],[.19,-231,190],[.29,-161,184,.17],[.4,-150,209,.4],[.5,-65,225,.53],[.61,-27,214,.7],[.7,49,161,.84],[.84,91,148,1],[1.02,108,184,1],[1.34,410,271,1]],
 [[0,-272,130],[.08,-260,136],[.16,-236,152],[.25,-225,214],[.36,-211,220],[.42,-192,111],[.54,-179,150],[.77,-176,144],[.95,-177,125],[1.06,-178,103]],
 [[0,-284,183],[.12,-266,182],[.22,-235,119],[.39,-246,177],[.5,-234,232],[.58,-195,123],[.83,-164,229],[1.02,-90,237,.25],[1.27,82,170,.48],[1.66,129,159,.62]],
 [[0,-339,106],[.14,-272,141],[.23,-239,165],[.36,-234,188],[.52,-214,146],[.67,-228,186],[.82,-211,156],[1.02,-223,185],[1.17,-203,152],[1.32,-118,139,.31],[1.62,38,117,.78],[1.96,89,143,.86]],
 [[0,-245,147],[.13,-262,188],[.26,-215,241],[.39,-154,247],[.51,-148,226],[.64,-173,199],[.74,-191,217],[.81,-222,251],[.99,-258,248],[1.19,-276,251],[1.45,-323,345]],
 [[0,-331,153],[.12,-297,129],[.23,-252,228],[.31,-219,123],[.42,-216,193],[.53,-210,246],[.64,-199,120],[.79,-212,217],[.91,-186,238],[1.01,-152,112],[1.23,-165,179],[1.65,-211,147]],
 [[0,-314,144],[.13,-278,185],[.23,-164,155],[.34,-210,180],[.43,-134,144],[.53,-206,197],[.63,-166,169],[.76,-183,257],[.9,-136,105],[1.12,-172,128],[1.54,-230,188]],
 [[0,-310,33],[.13,-244,113],[.25,-148,196],[.32,-27,226,.26],[.51,98,121,.76],[.66,130,98,.92],[.79,79,190,.94],[1.02,-22,190,.58],[1.24,-95,100,.13],[1.66,-243,6]],
 [[0,-312,132],[.1,-244,135],[.19,-129,147,.44],[.31,89,150,.75],[.45,77,203,.9],[.59,-174,107,.78],[.71,-30,168,.92],[.84,85,148,.88],[.97,-43,169,.87],[1.15,-117,106,.72],[1.61,-218,110,.52]],
 [[0,-252,136],[.15,-248,230],[.3,-211,236],[.42,-197,195],[.58,-187,252],[.71,-162,267],[.86,-139,207],[.98,-154,250],[1.14,-108,233],[1.37,-35,243,.19],[1.78,160,375,.55]],
 [[0,-365,143],[.09,-303,133],[.16,-245,131],[.22,-130,146,.39],[.34,-103,142,.51],[.45,-86,151,.65],[.58,-91,108,.9],[.64,-51,178,1],[.92,-52,161,1],[1.28,-96,127,.91]],
 [[0,-344,171],[.16,-307,220],[.34,-242,263],[.5,-151,208,.32],[.63,-68,122,.78],[.77,-132,238,.38],[.92,-56,151,.61],[1.08,-121,236,.49],[1.21,20,96,.84],[1.39,-74,211,.52],[1.55,-149,265,.28],[1.83,-204,244],[2.19,-316,308]],
 [[0,-329,87],[.12,-271,160],[.23,-221,211],[.47,-165,236],[.71,-46,217,.29],[.84,58,134,.41],[.95,61,158,.43],[1.15,-49,232,.24],[1.3,-93,238,.14],[1.55,92,184,.58],[1.94,319,79,1]],
 [[0,-301,124],[.11,-272,152],[.21,-249,188],[.3,-249,218],[.36,-209,178],[.52,-176,153],[.74,-190,181],[1,-241,172]],
 [[0,-313,148],[.12,-258,185],[.22,-186,138,.24],[.36,-211,121,.28],[.49,-189,179,.37],[.53,-126,144,.56],[.73,-54,231,.69],[.86,29,111,.86],[1.08,133,132,.99],[1.5,345,237,1]],
 [[0,-266,127],[.12,-247,177],[.26,-206,216],[.38,-190,245],[.51,-205,231],[.67,-216,191],[.8,-199,173],[1.02,-159,276]],
 [[0,-337,134],[.13,-283,152],[.25,-238,179],[.52,-241,183],[.79,-267,193],[1.16,-255,180],[1.54,-254,164],[2.3,-256,161],[2.62,-248,176],[2.87,-241,208],[3.1,-214,201],[3.26,-158,150],[3.56,-217,145],[3.9,-244,128]],
 [[0,-279,131],[.15,-263,178],[.26,-245,227],[.41,-203,233],[.54,-97,212,.22],[.75,62,154,.47],[.82,69,154,.62],[1,-116,182,.41],[1.1,-183,231,.22],[1.31,-228,230],[1.48,-206,186],[1.57,-93,154,.31],[1.86,162,185,.82],[2.21,307,293,.97]]
];
function flowFrameIndex(id,time){
 let k=playFrame(keeperStride(id),time);
 // 旋龟抬甲落地是第 11 帧。夔每次踏雷各走完一个独脚起落。
 if(id===1)k=Math.min(15,Math.round(time*10/.42));
 if(id===5){
  const hits=peakTimings[id],next=hits.findIndex(t=>t>=time);
  if(next<0)k=Math.min(11,7+Math.floor((time-hits.at(-1))/.04));
  else if(!next)k=Math.round(time*7/hits[0]);
  else k=(7+Math.round(12*flowBeat(time,hits[next-1],hits[next])))%12
 }
 return k
}
function flowFrame(id,time,x,y,size,dir,k=flowFrameIndex(id,time)){
 fitFigure(keeperStride(id),k,x,y,1.53*size,1.25*size,dir,.5)
}
// 凤凰抬头时喙尖也在移动。记录 312×312 原帧坐标，和当前姿势一起交给各画法。
const phoenixTips=[[233,36],[235,42],[236,47],[236,53],[236,58],[238,60],[239,62],[241,63],
 [240,62],[239,62],[235,58],[234,54],[233,50],[232,47],[232,44],[232,41]];
function spiritPath(f,view){
 let {i,age:t,dir,origin:o}=f,track=flowTracks[i],k=0;
 while(k+2<track.length&&track[k+1][0]<=t)k++;
 let a=track[k],b=track[k+1],u=flowBeat(t,a[0],b[0]),q=mix(u,peakEase(u),.48);
 let impact=f.bursts.at(-1),prev=f.bursts.at(-2)?.hits[0]||f.aim;
 let aim=impact?flowMix(prev,impact.hits[0],flowOut((t-impact.at)/.16)):prev;
 let pull=mix(a[3]||0,b[3]||0,q);
 let x=mix(o.x,aim.x,pull)+mix(a[1],b[1],q)*dir;
 let y=mix(o.y,aim.y,pull)-mix(a[2],b[2],q);
 let face=dir;
 if(i===7&&t>.65&&t<1.42||i===8&&(t>.31&&t<.6||t>.83))face=-dir;
 let strength=flowFade(t,f.last+.62,.127,.41);
 if(i===16)strength*=1-.84*peakEase((t-.73)/.76)*peakEase((3.25-t)/.68);
 let scale=[12,17].includes(i)?312:i===8?217:265;
 scale*=.86+.14*flowOut(t*5)+.055*Math.sin(t*PI*1.6);
 x=clamp(x,view.x+167/view.z,view.x+(W-153)/view.z);
 let headroom=f.stage?130+53*peakEase((574-x)/144):130;
 y=Math.max(view.y+headroom/view.z+scale*.47,y);
 const frame=flowFrameIndex(i,t),pose={x,y,face,size:scale,strength,frame};
 if(i===9){
  const [bx,by]=phoenixTips[frame],h=1.25*scale;
  pose.mouth=point(x+face*h*(bx/312-.5),y+h*(by/312-.5))
 }
 return pose
}
function flowSpirit(f,spirit){
 let {age:t,i}=f,{x,y,face,size,strength}=spirit,[lit,low]=flowPalettes[i];
 if(strength<=0)return;
 ctx.save();ctx.globalAlpha*=strength;
 if(!lightPlay.active){halo(x,y,size*.89,low+'b4');halo(x,y,size*.68,lit+'73')}
 // 神兽由墨痕中显形。快招保留两道残影，收招散入彩墨。
 let swift=[0,7,8,10,14,17].includes(i);
 if(swift&&t>.14&&t<f.last+.22){
  for(let j=1;j<=2;j++){
   ctx.save();ctx.globalAlpha*=.22/j;
   flowFrame(i,t-j*.045,x-j*face*53,y+j*4,size,face);ctx.restore()
  }
 }
 if(t<.19||t>f.last+.38){
  let width=2*size,rev=peakEase(t/.19)*peakEase((f.last+.62-t)/.24);
  ctx.save();ctx.translate(x,y);ctx.scale(face,1);ctx.beginPath();
  ctx.moveTo(-size,-size);
  for(let j=0;j<=31;j++)ctx.lineTo(-size+width*rev+23*Math.sin(j*53+t*14),mix(-size,size,j/31));
  ctx.lineTo(-size,size);ctx.closePath();ctx.clip();ctx.scale(face,1);ctx.translate(-x,-y);
  flowFrame(i,t,x,y,size,face,spirit.frame);ctx.restore()
 }else flowFrame(i,t,x,y,size,face,spirit.frame);
 if(!lightPlay.active)for(let j=0;j<25;j++){
  let v=(j*.618+t*.87)%1,dx=Math.sin(j*13)*size*.6,dy=Math.cos(j*41)*size*.4;
  let px=x+dx-face*v*93,py=y+dy-98*v;
  if(j%4)ellipse(px,py,3+Math.sin(v*PI)*7,1+j%3,j%2?lit+'a7':low+'a3');
  else starLight(px,py,11*Math.sin(PI*v),'#fff6cc')
 }
 ctx.restore()
}
// 把蓄力、命中、回身落在原生动作的对应帧。连招之间只收回手脚，最后一击才落地。
const flowStyles=[0,2,1,1,1,2,3,0,0,1,3,2,1,2,0,1,2,3];
const flowMoves=[shenMoves.kick,shenMoves.ward,shenMoves.leap,shenMoves.punch];
function flowStance(d){
 const f=d.peakCast;
 if(!f||d.riposte>.29||f.freeHands||d.guard&&f.i!==1)return null;
 const {i,age:t,last,times,beat}=f;
 if(t>last+.4||i===16&&t>.75&&t<2.88)return null;
 const thaw=i===16&&t>=2.88;
 const move=flowMoves[thaw?1:flowStyles[i]],ward=move===shenMoves.ward;
 const hit=ward?7:move.hit,end=figures[move.sheet].rects.length-1;
 const impact=thaw?last:times[0],release=i===16&&!thaw?times[0]:last;
 let frame;
 if(t<impact){
  frame=hit*flowBeat(t,thaw?2.88:0,impact)
 }else if(t>=release){
  frame=mix(hit,end,flowBeat(t,release,release+.38))
 }else{
  const start=times[beat-1],next=times[beat],u=flowBeat(t,start,next);
  // 很快的连击由灵兽接续，沈砚维持发劲姿势。
  frame=hit-(ward?1:3)*sat((next-start-.12)/.14)*Math.sin(PI*u)
 }
 const k=Math.round(frame);
 const reach=sat(1-Math.abs(frame-hit)/3);
 const lift=move===shenMoves.kick?27*reach:move===shenMoves.leap?21*reach:0;
 return {move,k,push:(ward?10:16)*reach,lift}
}
function drawFlowHero(f,state){
 const {move,k,push,lift}=state,p=f.hero,d=p.dir||f.dir,x=p.x+d*push,y=p.y-lift;
 const [lit,low]=flowPalettes[f.i];
 ellipse(p.x,p.y,Math.max(28,56-lift*.24),11,'#170f1a75');
 if(lift>14||push>=14){
  for(let j=2;j>=1;j--){
   ctx.save();ctx.globalAlpha*=.18/j;
   martialCel(move,Math.max(0,k-j),x-d*j*18,y+j*4,d,141);ctx.restore()
  }
 }
 halo(x,y-66,118,lit+'58');
 martialCel(move,k,x,y,d,141);
 if(move===shenMoves.ward&&k<9){
  const cx=x+[16,17,19,21,23,21,24,40,42][k]*d;
  const cy=y-[86,86,88,90,91,107,118,89,89][k],r=9+7*Math.sin(f.age*20)**2;
  halo(cx,cy,57,low+'c0');halo(cx,cy,29,lit+'e0');starLight(cx,cy,r)
 }
}
function flowHeading(f){
 let art=peakArts[f.i],t=f.age,a=flowFade(t,Math.min(2,f.last+.58),.13,.29);
 if(a<=0)return;
 ctx.save();ctx.globalAlpha*=a;
 ctx.translate(203-112*(1-flowOut(t/.23)),266);ctx.rotate(-.044);
 ctx.drawImage(black,-224,-76,450,151);
 ctx.drawImage(portRed,-144,-67,92,54);
 textAt(art.beast,-98,-40,21,'#fff0cd');
 path([point(-42,-37),point(117,-37)],'#ffdd9688',1.5);
 starLight(126,-37,8,'#ffe098');
 textAt(art.name,1,14,53,flowPalettes[f.i][0]);
 ctx.restore()
}
// 只给战场铺一层薄墨，血条、卸势提示和战斗按钮在其上方单独绘制。
function flowBackdrop(f,view){
 let {age:t,last,i}=f,p=f.hero;
 let alpha=flowFade(t,last+.61,.15,.32);
 if(i===16)alpha*=1-.58*peakEase((t-.74)/.69)*peakEase((3.27-t)/.51);
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 const spirit=spiritPath(f,view);
 if(lightPlay.active){
  lightPlay.peak(f,spirit);
  ctx.restore();return
 }
 let shade=ctx.createRadialGradient(p.x,p.y-92,61,p.x,p.y-92,908/view.z);
 let eclipse=i===17?peakEase(t/.39)*peakEase((1.68-t)/.21):0;
 shade.addColorStop(0,'#0713234a');shade.addColorStop(.7,'#0b122887');shade.addColorStop(1,'#0b1028a8');
 ctx.save();ctx.globalAlpha*=alpha*.91;ctx.fillStyle=shade;ctx.fillRect(view.x-40,view.y-40,W/view.z+80,H/view.z+80);
 if(eclipse){ctx.fillStyle='#02051e';ctx.globalAlpha*=eclipse*.65;ctx.fillRect(view.x-40,view.y-40,W/view.z+80,H/view.z+80)}
 ctx.restore();
 if(inkFX.begin())summonAura(f,spirit);
 flowGround(f);inkFX.flush();
 flowSpirit(f,spirit);
 inkFX.begin();flowCharge(f,spirit);
 for(let b of f.bursts){
  let age=t-b.at;
  if(age<.62)flowEcho(f,b,age)
 }
 inkFX.flush();ctx.restore()
}
function paintFlowFront(d){
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 for(let m of d.foes)if(m.bound>0&&m.hp)flowBind(m,clock);
 if(d.guard>0&&d.guardDuration>2)flowShell(runner,d.guard);
 let f=d.peakCast;if(f)flowContact(f);
 ctx.restore()
}
// 聚敌时按敌人累计本招伤害。把数值放到血条外侧，整组上下让位，避免挡住名字和招架提示。
function flowNumber(m,amount,color){
 let f=duel.peakCast;
 f.numbers??=new Map();
 let damage=(f.numbers.get(m)?.damage||0)+amount;
 f.numbers.set(m,{damage,at:f.age,color})
}
// 血条优先留在角色上方。挑飞到顶栏附近时，沿外侧避开头像、名字与先出现的血条。
function battleLabel(placed,x,y,half,bar=false){
 const {x:cx,y:cy,z}=camera,margin=half+18/z;
 const floor=cy+712/z,ceiling=cy+(bar?171:154)/z;
 x=clamp(x,cx+margin,cx+W/z-margin);
 y=clamp(y,ceiling,floor);
 const gap=bar?49:44;
 for(let step=0;step<=placed.length+1;step++){
  for(const ty of step?[y-step*gap,y+step*gap]:[y]){
   if(ty<ceiling||ty>floor||placed.some(r=>Math.abs(x-r.x)<half+r.half+8&&Math.abs(ty-r.y)<gap-1))continue;
   const box={x,y:ty,half};placed.push(box);return box
  }
 }
 return {x,y,half}
}
function paintFlowBars(d){
 const f=d.peakCast,rows=[],placed=[];
 if(d.banner>0||d.rings.length)placed.push({x:camera.x+800/camera.z,y:camera.y+185/camera.z,half:(d.master?523:d.trip?317:232)/camera.z});
 if(d.hits>1)placed.push({x:camera.x+1384/camera.z,y:camera.y+(d.trail?293:193)/camera.z,half:137/camera.z});
 if(visions.some(v=>v.age<1.2))placed.push({x:camera.x+1410/camera.z,y:camera.y+(d.trail?377:292)/camera.z,half:157/camera.z});
 for(const m of d.foes){
  const number=f?.numbers?.get(m),dt=number?f.age-number.at:1;
  if(!m.hp&&dt>.58)continue;
  const h=opponentHeight(m),bottom=m.y-(m.lift||0);
  const pos=toScreen(m);
  if(pos.x<-76||pos.x>W+76||pos.y<83||pos.y>H+camera.z*h)continue;
  rows.push({m,number,dt,h,top:bottom-h-24,w:m.master?83:58})
 }
 rows.sort((a,b)=>b.top-a.top);
 for(const row of rows){
  const {m,h,w,top}=row;
  const offset=peakEase((camera.y+171/camera.z-top)/42)*(w+59);
  const x=m.x+(m.x<runner.x?-1:1)*offset;
  if(!m.hp)continue;
  const at=battleLabel(placed,x,top,w,true);
  ctx.save();ctx.translate(at.x-m.x,at.y+24+h-m.y);
  opponentBar(m,h);
  ctx.restore()
 }
 for(const {m,w,number,dt,top} of rows){
  if(dt>=.58)continue;
  const side=m.x>camera.x+(W-229)/camera.z?-1:m.x<camera.x+229/camera.z?1:f.dir;
  const {x,y}=battleLabel(placed,m.x+side*(m.hp?w+49:1),top-14-12*flowOut(dt/.4),40);
  const size=Math.round(26+9*(1-flowOut(dt/.19)));
  ctx.save();ctx.globalAlpha*=1-peakEase((dt-.37)/.21);
  ctx.font=size+'px brush';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.strokeStyle='#151627';ctx.lineWidth=6;
  ctx.strokeText('−'+number.damage,x,y);textAt('−'+number.damage,x,y,size,number.color);
  ctx.restore()
 }
 const warnings=[];
 for(const m of d.foes){
  if(m.hp&&m.wind>0&&m.wind/m.totalWind<.47&&!warnings.some(p=>dist(p,m.aim)<117)){
   const y=Math.min(camera.y+701/camera.z,m.aim.y+47);
   sign(m.aim.x,y,'E 卸势',143,true);
   warnings.push(m.aim);placed.push({x:m.aim.x,y,half:73})
  }
 }
 return placed
}
