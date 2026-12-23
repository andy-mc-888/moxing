// 宽屏与竖屏的边缘延展直接复用已载入的图，切换场景不再反复解析大段图片地址。
function sceneEdges(name){
 const holder=$('back');
 if(!name){holder.replaceChildren();holder.className='';return}
 if(holder.firstChild===imgs[name])return;
 holder.className='dim';holder.replaceChildren(imgs[name])
}
// 演招直接借用传承谱里的陪练，不动城镇、任务、装备和存档。
$('artsBtn').onclick=()=>{
 tap();resetInputs();$('menu').hidden=true;
 overlay='peakBook';peakBook={i:9,fromMenu:true};
 $('world').style.cursor='pointer';
 startFlowStage(peakBook.i)
}
$('windBtn').insertAdjacentHTML('afterbegin',icon('M2 18C9 15 8 4 22 3C20 12 14 18 6 16M2 21L17 8M10 12V9M13 12h5'));
$('artsBtn').insertAdjacentHTML('afterbegin',icon('M7 14L17 4L22 2L20 7L10 17M5 11L13 19M8 16L3 21L2 20L7 15M14 14L21 21M19 13L13 19M10 9L5 4L2 3L3 7L7 11'));

let saidAt=0;
function showLine(){
 const [who,line,expression]=lines[dlg],g=$('face').getContext('2d');
 const [person,role]=who.split(' · '),change=!dlg||$('who').textContent!==person;
 const chapter=sky?'云上天机坊':ending?(job?(job>=12?'终回 · ':'余韵 · ')+sagas[townFor(job)].name:'尾声 · 归种'):missionTitle();
 g.clearRect(0,0,g.canvas.width,g.canvas.height);
 speakerPortrait(g,who,expression);
 $('chapter').textContent=chapter;
 $('who').textContent=person;$('roleName').textContent=role||'';
 $('line').textContent=line;
 $('next').textContent=dlg<lines.length-1?'继续':ending?'收卷':sky?'入云':'迎战';
 $('leaves').replaceChildren(...lines.map((_,j)=>{
  const mark=document.createElement('i');
  if(j===dlg)mark.className='current';else if(j<dlg)mark.className='read';
  return mark
 }));
 // 整句立刻可读，快速翻页时取消上一句的过渡。
 saidAt=clock;
 for(const el of [$('face'),$('speech')])el.getAnimations().forEach(a=>a.cancel());
 if(inkFX.reduced)return;
 if(change)$('face').animate([{opacity:.48,transform:'translate(-25px,8px)'},{opacity:1,transform:'none'}],{duration:285,easing:'cubic-bezier(.2,.8,.28,1)'});
 $('speech').animate([{opacity:.45,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:158,easing:'ease-out'})
}
function storyInk(){
 if(inkFX.reduced||!inkFX.begin())return;
 const q=inkFX,t=clock-saidAt,u=sat(t/.83);
 q.wash(239,660,318,261,-.45,clock*.25,'#b76738','#ffdea6',.38,17);
 q.ring(241,666,151,.96,-clock*.24,'#9d301b','#ffd37f',.52,.86);
 q.spray(232,679,u,-1.4,3.81,323,4.4,106,24,'#9b2a0c','#fff196',.93,7);
 for(let j=0;j<2;j++)q.spray(254,699,(clock*.33+j*.5)%1,-1.48,3.16,249,2.8,-56,23,'#932b16','#f9cd66',.96,j);
 q.flush()
}

// 一枚招式章只绘制一次。战斗中仅更新冷却扇面、就绪的金边和按下时的回弹。
const battleIcons={
 fist:[0,99,-9,14],palm:[1,109,-12,11],
 leap:[2,104,-8,19],bird:[3,100,-18,12],
 tiger:[4,125,-9,27],dragon:[5,123,-5,26],
 fly:[6,45,-5,2],dash:[2,93,-9,17]
};
const seals=new Map();
function sealArt(name,color){
 const key=name+color;
 if(seals.has(key))return seals.get(key);
 const cv=document.createElement('canvas');cv.width=cv.height=192;
 const g=cv.getContext('2d');
 g.scale(2,2);g.translate(48,48);
 const r=40;
 ellipse(0,0,44,44,'#0d151a',0,g);
 g.save();g.clip();
 const base=g.createRadialGradient(-8,13,2,0,0,45);
 base.addColorStop(0,color+'ba');base.addColorStop(.73,color+'4b');base.addColorStop(1,'#0b101a');
 g.fillStyle=base;g.fillRect(-47,-47,94,94);
 for(let j=0;j<32;j++){
  const a=j*2.4,rad=12+(j*71)%29;
  ellipse(Math.cos(a)*rad,Math.sin(a)*rad,j%3?.78:1.48,.8,'#ffffc895',0,g)
 }
 if(battleIcons[name]){
  const [i,h,x,y]=battleIcons[name];
  drawFigure('skillIcons',i,x,y,h,1,.5,.5,g)
 }else if(name==='ward'){
  g.rotate(-.4);
  for(let j=0;j<2;j++){
   g.beginPath();g.arc(0,0,29,-PI/2,PI/2);g.arc(0,14.5,14.5,PI/2,-PI/2);g.arc(0,-14.5,14.5,PI/2,-PI/2,true);g.fillStyle=j?'#17202a':'#fff5cb';g.fill();
   ellipse(0,14.5,4.5,4.5,j?'#ffefa6':'#15212b',0,g);g.rotate(PI)
  }
 }else if(name==='wall'){
  for(let j=0;j<4;j++){
   g.beginPath();g.arc(0,0,25+j*1.9,j*.83,j*.83+PI*1.23);
   g.lineWidth=1+j%3*1.7;g.strokeStyle=j%2?'#ffe8ad':'#100f1d';g.stroke()
  }
  g.rotate(-.14);g.fillStyle='#ad291c';g.fillRect(-16,-17,32,34);
  g.strokeStyle='#f8ca81';g.lineWidth=1;g.strokeRect(-14,-15,28,30);
  textAt('封',0,1,25,cream,'center','brush',g)
 }else if(name==='flood'){
  drawFigure('skillIcons',7,11,1,76,1,.5,.5,g);g.rotate(-.13);
  textAt('墨',0,1,55,'#fff7d0','center','wild',g)
 }else if(name.startsWith('art')){
  const idx=+name.slice(3);
  drawFigure(keeperSheet(idx),0,0,10,97,1,.5,.5,g)
 }else textAt(name,0,2,49,'#fff2cb','center','brush',g);
 g.restore();
 const rim=g.createLinearGradient(0,-40,0,40);
 rim.addColorStop(0,'#fff0c4');rim.addColorStop(.61,'#9d713c');rim.addColorStop(1,'#f5c475');
 ellipse(0,0,r+1,r+1,rim,1.9,g);
 ellipse(0,0,r-2,r-2,'#f6dd947a',.85,g);
 seals.set(key,cv);return cv
}
const sealMotion=new WeakMap();
let hoverSeal=-1;
function flightSlot(p){
 if(p.y<751)return -1;
 return controls.findIndex(([x],i)=>Math.abs(p.x-x)<(i<3?46:70))
}
$('world').addEventListener('pointerleave',()=>{hoverSeal=-1});

function skillSeal(owner,index,x,art,name,key,color,cd,max,lit=false,radius=40,charge=null){
 let row=sealMotion.get(owner);
 if(!row){row=[];sealMotion.set(owner,row)}
 const m=row[index]??={cd,lit,at:-10,hot:false,hoverAt:-1};
 const hot=hoverSeal===index;
 if(m.hot!==hot){m.hot=hot;m.hoverAt=clock}
 const over=peakEase((clock-m.hoverAt)/.14);
 const lift=inkFX.reduced?0:hot?over:1-over;
 if(cd>m.cd+.025||!cd&&m.cd>0||lit&&!m.lit)m.at=clock;
 m.lit=lit;m.cd=cd;
 const u=inkFX.reduced?1:sat((clock-m.at)/.42);
 const pulse=Math.sin(PI*u)*(1-u);
 const r=radius*(1+pulse*(cd?-.19:.17)+lift*.047),y=809-5*lift;
 if(lit||hot||pulse>0)halo(x,y,r+38,color+(lit||hot?'9c':'77'));
 ctx.save();
 if(cd)ctx.globalAlpha=.64;
 const width=2.34*r;
 ctx.drawImage(sealArt(art,color),x-width*.5,y-width*.5,width,width);
 ctx.restore();
 const ratio=sat(charge??1-cd/max);
 if(ratio<1){
  ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,r,-PI/2,-PI/2-TAU*(1-ratio),true);
  ctx.fillStyle='#060f19b7';ctx.fill();
  const s=charge==null?cd.toFixed(1)+'s':Math.round(charge*100)+'%';
  ctx.save();ctx.font='bold 23px "Songti SC",serif';ctx.textBaseline='middle';ctx.textAlign='center';
  ctx.strokeStyle='#11151b';ctx.lineWidth=5;ctx.strokeText(s,x,y+1);
  textAt(s,x,y+1,23,'#fff4d5','center','serif');ctx.restore()
 }
 if(cd||lit||charge!=null){
  ctx.beginPath();ctx.arc(x,y,r+3,-PI/2,-PI/2+TAU*ratio);
  ctx.strokeStyle=lit?'#ffdd88':color;ctx.lineWidth=lit?3:2.8;ctx.stroke();
  const a=lit&&!inkFX.reduced?clock*2.23+index:TAU*ratio-PI/2;
  starLight(x+(r+3)*Math.cos(a),y+(r+3)*Math.sin(a),lit?10:5,'#fffad7')
 }
 if(!cd&&u<1){
  ctx.save();ctx.globalAlpha=1-u;ellipse(x,y,r+24*u,r+24*u,'#ffeaa1',2);ctx.restore()
 }
 const keyW=key.length===1?28:key.length===2?49:77;
 const kx=x+r*.8,ky=y-r*.75;
 ctx.fillStyle=lit?'#992616':'#111921';ctx.fillRect(kx-keyW*.5,ky-13,keyW,26);
 ctx.strokeStyle='#dbb470';ctx.lineWidth=1.2;ctx.strokeRect(kx-keyW*.5,ky-13,keyW,26);
 textAt(key,kx,ky+.5,key.length>2?16:18,'#ffe4a9','center','serif');
 if(name)textAt(name,x,874,name.length>3?25:29,cd?'#d9c3a9':lit?'#ffe192':cream)
}
let barArt=null;
function skillBase(g=ctx){
 if(!barArt){
  barArt=document.createElement('canvas');barArt.width=W;barArt.height=175;
  const g=barArt.getContext('2d'),shade=g.createLinearGradient(0,0,0,175);
  shade.addColorStop(0,'#04091500');shade.addColorStop(.47,'#08111cec');shade.addColorStop(1,'#06101afb');
  g.fillStyle=shade;g.fillRect(0,0,W,175);
  g.save();g.globalAlpha=.81;g.drawImage(black,-80,11,1760,209);g.restore();
  const edge=g.createLinearGradient(0,0,W,0);
  for(const [i,c] of [[0,'#eab75900'],[.16,'#c08b47'],[.5,'#fff4ab'],[.84,'#c08b47'],[1,'#eab75900']])edge.addColorStop(i,c);
  g.fillStyle=edge;g.fillRect(0,33,W,1);g.fillRect(0,171,W,1);
  for(const x of [148,800,1452]){
   g.save();g.translate(x,33);g.rotate(.785);g.fillStyle='#f6d38b';g.fillRect(-4,-4,8,8);g.restore()
  }
 }
 g.drawImage(barArt,0,725)
}
const groundMarks=['fist','palm','ward','leap','tiger','bird','dragon'];
const groundTints=['#bc4227','#da6d24','#1cada5','#33b4bf','#935bcc','#d03e24','#047b9b'];
// 在封面空闲时绘一次静态界面，避免第一招才由浏览器合成图标、笔刷与底板。
function warmSeals(){
 if(mode!=='menu'||overlay||barArt)return;
 const cv=document.createElement('canvas');cv.width=256;cv.height=256;
 const g=cv.getContext('2d');g.translate(0,-725);skillBase(g);g.resetTransform();
 groundMarks.forEach((name,i)=>g.drawImage(sealArt(name,groundTints[i]),0,0));
 for(const [key,tint] of [['fly','#ce6c34'],['wall','#269995'],['dash','#21adbb'],['flood','#e16d19']]){
  g.drawImage(sealArt(key,tint),0,0)
 }
 for(let i=0;i<3;i++){
  g.drawImage(sealArt(elements[i],colors[i]),0,0);
  g.drawImage(sealArt(['bird','tiger','dragon'][i],colors[i]),0,0)
 }
}
function martialShelf(d){
 skillBase();
 for(let i=0;i<moves.length;i++){
  let cd=d.cd[i];
  if(i>=4&&visions.length)cd=Math.max(cd,1.45-visions.at(-1).age);
  skillSeal(d,i,252+i*182,groundMarks[i],moves[i],moveKeys[i],groundTints[i],cd,intervals[i])
 }
}
function flightShelf(){
 const p=hero,k=p.element;
 skillBase();
 for(let i=0;i<3;i++){
  const selected=i===k;
  skillSeal(p,i,controls[i][0],elements[i],'',String(i+1),colors[i],0,1,selected,selected?39:30)
 }
 textAt('切换灵力',321,872,21,'#eac792','center','serif');
 const beast=['bird','tiger','dragon'][k];
 skillSeal(p,3,657,'fly','飞墨','左键 / J','#ce6c34',0,1);
 skillSeal(p,4,802,'wall','封 · 壁','右键','#269995',p.drawing,6,pen||!!drawing);
 skillSeal(p,5,947,beast,skills[k],'Q',colors[k],p.q,craft.cooldown);
 skillSeal(p,6,1092,'dash','冲刺','空格','#21adbb',p.dash,craft.dash);
 skillSeal(p,7,1325,'flood','泼墨','E','#e16d19',0,1,p.power>=100,46,p.power/100)
}

