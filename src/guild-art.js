// 小图范围单独描出，避免相邻帧的羽尖、檐角进入画面。
Object.assign(poses,{
 bizprops:[[6,35,559,437],[594,74,452,387],[1098,0,438,481],[9,558,538,365],[574,560,402,398],[984,535,552,438]],
 workshop:[[16,0,467,482],[529,0,479,481],[1037,0,499,485],[0,508,505,472],[514,493,488,531],[1025,509,511,486]],
 shopWares:[[0,0,480,446],[495,0,521,458],[1026,0,510,453],[0,457,496,567],[508,462,510,537],[1044,456,492,568]]
});
// 毕方、九尾狐与山中相同。机关四灵有独立的铰接翼与铜甲。
const airGuardians=[11,'skyBaize','skyEagle','skySnake',3,'skyKite'];
const forgeGuardians=['skyFrost','skySerpentine','skyFangs','skyScarlet','skyKing','skyCicada'];
function skyFlight(id,seconds,width){
 const name=typeof id==='number'?keeperStride(id):id+'Flight';
 const k=playFrame(name,seconds);
 fitBeast(name,k,0,0,width,width,-1,.5)
}
function guildPicture(g,sheet,n,x,y,w,h,flip=1){
 if(sheet==='celestial'||sheet==='tianBeasts'){
  const id=(sheet==='celestial'?airGuardians:forgeGuardians)[n];
  sheet=typeof id==='number'?keeperSheet(id):id;n=0
 }
 if(figures[sheet]){
  const [,,iw,ih]=figures[sheet].rects[n];
  drawFigure(sheet,n,x,y,Math.min(h,w*ih/iw),flip,.5,.5,g);return
 }
 let r=poses[sheet][n],ratio=Math.min(w/r[2],h/r[3]);
 g.save();g.translate(x,y);g.scale(flip,1);
 g.drawImage(imgs[sheet],...r,-r[2]*ratio*.5,-r[3]*ratio*.5,r[2]*ratio,r[3]*ratio);
 g.restore()
}
function guildThumbnails(){
 for(let c of $('panel').querySelectorAll('canvas[data-art]')){
  let [sheet,i]=c.dataset.art.split(' ');
  guildPicture(c.getContext('2d'),sheet,+i,c.width/2,c.height/2,c.width*.97,c.height*.96)
 }
}
function guildIcon(sheet,index,w,h){
 return '<canvas data-art="'+sheet+' '+index+'" width="'+w*2+'" height="'+h*2+'" style="width:'+w+'px;height:'+h+'px"></canvas>'
}
function flyingCreature(k,x,y,w,dir,age,angle=0,hit=0){
 let color=flightBeastColors[k];
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(dir,1);
 halo(0,0,w*.59,color+'61');
 for(let i=0;i<12;i++){
  let phase=(age*1.33+i/12)%1,ry=Math.sin(6.9*i+age*1.4)*w*.165;
  halo((.16+phase*.65)*w,ry,16*(1-phase)+4,color+'b8')
 }
 if(hit>.07)ctx.filter='brightness(1.67)';
 if(k===5){
  ctx.save();ctx.translate(22,1);ctx.rotate(age*2.6);
  spiritSprite('workshop',5,0,0,w*.77);ctx.restore()
 }
 skyFlight(airGuardians[k],age,w*1.09);
 ctx.restore()
}
function voyageSky(){
 let v=voyage;
 if(!v)return;
 if(v.crossing>.1&&v.prevScene){
  ctx.save();ctx.globalAlpha=v.crossing/2.6;ctx.drawImage(imgs[v.prevScene],-26-route*226,-77,W+280,H+146);ctx.restore()
 }
 if(mode!=='fight')return;
 convoyOrderArt();
 for(let h of v.storm){
  let u=sat(1-h.t/h.wait);
  let danger=h.fired?'#fdf5cbcc':'#ad25143d';
  ctx.save();ctx.lineWidth=4;ctx.strokeStyle='#b4321f';ctx.fillStyle=danger;
  if(h.kind==='flame'){
   ellipse(h.x,h.y,h.r,h.r,danger);ellipse(h.x,h.y,h.r,h.r,'#a13921',4);
   ellipse(h.x,h.y,h.r*u,h.r*u,'#ffed94',5);
   halo(h.x,h.y-300*(1-u),40,'#ff5125ed')
  }else{
   let horizontal=h.kind==='gust';
   if(horizontal){ctx.rotate(PI/2);ctx.scale(1,-1)}
   let cx=horizontal?h.y:h.x;
   ctx.fillRect(cx-h.r,0,h.r*2,W);
   for(let side of [-1,1]){
    let q=cx+side*h.r;
    ctx.setLineDash([17,11]);ctx.lineDashOffset=-clock*158;
    path([point(q,0),point(q,W)],'#a62314',4);
    ctx.setLineDash([]);
    let d=cx+side*h.r*(1-u);
    path([point(d,0),point(d,W)],'#ffec9c',5)
   }
  }
  ctx.restore()
 }
 for(let f of v.bloom)if(f.age>=0){
  ctx.save();ctx.globalAlpha=sat(f.age*4)*sat(f.life-f.age);
  halo(f.x,f.y,109,'#31ce8bc9');airRing(f,66,'#f9e282');
  let p=plantPose(f.n*2,[2,3,4,3][Math.floor(f.age*8)%4]);
  let r=p[1];ctx.drawImage(imgs[p[0]],...r,f.x-43,f.y-42,86,81);
  ctx.restore()
 }
}
function voyageHud(){
 let v=voyage,j=jobs[job],l=currentLeg();
 ctx.drawImage(black,1078,7,311,113);
 textAt(l.name+'　'+(v.leg+1)+' / '+j.legs.length,1231,43,25,'#ffdf9d');
 convoyOrderHud();
 let escortProgress='得 '+v.secured+' / 3 令　'+(v.secured>=2?'已达标':v.failures?'勿再失令':'须得两令');
 let s=j.valley?'灵草 '+v.gathered+'　·　飞近采集':escortJob(job)?(v.storm.some(h=>h.kind==='thunder')?'雷带将至　移出红区':escortProgress):'悬赏　'+j.name;
 textAt(s,1231,81,19,cream,'center','serif')
}
