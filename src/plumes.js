// 从双喷口到纸上余墨分三层。焰芯跟随机身，尾焰随推力伸缩，远端按飞行历史落笔。
function jetHeight(form,w){
 const rect=figures[form.art].rects[0];
 return w*rect[3]/rect[2]
}
function engineFire(g,form,w,h,k,t,thrust,boost){
 const [u,v]=form.nozzles[k],r=w*form.radius;
 const wave=t*19+k*3.7,heat=form.light,accent=form===jets[0]?'#ee3821':form===jets[1]?'#de6219':'#098fb9';
 const len=w*(.19+.18*thrust+.24*boost+.014*Math.sin(wave)+.009*Math.sin(wave*.61));
 g.save();g.translate((u-.5)*w,(v-.5)*h);
 // 预览的投影只属于机身，不能让近侧喷焰的阴影盖暗另一束火。
 g.shadowColor='transparent';
 // 颜色从燃烧的白芯过渡到彩墨。两股焰的明暗、焰尖没有整齐同步。
 const aura=g.createRadialGradient(0,0,0,0,0,r*4.8);
 aura.addColorStop(0,'#fffce7');aura.addColorStop(.28,heat+'ad');aura.addColorStop(1,heat+'00');
 g.save();g.scale(1.8,1);ellipse(-r,0,5.9*r,4.9*r,aura,0,g);g.restore();
 const outer=g.createLinearGradient(-len,0,0,0);
 outer.addColorStop(0,accent+'00');outer.addColorStop(.31,accent+'c0');outer.addColorStop(.8,heat);outer.addColorStop(1,'#fff4bc');
 function tongue(l,b,y,dy,color){
  g.beginPath();g.moveTo(r*.8,y-b);
  g.bezierCurveTo(-l*.18,y-b*1.55,-l*.52,dy-b*.28,-l,dy);
  g.bezierCurveTo(-l*.58,dy+b*1.1,-l*.29,y+b*1.32,r*.8,y+b);
  g.closePath();g.fillStyle=color;g.fill()
 }
 const bend=(Math.sin(wave*.58)+.47*Math.sin(wave*.8))*r;
 tongue(len*1.16,r*1.57,0,bend,outer);
 tongue(len*.89,r*.52,-r*.64,-r*(1.38+Math.sin(wave)),heat+'ad');
 tongue(len*.76,r*.74,r*.42,(.67+Math.sin(wave*.45))*r,outer);
 tongue(len*(.67+.041*Math.cos(wave)),r*.97,0,bend*.56,heat);
 tongue(len*(.51+.056*Math.sin(wave*1.3)),r*.71,0,bend*.27,'#fffde6');
 // 几缕离开焰芯的飞白，沿喷流方向送走。
 const opacity=g.globalAlpha;
 if(w>120&&!inkFX.reduced)for(let j=0;j<4;j++){
  const t=(wave*.13+j*.318)%1,x=-len*(.43+t*.79);
  const y=(j%2?1:-1)*r*(.56+.82*t+.32*Math.sin(wave*.4+j*8));
  g.globalAlpha=opacity*Math.sin(t*PI)*.87;
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+r,y+bend*.16,x+r*(1.6+j*.58),y*.75);
  g.lineWidth=r*(.12+.14*(1-t));g.strokeStyle=j%2?heat:'#fffbd4';g.stroke()
 }
 g.restore()
}
function drawJet(g,form,x,y,w,t,thrust=.24,boost=0){
 const h=jetHeight(form,w);
 g.save();g.translate(x,y);
 for(let k=0;k<2;k++)engineFire(g,form,w,h,k,t,thrust,boost);
 drawFigure(form.art,0,0,0,h,1,.5,.5,g);
 // 鲲鹏的喷口藏在后缘下，机身遮住火道，只露出喷流。
 if(!form.recessed)for(const [u,v] of form.nozzles){
  const r=w*form.radius;
  ellipse((u-.5)*w,(v-.5)*h,r*.48,r,form.light,0,g);
  ellipse((u-.5)*w,(v-.5)*h,r*.29,r*.78,'#ffffe6',0,g)
 }
 g.restore()
}
// 同一笔由宽入细。带宽沿轨迹的法线量取，飞行方向陡变时也能看清笔锋。
function flightRibbon(pts,color,width,offset=0,loose=false){
 if(pts.length<2)return;
 ctx.beginPath();
 const last=pts.length-1;
 for(const side of [-1,1])for(let k=0;k<=last;k++){
  const i=side<0?k:last-k,a=pts[Math.max(0,i-1)],b=pts[Math.min(last,i+1)],p=pts[i];
  const dx=b.x-a.x,dy=b.y-a.y,q=1-i/last;
  const taper=loose?Math.sin(PI*q)**.68:q**.74;
  const d=(side*width*taper+offset*(1.3-.45*q))/(Math.hypot(dx,dy)||1);
  ctx.lineTo(p.x-dy*d,p.y+dx*d)
 }
 ctx.closePath();ctx.fillStyle=color;ctx.fill()
}
function paintSlipstream(form,points,rush,loose=false){
 const jet=!!form.nozzles,r=(jet?10:5)+rush*8;
 const line=(color,w,d=0)=>flightRibbon(points,color,r*w,r*d,loose);
 line(form.ink+'bd',1);
 line('#fff4d9b8',.18,.3);
 line(jet?form.light+'bb':'#bd361bcc',.35,-.72);
 line(form.ink+'a9',.13,1);
 if(jet)line('#fffadab6',.11,-.7)
}
function drawScreen(s){
 const left=s.end-elapsed,a=s.points;
 ctx.save();ctx.globalAlpha*=Math.min(1,left*3.5);ctx.lineJoin=ctx.lineCap='round';
 const age=2.4-left,pressure=1+Math.max(0,1-age*3)*.7;
 flightRibbon(a,'#fff6ddb8',20*pressure,0,true);
 flightRibbon(a,s.ink+'a0',17*pressure,-2,true);
 flightRibbon(a,'#231823',11*pressure,0,true);
 flightRibbon(a,'#b12515',4*pressure,-2,true);
 flightRibbon(a,'#60221acf',1.7,16,true);
 path(a,'#ffe5a4',2.5);
 const u=clamp(age/2.4,0,1)*(a.length-1),i=Math.floor(u);
 const p=flowMix(a[i],a[i+1]||a[i],u-i);
 halo(p.x,p.y,29,'#ffe4a4ef');
 // 落款在笔锋处，卷尾保留飞白。
 ctx.translate(a[0].x,a[0].y);ctx.rotate(-.13);
 ctx.fillStyle='#a62213';ctx.fillRect(-12,-12,24,24);
 ctx.strokeStyle='#ffe09a';ctx.lineWidth=1.5;ctx.strokeRect(-10,-10,20,20);
 textAt('守',0,0,17,'#ffecb5')
 ctx.restore()
}
function drawFangEdge(e){
 const [a,b]=e.points,u=1-(e.end-elapsed)/.39;
 ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));
 ctx.globalAlpha*=Math.min(1,(1-u)*2.1);
 const l=dist(a,b);
 for(let s=-1;s<=1;s++){
  ctx.save();ctx.translate(0,s*(38+28*u));
  ctx.beginPath();ctx.moveTo(-41,0);
  ctx.quadraticCurveTo(l*.48,-24,l+68,-6);ctx.quadraticCurveTo(l*.51,14,-41,0);
  ctx.fillStyle='#211b2d';ctx.fill();ctx.strokeStyle='#ffc158';ctx.lineWidth=3;ctx.stroke();
  path([point(-34,0),point(l*.54,-6),point(l+64,-6)],'#fffad7',3);ctx.restore()
 }
 ctx.restore()
}
function drawDrones(p){
 for(const [i,d] of p.flight.drones.entries()){
  const a=dronePoint(p,i),cool=d.ready-elapsed;
  ctx.save();
  if(cool>1.34){
   ctx.globalAlpha*=Math.min(1,(cool-1.34)*6);
   path([a,d.hit],'#086389',9);path([a,d.hit],'#aafffd',4);
   halo(d.hit.x,d.hit.y,42,'#67fffedd')
  }
  ctx.translate(a.x,a.y);ctx.rotate(p.pitch*p.dir);ctx.scale(p.dir,1);
  if(cool>0)ctx.globalAlpha*=.54;
  else halo(0,0,31,'#7ffcf781');
  drawJet(ctx,jets[2],0,0,51,clock+i,.36);
  ctx.restore()
 }
}
function drawFlightInk(p){
 const f=p.flight,form=rides[f.index],{edge,echo,screen}=f;
 if(screen)drawScreen(screen);
 if(edge)drawFangEdge(edge);
 if(echo){
  const q=(echo.end-elapsed)/.38;
  ctx.save();ctx.globalAlpha*=q;ctx.translate(-(1-q)*echo.dir*132,0);
  paintSlipstream(echo.form,echo.points,0,true);ctx.restore()
 }
 if(form===jets[2])drawDrones(p)
}
function jetRush(p){return clamp(1-(craft.dash-p.dash)/.44,0,1)}
function drawForm(i,x,y,w,dir,pitch,hit){
 const form=rides[i];
 if(!form.nozzles){drawFlyer(form.art+'Ride',x,y,w,dir,pitch,hit,0,form.center);return}
 ctx.save();ctx.translate(x,y);ctx.rotate(dir*pitch);ctx.scale(dir,1);
 if(hit)ctx.filter='brightness(1.42) sepia(.16)';
 drawJet(ctx,form,0,0,w/riderSize*form.width,clock,hero.flight.throttle,jetRush(hero));
 ctx.restore()
}
// 机鼻先成形，飞白向机尾扫过。两幅完整原画共用一道墨边，不拉伸人物。
function paintChange(x,y,pitch,dir,hit){
 const f=hero.flight,c=f.change,u=clamp((elapsed-c.at)/.44,0,1);
 const into=f.index>=firstJet,sign=into?1:-1;
 const front=(143-289*(1-(1-u)**2))*sign;
 ctx.save();ctx.translate(x,y);ctx.rotate(dir*pitch);ctx.scale(dir,1);
 const edge=y=>front+y*.31+9*Math.sin(y*.06+u*5);
 function reveal(i,side){
  ctx.save();ctx.beginPath();ctx.moveTo(side*265,-135);
  for(let y=-135;y<=135;y+=6)ctx.lineTo(edge(y),y);
  ctx.lineTo(side*265,135);ctx.closePath();ctx.clip();
  drawForm(i,0,0,riderSize,1,0,hit);ctx.restore()
 }
 if(u<.86)reveal(c.old,-sign);
 reveal(f.index,sign);
 ctx.globalAlpha*=Math.sin(u*PI)**.65;
 const ribbon=[];
 for(let y=-88;y<=88;y+=4)ribbon.push(point(edge(y),y));
 flightRibbon(ribbon,'#261d24',12,0,true);
 flightRibbon(ribbon,'#dd301b',6,6,true);
 flightRibbon(ribbon,'#ffdd89',2,11,true);
 for(let i=0;i<19;i++){
  const y=i*47%161-80;
  ellipse(edge(y)+sign*u*(33+i*19%101),y,2+i%4,1.2+i%2,i%3?'#9f261a':'#ffcf76')
 }
 ctx.restore()
}
function drawFlight(p){
 const x=p.x,y=riderHeight();
 if(p.flight.change)paintChange(x,y,p.pitch,p.dir,p.ifr>.54);
 else drawForm(p.flight.index,x,y,riderSize,p.dir,p.pitch,p.ifr>.54)
}

