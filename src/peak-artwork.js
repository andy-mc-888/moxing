// 一套正面立绘用于传承，一套侧身扑击用于交战。预处理仅在首次绘制该帧时执行。
const keeperCells=new Map();
// 画幅中舒展的翅膀和兽尾并不齐整。相邻两帧用同一条折线分开，坐标为原画所在行。
const keeperEdges=[
 [[512],[1024]], [[509],[1034]],
 [[502,297,517,352,550],[1003]], [[494,628,482,774,502,825,521],[1026,666,997,753,1027]],
 [[551,146,543,191,536,287,523,300,512,333,500],[1015,306,1002,386,1017]],
 [[549,708,513,778,501,802,474,837,457,861,439],[994,750,1007,806,1036]]
];
function keeperCell(i,attack=false){
 let id=i+(attack?18:0);
 if(keeperCells.has(id))return keeperCells.get(id);
 let sheet=imgs['mount'+(attack?'pounce':'soul')+peakPart(i)];
 let row=Math.floor(i/3),col=i%3;
 let mid=attack?[473,475,487][peakPart(i)]:[505,504,480][peakPart(i)];
 let sy=row%2?mid:0,h=row%2?1024-mid:mid;
 let borders=attack?keeperEdges[row]:[[512],[1024]];
 let left=col?borders[col-1]:[0],right=col<2?borders[col]:[1536];
 let sx=Math.min(...left.filter((_,j)=>j%2===0)),w=Math.max(...right.filter((_,j)=>j%2===0))-sx;
 let frame=document.createElement('canvas');frame.width=w;frame.height=h;
 let fog=!attack&&i<12;
 let g=frame.getContext('2d',{willReadFrequently:fog});
 function side(edge){
  let pts=[point(edge[0]-sx,0)];
  for(let j=1;j<edge.length;j+=2){
   pts.push(point(edge[j-1]-sx,edge[j]-sy),point(edge[j+1]-sx,edge[j]-sy))
  }
  return [...pts,point(edge.at(-1)-sx,h)]
 }
 g.beginPath();
 for(let p of [...side(left),...side(right).reverse()])g.lineTo(p.x,p.y);
 g.closePath();g.clip();
 g.drawImage(sheet,sx,sy,w,h,0,0,w,h);
 // 正面画的纸雾也带透明度。只显出轮廓，防止夜色中出现矩形纸边。
 if(fog){
  let pixels=g.getImageData(0,0,w,h),data=pixels.data;
  for(let p=3;p<data.length;p+=4)data[p]=255*sat((data[p]-207)/39);
  g.putImageData(pixels,0,0)
 }
 // 脚底、尾羽与地面的接点以各帧的实际外接矩形为准。
 let [x,y,ex,ey]=keeperBounds[id];
 let cell={frame,r:[x-sx,y-sy,ex-x+1,ey-y+1]};
 keeperCells.set(id,cell);return cell
}
const keeperBounds=[
 [64,7,461,486],[522,10,1012,479],[1105,10,1478,490],[7,523,500,1006],[525,512,1007,1015],[1047,520,1516,1004],
 [15,0,494,489],[515,12,1020,495],[1102,16,1535,491],[0,511,510,1007],[537,513,993,1006],[1033,512,1522,1007],
 [16,10,511,471],[537,7,995,473],[1032,7,1503,466],[12,492,493,992],[521,496,1016,984],[1045,485,1525,980],
 [44,56,499,436],[509,58,1018,442],[1061,24,1525,439],[15,533,504,939],[529,504,1006,998],[1046,561,1526,968],
 [3,59,526,459],[519,22,997,470],[1012,34,1527,429],[14,488,498,995],[490,567,1017,935],[1003,479,1534,994],
 [11,23,543,465],[504,39,1010,466],[1010,59,1529,467],[13,517,527,979],[455,514,1022,978],[1007,507,1527,978]
];
function keeperPortrait(i,x,y,w,h,attack=false,dir=-1){
 let {frame,r}=keeperCell(i,attack),s=Math.min(w/r[2],h/r[3]);
 let width=r[2]*s,height=r[3]*s;
 ctx.save();ctx.translate(x,y);if(attack&&dir>0)ctx.scale(-1,1);
 ctx.drawImage(frame,...r,-width*.5,-height,width,height);ctx.restore()
}
function peakMaterial(i,x,y,w){
 let side=418,im=i<9?imgs.mountrelic0:imgs.mountrelic1;
 ctx.drawImage(im,i%3*side,Math.floor(i%9/3)*side,side,side,x-w/2,y-w/2,w,w)
}
function peakTreasure(n,x,y,w){
 ctx.drawImage(imgs.mountcasket,(n%3)*512,Math.floor(n/3)*512,512,512,x-w*.5,y-w,w,w)
}
function starLight(x,y,r,c='#fff7cd'){
 ctx.save();ctx.translate(x,y);
 ctx.fillStyle=c;ctx.beginPath();
 for(let i=0;i<8;i++){
  let angle=i*PI/4,d=i%2?r*.145:i%4?r:r*.71;
  ctx.lineTo(Math.cos(angle)*d,Math.sin(angle)*d)
 }
 ctx.closePath();ctx.fill();ctx.restore()
}
// 分层的金轮、刻度与断开的环随法力转动。
function peakWheel(x,y,r,t,c,aspect=1){
 ctx.save();ctx.translate(x,y);ctx.scale(1,aspect);ctx.rotate(t*.31);
 ellipse(0,0,r,r,c+'95',1.5);ellipse(0,0,r*.93,r*.93,c+'9b',1);
 for(let j=0;j<48;j++){
  let k=j%6===0;
  path([point(r*.97,0),point(r*(k?.857:.943),0)],c+'cc',k?2.5:1);
  if(k)starLight(.93*r,0,r*.045,c);
  if(j%12===0){
   ctx.beginPath();ctx.arc(0,0,r*1.025,-.58,.58);ctx.strokeStyle=c+'cb';ctx.lineWidth=2.4;ctx.stroke()
  }
  ctx.rotate(TAU/48)
 }
 ctx.rotate(-t*.72);
 for(let j=0;j<8;j++){
  ctx.beginPath();ctx.arc(0,0,r*.83,0,.61);
  ctx.strokeStyle=c+'86';ctx.lineWidth=1+Number(j%2===0);ctx.stroke();ctx.rotate(PI/4)
 }
 ctx.restore()
}
function peakBodyHeight(m){return (m.type===1?183:207)+peakPart(m.peak)*12}
function drawPeakKeeper(m,p,h,lunge){
 let c=peakArts[m.peak].color,front=!m.alert||m.wind>.05||m.stun||m.bound>0;
 let phase=Math.sin(clock*2.8+m.peak),wind=m.wind>0?1-m.wind/m.totalWind:0;
 let lift=([4,7,9,11,12,15,17].includes(m.peak)?13+6*phase:0)+lunge*20;
 let y=p.y-lift;
 ellipse(m.x,m.y+4,h*.54,h*.115,'#17120773');
 if(m.alert||m.wind>0){
  peakWheel(m.x,m.y,125+wind*40,clock+(m.wind>0?wind*8:0),m.wind>0?'#ff9753':'#ffdc80',.39)
 }
 if(m.wind>0||m.enraged)halo(p.x,p.y-h*.55,h*.95,c+(m.wind>0?'d7':'76'));
 if(m.attack||m.evade>0)for(let f of m.echoes){
  ctx.save();ctx.globalAlpha*=.33*f.t/.32;keeperPortrait(m.peak,f.x,f.y,h*1.28,h*.88,true,f.dir);ctx.restore()
 }
 let size=1+phase*.012-wind*.08+lunge*.061;
 keeperPortrait(m.peak,p.x,y,h*1.32,h*size,!front,m.dir);
 if(m.enraged||m.wind>0)for(let j=0;j<13;j++){
  let u=(clock*.8+j*.319)%1;
  starLight(p.x+Math.sin(j*8+u)*h*.53,y-h*u,2+5*Math.sin(u*PI),c)
 }
}
function paintKeeperWarnings(d){
 for(let a of d.peakHazards||[]){
  if(a.age<0||!a.m.hp)continue;
  let {p,radius}=a,t=a.age/a.wind;
  ellipse(p.x,p.y,radius,radius*.72,'#d32a2050');
  ellipse(p.x,p.y,radius,radius*.72,'#992115',3);
  ellipse(p.x,p.y,radius*(1-t),radius*.72*(1-t),'#ffecb5',5);
  starLight(p.x,p.y,12+8*t);if(t>.57)textAt('避',p.x,p.y,23,'#7e2113')
 }
}
function peakSlash(x,y,r,a,c,t){
 ctx.save();ctx.translate(x,y);ctx.rotate(a);
 ctx.beginPath();ctx.moveTo(-r,r*.25);
 ctx.quadraticCurveTo(-r*.12,-r*(.46+.25*t),r,-.15*r);
 ctx.quadraticCurveTo(0,-r*(.272+.23*t),-r,r*.25);
 let g=ctx.createLinearGradient(-r,0,r,0);
 g.addColorStop(0,c+'00');g.addColorStop(.38,c);g.addColorStop(.73,'#fffad5');g.addColorStop(1,c+'00');
 ctx.fillStyle=g;ctx.fill();ctx.restore()
}
function peakBolt(x,y,tx,ty,phase,c){
 let l=[];
 for(let j=0;j<=14;j++){
  let q=j/14;l.push(point(mix(x,tx,q)+Math.cos(j*29+phase*11)*Math.sin(PI*q)*21,mix(y,ty,q)))
 }
 path(l,c+'86',13);path(l,'#ffffef',3)
}
function paintPeakControls(d){
 let art=equippedPeak();if(!d.trail&&!art)return;
 if(d.peakCast)flowHeading(d.peakCast);
 ctx.drawImage(black,15,125,268,65);
 textAt('V  传承谱  '+bits18(guild.peakArts)+'/18',146,158,23,'#ffdb93','center','serif');
 let x=1509,y=818,cd=d.peakWait;
 if(art&&visions.length)cd=Math.max(cd,1.45-visions.at(-1).age);
 ctx.drawImage(cd||!art?black:portRed,x-87,y-64,174,128);
 textAt('5',x,y-22,22,cream,'center','serif');
 textAt(!art?'待传承':cd?cd.toFixed(1)+'s':art.name,x,y+15,26,art?cream:'#d1c4a7');
 path([point(x-52,y+43),point(x-52+104*(1-sat(cd/(d.peakMax||1))),y+43)],art?.color||'#928573',4)
}
function pickPeakControls(p){
 if(!duel.trail&&!guild.peakArts)return false;
 if(p.y>125&&p.y<190&&p.x>16&&p.x<280){openPeakBook();return true}
 if(p.y>744&&p.x>1434){if(equippedPeak())castPeakSkill();else openPeakBook();return true}
 return false
}
// 传承过场的开拳特效，以拳锋为原点。
function peakSignature(i,x,y,time,scale=1,dir=1){
 let c=peakArts[i].color,t=sat(time/1.28);
 if(t<=0||t>=1)return;
 ctx.save();ctx.translate(x,y);ctx.scale(scale*dir,scale);
 ctx.globalAlpha*=sat(t*9)*sat((1-t)*3.7);
 let reach=1-(1-t)**3;
 if([0,6,8,10,14].includes(i)){
  // 风刃、崩拳、豹影、犀角与虎爪
  let count={0:3,6:4,8:4,10:2,14:3}[i];
  for(let j=0;j<count;j++){
   let u=sat((t-.072*j)*1.68),a=j-(count-1)*.5;
   let px=80+u*681,py=(i===14?66:86)*a*u;
   ctx.save();ctx.globalAlpha*=Math.sin(PI*u);
   if(i===6)martialCel(shenMoves.kick,7,px,py+56,1,151);
   else if(i===8)keeperPortrait(i,px,py+39,238,163,true,1);
   else if(i===10){
    path([point(6,0),point(px*.78,py*1.42),point(px+187,py*.5)],'#ffdc76bd',3,true,true)
   }else{
    let angle=i===14?(j%2?-.98:.98):PI*.48+.12*a;
    peakSlash(px,py,232,angle,c,u);
    if(i===14)for(let k=1;k<=2;k++)peakSlash(px+k*31,py-20,211,angle,'#fff4a8',u)
   }
   ctx.restore()
  }
 }else if([3,9,11].includes(i)){
  // 狐火先成环后归一，凤火上扬，毕方的三道天火从空中落下。
  let count=i===3?9:i===9?18:3;
  for(let j=0;j<count;j++){
   let a=j/count*TAU+t*4,u=sat((t-.048*(j%3))*1.39);
   let x=i===11?205+j*199:99+u*553;
   let y=i===11?-511+u*617:i===9?Math.sin(j*19)*154-278*u*u:0;
   let r=(i===3?232:i===11?28:73)*Math.sin(u*PI);
   x+=Math.cos(a)*r*.57;y+=Math.sin(a)*r;
   let z=i===9?17:29;
   halo(x,y,z*2.3,'#ff5b31eb');
   path([point(x,y-z*.45),point(x+(i===11?0:-z*2.7),y+(i===11?-183:i===9?89:-29)),point(x+z*.7,y+z*.45)],'#ff811ffc',2,true,true);
   ellipse(x,y,z*.49,z*.62,'#ffdf62');starLight(x,y,z,'#fffafa')
  }
 }else if([2,4,7,12].includes(i)){
  // 月泉、青羽、鳞片、龙珠各有不同的飞行轨迹。
  let count=i===2?2:i===4?11:i===7?13:1;
  for(let j=0;j<count;j++){
   let a=TAU*j/count+t*4.7;
   let px=122+reach*429+Math.cos(a)*106,py=-42+Math.sin(a)*(i===12?57:181)*Math.sin(t*PI);
   ctx.save();ctx.translate(px,py);ctx.rotate(i===12?-t*PI:a);
   if(i===2){
    halo(0,0,98,'#b2f7ffca');ellipse(0,0,51,51,'#cefbffb6');ellipse(0,0,51,51,'#ffffff',5);
    ellipse(-13,-15,19,9,'#f5fffd')
   }else if(i===12){
    peakWheel(0,0,103,t,c);peakMaterial(i,0,0,172)
   }else peakMaterial(i,0,0,i===4?106:82);
   ctx.restore()
  }
 }else if(i===5||i===17){
  // 夔引雷，烛龙开合日月。
  if(i===17){
   let a=389+175*reach,b=-128*reach;
   halo(a,b,262,'#ff6c25e5');ellipse(a,b,122,122,'#ffd972');
   ellipse(a+Math.cos(t*PI)*126,b,118,118,'#12152c');
   peakWheel(a,b,142,t*4,'#ffcc6c')
  }
  for(let j=-1;j<=1;j++){
   let tx=(457+87*Math.cos(j*41))*reach+146*j;
   peakBolt(tx+121,-426,tx,40,Math.floor(t*13+j*7),c);
   starLight(tx,40,51,'#ffedbd')
  }
 }else if(i===1||i===13){
  for(let j=0;j<3;j++){
   let u=sat(t*1.64-.19*j),r=135+132*u,px=115+u*496;
   if(i===13)peakWheel(px,0,r,u*4,'#ffe3a1',.75);
   else{
    let pts=Array.from({length:6},(_,k)=>point(px+Math.cos(PI*k/3+u)*r*.55,Math.sin(PI*k/3+u)*r));
    path(pts,'#ffc85238',1,true,true);path(pts,c,5,true)
   }
  }
 }else if(i===15){
  let py=81-249*reach;
  sunRays(486,py,462,t,.85);halo(486,py,193,'#ffad46ed');ellipse(486,py,68,68,'#fff6c8')
 }else if(i===16){
  for(let j=0;j<12;j++){
   let u=(t+.07*j)%1,a=2.4*j+t;
   let tx=378+Math.cos(a)*311*u,ty=Math.sin(a)*288*u;
   path([point(tx-30,ty+25),point(tx+87,ty-155),point(tx+14,ty+61)],'#baf6ffba',3,true,true);
   starLight(tx,ty,28,'#ffffff')
  }
 }
 ctx.restore()
}