// 扣血立即反映在实色条上，浅色余量慢半拍退去。
const gauges=new WeakMap();
function vitalGauge(o,max,x,y,w,h,lo,hi){
 const ratio=sat(o.hp/max);
 let state=gauges.get(o);
 if(!state){state={value:ratio,from:ratio,at:-1};gauges.set(o,state)}
 if(ratio!==state.value){
  state.from=state.value;state.value=ratio;state.at=clock
 }
 const t=inkFX.reduced?1:sat((clock-state.at)/.68);
 const recent=mix(state.from,ratio,peakEase((t-.19)/.81));
 ctx.save();ctx.translate(x,y);ctx.transform(1,0,-.29,1,0,0);
 ctx.fillStyle='#0e0f13';ctx.fillRect(-3,-3,w+6,h+6);
 ctx.strokeStyle='#b99863';ctx.lineWidth=1;ctx.strokeRect(-2.5,-2.5,w+5,h+5);
 ctx.fillStyle='#483636';ctx.fillRect(0,0,w,h);
 if(recent>ratio){ctx.fillStyle='#ffdda2';ctx.fillRect(w*ratio,0,(recent-ratio)*w,h)}
 const g=ctx.createLinearGradient(0,0,w,0);
 g.addColorStop(0,lo);g.addColorStop(1,hi);
 ctx.fillStyle=g;ctx.fillRect(0,0,w*ratio,h);
 ctx.fillStyle='#fff1d077';ctx.fillRect(0,0,w*ratio,2);
 for(let n=1;n<5;n++){ctx.fillStyle='#2918167a';ctx.fillRect(n*w/5,0,1.2,h)}
 if(ratio){ctx.fillStyle='#fff9d5';ctx.fillRect(w*ratio-2,0,2,h)}
 ctx.restore();
 if(t<.68)starLight(x+w*ratio,y+.5*h,14*(1-t),'#fff6cc')
}
function martialHealth(d){
 ctx.drawImage(black,-42,-6,527,146);
 const r=41;
 ctx.save();ctx.translate(75,62);
 ellipse(0,0,r,r,'#822e20');ctx.clip();
 drawFigure('shenFaces',d.hp<=40?4:1,0,56,93);ctx.restore();
 ellipse(75,62,r+1,r+1,'#f2c679',1.9);
 ellipse(75,62,r+5,r+5,'#a37742',1);
 textAt('沈砚',140,47,36,cream,'left');
 textAt(d.hp+' / 160',397,48,22,cream,'right','serif');
 vitalGauge(d,160,143,78,252,14,'#10786d','#88e8b0')
}
function comboRibbon(d){
 if(d.hits<2)return;
 const t=sat(d.chain/1.7),u=inkFX.reduced?1:sat((1-t)*6);
 ctx.save();ctx.globalAlpha=sat(t*5);
 ctx.translate(1384,d.trail?293:193);ctx.rotate(-.068);
 ctx.drawImage(black,-136,-56,277,119);
 ctx.drawImage(portRed,-93,23,197,12);
 path([point(-58,30),point(-58+134*t,30)],'#ffdb89',2);
 textAt(d.hits,-11,-4,Math.round(54+18*(1-u)**2),'#ffd371','right');
 textAt('连击',-1,1,29,'#fff1cb','left');
 if(u<1)starLight(-71+138*u,25,14*(1-u),'#ffebac');
 ctx.restore()
}
