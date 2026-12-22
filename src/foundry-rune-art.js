// 阵法直接绘在空域里。阵眼的交互半径、光路与高亮共用同一份节点数据。
function runeCord(a,b,c,lit=false){
 path([a,b],'#152129ab',lit?10:6);
 path([a,b],c,lit?5:2.4);
 if(lit)path([a,b],'#fff8d6',1.7)
}
function runeDisk(r,c,spin,glow){
 halo(0,0,r*1.8,c+(glow?'b4':'50'));
 ellipse(0,0,r+5,r+5,'#152228');
 ellipse(0,0,r+3,r+3,'#fcd494',2.4);
 let shade=ctx.createRadialGradient(-8,-14,1,0,0,r);
 shade.addColorStop(0,glow?'#27585a':'#2e3e47');shade.addColorStop(1,'#081b28');
 ellipse(0,0,r,r,shade);ellipse(0,0,r-4,r-4,c,2);
 skyTicks(0,0,r*.78,24,glow?skyGold:'#b79359',spin,3);
 for(let i=0;i<4;i++){
  let a=spin+PI*i*.5,x=Math.cos(a)*r,y=Math.sin(a)*r;
  ellipse(x,y,5,5,'#62391d');ellipse(x-1,y-1,3.8,3.8,skyGold)
 }
}
function runeBeam(q){
 let o=q.source,g=q.finish,phase=q.age;
 for(let i=1;i<q.ray.length;i++){
  let a=q.ray[i-1],b=q.ray[i],len=dist(a,b),c=q.lit?skyJade:'#ffbb34';
  path([a,b],c+'3c',32);path([a,b],c+'ab',16);
  path([a,b],c,9);path([a,b],'#fffde1',3);
  for(let j=phase*263%98;j<len;j+=98){
   let x=mix(a.x,b.x,j/len),y=mix(a.y,b.y,j/len);
   halo(x,y,17,'#fff5acd8');skySpark(x,y,8,'#ffffe8',.58)
  }
 }
 ctx.save();ctx.translate(o.x,o.y);
 skyWheel(0,0,71,-phase*.43);runeDisk(41,skyGold,-phase*.25,true);
 halo(0,0,50,'#ffb343f1');skySpark(0,0,31,'#fffbd3',phase*.48);
 ctx.restore();
 ctx.save();ctx.translate(g.x,g.y);
 let r=44+2*Math.sin(phase*4);
 halo(0,0,87,'#85ffd86e');ellipse(0,0,r,r,'#76ffe5');
 ellipse(0,0,r-2,r-2,'#076866',5);
 ellipse(0,0,r-11,r-11,'#042e3c');
 skyTicks(0,0,r+5,24,'#7bffe1',-phase*.29);
 for(let i=0;i<4;i++){
  let a=phase*.6+PI*i*.5;
  skySpark(Math.cos(a)*r,Math.sin(a)*r,9,cream,a)
 }
 if(q.lit){halo(0,0,142,'#9effedef');skySpark(0,0,42,'#ffffff',phase*2)}
 else textAt('环',0,2,36,skyJade);
 ctx.restore();
 if(sky.room.i===entranceForge){
  skyStrip(o.x,o.y+98,170,56,'光源',25,skyGold,'brush');
  skyStrip(g.x+142,g.y,174,56,'青玉环',25,skyJade,'brush');
  skyStrip(q.nodes[0].x+145,q.nodes[0].y,180,58,'转动铜镜',25,cream,'brush')
 }
}
function mirrorFace(q,i){
 let active=q.visited.includes(i);
 runeDisk(44,active?skyGold:'#d2bf91',q.age*.25,active);
 let spin=q.flash&&q.echo===i?(q.faces[i]?-1:1)*q.flash/.22:0;
 ctx.rotate((q.faces[i] ? PI/4 : -PI/4)+spin*PI/2);
 ctx.lineCap='round';
 let a=point(-40,0),b=point(40,0);
 path([a,b],'#522f14',24);path([a,b],'#ffda86',18);path([a,b],'#087681',12);
 path([a,b],'#a3fff9',7);path([point(-34,-3),point(34,-3)],'#ffffff',3);
 for(let n of [a,b]){ellipse(n.x,0,9,9,'#986125');ellipse(n.x-1,-1,6,6,'#ffecac')}
}
function runeGalaxy(q){
 let near=nearestRune(q);
 for(let j=0;j<9;j++){
  for(let k of [j+1,j+3]){
   if(k>=9||k===j+1&&j%3===2)continue;
   let on=!!(q.pattern&1<<j)&&!!(q.pattern&1<<k);
   runeCord(q.nodes[j],q.nodes[k],on?'#78fee5':'#a4b3afad',on)
  }
 }
 if(near>=0){
  q.nodes.forEach((p,i)=>{
   if(i!==near&&q.masks[near]&1<<i){
    ctx.save();ctx.setLineDash([4,10]);ctx.lineDashOffset=-q.age*38;
    ellipse(p.x,p.y,62,62,'#fce7a7',2.4);ctx.restore()
   }
  })
 }
}
function starFace(q,i){
 let lit=q.pattern&1<<i,ripple=q.flash&&q.masks[q.echo]&1<<i?q.flash:0;
 runeDisk(39,lit?skyJade:'#b99d6c',q.age*(lit?.32:-.16),lit);
 if(ripple)ellipse(0,0,53+(.34-ripple)*82,53+(.34-ripple)*82,skyGold,2);
 if(lit){
  halo(0,0,52,'#45ffdfec');
  skySpark(0,0,21,'#36ffdf',.79);skySpark(0,0,25+2*Math.sin(i+4*q.age),'#fffede')
 }else{
  ellipse(0,0,20,20,'#081521');ellipse(0,0,19,19,'#947e5c',1.6);
  skySpark(0,0,12,'#9d9472')
 }
}
function runeBells(q){
 let positions=[point(89,213),...q.nodes.map(p=>point(p.x,p.y-105)),point(1511,213)];
 for(let i=1;i<positions.length;i++){
  let a=positions[i-1],b=positions[i];
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2+102,b.x,b.y);
  ctx.strokeStyle='#462f21';ctx.lineWidth=7;ctx.stroke();
  ctx.strokeStyle='#ddb277';ctx.lineWidth=3;ctx.stroke()
 }
 let n=q.tune.length;
 for(let i=0;i<n;i++){
  let x=800+(i-(n-1)/2)*70,y=606;
  let heard=q.playback!=null&&i<q.playback;
  let known=i<q.cursor||heard||q.done;
  ellipse(x,y,25,25,'#142632f5');ellipse(x,y,24,24,known?skyGold:'#b19d75',2);
  textAt(known?bellScale[q.tune[i]]:'·',x,y+1,known?29:25,i<q.cursor?skyJade:cream)
 }
}
function bellFace(q,i){
 let struck=q.flash>0&&q.echo===i,tilt=struck?.19*Math.sin(q.flash*19)*q.flash/.51:0;
 let c=struck?skyGold:'#b98139';
 ctx.save();ctx.translate(0,-105);
 skyWheel(0,0,26,q.age*.5);ctx.rotate(tilt);
 path([point(0,0),point(0,51)],'#714225',8);path([point(-1,0),point(-1,51)],skyGold,2);
 ctx.translate(0,105);
 if(struck){halo(0,0,148,'#ffd842df');skyTicks(0,0,82,32,'#fff5b2',q.age*.49)}
 ellipse(0,-55,12,17,'#533a21',9);ellipse(0,-55,12,17,skyGold,3);
 let metal=ctx.createLinearGradient(-66,0,66,0);
 ['#623217','#cd8644','#ffe6a4','#c58041','#673619','#d48a3d'].forEach((v,j)=>metal.addColorStop(j/5,v));
 ctx.beginPath();ctx.moveTo(-61,40);ctx.bezierCurveTo(-28,18,-57,-54,0,-55);
 ctx.bezierCurveTo(57,-54,28,18,61,40);ctx.closePath();ctx.fillStyle=metal;ctx.fill();
 ctx.lineWidth=5;ctx.strokeStyle='#4f2e18';ctx.stroke();
 for(let y of [-30,24,31]){
  let w=y<0?33:48;
  path([point(-w,y),point(0,y-4),point(w,y)],'#754520',5);
  path([point(-w,y+1.5),point(0,y-2),point(w,y+1.5)],skyGold,2)
 }
 ellipse(0,41,61,11,'#63371d');ellipse(0,41,59,10,c,4);
 ellipse(0,46,12,13,c);ellipse(0,47,10,11,skyGold,2);
 ellipse(0,-5,27,27,struck?'#ac2a16':'#172e2e');ellipse(0,-5,26,26,'#f3c87a',2);
 textAt(bellScale[i],0,-2,38,struck?'#fffac6':cream);
 ctx.restore()
}
function runeWeave(q){
 for(let [a,b] of q.links){
  let bad=inkClash(q,a,b),lit=q.inks[a]>=0&&q.inks[b]>=0;
  runeCord(q.nodes[a],q.nodes[b],bad?'#ff301f':lit?skyJade:'#f4d796bc',lit&&!bad);
  if(bad){
   path([q.nodes[a],q.nodes[b]],'#f53025',8);
   let x=(q.nodes[a].x+q.nodes[b].x)/2,y=(q.nodes[a].y+q.nodes[b].y)/2;
   ellipse(x,y,17,17,'#b02112');textAt('×',x,y+1,27,'#fff6d7','center','serif')
  }
 }
}
function elementFace(q,i){
 let k=q.inks[i],c=tones[k]||skyGold;
 runeDisk(52,c,q.age*.23,k>=0);
 if(k>=0){
  ellipse(0,0,36,36,colors[k]);ellipse(0,0,35,35,c,2);
  halo(0,-13,31,c+'90');textAt(elements[k],0,3,46,cream)
 }else{
  ellipse(0,0,19,19,'#f5dfbfcf',2);skySpark(0,0,8,skyGold)
 }
 if(q.flash>0&&i===q.echo){
  let u=1-q.flash/.48;
  ctx.save();ctx.globalAlpha=1-u;
  ellipse(0,0,43+u*103,43+u*103,c,6);
  for(let [a,b] of q.links){
   if(a!==i&&b!==i)continue;
   let from=q.nodes[i],to=q.nodes[i===a?b:a],x=(to.x-from.x)*u,y=(to.y-from.y)*u;
   halo(x,y,42,c+'f9');skySpark(x,y,17,cream)
  }
  ctx.restore()
 }
 if(i<2){
  for(let dir of [-1,1]){
   ellipse(dir*51,0,12,12,'#6e4930');ellipse(dir*51-1,-1,9,9,'#ffd889');ellipse(dir*51,-1,6,6,'#a26532',2)
  }
  skyStrip(0,88,128,51,'固定',22,skyGold,'brush')
 }
}
function runeCompass(q){
 path(q.nodes,'#deb58294',3,true);
 for(let [i,n] of q.nodes.entries()){
  let ok=q.plates[i]===compassOrder[i];
  runeCord(n,forgeCenter,ok?skyJade:'#dba8ff',ok);
  let x=n.x+(i===1?163:i===3?-163:i===2?-163:163),y=n.y;
  skyStrip(x,y,194,63,cardinal[i]+' · '+skySchools[compassOrder[i]],26,ok?skyJade:skyGold,'brush')
 }
}
function compassFace(q,i){
 let k=q.plates[i],ok=k===compassOrder[i];
 runeDisk(61,ok?skyJade:skyColours[k],q.age*.21,ok);
 guildPicture(ctx,'tianBeasts',k,0,-5,98,89);
 skyStrip(0,47,124,49,skySchools[k],24,ok?skyJade:cream,'brush');
 if(i===q.first){
  ellipse(0,0,76,76,skyGold,4);skyTicks(0,0,80,24,skyGold,-q.age*.67)
 }
}
function paintRuneBoard(q){
 ctx.save();ctx.globalAlpha=sat(q.age*3.7);ctx.lineCap='round';
 if(q.kind==='beam')runeBeam(q);
 if(q.kind==='stars')runeGalaxy(q);
 if(q.kind==='bells')runeBells(q);
 if(q.kind==='ink')runeWeave(q);
 if(q.kind==='compass')runeCompass(q);
 let paint={beam:mirrorFace,stars:starFace,bells:bellFace,ink:elementFace,compass:compassFace}[q.kind];
 for(let [i,n] of q.nodes.entries()){
  ctx.save();ctx.translate(n.x,n.y);
  if(q.swap?.includes(i)&&q.flash>0){
   let u=q.flash/.42,s=u*u*(3-2*u),other=q.nodes[q.swap.find(j=>j!==i)];
   let v=unit(n,other),curve=Math.sin(PI*s)*124;
   ctx.translate((other.x-n.x)*s-v.y*curve,(other.y-n.y)*s+v.x*curve);
   halo(0,0,110,'#f7ce6ac1')
  }
  if(q.done){halo(0,0,157,skyJade+'a8');skyTicks(0,0,80+(1-q.done)*43,35,skyJade,q.age)}
  paint(q,i);ctx.restore()
 }
 ctx.restore()
}
// 战机飞到阵眼上方时，在机翼前保留一枚小标记，防止镜面和星印被机体挡住。
function runeFocus(q){
 if(q.done)return;
 let i=nearestRune(q);
 for(let j of new Set([i,q.hint,q.flyTo])){
  if(j<0)continue;
  let p=q.nodes[j],hint=q.hint===j,x=p.x,y=p.y;
  let c=hint?skyGold:skyJade,r=(q.kind==='compass'?84:69)+3*Math.sin(q.age*4);
  ctx.save();ctx.translate(x,y);
  if(hint){
   ellipse(0,0,r+5,r+5,'#ffc248',4);halo(0,-r,38,'#ffe54bf2');
   skySpark(0,-r-2,17,'#fffde0',q.age)
  }
  if(q.flyTo===j){ctx.save();ctx.setLineDash([6,8]);ctx.lineDashOffset=-q.age*41;path([point(hero.x-x,hero.y-y),point(0,0)],c,3);ctx.restore()}
  ctx.rotate(-q.age*.86);
  for(let a=0;a<4;a++){
   ctx.rotate(PI/2);ctx.beginPath();ctx.arc(0,0,r,0,.73);
   ctx.lineWidth=6;ctx.strokeStyle='#153537bb';ctx.stroke();ctx.lineWidth=3;ctx.strokeStyle=c;ctx.stroke()
  }
  ctx.restore()
 }
 if(i>=0&&q.playback==null&&dist(hero,q.nodes[i])<88){
  let p=q.nodes[i],k=q.kind;
  let value=k==='stars'?(q.pattern&1<<i?'明':'暗'):k==='bells'?bellScale[i]:
   k==='compass'?skySchools[q.plates[i]]:k==='ink'?elements[q.inks[i]]||'空':q.faces[i]?'＼':'／';
  let w=k==='compass'?89:55;
  let x=p.x+(hero.x>p.x?-86:86),y=p.y+(hero.y>p.y?-42:42);
  ctx.save();ctx.translate(x,y);
  ellipse(0,0,w/2,23,'#0e252cee');ellipse(0,0,w/2,23,skyGold,2);textAt(value,0,1,24,cream);ctx.restore()
 }
}
