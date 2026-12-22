// 点地名仍然设置步行路线，点旁边的玉印会打开对应地点的传送图。
const rangePoint=p=>point(213+p.x*.0278,682+(p.y-18400)*.0203);
function detailPoint(p,s){
 return point(565+(p.x-s.base.x)*.125,693+(p.y-s.base.y)*.075)
}
function trailChart(){
 resetInputs();overlay='atlas';
 let t=duel.trail;
 t.wide=t.road.kind==='pass'&&dist(runner,t.here.base)>370&&dist(runner,t.here.peak)>420;
 paintAtlas(duel)
}
function closeChart(){overlay='';resetInputs();paintPort()}
function toggleAtlas(){duel.trail.wide=!duel.trail.wide;paintAtlas(duel)}
function atlasPick(p){
 let t=duel.trail;
 if(p.y>748){
  if(p.x>1200)closeChart();
  else if(p.x>885){t.goal=null;t.route=[];closeChart()}
  return
 }
 if(p.y<150&&p.x>1140){toggleAtlas();return}
 if(p.y<150&&p.x>888&&p.x<1128){openWayMap();return}
 let pick=t.marks.find(m=>Math.abs(p.x-m.x)<m.w&&Math.abs(p.y-m.y)<m.h);
 if(pick?.mark){openWayMap(pick.mark);return}
 if(pick)setTrail(t,pick.p,pick.name);
 else if(!t.wide&&p.x<1050){
  let s=t.here,q=point(s.base.x+(p.x-565)/.125,s.base.y+(p.y-693)/.075);
  let f=ridgeFoot(q);
  if(!f||f.d>340)return;
  setTrail(t,point(f.x,f.y),'所选山道')
 }else return;
 closeChart()
}
function atlasPin(p){
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(PI/4);ctx.fillStyle='#bd2d1e';ctx.fillRect(-9,-9,18,18);
 ctx.lineWidth=3;ctx.strokeStyle='#fff4cd';ctx.strokeRect(-10,-10,20,20);ctx.restore()
}
function atlasName(t,p,a,name,label,w=142,h=52,selected=false,mark=null){
 t.marks.push({p,name,x:a.x,y:a.y,w:w/2,h:h/2});
 ctx.drawImage(selected?portRed:black,a.x-w/2,a.y-h/2,w,h);
 textAt(label,a.x,a.y,23,cream)
 if(mark&&markKnown(mark)){
  let x=a.x-w/2-9;
  wayJewel(x,a.y,15);
  t.marks.unshift({x,y:a.y,w:19,h:23,mark})
 }
}
function atlasOverview(d){
 let t=d.trail,map=rangePoint;
 for(let w of mountainWays){
  let road=w.chain.map(map);
  path(road,w.kind==='pass'?'#694934':'#79583cd9',w.kind==='pass'?6:3);
  if(w.kind==='pass')path(road,'#ffe4ac',2)
 }
 if(t.goal)path([runner,...t.route].map(map),'#b22a15',4);
 for(let s of summits){
  let a=map(s.base),i=s.i,p=map(s.peak);
  let crowned=guild.crowned&(1<<i);
  ellipse(p.x,p.y,8,8,crowned?'#26705c':'#a97237');
  ellipse(p.x,p.y,9,9,'#fff5d5',2);
  t.marks.push({p:s.peak,name:mountainNames[i]+'峰顶',x:p.x,y:p.y,w:33,h:22});
  atlasName(t,s.peak,a,mountainNames[i]+'峰顶',mountainNames[i],164,58,s===t.here,s.waymarks.find(markKnown));
  if(artKnown(i))textAt('传承',p.x+17,p.y,19,'#932915','left','serif');
  else if(crowned)textAt('登顶',p.x+17,p.y,18,'#20503d','left','serif')
 }
 let pos=map(runner);atlasPin(point(pos.x,pos.y-18));
 textAt('踏访 '+bits18(guild.seen|guild.won)+' / 18　登顶 '+bits18(guild.crowned)+' / 18　平定 '+bits18(guild.won)+' / 18　秘匣 '+bits18(guild.chests)+' / 18',110,763,25,'#73301e','left','serif');
 textAt('传承 '+bits18(guild.peakArts)+' / 18　　点山名引路至峰顶　　按住 G 循路',110,810,23,ink,'left','serif')
}
function mapLines(s,map){
 for(let w of [...s.legs,s.spur,s.outer,...passes.filter(w=>w.i===s.i||w.j===s.i)]){
  let line=w.chain.map(map),main=w.kind==='climb';
  path(line,main?'#523f2f':'#64482ec4',main?13:9);
  path(line,main?'#fff2c7':'#edcf94',main?8:5)
 }
}
function atlasLocal(d){
 let t=d.trail,s=t.here,map=p=>detailPoint(p,s);
 let i=s.i,bit=1<<i;
 ctx.save();ctx.beginPath();ctx.rect(78,148,966,591);ctx.clip();
 ctx.globalAlpha=.18;ctx.drawImage(ridgeBackdrop(d.level),78,85,966,868);ctx.globalAlpha=1;
 mapLines(s,map);
 if(t.goal){
  let line=[runner,...t.route].map(map);
  path(line,'#b76516',6);path(line,'#ffce42',3)
 }
 for(let h of d.herbs)if(h.peak===i&&!h.taken){
  let a=map(h);ellipse(a.x,a.y,6,6,'#18644a');ellipse(a.x,a.y,7,7,'#effbc9',2)
 }
 for(let m of t.packs[i])if(m.hp){
  let a=map(m);ellipse(a.x,a.y,8,8,'#a83221');ellipse(a.x,a.y,9,9,'#fffadf',2)
 }
 for(let [p,label,dx,dy] of [[s.peak,peakNames[i],0,-26],[s.rest,'歇脚亭',0,-31],[s.tip,guild.chests&bit?'已开匣':'藏珍径',0,-37],[s.fall,'飞瀑栈道',0,-30],[s.base,'山脚',0,-35],[s.gate,'山门',0,-31]]){
  let a=map(p),pos=point(a.x+dx,a.y+dy);
  atlasName(t,p,pos,label,label,126,46,t.goal&&dist(t.goal.p,p)<18,s.waymarks.find(m=>m.p===p))
 }
 if(t.goal){let a=map(t.goal.p);ellipse(a.x,a.y,13,13,'#bc641d',4)}
 atlasPin(map(runner));ctx.restore();
 const x=1102;
 textAt(peakNames[i],x,210,46,'#832817','left');
 textAt('峰高 '+summitHeight[i]+' 米　·　'+(guild.crowned&bit?'已登顶':'未登顶'),x,270,25,ink,'left','serif');
 textAt('主路 '+s.turns.length+' 道回头弯　·　支路两条',x,310,23,ink,'left','serif');
 path([point(x,348),point(1460,348)],'#725b39aa',1);
 textAt('山间见闻',x,390,33,ink,'left');
 textAt('守峰　'+peakArts[i].beast+'　·　'+(artKnown(i)?'已传承':'未传承'),x,442,25,ink,'left','serif');
 textAt('招式　'+peakArts[i].name,x,481,24,'#8d2d18','left','serif');
 textAt('药灵　'+floraLabel(i),x,521,23,ink,'left','serif');
 textAt('山敌　余 '+t.packs[i].filter(m=>m.hp).length+' / '+t.packs[i].length,x,561,23,ink,'left','serif');
 textAt('秘匣　'+(guild.chests&bit?'已开启':'未开启'),x,600,23,ink,'left','serif');
 path([point(x,622),point(1460,622)],'#725b39aa',1);
 textAt('◆ 所在位置　● 山敌',x,670,23,'#952d20','left','serif');
 textAt('● 药灵　　歇脚亭可调息',x,710,23,'#235740','left','serif');
 textAt('点地名后按住 G 循路　·　点青玉印传送　·　Shift 疾行',109,793,24,ink,'left','serif')
}
function paintAtlas(d){
 let t=d.trail;t.marks=[];
 ctx.save();ctx.fillStyle='#131715';ctx.fillRect(0,0,W,H);
 ctx.fillStyle='#f3e3c9';ctx.fillRect(51,34,1498,832);
 ctx.globalAlpha=.31;ctx.drawImage(imgs.shancloud,51,34,1498,832);ctx.globalAlpha=1;
 ctx.lineJoin='round';ctx.lineCap='round';
 ctx.strokeStyle='#765633aa';ctx.lineWidth=2;ctx.strokeRect(65,48,1470,804);
 textAt(t.wide?'连绵十八山':trailRegion(t.here.i)+' · '+d.title,111,101,51,ink,'left');
 sign(1007,104,'P　传送图',238);
 sign(1322,104,t.wide?'Tab　本山详图':'Tab　十八山全图',330,true);
 if(t.wide)atlasOverview(d);else atlasLocal(d);
 if(t.goal)sign(1044,795,'取消引路',216);
 sign(1342,795,'M　收起山图',272,true);ctx.restore()
}
function miniRidge(d){
 let t=d.trail;
 const map=p=>point(1410+(p.x-runner.x)*.055,152+(p.y-runner.y)*.049);
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 ctx.fillStyle='#182320eb';ctx.fillRect(1238,75,344,182);
 ctx.strokeStyle='#ddbc79';ctx.strokeRect(1244,81,332,170);
 ctx.save();ctx.beginPath();ctx.rect(1247,84,326,130);ctx.clip();
 for(let w of mountainWays){
  if(w.kind!=='pass'&&!inRange(w.owner.base,6650,7980))continue;
  if(w.kind==='pass'&&!inRange(w.chain[0],13000,5000))continue;
  path(w.chain.map(map),w.kind==='climb'?'#e5dbbb':'#d7c2969c',w.kind==='climb'?5:3)
 }
 if(t.goal)path([runner,...t.route.slice(0,90)].map(map),'#ffbf45',3);
 for(let s of summits){
  for(let [p,name] of [[s.rest,'亭'],[s.tip,'匣'],[s.peak,'峰']]){
   if(name==='匣'&&guild.chests&(1<<s.i))continue;
   let a=map(p);if(!inRange(p,3200,1700))continue;
   ellipse(a.x,a.y,12,12,'#835222');textAt(name,a.x,a.y+1,17,cream)
  }
 }
 for(let m of t.packs[t.here.i])if(m.hp){
  let a=map(m);ellipse(a.x,a.y,4,4,'#c53429')
 }
 let p=map(runner);
 ellipse(p.x,p.y,7,7,'#de4021');ellipse(p.x,p.y,8,8,cream,2);ctx.restore();
 textAt('M 山图　登顶 '+bits18(guild.crowned)+'　传承 '+bits18(guild.peakArts)+'/18',1410,232,19,cream,'center','serif');
 ctx.restore()
}
