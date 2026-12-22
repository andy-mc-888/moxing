// 远景随高度缓移。山壁、石道、阶梯和植被只绘制在镜头附近的地形块上。
const landTiles=new Map(),tileSpan=880;
const ridgeBackdrop=n=>[imgs.jadeWall,imgs.redWall,imgs.snowWall][n];
let bankArt;
function ridgeSprites(){
 if(bankArt)return;
 let src=imgs.verges,c=document.createElement('canvas');
 c.width=src.width;c.height=src.height;
 let g=c.getContext('2d');g.drawImage(src,0,0);
 let pic=g.getImageData(0,0,c.width,c.height),data=pic.data;
 // 将纸底作为透明色，在有积雪的树丛上保留青灰色笔触。
 for(let k=0;k<data.length;k+=4)data[k+3]*=sat((249-Math.min(data[k],data[k+1],data[k+2]))/36);
 g.putImageData(pic,0,0);bankArt=c;
 poses.rocksFall=[[0,0,509,509],[518,0,499,502],[1039,0,497,511],[0,514,509,510],[515,511,497,513],[1030,514,506,510]]
}
function rockProp(g,sheet,i,x,y,w,h,flip=1){
 let crop=sheet==='verges'?[512*(i%3),512*Math.floor(i/3),512,512]:poses[sheet][i];
 g.save();g.translate(x,y);g.scale(flip,1);
 g.drawImage(sheet==='verges'?bankArt:imgs[sheet],...crop,-w/2,-h/2,w,h);
 g.restore()
}
function escarpment(g,e){
 let {a,b,r,id}=e,region=Math.floor(a.i/6);
 const rand=ridgeRandom((id+13)*3931);
 let x=mix(a.x,b.x,.5),y=mix(a.y,b.y,.5);
 // 下坡一侧露出高低参差的岩面，崖下的位置保留云海。
 let p=point(x,y+(r+44)/ridgeY);
 if(ridgeFoot(p,true)?.gap<5)return;
 let wide=339+rand()*254,high=370+rand()*286;
 rockProp(g,'rocksFall',region,p.x,p.y+high*.24,wide,high,rand()>.5?1:-1)
}
function ridgeRim(g,e){
 let {a,b,r,id}=e,region=Math.floor(a.i/6);
 const rand=ridgeRandom((id+17)*2573);
 let count=r>275?23:8;
 for(let j=0;j<count;j++){
  let t=rand(),angle=rand()*TAU,d=r+38+rand()*21;
  let x=mix(a.x,b.x,t)+Math.cos(angle)*d,y=mix(a.y,b.y,t)+Math.sin(angle)*d/ridgeY;
  let gap=ridgeFoot({x,y},true)?.gap;
  if(gap<23||gap>74)continue;
  let w=94+rand()*144,z=rand();
  if(z<.23&&j<5){
   let h=w*(.9+rand()*.43);
   rockProp(g,'wildprops',region,x,y-h*.36,w,h,id%2?1:-1)
  }else if(z>.81){
   rockProp(g,'crags',[0,2,1][region],x,y-16,w*1.14,w*.69,id%2?1:-1)
  }else{
   let index=region===0&&z<.34?4:region;
   rockProp(g,'verges',index,x,y-w*.05,w,w*.83,id%2?-1:1)
  }
 }
}
// 同一节点的前后两段共用法线，弯道两侧按扇形铺板，避免急弯处悬空。
function pavingDetail(g,e,stone){
 let {a,b,r,id,way}=e,dx=b.x-a.x,dy=(b.y-a.y)*ridgeY;
 let len=Math.hypot(dx,dy);
 let bridge=way.kind==='bypass'&&Math.abs(a.x-way.owner.base.x)>2190||
  way.kind==='pass'&&Math.abs(a.x-way.chain[0].x)>3170&&Math.abs(a.x-way.chain.at(-1).x)>3170;
 if(bridge&&r>194)return;
 if(!bridge&&(r>249||Math.abs(dy)<len*.58||way.kind==='pass'))return;
 const rand=ridgeRandom((id+11)*3097);
 let k=e.index;
 function normal(p,q){
  let x=q.x-p.x,y=(q.y-p.y)*ridgeY;
  let m=(bridge?116:89)/Math.hypot(x,y);
  return point(-y*m,x*m)
 }
 let na=normal(way.chain[k-1]||a,b),nb=normal(a,way.chain[k+2]||b);
 function rail(t,side){
  return point(a.x+dx*t+mix(na.x,nb.x,t)*side,a.y*ridgeY+dy*t+mix(na.y,nb.y,t)*side)
 }
 function plank(t,u,half,color){
  path([rail(t,-half),rail(t,half),rail(u,half),rail(u,-half)],color,1,true,true,g)
 }
 let n=Math.max(1,Math.round(len/(bridge?25:35)));
 g.save();g.lineJoin='round';g.lineCap='round';
 for(let j=0;j<n;j++){
  let half=bridge?1:.91+rand()*.14,t=j/n,u=(j+1)/n;
  plank(t,u,half,bridge?'#472817':'#655340');
  plank(t,u-.11/n,half,bridge?['#905832','#b27948','#8c5636'][Math.floor(rand()*3)]:'#b4a187');
  g.globalAlpha=bridge?.23:.52;plank(t,u-.11/n,half,stone);g.globalAlpha=1;
  plank(t,t+.1/n,half,'#fff1ca87');
  if(bridge)for(let side of [-1,1]){
   let p=rail((t+u)/2,side*.86);ellipse(p.x,p.y,3,3,'#3e2c1e',0,g)
  }
 }
 if(bridge)for(let side of [-1,1]){
  let p=rail(0,side),q=rail(1,side);
  path([p,q],'#51301e',15,false,false,g);path([p,q],'#dcad6b',5,false,false,g);
  ellipse(p.x,p.y,12,12,'#4f3521',0,g);ellipse(p.x,p.y,7,7,'#b68853',0,g)
 }
 g.restore()
}
function landTile(ix,iy){
 let key=ix+':'+iy;
 if(landTiles.has(key))return landTiles.get(key);
 let tile=document.createElement('canvas');tile.width=tile.height=tileSpan+4;
 let g=tile.getContext('2d'),x0=ix*tileSpan-2,y0=iy*tileSpan-2;
 g.translate(-x0,-y0);g.lineCap='round';
 let strips=trailSections.filter(e=>e.a.x>x0-e.r-490&&e.a.x<x0+tileSpan+e.r+490&&e.a.y>y0-e.r-690&&e.a.y<y0+tileSpan+e.r+460);
 for(let e of strips)escarpment(g,e);
 g.save();g.scale(1,1/ridgeY);
 function trace(e,width,dy,c){
  g.lineWidth=width*2;g.strokeStyle=c;g.beginPath();g.moveTo(e.a.x,e.a.y*ridgeY+dy);g.lineTo(e.b.x,e.b.y*ridgeY+dy);g.stroke()
 }
 let stone=g.createPattern(imgs.paving,'repeat'),soil=g.createPattern(imgs.soil,'repeat');
 stone.setTransform(new DOMMatrix().scale(.29,.33));soil.setTransform(new DOMMatrix().scale(.68,.95));
 for(let [w,y,c] of [[34,59,'#4e4f40'],[42,35,'#706548'],[46,7,'#555d3d'],[36,1,soil],[11,0,stone]]){
  for(let e of strips)trace(e,e.r+w,y,c)
 }
 // 山径中央被脚步磨平，石阶和栈板保留清楚的行进方向。
 g.globalAlpha=.81;
 for(let e of strips)trace(e,e.r*.72,0,soil);
 g.globalAlpha=1;
 for(let e of strips)pavingDetail(g,e,stone);
 g.restore();
 g.save();g.globalCompositeOperation='source-atop';
 let tint=g.createLinearGradient(0,0,0,13500);
 tint.addColorStop(0,'#e1f4ffa9');tint.addColorStop(.16,'#cfe5ee7a');tint.addColorStop(.37,'#c76c221f');tint.addColorStop(.8,'#99521a18');tint.addColorStop(1,'#90974517');
 g.fillStyle=tint;g.fillRect(x0,y0,tileSpan+4,tileSpan+4);g.restore();
 for(let e of strips)ridgeRim(g,e);
 if(landTiles.size>=20)landTiles.delete(landTiles.keys().next().value);
 landTiles.set(key,tile);return tile
}
function farRidge(d){
 // 每个山谷取远景的一整幅。跨山途中平滑换景，镜头中始终保留一个连续的山谷。
 const size=2580,span=8380;
 let col=Math.floor(runner.x/span),along=(runner.x-col*span)/span;
 let zone=sat((runner.y-900)/2650)+sat((runner.y-10300)/2020);
 function draw(layer,opacity){
  let y=-80-sat((runner.y-(11700-layer*9200))/8500)*(size-H-150);
  function valley(j,alpha){
   let x=(W-size)*.5-(runner.x-span*j)*.087;
   ctx.save();ctx.globalAlpha=alpha;
   if(j%2){ctx.translate(W,0);ctx.scale(-1,1);x=W-size-x}
   ctx.drawImage(ridgeBackdrop(layer),x,y,size,size);ctx.restore()
  }
  let transition=sat((along-.355)/.29);
  if(transition<1)valley(col,opacity);
  if(transition>0)valley(col+1,opacity*transition)
 }
 draw(2-Math.floor(zone),1);
 if(zone%1)draw(1-Math.floor(zone),zone%1);
 ctx.fillStyle='#e6eee429';ctx.fillRect(0,0,W,H);
 ctx.save();ctx.globalAlpha=.10+d.trail.rise*.22;ctx.drawImage(imgs.shancloud,0,0,W,H);ctx.restore()
}
function ridgeLandmarks(d){
 for(let s of summits){
  let i=s.i,side=i%2?-1:1;
  if(inRange(s.base,1380,990)){
   let {x,y}=s.base;
   rockProp(ctx,'wildprops',3,x-side*142,y-192,310,302);
   sign(x-side*142,y-243,mountainNames[i],176,true);
   for(let e of passes){
    if(!e.across||e.i!==i&&e.j!==i)continue;
    let from=e.i===i,p=from?e.chain[7]:e.chain.at(-8),j=from?e.j:e.i;
    let dir=p.x>x?' →':' ←';
    sign(p.x,p.y-79,mountainNames[j]+dir,184)
   }
  }
  if(inRange(s.gate,1340,906)){
   let x=s.gate.x,y=s.gate.y;
   rockProp(ctx,'wildprops',3,x,y-124,279,271);sign(x,y-286,'山门 · '+peakNames[i],218)
  }
  if(inRange(s.rest,1430,949)){
   let p=s.restPlace,q=s.pavilion;
   rockProp(ctx,'wildprops',4,q.x,q.y-104,274,273);
   glowRing(p,49,true);sign(q.x,q.y-245,'歇脚亭',149)
  }
  if(inRange(s.peak,1520,1100)){
   let p=s.summitMark;
   // 石碑旁的风口留给过山道，峭壁沿峰台两侧起伏。
   for(let j=0;j<16;j++){
    let a=(j+1)*TAU/19+1.33;
    let x=s.peak.x+521*Math.cos(a),y=s.peak.y+391*Math.sin(a);
    if(ridgeFoot({x,y},true)?.gap<12)continue;
    let w=143+48*Math.sin(i+j*4.2);
    rockProp(ctx,'verges',Math.floor(i/6),x,y-16,w,w*.85,j%2?-1:1);
    if(j===2||j===12)rockProp(ctx,'wildprops',Math.floor(i/6),x,y-113,251,252,side)
   }
   rockProp(ctx,'verges',3,p.x+side*198,p.y-32,201,230);
   sign(p.x+side*198,p.y-167,peakNames[i]+' · '+summitHeight[i]+' 米',274,true)
  }
  if(inRange(s.fall,1550,1100)){
   let x=s.fall.x+side*558,y=s.fall.y;
   rockProp(ctx,'rocksFall',3,x,y-48,645,834,side);
   for(let j=0;j<36;j++){
    let u=(clock*1.16+j*.357)%1;
    ellipse(x+side*26+Math.sin(j*29)*53,y-240+u*431,1+j%3,10+Math.sin(j)*6,'#f9ffff86')
   }
   for(let j=0;j<11;j++)halo(x-180+38*j,y+237+34*Math.sin(j+clock),106,'#eafaff5e');
   sign(s.fall.x,s.fall.y-205,'飞瀑栈道',174)
  }
  if(inRange(s.tip,1150,795)&&!(guild.chests&(1<<i))){
   let p=s.tip;
   halo(p.x,p.y-39,110+12*Math.sin(clock*5),'#ffd55edb');
   spiritSprite('wildprops',5,p.x,p.y-45,121);
   for(let j=0;j<7;j++)ellipse(p.x+47*Math.sin(j*6.9),p.y-120*((clock*.54+j*.143)%1),3,5,'#fffbb7')
  }
 }
}
function drawTrailRoute(t){
 if(!t.goal)return;
 let a=runner,skip=47+clock*63%71;
 for(let b of t.route){
  let len=dist(a,b),v=unit(a,b);
  if(!inRange(a,1280,820))break;
  for(;skip<len;skip+=71){
   let x=a.x+v.x*skip,y=a.y+v.y*skip;
   ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(v.y,v.x));
   let arrow=[point(-7,-9),point(5,0),point(-7,9)];
   path(arrow,'#864817',9);path(arrow,'#ffe579',5);ctx.restore()
  }
  skip-=len;a=b
 }
}
function backdropRidge(d){
 ridgeSprites();farRidge(d);
 let cam=camera,zoom=cam.z;
 ctx.save();ctx.scale(zoom,zoom);ctx.translate(-cam.x,-cam.y);
 for(let s of summits)if(inRange(s.peak,1980,1420)){
  let side=s.i%2?-1:1;
  rockProp(ctx,'rocksFall',s.i%3===2?5:4,s.peak.x-side*671,s.peak.y-80,765,767,side)
 }
 const x1=Math.floor(cam.x/tileSpan),y1=Math.floor(cam.y/tileSpan);
 for(let i=x1;i<=Math.floor((cam.x+W/zoom)/tileSpan);i++)for(let j=y1;j<=Math.floor((cam.y+H/zoom)/tileSpan);j++){
  ctx.drawImage(landTile(i,j),2,2,tileSpan,tileSpan,i*tileSpan,j*tileSpan,tileSpan,tileSpan)
 }
 for(let a of d.trail.here.waymarks)if(inRange(a.p,1170,799))drawWaymark(a,1.07);
 ridgeLandmarks(d);drawTrailRoute(d.trail);duelScene();ctx.restore();
 for(let j=0;j<50;j++){
  let x=(1573*j+clock*41-cam.x*.28+56000)%1710-58,y=(j*541+clock*45-cam.y*.33+21010)%977-45;
  ctx.save();ctx.translate(x+20*Math.sin(clock+7*j),y);ctx.rotate(j+clock*.8);
  ellipse(0,0,j%5+2,2,['#a8833777','#a73919b0','#ffffffcc'][d.level]);ctx.restore()
 }
}
function paintRange(d){
 let z=.82;
 camera={z,x:runner.x-800/z,y:runner.y-488/z};
 backdropRidge(d);showApparitions();duelHud();miniRidge(d);
 ctx.drawImage(black,434,678,732,71);textAt(trailHint(d),800,714,23,'#fcebc4','center','serif');
 paintWayArrival()
}
