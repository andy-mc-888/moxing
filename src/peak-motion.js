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
 let i=f.i,base=[392,110,330,440,523,93,147,293,220,247,98,196,165,123,392,523,659,82][i];
 if(n<0){
  tone(base,.67,.043,base*1.5,'sine');tone(base*.5,.7,.039,base*.48,'triangle');
  tone(base*2,.24,.022,base*3.02,'sine',.055);
  return
 }
 let end=n===f.times.length-1,hard=[1,5,6,10,13,17].includes(i);
 if(hard||end)tone(hard?145:176,end?.48:.29,end?.063:.042,46,'triangle');
 if(i===5||i===14||i===8)tone(986,.175,.033,114,'triangle');
 else if(i===16&&end)for(let j=0;j<6;j++)tone(1200+149*j,.47,.022,895+139*j,'sine',j*.029);
 else if(i===13){tone(109,.92,.059,82);tone(326,1.1,.04,260,'triangle')}
 else{
  let p=base*[1,1.125,1.5,1.68,2,1.5,2,2.25,3][n];
  tone(p,.31,.029,p*(end?.51:1.24),hard?'triangle':'sine');
  if(end)tone(p*2,.63,.019,p*1.98,'sine',.09)
 }
}
// 每个关键点依次为秒、姿态、沿出手方向的偏移、离地高度、朝敌人移动的比例。
// 旋龟的落地与破阵、夔的踏地与三道雷、白虎的左右爪均直接卡在对应判定上。
const flowTracks=[
 [[0,0,-350,162],[.1,1,-285,226],[.19,2,-231,190],[.29,3,-161,184,.17],[.4,4,-150,209,.4],[.5,3,-65,225,.53],[.61,4,-27,214,.7],[.7,5,49,161,.84],[.84,0,91,148,1],[1.02,1,108,184,1],[1.34,3,410,271,1]],
 [[0,0,-272,130],[.08,1,-260,136],[.16,2,-236,152],[.25,3,-225,214],[.36,3,-211,220],[.42,4,-192,111],[.54,5,-179,150],[.77,2,-176,144],[.95,1,-177,125],[1.06,0,-178,103]],
 [[0,0,-284,183],[.12,1,-266,182],[.22,2,-235,119],[.39,1,-246,177],[.5,3,-234,232],[.58,2,-195,123],[.83,3,-164,229],[1.02,4,-90,237,.25],[1.27,5,82,170,.48],[1.66,0,129,159,.62]],
 [[0,0,-339,106],[.14,1,-272,141],[.23,2,-239,165],[.36,3,-234,188],[.52,4,-214,146],[.67,3,-228,186],[.82,4,-211,156],[1.02,3,-223,185],[1.17,4,-203,152],[1.32,5,-118,139,.31],[1.62,0,38,117,.78],[1.96,1,89,143,.86]],
 [[0,0,-245,147],[.13,1,-262,188],[.26,2,-215,241],[.39,3,-154,247],[.51,4,-148,226],[.64,5,-173,199],[.74,3,-191,217],[.81,2,-222,251],[.99,3,-258,248],[1.19,4,-276,251],[1.45,2,-323,345]],
 [[0,0,-331,153],[.12,1,-297,129],[.23,2,-252,228],[.31,5,-219,123],[.42,3,-216,193],[.53,2,-210,246],[.64,5,-199,120],[.79,3,-212,217],[.91,4,-186,238],[1.01,5,-152,112],[1.23,3,-165,179],[1.65,0,-211,147]],
 [[0,0,-314,144],[.13,1,-278,185],[.23,2,-164,155],[.34,3,-210,180],[.43,2,-134,144],[.53,1,-206,197],[.63,3,-166,169],[.76,4,-183,257],[.9,5,-136,105],[1.12,0,-172,128],[1.54,1,-230,188]],
 [[0,0,-310,33],[.13,1,-244,113],[.25,2,-148,196],[.32,3,-27,226,.26],[.51,4,98,121,.76],[.66,5,130,98,.92],[.79,2,79,190,.94],[1.02,3,-22,190,.58],[1.24,4,-95,100,.13],[1.66,5,-243,6]],
 [[0,0,-312,132],[.1,1,-244,135],[.19,2,-129,147,.44],[.31,3,89,150,.75],[.45,4,77,203,.9],[.59,5,-174,107,.78],[.71,2,-30,168,.92],[.84,3,85,148,.88],[.97,4,-43,169,.87],[1.15,5,-117,106,.72],[1.61,0,-218,110,.52]],
 [[0,0,-252,136],[.15,1,-248,230],[.3,2,-211,236],[.42,3,-197,195],[.58,4,-187,252],[.71,1,-162,267],[.86,3,-139,207],[.98,5,-154,250],[1.14,4,-108,233],[1.37,2,-35,243,.19],[1.78,1,160,375,.55]],
 [[0,0,-365,143],[.09,1,-303,133],[.16,2,-245,131],[.22,3,-130,146,.39],[.34,4,-103,142,.51],[.45,3,-86,151,.65],[.58,1,-91,108,.9],[.64,5,-51,178,1],[.92,0,-52,161,1],[1.28,1,-96,127,.91]],
 [[0,0,-344,171],[.16,1,-307,220],[.34,2,-242,263],[.5,3,-151,208,.32],[.63,4,-68,122,.78],[.77,5,-132,238,.38],[.92,3,-56,151,.61],[1.08,2,-121,236,.49],[1.21,4,20,96,.84],[1.39,5,-74,211,.52],[1.55,0,-149,265,.28],[1.83,1,-204,244],[2.19,0,-316,308]],
 [[0,0,-329,87],[.12,1,-271,160],[.23,2,-221,211],[.47,3,-165,236],[.71,4,-46,217,.29],[.84,5,58,134,.41],[.95,0,61,158,.43],[1.15,2,-49,232,.24],[1.3,3,-93,238,.14],[1.55,4,92,184,.58],[1.94,5,319,79,1]],
 [[0,0,-301,124],[.11,1,-272,152],[.21,2,-249,188],[.3,3,-249,218],[.36,4,-209,178],[.52,5,-176,153],[.74,4,-190,181],[1,2,-241,172]],
 [[0,0,-313,148],[.12,1,-258,185],[.22,2,-186,138,.24],[.36,0,-211,121,.28],[.49,3,-189,179,.37],[.53,2,-126,144,.56],[.73,4,-54,231,.69],[.86,5,29,111,.86],[1.08,0,133,132,.99],[1.5,4,345,237,1]],
 [[0,0,-266,127],[.12,1,-247,177],[.26,2,-206,216],[.38,3,-190,245],[.51,4,-205,231],[.67,5,-216,191],[.8,2,-199,173],[1.02,3,-159,276]],
 [[0,0,-337,134],[.13,1,-283,152],[.25,4,-238,179],[.52,5,-241,183],[.79,3,-267,193],[1.16,2,-255,180],[1.54,1,-254,164],[2.3,1,-256,161],[2.62,2,-248,176],[2.87,3,-241,208],[3.1,4,-214,201],[3.26,5,-158,150],[3.56,1,-217,145],[3.9,0,-244,128]],
 [[0,0,-279,131],[.15,1,-263,178],[.26,2,-245,227],[.41,3,-203,233],[.54,4,-97,212,.22],[.75,5,62,154,.47],[.82,0,69,154,.62],[1,1,-116,182,.41],[1.1,2,-183,231,.22],[1.31,3,-228,230],[1.48,1,-206,186],[1.57,4,-93,154,.31],[1.86,4,162,185,.82],[2.21,5,307,293,.97]]
];
function flowFrame(id,k,x,y,size,dir){
 let r=flowFrames[id][k],w=r[2],h=r[3];
 let z=Math.min(size/Math.sqrt(w*h),1.48*size/w,1.23*size/h);
 w*=z;h*=z;
 ctx.save();ctx.translate(x,y);ctx.scale(-dir,1);
 ctx.drawImage(imgs['flow'+id],...r,-w*.5,-h*.5,w,h);ctx.restore()
}
function spiritPath(f,view){
 let {i,age:t,dir,origin:o}=f,track=flowTracks[i],k=0;
 while(k+2<track.length&&track[k+1][0]<=t)k++;
 let a=track[k],b=track[k+1],u=flowBeat(t,a[0],b[0]),q=mix(u,peakEase(u),.48);
 let impact=f.bursts.at(-1),prev=f.bursts.at(-2)?.hits[0]||f.aim;
 let aim=impact?flowMix(prev,impact.hits[0],flowOut((t-impact.at)/.16)):prev;
 let pull=mix(a[4]||0,b[4]||0,q);
 let x=mix(o.x,aim.x,pull)+mix(a[2],b[2],q)*dir;
 let y=mix(o.y,aim.y,pull)-mix(a[3],b[3],q);
 let face=dir;
 if(i===7&&t>.65&&t<1.42||i===8&&(t>.31&&t<.6||t>.83))face=-dir;
 let strength=flowFade(t,f.last+.62,.127,.41);
 if(i===16)strength*=1-.84*peakEase((t-.73)/.76)*peakEase((3.25-t)/.68);
 let scale=[12,17].includes(i)?312:i===8?217:265;
 scale*=.86+.14*flowOut(t*5)+.055*Math.sin(t*PI*1.6);
 x=clamp(x,view.x+167/view.z,view.x+(W-153)/view.z);
 let headroom=f.stage?130+53*peakEase((574-x)/144):130;
 y=Math.max(view.y+headroom/view.z+scale*.47,y);
 return {x,y,face,k:a[1],size:scale,strength}
}
function flowSpirit(f,spirit){
 let {age:t,i}=f,{x,y,face,k,size,strength}=spirit,[lit,low]=flowPalettes[i];
 if(strength<=0)return;
 ctx.save();ctx.globalAlpha*=strength;
 halo(x,y,size*.89,low+'b4');halo(x,y,size*.68,lit+'73');
 // 神兽由墨痕中显形。快招保留两道残影，收招散入彩墨。
 let swift=[0,7,8,10,14,17].includes(i);
 if(swift&&t>.14&&t<f.last+.22){
  for(let j=1;j<=2;j++){
   ctx.save();ctx.globalAlpha*=.22/j;
   flowFrame(i,k,x-j*face*53,y+j*4,size,face);ctx.restore()
  }
 }
 if(t<.19||t>f.last+.38){
  let width=2*size,rev=peakEase(t/.19)*peakEase((f.last+.62-t)/.24);
  ctx.save();ctx.translate(x,y);ctx.scale(face,1);ctx.beginPath();
  ctx.moveTo(-size,-size);
  for(let j=0;j<=31;j++)ctx.lineTo(-size+width*rev+23*Math.sin(j*53+t*14),mix(-size,size,j/31));
  ctx.lineTo(-size,size);ctx.closePath();ctx.clip();ctx.scale(face,1);ctx.translate(-x,-y);
  flowFrame(i,k,x,y,size,face);ctx.restore()
 }else flowFrame(i,k,x,y,size,face);
 for(let j=0;j<25;j++){
  let v=(j*.618+t*.87)%1,dx=Math.sin(j*13)*size*.6,dy=Math.cos(j*41)*size*.4;
  let px=x+dx-face*v*93,py=y+dy-98*v;
  if(j%4)ellipse(px,py,3+Math.sin(v*PI)*7,1+j%3,j%2?lit+'a7':low+'a3');
  else starLight(px,py,11*Math.sin(PI*v),'#fff6cc')
 }
 ctx.restore()
}
// 三套新拳脚与传承过场的重拳共用沈砚造型。每个姿态的脚底高度按原图单独对齐。
const flowForms=[
 {id:18,h:[117,145,134,143,111,137],lift:[0,0,48,12,0,0],anchor:[.56,.61,.57,.53,.54,.54]},
 {id:19,h:[134,134,151,123,127,143],lift:[0,0,0,0,0,0],anchor:[.54,.54,.56,.55,.53,.57]},
 {id:20,h:[141,113,133,139,112,122],lift:[0,0,88,51,0,0],anchor:[.56,.58,.61,.58,.56,.55]},
 {id:-1,h:[111,121,129,132,136,135],lift:[0,0,0,0,0,0],anchor:[.61,.56,.55,.51,.47,.47]}
];
const flowStyles=[0,2,1,1,1,2,3,0,0,1,3,2,1,2,0,1,2,3];
function flowStance(d){
 let f=d.peakCast;
 if(!f||d.riposte>.29||f.freeHands||d.guard&&f.i!==1)return null;
 let {i,age:t,last}=f,style=flowStyles[i],first=f.times[0],hit=f.bursts.at(-1);
 let start=hit?.at??0,end=f.times[f.beat]??last+.38,pose,push=0,up=0;
 if(t>last+.4)return null;
 if(i===16){
  if(t>.75&&t<2.88)return null;
  if(t>=2.88)style=1;
 }
 let u=flowBeat(t,start,end);
 if(t<first){
  if(style===0){pose=u<.56?0:1;up=4*u}
  if(style===1)pose=u<.2?0:u<.49?1:u<.81?2:3;
  if(style===2)pose=u<.18?0:u<.42?1:u<.76?2:3;
  if(style===3)pose=u<.29?1:u<.66?2:3;
 }else if(style===0){
  if(f.beat===f.times.length)pose=u<.31?2:u<.54?3:u<.8?4:5;
  else pose=u<.44?2:u<.71?3:u<.85?0:1;
  push=15*Math.sin(PI*sat(u+.24))
 }else if(style===1){
  if(f.beat===f.times.length)pose=u<.55?4:5;
  else if(i===3)pose=f.beat%3===1?4:f.beat%3===2?5:1;
  else if(i===16)pose=t<3?1:t<3.14?2:3;
  else pose=u<.33?4:u<.56?5:u<.82?1:3;
  push=pose===4?14:0
 }else if(style===2){
  if(f.beat===f.times.length||i===16)pose=t-start<.18?4:5;
  else pose=u<.26?4:u<.52?1:u<.8?2:3;
  push=pose===4?14:0
 }else{
  if(f.beat===f.times.length)pose=u<.22?4:u<.56?5:u<.75?3:2;
  else pose=u<.3?4:u<.51?5:u<.84?2:3;
  push=pose>=4?19:0
 }
 let form=flowForms[style],lift=form.lift[pose]+up;
 // 空中换姿时按起跳、腾空、下落的弧线落脚。
 if(style===2&&pose<4)lift=82*Math.sin(PI*flowBeat(u,.35,1));
 if(style===0)lift=46*Math.sin(PI*sat((u+(t<first?-.67:.33))/.85));
 return {form,pose,push,lift}
}
function flowFighter(form,k,x,y,dir){
 let r=form.id<0?fistFrames[k]:flowFrames[form.id][k],h=form.h[k],w=r[2]*h/r[3];
 ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
 ctx.drawImage(form.id<0?imgs.mountblow:imgs['flow'+form.id],...r,-w*form.anchor[k],-h,w,h);
 ctx.restore()
}
function drawFlowHero(f,state){
 let {form,pose,push,lift}=state,p=f.hero,d=p.dir||f.dir,x=p.x+d*push,y=p.y-lift;
 let [lit,low]=flowPalettes[f.i];
 ellipse(p.x,p.y,Math.max(28,56-lift*.24),11,'#170f1a75');
 if(lift>14||push>=14){
  for(let j=2;j>=1;j--){
   ctx.save();ctx.globalAlpha=.25/j;
   flowFighter(form,pose,x-d*(j*19),y+j*4,d);ctx.restore()
  }
 }
 halo(x,y-66,118,lit+'58');
 flowFighter(form,pose,x,y,d);
 if(form.id===19&&pose<4){
  let cx=x+[14,54,11,0][pose]*d,cy=y-[72,81,143,53][pose],r=9+7*Math.sin(f.age*20)**2;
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
 let shade=ctx.createRadialGradient(p.x,p.y-92,61,p.x,p.y-92,908/view.z);
 let eclipse=i===17?peakEase(t/.39)*peakEase((1.68-t)/.21):0;
 shade.addColorStop(0,'#0713234a');shade.addColorStop(.7,'#0b122887');shade.addColorStop(1,'#0b1028a8');
 ctx.save();ctx.globalAlpha*=alpha*.91;ctx.fillStyle=shade;ctx.fillRect(view.x-40,view.y-40,W/view.z+80,H/view.z+80);
 if(eclipse){ctx.fillStyle='#02051e';ctx.globalAlpha*=eclipse*.65;ctx.fillRect(view.x-40,view.y-40,W/view.z+80,H/view.z+80)}
 ctx.restore();
 flowGround(f);
 let spirit=spiritPath(f,view);
 flowSpirit(f,spirit);
 flowCharge(f,spirit);
 for(let b of f.bursts){
  let age=t-b.at;
  if(age<.62)flowEcho(f,b,age)
 }
 ctx.restore()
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
function paintFlowBars(d){
 let f=d.peakCast,rows=[];
 for(let m of d.foes){
  let number=f.numbers?.get(m),dt=number?f.age-number.at:1;
  if(!m.hp&&dt>.58)continue;
  let h=opponentHeight(m),top=m.y-h-24-(m.lift||0),w=m.master?79:58;
  rows.push({m,number,dt,h,top,w})
 }
 rows.sort((a,b)=>b.top-a.top);
 let placed=[];
 for(let row of rows){
  let {m,h,w,dt,number}=row;
  let y=row.top;
  for(let above of placed){
   if(Math.abs(above.m.x-m.x)<w+above.w+85)y=Math.min(y,above.y-47)
  }
  row.y=y;placed.push(row);
  ctx.save();ctx.translate(0,y+24+h-m.y);
  opponentBar(m,h);
  if(dt<.58){
   let side=m.x>camera.x+(W-229)/camera.z?-1:m.x<camera.x+229/camera.z?1:f.dir;
   let x=m.x+side*(m.hp?w+43:1),ty=m.y-h-30-12*flowOut(dt/.4);
   let sz=Math.round(26+9*(1-flowOut(dt/.19)));
   ctx.globalAlpha*=1-peakEase((dt-.37)/.21);
   ctx.font=sz+'px brush';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.strokeStyle='#151627';ctx.lineWidth=6;
   ctx.strokeText('−'+number.damage,x,ty);textAt('−'+number.damage,x,ty,sz,number.color)
  }
  ctx.restore()
 }
 for(let m of d.foes){
  if(m.hp&&m.wind>0&&m.wind/m.totalWind<.47)sign(m.aim.x,m.aim.y+47,'E 卸势',143,true)
 }
}
