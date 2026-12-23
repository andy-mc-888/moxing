// 七阶共用战斗属性和判定。每幅原画分别标定重心和出招点，以完整动作帧为坐标系。
const rides=[
 {name:'飞墨',style:'御笔',art:'windBrush', center:.53,tip:[302,202],ink:'#2e2332'},
 {name:'赤霄',style:'御剑',art:'windSword', center:.53,tip:[306,230],ink:'#cf4125'},
 {name:'青鸾',style:'乘鹤',art:'windCrane', center:.54,tip:[306,180],ink:'#38568b'},
 {name:'金凰',style:'木凤',art:'windBird',  center:.53,tip:[310,143],ink:'#d57622'},
 {name:'玉麟',style:'麒麟',art:'windKirin', center:.49,tip:[309,110],ink:'#188c85'},
 {name:'紫蛟',style:'驭龙',art:'windDragon',center:.51,tip:[305,145],ink:'#775186'},
 {name:'天枢',style:'星鲲',art:'windKun',   center:.52,tip:[309,170],ink:'#2e4774'}
];
const riderSize=196,wingSize=112;
let rehearsal=null;
const currentRide=()=>rehearsal?.index??ship.ride??tier();
const rideName=i=>rides[i].name+' · '+rides[i].style;
function modelArt(g,i,x,y,w,h){
 if(w<=220)fitFigure('rideIcons',i,x,y,w,h,1,.5,g);
 else fitFigure(rides[i].art,0,x,y,w,h,1,.5,g)
}
function riderHeight(){return hero.y+Math.sin(clock*3.7)*2}
function windTip(ally=false){
 const p=hero,form=rides[currentRide()],a=p.pitch*(ally?.52:1);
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
function drawRider(x,y,w,dir,pitch=0,hit=false){
 const form=rides[currentRide()];
 drawFlyer(form.art+'Ride',x,y,w,dir,pitch,hit,0,form.center)
}
// 各条笔锋沿同一条轨迹一次填完，缩小时也不会在相邻线段的接缝上叠出圆点。
function drawWake(p){
 const boost=p.dash>craft.dash-.38;
 const tail=[],speed=boost?770:517;
 for(const a of p.trail){
  if(a.dir!==p.dir)break;
  const age=elapsed-a.time;
  tail.push(point(a.x-age*speed*a.dir,a.y+Math.sin(a.time*7)*age*26))
 }
 if(tail.length<2)return;
 function ribbon(offset,r,color){
  ctx.beginPath();
  for(const s of [-1,1]){
   for(let i=0;i<tail.length;i++){
    let j=s<0?i:tail.length-1-i,q=1-j/(tail.length-1),a=tail[j];
    ctx.lineTo(a.x,a.y+(offset+s*r*q)*q)
   }
  }
  ctx.closePath();ctx.fillStyle=color;ctx.fill()
 }
 ribbon(0,boost?15:7,rides[currentRide()].ink+(boost?'cf':'96'));
 ribbon(7,2,'#fffceaeb');
 ribbon(12,boost?4:2,tones[p.element]+'cf')
}

// 试飞共用护航战斗，只在本局切换外观，退出后恢复先前的委托编号。
$('windBtn').onclick=()=>{tap();startRehearsal()}
$('rides').onclick=e=>{
 const tile=e.target.closest('button');
 if(tile&&!overlay){tap();chooseRide(+tile.value)}
}
function startRehearsal(){
 rehearsal={index:0,job};job=0;
 prepareAircraft(0);warmArt('field');trialDone=true;
 mode='fight';$('menu').hidden=true;$('pause').hidden=false;
 sceneEdges(missionScene());
 $('world').style.cursor='crosshair';
 const nav=$('rides');
 nav.replaceChildren();
 rides.forEach((r,i)=>{
  const b=document.createElement('button');
  b.value=i;b.title=rideName(i);
  b.innerHTML='<canvas width="204" height="101"></canvas><span>'+r.name+'・'+r.style+'</span>';
  modelArt(b.firstChild.getContext('2d'),i,102,51,195,96);
  nav.append(b)
 });
 nav.hidden=false;chooseRide(0);
 if(artBudget>64*1024*1024)warmTown()
}
function chooseRide(i){
 rehearsal.index=i;
 warmArt(rides[i].art+'Ride',rides[(i+1)%rides.length].art+'Ride');
 for(const b of $('rides').children)b.setAttribute('aria-pressed',+b.value===i)
}
function endRehearsal(){
 job=rehearsal.job;rehearsal=null;$('rides').hidden=true;
 resetJourney()
}
function rehearsalHud(){
 ctx.drawImage(black,452,-12,899,125);
 textAt('WASD 移动 · J 连射 · V 换式 · Esc 退出',248,102,19,'#ffdfa3','center','serif')
}
