// 前四项是图集中的矩形。裁过透明边的动作另存原帧内的偏移和画布尺寸，落点始终按原帧算。
function paintFrame(g,image,rect,x,y,w,h){
 const [sx,sy,sw,sh,dx=0,dy=0,fw=sw,fh=sh]=rect;
 g.drawImage(prepared(image),sx,sy,sw,sh,x+dx*w/fw,y+dy*h/fh,sw*w/fw,sh*h/fh)
}
function drawFigure(name,i,x,y,height,dir=1,footX=.5,footY=1,g=ctx){
 // 根据镜头缩放后的像素高度选图。城镇镜头为 1.1 倍，常用姿势可以逐像素贴图。
 const {a,b,c,d,e,f}=g.getTransform(),px=height*Math.hypot(c,d);
 const page=figures[name],small=page.small?.[i];
 const r=small&&px<=(small[7]??small[3])*1.08?small:page.rects[i];
 const fw=r[6]??r[2],fh=r[7]??r[3];
 g.save();
 if(!b&&!c&&d>0&&Math.abs(px-fh)<.5){
  const flip=dir*Math.sign(a);
  g.setTransform(flip,0,0,1,Math.round(a*x+e-flip*fw*footX),Math.round(d*y+f-fh*footY));
  paintFrame(g,imgs[name],r,0,0,fw,fh)
 }else{
  const width=height*fw/fh;
  g.translate(x,y);g.scale(dir,1);
  g.imageSmoothingEnabled=true;
  g.imageSmoothingQuality='medium';
  paintFrame(g,imgs[name],r,-width*footX,-height*footY,width,height)
 }
 g.restore()
}
function fitFigure(sheet,k,x,y,w,h,dir=1,base=1,g=ctx){
 const r=figures[sheet].rects[k],iw=r[6]??r[2],ih=r[7]??r[3];
 drawFigure(sheet,k,x,y,Math.min(w*ih/iw,h),dir,.5,base,g)
}
// 同一张图集可能兼作出招原画。只在移动时裁掉重复收尾，保留其他调用的完整时间轴。
function strideFrame(name,phase){
 const page=figures[name];
 return Math.floor(phase%1*(page.loopFrames??page.rects.length))
}
function moveFrame(name,seconds){
 return playFrame(name,seconds,true,figures[name].loopFrames)
}
function playFrame(name,seconds,loop=true,count=figures[name].ms.length){
 const times=figures[name].ms;
 let t=seconds*1000;
 if(loop){
  let period=0;
  for(let i=0;i<count;i++)period+=times[i];
  t%=period
 }
 for(let i=0;i<count;i++)if((t-=times[i])<0)return i;
 return count-1
}
// 行进的相位跟着实际移动距离走，碰墙时停止。大地图上保持能看清双脚交替的步频。
function runnerStride(dx,dy,dt,height){
 const length=Math.hypot(dx,dy);
 if(length<.001){runner.step=0;return}
 runner.view=Math.abs(dy)>Math.abs(dx)*1.65?Math.sign(dy):0;
 runner.stepX=dx/length;runner.stepY=dy/length;
 runner.step+=Math.min(length/(height*1.62),dt*2.65)
}
function drawShen(a,facing,h){
 const {x,y,view,step}=a;
 if(step){
  if(a===runner&&!duel&&!inkFX.reduced&&inkFX.begin()){stepInk(h);inkFX.flush()}
  let name=view===-1?'shenAway':view===1?'shenToward':'shenRun';
  if(view)drawFigure(name,strideFrame(name,step),x,y,h*1.015,1,.5,.975);
  else{
   // 按行进距离换姿势，整格校准身体中线和靴底，腾空帧保留离地量。
   const poses=figures[name].stride,phase=step%1*1000;
   let k=0;
   while(k+1<poses.length&&phase>=poses[k+1][0])k++;
   const [,dx,dy]=poses[k];
   drawFigure(name,k,x,y,h*.99,facing,.531-dx/352,.959-dy/352)
  }
 }else if(view&&!duel){
  drawFigure('shenTurn',view<0?1:0,x,y,h,1,view<0?.51:.615)
 }else{
  drawFigure('shenIdle',playFrame('shenIdle',clock),x,y,h*312/295,facing,167/312,299/312)
 }
}
// 表情顺序与原画对应：招呼、专注、惊讶、忧虑、呼喊、欢笑。
function shenPortrait(g,expression){
 drawFigure('shenFaces',expression,g.canvas.width/2,g.canvas.height,g.canvas.height-2,1,.5,1,g)
}

