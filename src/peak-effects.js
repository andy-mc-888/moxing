// 这里是可复用的笔锋、动作辅助和光影关闭时的画法。传承招式的场景光影从 spell-scene.js 的 peakLights 进入。
// 弧线、溅墨、尘土与碎片用战场坐标按时间直接求位置，暂停时不会跳动。
function flowCurve(a,b,c,u){
 let v=1-u;
 return point(v*v*a.x+2*u*v*b.x+u*u*c.x,v*v*a.y+2*u*v*b.y+u*u*c.y)
}
// 沿弧线扫过的笔锋，两边逐渐收尖。lo、hi 分别是拖尾和笔尖的位置。
function flowBrush(a,b,c,width,dark,lit,lo=0,hi=1){
 lo=sat(lo);hi=sat(hi);if(hi-lo<.002)return;
 if(inkFX.active){
  inkFX.space();
  inkFX.stroke(a,b,c,width*1.32,dark,lit,1,lo+hi,17,.95,lo,hi);
  return
 }
 let edge=[],inner=[],heart=[],slip=[];
 for(let n=0;n<=16;n++){
  let v=n/16,u=mix(lo,hi,v),p=flowCurve(a,b,c,u);
  let vx=mix(b.x-a.x,c.x-b.x,u),vy=mix(b.y-a.y,c.y-b.y,u),z=Math.hypot(vx,vy)||1;
  let r=width*Math.sin(PI*v)**.78*(.19+.52*v);
  let dx=vy/z*r,dy=-vx/z*r;
  edge.push(flowPt(p,dx,dy));inner.push(flowPt(p,-dx,-dy));
  heart.push(flowPt(p,.52*dx,.52*dy));slip.push(flowPt(p,1.31*dx,1.31*dy))
 }
 path([...edge,...inner.reverse()],dark,1,true,true);
 path(heart,lit,width*.135+.9);path(slip,lit+'96',1.3)
}
function flowArc(p,r,angle,sweep,squash,c,width=3){
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(1,squash);
 ctx.beginPath();ctx.arc(0,0,r,angle,angle+sweep);
 ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke();ctx.restore()
}
function flowDust(p,t,count,reach,col,gravity=148,seed=0){
 if(t<=0||t>=1)return;
 if(inkFX.active){
  inkFX.space();
  inkFX.spray(p.x,p.y,t,-PI/2,5.91,reach,3.6,gravity*.58,count,'#1a2030',col,1,seed);
  return
 }
 ctx.save();ctx.globalAlpha*=1-t*t;
 for(let j=0;j<count;j++){
  let a=2.4*j+seed,s=.34+.66*(.5+.5*Math.sin(j*91+seed)),r=reach*s;
  let v=.3*t+.7*(1-(1-t)**2),dx=Math.cos(a)*r,dy=.65*Math.sin(a)*r-gravity*.64;
  let x=p.x+v*dx,y=p.y+v*dy+gravity*t*t;
  let w=1+(1-t)*(j%4+1);
  if(j%5===0)starLight(x,y,w*2.9,'#fff4b0');
  else path([point(x,y),point(x-dx*.087*(1-t),y-dy*.067*(1-t)-gravity*.09*t)],j%3?col:'#fff3cd',w)
 }
 ctx.restore()
}
function flowMist(p,t,r,c,flat=.4){
 if(t<=0||t>=1)return;
 let size=r*Math.sqrt(t);
 if(inkFX.active){
  inkFX.space();inkFX.ring(p.x,p.y,size,flat,t*2.4,'#246877',c,1-t*t,1.1);
  inkFX.ring(p.x,p.y,size*.87,flat,2-t,c,'#fff4bf',1-t,.45);
  return
 }
 ctx.save();ctx.globalAlpha*=1-t*t;
 for(let k=0;k<3;k++){
  let a=t*2.4+k*2.09;
  flowArc(p,size,a,1.91,flat,c,9*(1-t)+1);
  flowArc(p,size+7,a-.14,1.35,flat,'#fffaed',2.3);
  flowArc(p,size*.92,a+.14,1.48,flat,c+'a2',2.3)
 }
 ctx.restore()
}
function flowCrack(p,t,c,z=1){
 if(t>=1)return;
 ctx.save();ctx.translate(p.x,p.y);ctx.globalAlpha*=1-t*t;
 for(let j=0;j<13;j++){
  let a=j*2.4,r=(94+j%6*20)*z*flowOut(t*2.1);
  let x=Math.cos(a)*r,y=.48*Math.sin(a)*r;
  let points=[point(0,0),point(.32*x,.32*y),point(.49*x+10,.49*y-8),point(.62*x-5,.62*y+2),point(x,y)];
  path(points,'#2a1a1fe0',6);path(points,c,2);
  ctx.save();ctx.translate(x,y-103*t+117*t*t);ctx.rotate(a+t*6);
  let w=z*(j%5+4);
  path([point(-w,-w),point(w*.48,-w*1.5),point(w,w),point(-w*.72,w*.56)],'#342822',0,true,true);
  path([point(-w,-w),point(w*.48,-w*1.5),point(w,w)],c,1.6);
  ctx.restore()
 }
 ctx.restore()
}
// 火舌各自沿弯曲的笔锋生长、卷回，焰底用余烬和淡朱色晕开。
function flowFlame(p,t,w,h,c='#ffbb48'){
 if(w<.1||h<1)return;
 if(inkFX.active){
  inkFX.space();
  inkFX.glow(p.x,p.y-h*.29,w*2.7,'#fa410c',.63);
  inkFX.fire(p.x,p.y,w,h,t,c==='#ff556a'||c==='#ff5361'?'#f62243':'#ed3306',1);
  inkFX.spray(p.x,p.y-4,t%1,-1.57,1.46,h*.85,2.4,-37,13,'#bc2b0b','#ffca3c',.96,5,4);
  return
 }
 ctx.save();ctx.translate(p.x,p.y);
 let bend=Math.sin(t*8)*.27,wide=Math.max(w,.11*h);
 let fill=ctx.createLinearGradient(0,h*.08,0,-h*1.1);
 fill.addColorStop(0,'#ff955500');fill.addColorStop(.14,'#ffaa32d9');
 fill.addColorStop(.52,c);fill.addColorStop(.89,'#e52c20a3');fill.addColorStop(1,'#bd202000');
 halo(0,-h*.29,wide*2.3,'#ef362895');
 ellipse(0,0,1.18*w,.29*w,'#fe6c3545');
 // 内焰先聚后扬，左右两瓣因风势错开。
 for(let j=-2;j<=2;j++){
  let x=j*w*.37,b=(bend+Math.cos(j*3.4+t*9)*.46)*wide;
  let v=h*(.95-.21*Math.abs(j)+.16*Math.sin(t*17+j*8)),d=w*(.53+.12*Math.cos(t*9+j));
  let y=(.09*Math.sin(t*12+3*j)-.05)*w;
  ctx.beginPath();ctx.moveTo(x-d,y-v*.17);
  ctx.bezierCurveTo(x-1.5*d,y-v*.42,x+1.2*b-d,-v*.64,x+b*.66,-v);
  ctx.bezierCurveTo(x+d*.21+b*1.62,-v*.57,x-b*.31+d*1.34,-v*.48,x+d,y-v*.23);
  ctx.bezierCurveTo(x+d*.67,y+v*.09,x-d*.69,y+v*.04,x-d,y-v*.17);
  ctx.fillStyle=fill;ctx.fill()
 }
 let core=ctx.createLinearGradient(0,6,0,-h*.8);
 core.addColorStop(0,'#ffb53b00');core.addColorStop(.23,'#ffe579');core.addColorStop(.68,'#fff9c3');core.addColorStop(1,'#fff9c351');
 for(let k=0;k<3;k++){
  let q=k-1,a=q*w*.41,v=h*(.71-.27*Math.abs(q)+.12*Math.cos(t*13+q));
  let dx=(bend+.22*Math.sin(t*9+q))*wide;
  ctx.beginPath();ctx.moveTo(a,-1);
  ctx.bezierCurveTo(a-w*.88,-v*.23,a+dx-w*.37,-v*.43,a+dx,-v);
  ctx.bezierCurveTo(a+dx-w*.14,-v*.54,a+w*.93,-v*.23,a,-1);
  ctx.fillStyle=core;ctx.fill()
 }
 for(let j=0;j<12;j++){
  let u=(t*(1.34+j%5*.267)+j*.618)%1;
  let x=wide*(1.3*Math.sin(j*15+u*.76)+.36*Math.cos(u*6+t*4));
  let y=-h*(u+.049),r=(1-u)*(1+j%3);
  path([point(x,y),point(x+(u-.5)*11,y-h*.081*r)],j%2?'#ffcc5aba':'#fff5ae',r+.35)
 }
 ctx.restore()
}
function flowThunder(p,age,n,c){
 let t=sat(age/.37);if(t>=1)return;
 if(inkFX.active){
  inkFX.space();inkArc(flowPt(p,105*Math.cos(n*7+p.y),-556),p,t,17+n+p.x*.017,1.27);
  return
 }
 let seed=n*4.6+Math.floor(age*17);
 ctx.save();ctx.globalAlpha*=1-t*t;
 let a=flowPt(p,106*Math.cos(seed),-553);
 let pts=[];
 for(let k=0;k<=18;k++){
  let u=k/18;
  let q=flowMix(a,p,u);
  q.x+=Math.sin(u*PI)*(36*Math.sin(4.3*k+seed)+24*Math.sin(k*.5-seed));pts.push(q);
  if(k%4===3){
   let d=(k%8===3?1:-1);
   let fork=[q,flowPt(q,d*62,26),flowPt(q,d*53,53),flowPt(q,d*122,133)];
   path(fork,'#915bfdc9',5);path(fork,c,1.8)
  }
 }
 path(pts,'#452a9655',32);path(pts,'#8652efcb',15);path(pts,c,7);path(pts,'#ffffff',3.6);
 halo(p.x,p.y,143,'#aa91ffc9');starLight(p.x,p.y,75*(1-t));
 ctx.restore()
}
function flowSnow(p,t,range,size,spin=0){
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(spin);
 for(let j=0;j<6;j++){
  ctx.rotate(PI/3);let r=range*size;
  path([point(0,0),point(r,0)],'#c3f3ff',2*size);
  path([point(r*.82,-r*.22),point(r*.57,0),point(r*.82,r*.22)],'#e8fcff',1.6*size)
 }
 ctx.restore()
}
function flowIce(p,t,r,burst=false){
 let count=burst?26:9;
 ctx.save();ctx.globalAlpha*=1-t**3;
 for(let j=0;j<count;j++){
  let a=2.4*j,s=.52+.47*Math.sin(j*27+4)**2;
  let k=burst?flowOut(t):1,x=Math.cos(a)*r*s*k,y=Math.sin(a)*r*s*k*.53;
  y+=burst?(-230*t+307*t*t-53):0;
  let height=(burst?58:145)*s*(burst?1-.71*t:flowOut(t*4));
  let dx=(x>0?1:-1)*(.16+.26*s)*height;
  ctx.save();ctx.translate(p.x+x,p.y+y);ctx.rotate(burst?a+t*5:0);
  let tip=point(dx,-height),w=height*.22;
  path([point(-w,0),tip,point(w,0)],'#4aabe5b4',0,true,true);
  path([point(0,0),tip,point(w,0)],'#dff7ffe0',0,true,true);
  path([point(-w,0),tip,point(w,0)],'#b1f3ff',1.8);
  ctx.restore()
 }
 ctx.restore()
}
// 由地面铺到半空的场景，各招只保留能说明其作用的环境变化。
function flowGround(f){
 let {i,age:t,last,origin:o,dir,hero:p}=f,[lit,low]=flowPalettes[i],u=flowFade(t,last+.59,.1,.32);
 ctx.save();ctx.globalAlpha*=u;
 if([1,13,15,16].includes(i)){
  let r=72+145*flowOut(t/.48);peakWheel(p.x,p.y-2,r,t*4,lit,.42)
 }
 if(i===2||i===7||i===12){
  let center=flowPt(o,dir*92,0);
  for(let j=0;j<5;j++){
   let a=t*2.39+j*1.26;
   flowArc(center,134+j*45,a,3.14,.36,j%2?'#7fdaffbd':'#0d508f99',j%2?7:18)
  }
  if(i===2){
   let q=flowPt(o,dir*91,-239);
   halo(q.x,q.y,137,'#b4ecffbc');ellipse(q.x,q.y,53,53,'#e3fdffff');
   ellipse(q.x-17*dir,q.y-6,49,49,'#347c9a');
   for(let j=0;j<6;j++)ellipse(q.x+5*Math.sin(t*11+j),p.y-45+j*12,55-j*6,2,'#abfbffae')
  }
  if(i===12){
   let a=peakEase(t/.23)*peakEase((1.46-t)/.29);
   ctx.save();ctx.globalAlpha*=a;
   for(let j=0;j<22;j++){
    let v=(j/22+t*.89)%1,r=94+v*172;
    let h=center.y-v*353;
    flowArc(point(center.x+37*Math.sin(v*5+t*4),h),r,t*12+j*.51,PI*(.92+.5*v),.25,j%2?'#aff8ffcd':'#188ad1ab',3+(j%4)*5)
   }
   for(let j=0;j<23;j++){
    let a=j*2.4+t*9,v=(j*.381+t*.93)%1;
    let x=center.x+Math.cos(a)*(109+v*154),y=center.y-v*343+55*Math.sin(a);
    ellipse(x,y,5+j%6,2+j%3,'#c6f9ff')
   }
   ctx.restore()
  }
 }
 if(i===4||i===9){
  let q=flowPt(f.hero,0,-70);
  for(let j=0;j<14;j++){
   let a=t*5.1+j*TAU/14,h=j%3*34;
   let r=(i===4?211:257)*flowOut(t/.24)+38*Math.sin(a*2);
   let x=q.x+r*Math.cos(a),y=q.y-h+Math.sin(a)*r*.48;
   ctx.save();ctx.translate(x,y);ctx.rotate(a+.8);
   peakMaterial(i,0,0,(i===4?59:47)+11*Math.cos(a));ctx.restore()
  }
 }
 if(i===5||i===14||i===16){
  let frost=i!==5;
  for(let j=0;j<56;j++){
   let a=j*2.4+1.12*t,dx=Math.cos(a)*Math.sin(1.8*j+t)*64;
   let x=o.x+((j*257.9+t*38)%1412)-693+dx;
   let y=o.y-496+(j*131+t*(frost?148:432))%729;
   if(frost&&j%7===0)flowSnow(point(x,y),t,11,.91,2*t+j);
   else if(frost)ellipse(x,y,2+j%3,2,'#f2feffcd');
   else path([point(x,y),point(x+13,y-43)],'#dad1ff82',1.9)
  }
 }
 if(i===11){
  for(let j=0;j<3;j++){
   let a=f.marks[j],active=f.beat<=j,hot=1-sat((f.times[j]-t)/.31);
   ctx.save();ctx.globalAlpha*=active?.92:.31;
   ellipse(a.x,a.y,105,54,'#75102880');peakWheel(a.x,a.y,93+21*hot,t*3,'#ffb957',.56);
   textAt(['壹','贰','叁'][j],a.x,a.y,41,active?'#ffefaa':'#ff6633');
   if(active&&hot>0){
    let high=(1-hot)*468;flowFlame(flowPt(a,0,-high),t,19,119,'#ff6033');
    path([flowPt(a,0,-high),flowPt(a,0,-high-246)],'#fff4a387',4)
   }
   ctx.restore()
  }
 }
 if(i===15||i===17){
  let eclipse=i===17;
  let sun=flowPt(o,dir*(eclipse?145:92),-104-(eclipse?148:189)*peakEase(t/(eclipse?.59:.39)));
  let r=(eclipse?143:85)*flowOut(t/.37);
  if(r>1){
   sunRays(sun.x,sun.y,eclipse?560:633,t*2,eclipse?.67:.78,'#ffb653',31);
   halo(sun.x,sun.y,2.14*r,'#f59522de');ellipse(sun.x,sun.y,r,r,eclipse?'#ffd580':'#fff4a7');
   if(eclipse){
    let phase=peakEase(t/.65)-peakEase((t-1.24)/.47);
    ctx.save();ctx.beginPath();ctx.arc(sun.x,sun.y,r,0,TAU);ctx.clip();
    ellipse(sun.x-dir*r*2.39*(1-phase),sun.y,r*.94,r*.94,'#0c1120');
    ctx.restore();
    if(t>1.35&&t<1.86){
     let flash=Math.sin(PI*flowBeat(t,1.35,1.86))**2;
     starLight(sun.x+dir*r*.84,sun.y-r*.53,flash*102,'#fffde3');
     halo(sun.x,sun.y,1+flash*324,'#ffc268c2')
    }
    ctx.save();ctx.globalAlpha*=phase;
    for(let j=0;j<16;j++){
     let a=j*TAU/16+t*1.2;
     starLight(sun.x+Math.cos(a)*r,sun.y+Math.sin(a)*r,7+5*Math.cos(a*3),'#ffde91')
    }
    peakWheel(sun.x,sun.y,r*1.14,-t,'#ec9850');ctx.restore()
   }
  }
 }
 if(i===0||i===8||i===10){
  let u=sat(t/f.times[0]),aim=f.bursts[0]?.hits[0]||f.targets[0]||flowPt(o,dir*292,0);
  if(u<1){
   for(let k=-1;k<=1;k++){
    let a=flowPt(o,0,k*26-31);
    flowBrush(a,flowPt(flowMix(a,aim,.5),0,k*73-29),flowPt(aim,0,-48),9,low+'aa',lit,0,u)
   }
  }
 }
 ctx.restore()
}
// 狐火、天雷与飞羽在伤害判定之前就开始追踪目标。
function flowCharge(f,spirit){
 let {i,hero:p,age:t,dir}=f,[lit,low]=flowPalettes[i];
 let next=f.times[f.beat];
 if(next==null)return;
 let list=flowTargets(f,f.beat);
 if(!list.length)list=[flowPt(p,dir*181,0)];
 if(i===3){
  for(let j=f.beat;j<9;j++){
   let a=j*TAU/9+t*2.5-PI*.55;
   let r=61+135*flowOut(t/.23);
   let source=flowPt(p,Math.cos(a)*r,-163+Math.sin(a)*r*.69);
   let v=1-sat((f.times[j]-t)/.238);
   let dest=flowTargets(f,j)[0]||flowPt(p,dir*193,0),target=flowPt(dest,0,-63);
   let mid=flowPt(flowMix(source,target,.5),0,-113+36*(j%3));
   let q=flowCurve(source,mid,target,v*v);
   if(v>.03)flowBrush(source,mid,target,21,'#ed3f48b5','#ffcd72',v*v-.46,v*v);
   let k=flowOut(t/.18);
   flowFlame(q,t+j*32,14*k,51*k,'#ff5361');ellipse(q.x,q.y-2,10*k,10*k,'#fff0a6')
  }
 }else if(i===5){
  let pre=1-sat((next-t)/.27);
  if(pre<=0)return;
  for(let a of list){
   let y=a.y-300;
   halo(a.x,y,141,'#a557ff7f');ellipse(a.x,y,109,28,'#28214bce');
   peakWheel(a.x,y,118,t*5,'#c697ff',.32);
   peakBolt(a.x-27,y,a.x,a.y-280+124*pre,Math.floor(t*17),'#bd9bff');
   starLight(a.x,y,11+31*pre)
  }
 }else if(i===9||i===4||i===15){
  let v=1-sat((next-t)/.28);
  let q=spirit.mouth||flowPt(spirit,spirit.size*dir*.35,-spirit.size*.16);
  for(let [j,m] of list.entries()){
   let b=flowPt(m,0,-65),mid=flowPt(flowMix(q,b,.45),0,-83-j%3*22);
   let pos=flowCurve(q,mid,b,v);
   if(v>0)flowBrush(q,mid,b,i===9?31:21,low+'ca',lit,v-.34,v);
   if(i===9)flowFlame(pos,t+j,14,63);
   else starLight(pos.x,pos.y,24,lit)
  }
 }else if(i===12||i===17){
  for(let a of list){
   let end=flowPt(p,58*dir,-29),b=flowPt(a,0,-45),q=flowPt(flowMix(b,end,.5),dir*74,-145);
   let mixIn=1-sat((next-t)/.31);
   flowBrush(b,q,end,19,low+'8e',lit,mixIn-.64,mixIn)
  }
 }
}
function flowShell(p,guard){
 if(lightPlay.active)return;
 let t=2.45-guard;
 ctx.save();ctx.translate(p.x,p.y-69);ctx.globalAlpha*=flowFade(t,2.45,.27,.36);
 let fill=ctx.createRadialGradient(0,0,18,0,0,107);
 fill.addColorStop(0,'#ffdb5500');fill.addColorStop(.7,'#efb94518');fill.addColorStop(1,'#ffde7aba');
 ellipse(0,0,109,102,fill);
 for(let j=0;j<6;j++){
  let a=t*.9+PI*j/3;
  ctx.save();ctx.rotate(a);ctx.translate(98,0);ctx.scale(.43,1);
  let pts=Array.from({length:6},(_,n)=>point(54*Math.cos(n*PI/3),54*Math.sin(n*PI/3)));
  path(pts,'#ffe18a',4,true);ctx.restore()
 }
 ctx.restore()
}
function flowBind(m,t){
 if(m.ice&&lightPlay.active)return;
 if(m.ice){
  let h=m.peakBoss?186:130;
  ctx.save();ctx.globalAlpha*=.69;
  ellipse(m.x,m.y-h*.47,h*.53,h*.65,'#75dff95e');
  flowIce(m,Math.min(.55,(3-m.bound)*2),h*.58);
  if(m.bound<.71)for(let j=0;j<5;j++){
   let x=m.x+j*19-43,y=m.y-h*.73;
   path([point(x,y-19),point(x-12,y+8),point(x+12,y+31),point(x+2,y+61)],'#eeffff',3)
  }
  flowSnow(flowPt(m,0,-h*.59),t,29,.91,t*.73);ctx.restore()
 }else{
  let h=m.peakBoss?193:118;
  flowArc(flowPt(m,0,-h),56,t,TAU,.23,'#ffe098',3);
  for(let k=0;k<4;k++)starLight(m.x+Math.cos(k*PI/2+t*6)*56,m.y-h+12*Math.sin(k*PI/2+t*6),12,'#ffdb61')
 }
}
function flowSpray(p,u,dir,scale=1){
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(dir*scale,scale);
 for(let j=0;j<6;j++){
  let k=u*1.5-j*.042;
  if(k<=0||k>=1)continue;
  let a=point(-105+j*23,19),b=point(-110+42*j,-429+15*j),c=point(181+j*7,27);
  flowBrush(a,b,c,33-2*j,j%2?'#097bcddc':'#23b4e2cc','#f4fdff',k-.55,k+.07);
  flowDust(flowCurve(a,b,c,k),k,7,74,'#b9fcff',119,j*3)
 }
 ctx.restore()
}
function flowSurf(p,dir,u,sz){
 let r=flowOut(u*1.54);
 if(inkFX.active){
  const x=p.x+dir*r*424*sz,y=p.y+28,scale=sz*(.43+.57*Math.sin(u*PI));
  inkFX.space();
  inkFX.wash(x,y-44,414*scale,195*scale,-dir*.26,u,'#092543','#00a7c7',.89,13);
  inkFX.spray(x,y-111*scale,u,dir>0?-1.08:-2.06,1.87,262,4.6,115,29,'#075986','#c3ffff',1,31);
  inkFX.stroke(p,flowPt(p,dir*212,75),point(x,y-78),77,'#045693','#93fcff',.96,u,9);
  breaker(x,y,u*.79,dir,scale*1.16);
  return
 }
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(dir,1);ctx.globalAlpha*=.95;
 peakBreaker(0,16,(160+491*r)*sz,216*sz*(.42+.58*Math.sin(u*PI)),'#80eaff',u);
 ctx.restore()
}
function flowSlice(p,angle,u,lit,low,howMany,reach=155){
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);
 let tail=sat((u-.15)*1.45),tip=sat(.32+u*5.4);
 for(let j=0;j<howMany;j++){
  let y=(j-(howMany-1)*.5)*28;
  let start=point(-reach,y+44),mid=point(j*5,y-37),end=point(reach,y-6);
  flowBrush(start,mid,end,howMany===3?15:22,low+'c4',lit,tail,tip);
  flowBrush(start,mid,end,howMany===3?4:7,lit,'#ffffff',tail,tip);
  if(tip<1){let a=flowCurve(start,mid,end,tip);starLight(a.x,a.y,23)}
 }
 ctx.restore()
}
function flowEcho(f,b,age){
 let {i,dir}=f,{n,center:p,from}=b,finish=n===f.times.length-1;
 let [lit,low]=flowPalettes[i],u=sat(age/.61),v=flowOut(u);
 ctx.save();ctx.globalAlpha*=1-peakEase((u-.47)/.53);
 if([0,8,10].includes(i)){
  if(dist(from,p)>43){
   for(let k=0;k<4;k++){
    let w=(k+1)/5,q=flowMix(from,p,w);
    ctx.save();ctx.globalAlpha*=.09+.23*w;
    martialCel(i===10?shenMoves.punch:shenMoves.kick,i===10?5:k%2?7:1,q.x,q.y-Math.sin(w*PI)*28,dir,141);
    ctx.restore()
   }
  }
  let start=flowPt(from,-dir*169,-56),end=flowPt(b.hits[0],dir*64,-49);
  for(let k=-2;k<=2;k++)flowBrush(flowPt(start,0,k*37),flowPt(flowMix(start,end,.58),0,49*k),flowPt(end,0,k*9),k?7:24,low+'9c',lit,u*.91,1)
 }
 switch(i){
  case 1:
   flowCrack(p,u,lit,1.64);flowMist(p,u,398,lit,.61);
   for(let j=0;j<8;j++){
    let a=TAU*j/8,q=flowPt(p,Math.cos(a)*191,88*Math.sin(a));
    let h=91*Math.sin(PI*flowOut(u));
    path([flowPt(q,-23),flowPt(q,-17,-h*.8),flowPt(q,12,-h),flowPt(q,28)],'#947030c7',0,true,true);
    path([flowPt(q,-23),flowPt(q,-17,-h*.8),flowPt(q,12,-h)],'#ffe59b',3)
   }break;
  case 2:
   if(finish)flowSurf(p,dir,u,.87);
   else flowSpray(flowPt(p,dir*(n?159:69),n?29:-31),u,n?-dir:dir,1.31);
   break;
  case 4:case 15:
   flowMist(p,u,i===4?363:483,lit);
   for(let j=0;j<13;j++){
    let a=j*2.4+u*2,r=61+294*v;
    let q=flowPt(p,r*Math.cos(a),r*Math.sin(a)*.43-211*u);
    if(i===4){
     ctx.save();ctx.translate(q.x,q.y);ctx.rotate(a);peakMaterial(i,0,0,39);ctx.restore()
    }else path([q,flowPt(q,0,-176*Math.sin(u*PI))],'#ffea7caa',6)
   }break;
  case 5:flowCrack(flowPt(p,-dir*177),u,lit,1.06);break;
  case 7:
   if(!n)flowSurf(p,dir,u,.93);
   else flowSurf(flowPt(p,495*dir),-dir,u,.96);
   for(let j=0;j<13;j++){
    let q=flowPt(p,dir*((n?1-v:v)*420+37*Math.sin(21*j)),-115*Math.sin(u*PI)-35+49*Math.cos(j));
    ctx.save();ctx.translate(q.x,q.y);ctx.rotate(j+u*4);peakMaterial(7,0,0,31+j%3*7);ctx.restore()
   }break;
  case 9:
   // 凤翼掠过，地火跟随焰浪向前蔓延。
   for(let j=0;j<12;j++){
    let life=flowBeat(u,j*.027,.66+j*.027);
    if(life<=0||life>=1)continue;
    let q=flowPt(p,dir*(63+j*42+34*life),Math.cos(2.4*j+n)*36);
    let k=Math.sin(PI*life);
    flowFlame(q,age+j+n,(21+7*Math.sin(j))*k,(123+36*Math.cos(j*2))*k,'#ff7832')
   }break;
  case 10:
   flowCrack(p,u,lit,finish?1.46:.86);
   if(!finish)for(let k of [-1,1]){
    let a=flowPt(from,-dir*97,-93+k*26),mid=flowPt(p,-78*dir,-103+k*75),end=flowPt(p,(203+v*184)*dir,-86+k*22);
    flowBrush(a,mid,end,29,'#d88228cd','#ffed8d',u,1)
   }break;
  case 11:
   if(!finish){
    let pos=f.marks[n];flowCrack(pos,u,'#ffc556',.75);
    flowFlame(pos,age*1.3,60*(1-u),325*(1-u*u),'#ff5427');
    flowMist(pos,u,171,'#ffad50')
   }else for(let q of f.marks)flowFlame(q,age,44*(1-u),157*(1-u),'#ff484e');
   break;
  case 12:
   if(finish){flowSurf(p,dir,u,1.14);flowSurf(p,-dir,u,.76)}
   else flowMist(flowPt(p,97*dir),u,261,'#97e4ff');break;
  case 13:
   for(let j=0;j<4;j++){
    let w=flowBeat(u,.081*j,1);
    if(w<=0)continue;
    let x=dir*(674*w-113),r=35+183*Math.sqrt(w),y=p.y-166+79*flowOut(w);
    ctx.save();ctx.globalAlpha*=1-w;
    ellipse(p.x+x,y,r*.53,r,'#ec7b23b7',18);ellipse(p.x+x,y,r*.52,r,'#ffe19d',7);
    ellipse(p.x+x+11*dir,y,r*.49,r*.93,'#fff9c7',2);ctx.restore()
   }
   flowMist(p,u,596,'#ffd66d');break;
  case 14:flowDust(flowPt(p,0,-77),u,25,347,'#d9eeff',46,n);break;
  case 16:if(!n)flowMist(p,u,464,'#bfffff');break;
  case 17:
   if(finish){
    flowCrack(p,u,'#ffb741',1.46);
    ctx.save();ctx.translate(p.x+dir*55,p.y-66);ctx.scale(.73*dir,.77);fistTide(0,0,age,'#ff894a');ctx.restore();
    flowMist(p,u,685,lit,.55)
   }else{
    let radius=251-176*v;
    for(let j=0;j<3;j++){
     let a=j*TAU/3+u*4.6+n,spot=flowPt(p,72*dir,-35-u*88);
     flowArc(spot,radius,a,1.57,.44,low+'ad',14);
     flowArc(spot,radius+7,a,2.01,.44,lit,3)
    }
   }break
 }
 // 各次判定独立冻结受击前、命中时和击退后的位置，后续追击不会把上一道残影带走。
 for(let hit of b.hits){
  let q=flowPt(hit,0,-hit.height);
  if(dist(hit.start,hit.end)>49){
   let a=flowPt(hit.start,0,-hit.height),c=flowPt(hit.end,0,-hit.height);
   flowBrush(a,flowPt(flowMix(a,c,.5),0,-46),c,22,low+'ad',lit,u,1)
  }
  if(i===5)flowThunder(q,age,n,lit);
  if(i===3||i===9||i===11&&finish)flowFlame(hit,age*1.74+n,(i===3?34:52)*(1-u),i===3?142:182,i===3?'#ff556a':'#ff6c29');
  if(i===6){
   let side=n%2?-dir:dir;
   let x=q.x-side*(55+(1-flowOut(u*4))*80),y=hit.y-(finish?110*(1-flowOut(u*5)):n%2*26);
   ctx.save();ctx.globalAlpha*=.78;
   martialCel(finish?shenMoves.leap:shenMoves.punch,finish?10:8,x,y,side,141);ctx.restore();
   if(finish)flowCrack(hit,u,lit,1.31)
  }
  if(i===2||i===7||i===12)flowDust(q,u,13,124,'#96ecff',211,n);
  if(i===16){
   if(finish)flowIce(hit,u,189,true);
   else{flowIce(hit,u,78);flowDust(q,u,16,177,lit,67)}
  }
 }
 ctx.restore()
}
// 前景只在短暂的接触时间内覆盖目标，落雷与大范围水火始终位于人物后方。
function flowContact(f){
 if(lightPlay.active)return;
 inkFX.begin();
 let {i,dir,age:t}=f,[lit,low]=flowPalettes[i];
 for(let b of f.bursts){
  let age=t-b.at,fin=b.n===f.times.length-1;
  if(age>=.45)continue;
  let u=age/.45;
  ctx.save();ctx.globalAlpha*=1-peakEase((u-.2)/.8);
  for(let hit of b.hits){
   let p=flowPt(hit,0,-hit.height),n=b.n;
   if([0,8,14].includes(i)){
    let angle=(i===0?[.76,-.7,-.14]:i===8?[-.64,.7,.18,-.76]:[.82,-.79,.14])[n]*dir;
    flowSlice(p,angle,u,lit,i===14?'#71baff':low,i===0?1:i===8?2:3,fin?181:133)
   }
   if(i===5&&age<.15)flowArc(p,53+u*118,t*8,TAU*.78,.76,'#edc8ff',5);
   if(i===17&&fin)flowSlice(p,-.1*dir,u,'#ffdc8c','#fb6228',1,278);
   if(!hit.empty){
    let strength=(1-flowOut(u*1.16))*(fin?1:.73);
    if(inkFX.active){
     inkFX.space();
     const r=(fin?133:i===3?65:97);
     inkFX.star(p.x,p.y,r*(1-u),.45*r*(1-u),-.5+n*.73,lit,1-u);
     inkFX.spray(p.x,p.y,.14+.86*u,Math.atan2(p.y-f.hero.y+76,p.x-f.hero.x),2.84,r*1.54,4.1,98,fin?22:11,low,lit,1,n+1,8)
    }else halo(p.x,p.y,91*strength+2,lit+'ab');
    starLight(p.x,p.y,46*strength,'#fff7cb');
    flowDust(p,u,fin?18:i===3?5:9,fin?136:92,lit,96,n)
   }
  }
  if(i===9&&b.hits.some(q=>!q.empty)){
   let a=flowPt(b.hits[0],0,-80),p=flowPt(f.hero,0,-73),bent=flowPt(flowMix(a,p,.5),0,-119);
   let v=flowOut(u);
   flowBrush(a,bent,p,12,'#fba034c0','#ffe192',v-.45,v);let q=flowCurve(a,bent,p,v);starLight(q.x,q.y,16)
  }
  ctx.restore()
 }
 inkFX.flush()
}
