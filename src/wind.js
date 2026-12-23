// 御风七式按等级解锁。坐标以 312 像素的完整动画帧为准，和透明裁边无关。
const rides=[
 {name:'飞墨',style:'御笔',art:'windBrush', center:.54,tip:[303,204],ink:'#2e2332'},
 {name:'赤霄',style:'御剑',art:'windSword', center:.54,tip:[302,250],ink:'#cf4125'},
 {name:'青鸾',style:'乘鹤',art:'windCrane', center:.54,tip:[306,180],ink:'#38568b'},
 {name:'金凰',style:'木凤',art:'windBird',  center:.53,tip:[310,143],ink:'#d57622'},
 {name:'玉麟',style:'麒麟',art:'windKirin', center:.49,tip:[309,110],ink:'#188c85'},
 {name:'紫蛟',style:'驭龙',art:'windDragon',center:.51,tip:[305,145],ink:'#775186'},
 {name:'天枢',style:'星鲲',art:'windKun',   center:.52,tip:[309,170],ink:'#2e4774'}
];
const riderSize=196,wingSize=112;
let rehearsal=null;
const rideName=i=>rides[i].name+' · '+rides[i].style;
function modelArt(g,i,x,y,w,h,t=clock,thrust=.24){
 const form=rides[i];
 if(form.nozzles){
  // 缩略图给尾焰留出空间。
  const small=w<600,span=Math.min(w*(small?.816:1),h/jetHeight(form,1));
  drawJet(g,form,x+(small?w*.08:0),y,span,t,thrust)
 }else if(w<=220)fitFigure('rideIcons',i,x,y,w,h,1,.5,g);
 else fitFigure(form.art,0,x,y,w,h,1,.5,g)
}
function riderHeight(){return hero.y+Math.sin(clock*3.7)*2}
function windTip(ally=false){
 const p=hero,form=rides[currentRide()],a=p.pitch*(ally?.52:1);
 if(!ally&&form.nozzles)return windPoint(p,form.width*.496,(form.nose-.5)*jetHeight(form,form.width));
 const dx=ally?wingSize*.47:(form.tip[0]/312-.5)*riderSize;
 const dy=ally?wingSize*.14:(form.tip[1]/312-form.center)*riderSize;
 const x=ally?p.wing.x:p.x,y=ally?p.wing.y:riderHeight();
 return point(x+p.dir*(dx*Math.cos(a)-dy*Math.sin(a)),y+dx*Math.sin(a)+dy*Math.cos(a))
}
function drawFlyer(sheet,x,y,w,dir,pitch=0,hit=false,phase=0,center=.51){
 ctx.save();ctx.translate(x,y);ctx.rotate(dir*pitch);
 if(hit)ctx.filter='brightness(1.65) sepia(.24)';
 drawFigure(sheet,playFrame(sheet,clock+phase),0,0,w,dir,.5,center);
 ctx.restore()
}
// 试飞开放全部形态，不写入起飞偏好和委托进度。
$('windBtn').onclick=()=>{tap();startRehearsal()}
$('rides').onclick=e=>{
 const tile=e.target.closest('button');
 if(tile){tap();chooseRide(+tile.value)}
}
function startRehearsal(){
 rehearsal={job};job=0;
 prepareAircraft(0);warmArt('field');trialDone=true;
 mode='fight';$('menu').hidden=true;$('pause').hidden=false;
 sceneEdges(missionScene());
 $('world').style.cursor='crosshair';
 const nav=$('rides');
 nav.replaceChildren();
 formOrder.forEach(i=>{
  const r=rides[i];
  const b=document.createElement('button');
  b.value=i;b.title=rideName(i)+'　'+(r.hint||'化机时留下墨迹挡弹');
  b.innerHTML='<canvas width="204" height="101"></canvas><span>'+(r.nozzles?(i-firstJet+4)+' '+r.name:r.style)+'</span>';
  modelArt(b.firstChild.getContext('2d'),i,102,51,195,96);
  nav.append(b)
 });
 nav.hidden=false;markForm();
 if(artBudget>64*1024*1024)warmTown()
}
function endRehearsal(){
 job=rehearsal.job;rehearsal=null;$('rides').hidden=true;
 resetJourney()
}
function rehearsalHud(){
 ctx.drawImage(black,440,-12,958,128);
 textAt('J 连射 · V 快切 · Shift+V 换机 · X 选形 · Esc 退出',246,102,18,'#ffdfa3','center','serif')
}