// 普通招式保持原判定，每段动画按蓄力、击中和收势分配姿势。
const shenMoves={
 punch:{sheet:'shenPunch',hit:7,base:338},
 palm:{sheet:'shenPalm',hit:7,base:342},
 kick:{sheet:'shenKick',hit:7,base:338},
 ward:{sheet:'shenWard',hit:6,base:336},
 leap:{sheet:'shenLeap',hit:7,base:343}
}
function martialCel(move,k,x,y,dir,height=128){
 drawFigure(move.sheet,k,x,y,height*1.066,dir,.5,move.base/352)
}
function attackPose(d){
 const move=d.move===3?shenMoves.leap:d.move===1?shenMoves.palm:
  [shenMoves.kick,shenMoves.punch,shenMoves.palm][d.sequence];
 const last=figures[move.sheet].rects.length-1;
 // 命中当帧即便发生卡肉停顿，拳脚也停在伸展最远的位置。
 const k=d.palm?Math.floor(move.hit*sat(1-d.palm.t/d.palm.delay)):
  move.hit+Math.round((last-move.hit)*sat(1-d.pose/(d.contactLeft||d.moveTime)));
 return {move,k}
}
function drawMartialHero(d,a){
 const {x,y,dir}=a;
 ellipse(x,y-2,49,10,'#28150856');
 let move,k;
 if(d.riposte>.29){
  move=shenMoves.kick;
  k=Math.round(3+7*sat((.67-d.riposte)/.38))
 }else if(d.guard){
  move=shenMoves.ward;
  k=Math.round(11*sat(1-d.guard/d.guardDuration))
 }else if(d.pose&&d.move<4){
  ({move,k}=attackPose(d))
 }else{
  move=shenMoves.ward;
  k=d.pose?Math.round(4+7*sat(1-d.pose/d.moveTime)):0
 }
 if(d.riposte>.29||d.pose&&d.move===3){
  for(let j=2;j>0;j--){
   ctx.save();ctx.globalAlpha*=.19/j;
   martialCel(move,Math.max(0,k-j),x-j*24*dir,y,dir);ctx.restore()
  }
 }
 martialCel(move,k,x,y,dir)
}

// 南埠四份委托沿用同一人物的另一套职业动作。
const townsfolk=[null,'townLu','townJiang','townLin','townSu','townFang','townJing',
 'townTie','townXu','townBai','townGu','townYan','townYun'];
// 每人的起势、回落与歇息都在同一段时间轴上，进城时已各自在动。
function townIdle(id,o,height,dir,working){
 const sheet=townsfolk[id].replace('town','rest')+(working?'Work':'');
 const k=playFrame(sheet,clock+id*1.73+(working?2.2:0));
 drawFigure(sheet,k,o.x,o.y,height*1.05,dir,.515,working?.977:.965)
}
const jobOutfit=i=>i>=12&&i<16?1:0;
function speakerPortrait(g,who,expression){
 const person=who.split(' · ')[0];
 if(person==='沈砚')return shenPortrait(g,expression??(ending?0:1));
 const sheet=person==='青羽'?'townQing':person==='山君'?'townShan':
  townsfolk[jobs.find(j=>j.npc===person).actor];
 // 人物图集前两格是委托立绘，后两格对应原画第 4、5 号表情。
 const frame=(expression??(ending?4:5))-2;
 const [,,w,h]=figures[sheet].rects[frame];
 drawFigure(sheet,frame,g.canvas.width/2,g.canvas.height,Math.min(g.canvas.height-2,g.canvas.width*h/w),1,.5,1,g)
}

// 图集第一次绘制时再解码容易卡在出手的一帧。只预热即将使用的动作，不延长封面加载。
// 直接从 img 创建位图仍会在主线程解码。用已经载入的字节异步解码，每次最多两张。
// 图片元素始终保留给网页背景和兼容路径。这里只限额外的位图缓存，按最近使用顺序淘汰。
const artFiles=new WeakMap(),preparedArt=new Map(),warming=new Set(),decodeQueue=[];
// 常用拳脚、两位对手和三只召灵一起约 75 MiB。小内存设备优先保留当前动作。
const artBudget=(navigator.deviceMemory<=4?64:96)*1024*1024;
let artBytes=0,decoding=0,artUse=0,scheduled=false;
function prepared(image){
 const item=preparedArt.get(image);
 if(!item)return image;
 item.used=++artUse;
 return item.bitmap
}
function changeArtScene(){
 // 快速切页时丢弃尚未开始的上一页预读。正在用和已经解码的图仍可以继续复用。
 for(const image of decodeQueue)warming.delete(image);
 decodeQueue.length=0
}
function scheduleArt(){
 if(scheduled||decoding>=2||!decodeQueue.length)return;
 scheduled=true;
 const start=()=>{
  scheduled=false;
  while(decoding<2&&decodeQueue.length)decodeArt(decodeQueue.shift())
 };
 if(window.requestIdleCallback)requestIdleCallback(start,{timeout:70});
 else setTimeout(start,0)
}
function warmArt(...names){
 if(!window.createImageBitmap)return;
 for(const name of names){
  const image=imgs[name];
  if(!image||warming.has(image))continue;
  if(preparedArt.has(image)){prepared(image);continue}
  warming.add(image);
  decodeQueue.push(image)
 }
 scheduleArt()
}
async function decodeArt(image){
 decoding++;
 try{
  let bytes=artFiles.get(image);
  if(!bytes){
   const src=image.src;
   if(!src.startsWith('data:'))return;
   bytes=await (await fetch(src)).blob()
  }
  const bitmap=await createImageBitmap(bytes);
  const size=bitmap.width*bitmap.height*4;
  if(size>artBudget){bitmap.close();return}
  while(artBytes+size>artBudget){
   let oldest;
   for(const item of preparedArt.values())if(!oldest||item.used<oldest.used)oldest=item;
   preparedArt.delete(oldest.image);
   artBytes-=oldest.size;oldest.bitmap.close()
  }
  preparedArt.set(image,{bitmap,image,size,used:++artUse});artBytes+=size
 }catch{
  // 位图解码不受支持时，drawImage 照常使用原图。
 }finally{
  decoding--;warming.delete(image);
  scheduleArt()
 }
}
function warmSpirits(){
 warmArt('vermilionFlight','tigerRun','azureRise');
 if(!lightPlay.ready)warmArt('birdFlame','tigerWind','riverBreak')
}