// 与飞弹、神兽共用一次 GPU 提交，避开翻转时在世界空间接错喷口。
function jetLight(p){
 const f=p.flight,form=rides[f.index],q=inkFX;
 if(f.change&&!q.reduced){
  const t=(elapsed-f.change.at)/.44,w=Math.sin(t*PI),light=form.light||'#fa942e';
  q.wash(p.x,p.y,162,85,p.pitch*p.dir,t,'#242030',form.ink,w*.72,3);
  for(let s of [-1,1]){
   const a=windPoint(p,-168,s*9),b=windPoint(p,-24,s*(135-91*t)),c=windPoint(p,137,0);
   q.stroke(a,b,c,30*w,'#bf2a17',light,.88,t*2,22+s,.78);
   q.spray(p.x,p.y,t,p.dir>0?PI:0,2.7,246,4.6,28,14,form.ink,light,.91,3+s)
  }
 }
 if(!form.nozzles)return;
 const boost=jetRush(p),power=.54+f.throttle*.31+boost*.55;
 const h=jetHeight(form,form.width),angle=p.dir>0?PI+p.pitch:-p.pitch;
 for(const [i,[u,v]] of form.nozzles.entries()){
  const x=(u-.5)*form.width,y=(v-.5)*h,c=windPoint(p,x,y);
  const a=windPoint(p,x-153*power,y+14*Math.sin(clock*11+i*4));
  const b=windPoint(p,x-72*power,y+(i?-10:10));
  q.stroke(a,b,c,17*power,form.ink,form.light,.91,elapsed*2,1+i,1.4);
  q.glow(c.x,c.y,27*power,form.light,.71);
  if(!q.reduced)q.spray(c.x,c.y,(elapsed*3.1+i*.7)%1,angle,.41,161*power,2.2,6,7,form.ink,form.light,.8,i+15,12)
 }
}
function cinemaWake(i,x,y,w,angle){
 const form=rides[i];
 let dx=-w*.27,dy=12;
 if(form.nozzles){
  const [[a,b],[c,d]]=form.nozzles;
  const span=w*.816;
  dx=w*.08+((a+c)*.5-.5)*span;dy=((b+d)*.5-.5)*jetHeight(form,span)
 }else if(!i){dx=-w*.5;dy=w*.048}
 return point(x+dx*Math.cos(angle)-dy*Math.sin(angle),y+dx*Math.sin(angle)+dy*Math.cos(angle))
}
