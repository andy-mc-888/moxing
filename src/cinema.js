let film=null;
function takeoff(){
 if(overlay!=='garage'||mode!=='port'||!hangarNear()||!skyPass&&!ready()||duel)return;
 flightScene(true,skyPass)
}
function retryFromGarage(){
 goPort();visitGarage()
}
function flightScene(out,skyRoute=null){
 closePanel();clearRoute();mode='cinema';
 $('portNav').hidden=$('pause').hidden=$('talk').hidden=true;
 film={out,t:0,length:out?3.85:2.65,skyRoute};
 // 借起飞的几秒预读下一幕。跳过动画也可以直接用已加载的原图。
 changeArtScene();
 const ride=rides[currentRide()].art;
 warmArt('apron',ride,formSheet(currentRide()),'windQingRide','townQing','shenFaces');
 if(skyRoute){
  if(out)warmArt('tianCloud','tianPalaces','bizprops');
  else warmTown()
 }else{
  const j=jobs[job];
  const scene=out?(j.legs?.[errand?.leg||0]?.scene||(!job?scenes[chosenChapter]:j.scene)):missionScene();
  warmArt(scene,townsfolk[j.actor],'townShan',j.kind==='boat'?'fleetBoat':'windBargeRide')
 }
 sceneEdges('apron');
 tone(out?65:255,2.4,.085,out?355:70,'triangle');
 for(let i=0;i<3;i++)tone(out?330+i*110:660-i*130,.34,.048,495,'sine',.14+i*.27)
}
function endFilm(){
 if(mode!=='cinema')return;
 let {out,skyRoute}=film;film=null;
 if(skyRoute){
  if(out)startSkyForge(skyRoute==='higher');
  else{goPort();foundryDesk('平安返航　·　星印、驻点和已开宝匣均已保留')}
  return
 }
 if(out)begin(job?1:chosenChapter);
 else{
  sceneEdges(missionScene());
  if(job?jobs[job].farewell:ch===2)dialogue(true);
  else{mode='result';panel('win')}
 }
}
function drawCinema(){
 const {out,t,length}=film,u=t/length;
 const ramp=(a,b)=>clamp((u-a)/(b-a),0,1);
 const glide=r=>r*r*(3-2*r);
 let rush=out?ramp(.18,1)**2:1-(1-u)**3;
 let rise=out?glide(ramp(.52,.98)):1-glide(ramp(.04,.48));
 let x=out?452+1550*rush:-380+1200*rush;
 let w=out?540-215*rise:350+140*rush;
 let base=552;
 let pitch=out?-.32*Math.sin(rise*PI):-.12*rise;
 let y=base-rise*403+Math.sin(t*4)*(1-rise)*9;
 ctx.drawImage(prepared(imgs.apron),0,0,W,H);
 let speed=out?ramp(.17,.81):1-u;
 for(let i=0;i<30;i++){
  let l=100+i%7*95,xx=(i*497+3100*(1-rush))%2130;
  ctx.globalAlpha=speed*.47;
  path([point(xx,i*133%900),point(xx-l,i*133%900)],cream,1+i%3)
 }
 ctx.globalAlpha=1;
 ellipse(x,737,w*.48,18,'rgba(24,12,6,'+(.55*(1-rise))+')');
 if(out&&u<.36){
  let door=glide(ramp(.01,.34));
  for(let k=0;k<2;k++){
   let dx=k===0?-805*door:800+805*door;
   ctx.fillStyle='#31211d';ctx.fillRect(dx,0,804,H);
   for(let n=0;n<10;n++){ctx.fillStyle=n%2?'#503427':'#633e2d';ctx.fillRect(dx+80*n,0,76,H)}
   for(let h of [140,435,780]){ctx.fillStyle='#31241c';ctx.fillRect(dx,h,800,40);for(let n=0;n<10;n++)ellipse(dx+80*n+35,h+19,8,8,'#c4995a')}
  }
 }
 if(!out||u>.19){
  ctx.save();ctx.globalAlpha=out?ramp(.19,.32):1;
  if(!inkFX.reduced&&speed>.02&&inkFX.begin()){
   const q=inkFX,lo=rides[currentRide()].ink;
   const tip=cinemaWake(currentRide(),x,y,w,pitch),trail=873*speed;
   const mid=point(tip.x-trail*.51,tip.y+(out?114:-63)*rise);
   const from=point(tip.x-trail,tip.y+(out?382:-122)*rise);
   q.stroke(from,mid,tip,82*speed,lo,'#ffcb76',.89,t,8,.62);
   q.stroke(flowPt(from,0,71),flowPt(mid,0,-29),tip,19*speed,'#d98131','#fff9b4',.9,t,11);
   for(let j=0;j<3;j++){
    const v=(t*1.83+j/3)%1;
    q.spray(tip.x,tip.y,v,PI+pitch,.65,trail*.61,3.8,33,17,lo,'#ffecaf',speed,j+15,13)
   }
   const launch=out?(u-.51)/.38:(u-.39)/.41;
   if(launch>0&&launch<1){
    q.ring(out?829:640,712,416*flowOut(launch),.19,t*2,lo,'#ffe1a1',1-launch);
    q.spray(out?829:640,713,launch,-1.57,3.09,271,5.1,183,31,'#734223','#ffeac1',1,3)
   }
   q.flush()
  }
  ctx.save();ctx.translate(x,y);ctx.rotate(pitch);
  modelArt(ctx,currentRide(),0,0,w,w*.55,t,speed);
  ctx.restore();
  ctx.restore();
  for(let i=0;i<45;i++){
   let f=(i*.742+clock*1.3)%1,s=x-140-520*f;
   ctx.globalAlpha=(1-f)*.42*(1-rise)*speed;
   ellipse(s,723-f*(46+i%6*14),f*83,f*36,'#fff3df')
  }
  ctx.globalAlpha=1
 }
 for(let i=0;i<56;i++){
  let a=(clock*.14+i*.091)%1;
  ellipse((i*713+clock*44)%W,H*(1-a),2+i%3,2,'#ffdc71bc')
 }
 let fade=glide(ramp(.88,1));
 if(fade>0){
  ctx.globalAlpha=fade;ctx.fillStyle=cream;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1
 }
 ctx.drawImage(black,358,32,884,158);
 textAt((out?'启航':'归航')+'　·　'+(film.skyRoute?'云上天机坊':job?jobs[job].name:names[chosenChapter]),800,91,52);
 textAt(towns[city].name+'御风阁　　'+rideName(currentRide())+'　Lv.'+rank(),800,144,24,'#ffe2a6','center','serif');
 sign(1380,821,'空格 · 跳过',244);
 path([point(0,896),point(1600*u,896)],'#eec264',8)
}
