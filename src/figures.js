// 角色原画独立于场景。小图在构建时从原稿直接缩制，保留透明边缘。
function figureCell(name,i,height){
 const page=figures[name];
 return (page.small&&height<=page.small[i][3]*1.08?page.small:page.rects)[i]
}
function drawFigure(name,i,x,y,height,dir=1,footX=.5,footY=1,g=ctx){
 const r=figureCell(name,i,height),width=height*r[2]/r[3];
 g.save();g.translate(x,y);g.scale(dir,1);
 g.imageSmoothingEnabled=true;
 g.imageSmoothingQuality='medium';
 g.drawImage(imgs[name],...r,-width*footX,-height*footY,width,height);
 g.restore()
}
function playFrame(name,seconds){
 const times=figures[name].ms;
 let t=(seconds*1000)%times.reduce((sum,d)=>sum+d,0);
 for(let i=0;i<times.length;i++)if((t-=times[i])<0)return i;
 return 0
}
// 行进的相位跟着实际移动距离走，碰墙时停止。大地图上保持能看清双脚交替的步频。
function runnerStride(dx,dy,dt,height){
 const length=Math.hypot(dx,dy);
 if(length<.001){runner.step=0;return}
 runner.view=Math.abs(dy)>Math.abs(dx)*1.65?Math.sign(dy):0;
 runner.step+=Math.min(length/(height*1.62),dt*2.65)
}
function drawShen(a,facing,h){
 const {x,y,view,step}=a;
 if(step){
  let name=view===-1?'shenAway':view===1?'shenToward':'shenRun';
  const k=Math.floor((step%1)*figures[name].rects.length);
  if(view)drawFigure(name,k,x,y,h*1.015,1,.5,.975);
  else drawFigure(name,k,x,y,h*.99,facing,.531,.959);
 }else if(view&&!duel){
  drawFigure('shenTurn',view<0?4:0,x,y,h,1,view<0?.51:.615)
 }else{
  drawFigure('shenIdle',playFrame('shenIdle',clock),x,y,h*312/295,facing,167/312,299/312)
 }
}
// 表情顺序与原画对应：招呼、专注、惊讶、忧虑、呼喊、欢笑。
function shenPortrait(g,expression){
 drawFigure('shenFaces',expression,161,323,318,1,.5,1,g)
}
