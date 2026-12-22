// 云海、浮岛、航路与战机处于不同景深。机关与阵眼仍用战机的屏幕坐标判定。
Object.assign(poses,{
 tianPalaces:[[10,2,480,471],[514,1,488,443],[1060,1,459,477],[0,473,492,523],[500,445,540,572],[1051,494,485,489]],
 tianBeasts:[[3,92,512,360],[522,78,505,397],[1028,6,508,458],[0,499,481,521],[464,496,635,511],[1110,568,426,340]],
 tianFlap:[[0,0,491,477],[494,0,517,477],[1011,0,525,477],[0,477,509,547],[514,477,501,547],[1028,479,508,545]]
});
const skyGold='#ffdb8e',skyJade='#79ffe1';
function skySpark(x,y,r,c,angle=0){
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 path([point(0,-r*1.39),point(r*.22,-r*.25),point(r,0),point(r*.22,r*.25),point(0,r*1.39),point(-r*.22,r*.25),point(-r,0),point(-r*.22,-r*.25)],c,1,true,true);
 ctx.restore()
}
function skyTicks(x,y,r,n,c,turn=0,major=3){
 ctx.save();ctx.translate(x,y);ctx.rotate(turn);ctx.beginPath();
 for(let i=0;i<n;i++){
  ctx.moveTo(r,0);ctx.lineTo(r+(i%major===0?r*.155:r*.065),0);ctx.rotate(TAU/n)
 }
 ctx.strokeStyle=c;ctx.lineWidth=1.9;ctx.stroke();ctx.restore()
}
function skyWheel(x,y,r,angle,alpha=1){
 ctx.save();ctx.globalAlpha*=alpha;spiritSprite('workshop',5,x,y,r*2,1,angle);ctx.restore()
}
function skyStrip(x,y,w,h,str,size=23,c=cream,font='serif',selected=false){
 ctx.drawImage(selected?portRed:black,x-w/2,y-h/2,w,h);
 textAt(str,x,y+1,size,c,'center',font)
}
function paintCloudSea(){
 let t=sky,p=skyWorld(),x=sat((p.x+10800)/21600),y=sat((p.y+9100)/18200);
 let drift=clock*9;
 ctx.drawImage(imgs.tianCloud,-26-x*309+Math.sin(clock*.12)*15,-4-y*191,1976,1112);
 // 北侧的云影偏冷，南侧的晚霞偏暖。
 let tint=ctx.createLinearGradient(0,0,0,H);
 tint.addColorStop(0,'rgba(0,88,146,'+(.29-y*.28)+')');
 tint.addColorStop(1,'rgba(253,121,61,'+(.13*y)+')');
 ctx.fillStyle=tint;ctx.fillRect(0,0,W,H);
 ctx.save();
 for(let j=0;j<11;j++){
  let k=.36+(j%4)*.29,s=.04+.066*(j%4);
  let xx=(j*841-p.x*s-drift*k+25400)%2491-720,yy=(j*327-p.y*s+11770)%1170-190;
  ctx.globalAlpha=.29+(j%3)*.12;
  ctx.drawImage(mist,xx,yy,730*k,134*k)
 }
 ctx.restore();
 skyWeather(p);
 // 近处的浮尘快速掠过机翼，让自由飞行中没有机殿的航段也能看出速度。
 for(let j=0;j<72;j++){
  let depth=.35+j%7*.09;
  let xx=(j*2017-p.x*depth+clock*depth*39+14120)%1750-55;
  let yy=(j*1981-p.y*depth+Math.sin(clock+j)*18+10000)%977-50;
  let len=5+j%3;
  path([point(xx,yy),point(xx+len+hero.vx*.035*depth,yy+hero.vy*.032*depth)],j%4?'#fffceac4':'#a26c395b',1.3+j%2*.9)
 }
}
function skyGuideLane(w){
 if(!w.points.some(p=>skyVisible(p,1100,759)))return;
 let line=w.points.map(skyScreen),c=w.mask&&!hearthOpen()?'#b7432d':w.hidden?'#996d2b':'#227981';
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 path(line,c+'12',w.hidden?31:72);
 path(line,c+'70',w.hidden?3:7);
 ctx.setLineDash(w.hidden?[3,30]:[20,18]);ctx.lineDashOffset=-sky.time*56;
 path(line,w.hidden?'#ffe6a9':'#fff8d7',4.5);ctx.restore();
 for(let j=1;j<line.length-1;j+=3){
  let a=line[j];
  if(a.x<-20||a.x>1620||a.y<-20||a.y>920)continue;
  skySpark(a.x,a.y,10,c,.38);skySpark(a.x,a.y,6,'#fff5c9',.38)
 }
}
function paintPalace(r,x,y,w){
 let k=skyIsland(r),t=clock+.7*r.i;
 y+=Math.sin(t*1.37)*8;
 let color=skyColours[k],done=forgeTaken(r.i);
 ctx.save();ctx.translate(x,y);ctx.scale(w/570,w/570);
 halo(0,-38,337,color+'8e');
 // 薄金环在浮岛背面转动，水瀑和云气从岛底穿过。
 ctx.save();ctx.translate(0,-25);ctx.rotate(Math.sin(t*.32)*.13);
 ellipse(0,0,229,229,'#8558249a',4);ellipse(0,0,235,235,'#fff1afc4',2);
 skyTicks(0,0,241,72,'#c88937ac',t*.084,6);
 for(let i=0;i<4;i++){
  let a=t*.084+PI/2*i;
  skySpark(247*Math.cos(a),247*Math.sin(a),20,'#ffd379',a)
 }
 ctx.restore();
 if(k===0||k===4||k===5){
  for(let j=0;j<25;j++){
   let s=(t*.76+j*.236)%1,x0=Math.cos(j*41.4)*(j%3?66:22);
   let py=137+s*257;
   path([point(x0,py),point(x0+Math.sin(j+clock)*8,py+65)],j%3?'#ffffedd3':'#8eeaf57a',j%4+1)
  }
 }
 guildPicture(ctx,'tianPalaces',k,0,0,570,576);
 halo(0,-46,128,done?'#69ffdad0':k===4?'#c775f192':'#ffe3a25e');
 ctx.globalAlpha=.61;ctx.drawImage(mist,-326+Math.sin(t*.53)*84,135,721,136);
 ctx.restore()
}
function skyDockArt(r){
 let a=skyScreen(r),k=skyIsland(r),done=forgeTaken(r.i),locked=r.i===heartForge&&!hearthOpen();
 let c=locked?'#ef7862':done?skyJade:skyColours[k];
 let talking=mode==='talk';
 if(talking){paintPalace(r,a.x+145,a.y-43,548);return}
 let large=r.seal>=0||r.i===heartForge;
 paintPalace(r,a.x,a.y,large?586:468);
 if(sky.focus)return;
 let x=a.x,y=a.y;
 for(let j=0;j<3;j++){
  let phase=(sky.time*.42+j/3)%1;
  ctx.save();ctx.globalAlpha=(1-phase)*.87;
  ellipse(x,y+51,135+137*phase,48+58*phase,c,5);ctx.restore()
 }
 skyStrip(x,y-218,large?308:253,72,r.name,35,done?skyJade:cream,'brush',large&&!done);
 let label=locked?'须集齐四方星印':done?'驻灯已亮 · F 修整':r.seal>=0?'四方星台':hasGuard(r)?forgeTrial(r)?'守兽 · 机关':'机关兽':'空中谜阵';
 skyStrip(x,y+182,268,61,label,21,c)
}
function skyHoard(h){
 let a=skyScreen(h),x=a.x,y=a.y+8*Math.sin(sky.time*1.8+h.i),done=skyCacheDone(h);
 halo(x,y,188,done?'#baffd185':'#ffe187dd');
 skyWheel(x,y+11,110,sky.time*.28,done?.42:.8);
 ctx.save();ctx.translate(x,y);ctx.rotate(-.07);
 ellipse(0,0,64,64,'#291f1df7');ellipse(0,0,60,60,done?skyJade:skyGold,4);
 textAt(done?'空':'匣',0,2,67,done?skyJade:skyGold);
 ctx.restore();
 if(!done){
  for(let j=0;j<11;j++){
   let a=j*2.3+clock,u=(j*.26+clock*.4)%1;
   skySpark(x+Math.cos(a)*91,y+51-u*170,10*(1-u),'#fff8ce',a)
  }
  skyStrip(x,y-142,221,61,'云外暗匣',29,skyGold,'brush')
 }
}
function skyRingAlert(x,y,r,u,c){
 ellipse(x,y,r,r,c+'35');ellipse(x,y,r,r,'#441817a6',5);ellipse(x,y,r,r,c,2.5);
 skyTicks(x,y,r-11,32,c+'a8',-u*.95,4);
 ellipse(x,y,r*(1-u),r*(1-u),c,3);
 ctx.beginPath();ctx.arc(x,y,r+6,-PI/2,TAU*u-PI/2);ctx.strokeStyle='#fff4b0';ctx.lineWidth=4;ctx.stroke()
}
function paintSkyTrap(h){
 let {p,e,u,on,warning,span}=h,x=p.x,y=p.y,bright=on||warning;
 let c=on?'#ff3721':warning?'#ed721e':'#267881',t=sky.time;
 if(e.type===0){
  ctx.save();ctx.setLineDash([11,12]);
  let a=skyScreen(e);path([point(a.x-e.dx*182,a.y-e.dy*182),point(a.x+e.dx*182,a.y+e.dy*182)],'#962216ac',3);ctx.restore();
  halo(x,y,111,'#ff4116be');skyWheel(x,y,span+6,t*2.61);
  ellipse(x,y,span,span,'#8f1d0ce0',3);halo(x,y,34,'#ff3100e6')
 }else if(e.type===2){
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(e.dy,e.dx));let w=e.w.width;
  for(let a of [-w,w])skyWheel(a,0,35,t*(a>0?1:-1));
  ctx.fillStyle=c+'2e';ctx.fillRect(-w,-span,w*2,span*2);
  for(let k of [-1,0,1]){
   let line=[];
   for(let i=-12;i<=12;i++)line.push(point(w*i/12,k*17+Math.sin(i*417+Math.floor(t*22))*12*(on?1:.28)));
   path(line,c,bright?7:2);if(on)path(line,'#ffe9e3',2)
  }
  ctx.restore()
 }else{
  halo(x,y,span*1.35,c+(bright?'c6':'65'));
  skyRingAlert(x,y,span,u,c);
  if(e.type===1){
   for(let j=0;j<22;j++){
    let s=(j*.37+t*1.87)%1;
    halo(x+Math.sin(48*j)*span*.58,y+span*(.57-s*1.36),8+(1-s)*(on?54:20),bright?j%2?'#ff481bee':'#ffb727ef':'#319ea4be')
   }
  }else{
   skyWheel(x,y,span*.94,t*.81,bright?.47:.26);
   ctx.save();ctx.translate(x,y);ctx.rotate(-t*2.7);
   for(let j=0;j<5;j++){
    ctx.rotate(TAU/5);
    let pts=[];
    for(let i=0;i<17;i++)pts.push(point(i*6.5*Math.cos(i*.17),i*6.5*Math.sin(i*.17)));
    path(pts,bright?'#7a1a10':'#16535a',9);path(pts,c,4)
   }
   ctx.restore()
  }
 }
 if(x>130&&x<1470&&y>191&&y<725&&dist(p,hero)<484)skyStrip(x,y-span-41,201,55,trapNames[e.type],22,bright?'#ffba97':skyJade)
}
function paintSkyEncounter(){
 let t=sky,r=t.room,q=t.puzzle;
 let k=skyIsland(r),u=t.time,deep=k===4;
 let fade=t.focus?sat(t.focus.time/.56):1;
 // 入阵后机殿退到远景，防止楼阁遮住弹幕与光路。
 ctx.save();ctx.globalAlpha=1-.66*fade;
 let a=skyScreen(r);
 paintPalace(r,mix(a.x,1342,fade),mix(a.y,445,fade),mix(515,578,fade));
 ctx.restore();
 ctx.save();ctx.globalAlpha=fade;
 let g=ctx.createLinearGradient(0,0,0,900);
 g.addColorStop(0,deep?'#23203abf':'#22526377');
 g.addColorStop(.47,q?(deep?'#24194dbb':'#082f46b5'):'#fff6df0d');
 g.addColorStop(1,deep?'#281343cf':'#23445660');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 if(q){
  ctx.save();ctx.globalAlpha=.16;
  ctx.translate(789,432);ctx.rotate(-u*.047);
  ctx.drawImage(imgs.starDeck,-450,-450,900,900);
  ctx.restore();
  for(let i=0;i<58;i++){
   let r=(i*713)%367+78,angle=i*34+u*.046;
   skySpark(798+Math.cos(angle)*r*1.7,438+Math.sin(angle)*r*.75,2.4+1.2*Math.sin(u*3.2+i),'#ffe399c6',angle)
  }
  skyTicks(800,432,392,128,'#ffdca263',u*.076,4)
 }else{
  skyWheel(37,451,250,u*.18,.16);
  skyWheel(1516,696,175,-u*.23,.17);
  ctx.globalAlpha*=.54;ctx.drawImage(mist,-369+135*Math.cos(clock*.33),503,888,226)
 }
 ctx.restore();
 if(t.interlude)paintGateOpening();
 if(q)paintRuneBoard(q);
 for(let a of t.alarms){
  let f=sat(a.age/a.wait);
  skyRingAlert(a.x,a.y,a.r,f,a.type==='fire'?'#d93213':'#a134ca');
  skySpark(a.x,a.y,29-f*11,cream,clock*3);
  if(a.fired)halo(a.x,a.y,a.r*1.4,a.type==='fire'?'#ff4814dc':'#efa2ffcf')
 }
}
function paintSkyForge(){
 let t=sky;
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 paintCloudSea();
 if(mode==='talk')skyDockArt(t.nearest);
 else if(t.room)paintSkyEncounter();
 else{
  for(let w of forgeWays)skyGuideLane(w);
  for(let r of forgeRooms)if(skyVisible(r))skyDockArt(r);
  for(let h of forgeNiches)if(skyVisible(h))skyHoard(h);
  for(let h of t.hazards)paintSkyTrap(h)
 }
 ctx.restore()
}
function drawSkyBeast(m,w){
 let k=m.automaton,c=skyColours[k],a=m.wingAge,dir=m.dir;
 let x=m.x,y=m.y+Math.sin(a*4.2)*5;
 if(m.shield)w=204;
 ctx.save();ctx.translate(x,y);
 let pulse=Math.sin(a*5.2);
 halo(0,0,w*.65,c+'95');
 if(m.warden){
  ctx.save();ctx.rotate(-a*.67);
  skyTicks(0,0,w*.38,32,c+'c9',0,4);
  for(let i=0;i<4;i++){
   ctx.rotate(PI/2);
   ctx.beginPath();ctx.arc(0,0,w*.47,.28,1.3);ctx.strokeStyle=c;ctx.lineWidth=3.1;ctx.stroke()
  }
  ctx.restore()
 }
 if(m.dive||m.wind>0||m.fury||m.awakened){
  let r=m.dive?221:91;
  for(let j=-3;j<=3;j++){
   let s=Math.cos(a*15+j);
   path([point(0,j*15),point(dir*r*(.8+s*.24),j*15+s*6)],c+'b8',4)
  }
  halo(-dir*w*.26,-6,57+13*pulse,m.wind?'#ff521fe0':c+'d6')
 }
 // 蝉与朱雀各有抬翅、平展、收翅三帧。通过身体锚点保持飞行平稳。
 ctx.save();ctx.scale(dir,1);ctx.rotate(-dir*m.pitch);
 if(m.hit>.05)ctx.filter='brightness(1.65) saturate(.45)';
 if(k===5||k===3){
  let f=[0,1,2,1][Math.floor(a*(k===5?15:8))%4];
  let idx=f+(k===5?0:3),r=poses.tianFlap[idx],scale=w/496;
  let x0=k===5?[186,184,185][f]:[190,187,184][f];
  let y0=k===5?246:287;
  ctx.drawImage(imgs.tianFlap,...r,-x0*scale,-y0*scale,r[2]*scale,r[3]*scale)
 }else{
  let phase=Math.sin(a*(k===2?8:4));
  ctx.translate(-w*.04,phase*3);ctx.scale(1+phase*.033,1-phase*.037);
  spiritSprite('tianBeasts',k,0,0,w,1,.058*phase)
 }
 ctx.restore();
 if(m.shield){
  ellipse(0,0,112,104,'#6644f647');
  ellipse(0,0,112,104,'#f4e2ff',2.6);
  skyTicks(0,0,108,32,'#fbd4ff',a*.61);
  if(m.sealed)skyStrip(0,0,105,67,'封',34,cream,'brush',true)
 }
 ctx.restore()
}
// 四角空域有各自的风物。以距离过渡，横跨两座机殿时不会忽然换天色。
function skyWeather(p){
 let x=sat(Math.abs(p.x)/4000),y=sat(Math.abs(p.y)/3000);
 let k=(p.x<0?0:1)+(p.y<0?0:2),a=clock;
 let strength=x*y;
 if(sky.room?.i===heartForge){strength=1;k=4}
 if(!strength)return;
 ctx.save();ctx.globalAlpha=strength;
 let tint=ctx.createLinearGradient(0,0,0,900);
 tint.addColorStop(0,['#3c71c956','#1daa803e','#b474263a','#ec633356','#56388973'][k]);
 tint.addColorStop(1,['#d2f1ff57','#93ecd53d','#ffcb6754','#ed80494d','#956ab741'][k]);
 ctx.fillStyle=tint;ctx.fillRect(0,0,W,H);
 for(let i=0;i<39;i++){
  let v=.36+i%7*.12;
  let xx=(i*571+20000-p.x*v-a*37*v+Math.sin(i+a)*17)%1680-40;
  let yy=(i*357+22000-p.y*v+(k===3?-83:53)*a*v)%980-40;
  if(k===0||k===4){
   let r=1+v*3.6;
   skySpark(xx,yy,r,k===0?'#ffffff':'#fbdb99',i+a*.32);
   if(i%3===1)halo(xx,yy,12,k===0?'#ffffffda':'#dda6ffd7')
  }else if(k===3){
   halo(xx,yy,13*v,'#ff7439ed');ellipse(xx,yy,2.9*v,4.7*v,'#fff2b3')
  }else{
   ctx.save();ctx.translate(xx,yy);ctx.rotate(a*v+i);ctx.scale(v,.5+Math.cos(i+a)*.36);
   ctx.beginPath();ctx.moveTo(10,0);ctx.quadraticCurveTo(2,-12,-15,3);ctx.quadraticCurveTo(4,11,10,0);
   ctx.fillStyle=k===1?'#1c816fb3':'#d186279e';ctx.fill();ctx.restore()
  }
 }
 ctx.restore()
}
function paintGateOpening(){
 let t=sky,open=!!t.victory;
 let u=open?sat(((t.room.i===heartForge?3:2.43)-t.victory)/.95):1-t.interlude/1.44;
 let radius=open?156+u*52:60+u*288;
 let c=skyColours[skyIsland(t.room)];
 ctx.save();ctx.translate(800,409);
 ctx.globalAlpha=open?sat(u*3):Math.sin(u*PI);
 halo(0,0,radius*2.7,c+'e6');
 for(let j=0;j<45;j++){
  let angle=TAU*j/45+u*.41,ss=radius*(.97+(j%7)*.06);
  let v=point(Math.cos(angle),Math.sin(angle));
  path([point(v.x*radius*.2,v.y*radius*.2),point(v.x*ss,v.y*ss)],j%2?'#fffbe075':c+'81',j%3+2)
 }
 skyWheel(0,0,radius,clock*.36+u*1.81);
 skyTicks(0,0,radius+8,48,skyGold,-clock*.25);
 if(open){
  let k=skyIsland(t.room);
  ellipse(0,0,radius*.75,radius*.75,'#10222aea');
  ellipse(0,0,radius*.72,radius*.72,'#eeba64',4);
  halo(0,0,radius*.81,c+'bf');
  let seal=t.room.seal>=0;
  guildPicture(ctx,seal?'tianBeasts':'tianPalaces',k,0,-8+Math.sin(clock*3)*6,radius*1.39,radius*1.25);
  for(let i=0;i<17;i++){
   let a=i*TAU/17+clock*.45,h=radius*(.72+.3*(.5+.5*Math.sin(clock*2+i)));
   skySpark(Math.cos(a)*h,Math.sin(a)*h,7+Math.sin(i+clock*3)*5,'#fff2bd',clock*.83)
  }
 }
 ctx.restore()
}
