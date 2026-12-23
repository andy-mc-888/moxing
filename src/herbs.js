// 每一山有一种参、一种藤，各有自己的动作周期。草药独立于敌人的战斗状态。
const rareNames=['朱果参','紫星藤','金须参','月华藤','雪玉参','赤霞藤'];
const rareColors=['#ffbd57','#ddbeff','#ffe27b','#8bffff','#e8ffff','#ffa376'];
const rarePrice=[15,16,19,22,26,30];
const recipes=[
 ['长春丹','回春额外恢复 6 点气血'],
 ['御风丹','踏风冷却缩短 0.2 秒'],
 ['归海丹','回澜额外恢复沈砚气血和护送目标的耐久各 5 点']
];
const mountainFlora=i=>[i%3*2,1+2*((i+Math.floor(i/3))%3)];
const floraLabel=i=>mountainFlora(i).map(n=>rareNames[n]).join('、');
const fullSatchel=()=>guild.herb+guild.rare.reduce((a,b)=>a+b,0);
function apothecary(message=''){
 const plants=rareNames.map((name,i)=>'<div class="plant"><canvas width="156" height="130"></canvas><b>'+name+' × '+guild.rare[i]+'</b>'+sideButton('herbsale '+i,'售一株 · '+rarePrice[i]+' 银',!guild.rare[i])+'</div>').join('');
 const list=recipes.map(([name,effect],i)=>{
  let n=guild.tonics[i],need=n+1;
  return '<div class="sideRow">'+guildIcon('tonic',i+3,54,52)+'<div><b>'+name+'　'+n+' / 3</b><small>'+effect+'</small></div>'+sideButton('tonic '+i,n===3?'已圆满':rareNames[i*2]+'、'+rareNames[i*2+1]+' 各 '+need+' 株',n===3||guild.rare[i*2]<need||guild.rare[i*2+1]<need,'redBtn')+'</div>'
 }).join('');
 sidePanel('<div class="plantShelf">'+plants+'</div>'+list+'<footer>'+(message||'在十八山靠近行走的参、爬行的藤即可采集。炼成后自动服用，效果永久叠加。')+'</footer>',3,'山珍丹房');
 document.querySelectorAll('.plant canvas').forEach((cv,i)=>{
  guildPicture(cv.getContext('2d'),'flora',i,78,65,148,124)
 })
}
function refinePlant(op,n){
 if(op==='herbsale'){
  if(!guild.rare[n])return;
  guild.rare[n]--;credit(rarePrice[n]);apothecary('售出 '+rareNames[n]+'　·　银铢 +'+rarePrice[n]);return
 }
 let need=guild.tonics[n]+1;
 if(need>3||guild.rare[n*2]<need||guild.rare[n*2+1]<need)return;
 guild.rare[n*2]-=need;guild.rare[n*2+1]-=need;guild.tonics[n]++;saveGuild();
 apothecary('服下'+recipes[n][0]+'　·　'+recipes[n][1]);
 document.querySelectorAll('.guild .sideRow')[n].animate([{background:'#ebaf4288',transform:'scale(.95)'},{background:'#ffffff00'}],780);
 tone(392,.48,.06,670);tone(830,.56,.06,1220,'sine',.16)
}
const herbDriftX=112*.68,herbDriftY=48,herbReach=72;
function forage(d,dt){
 for(let a of d.herbs){
  if(!inRange(a,1200,780))continue;
  if(a.taken){a.bloom+=dt;continue}
  a.t+=dt;
  let u=Math.max(0,a.t-.46),s=a.n%2?1.03:1.42;
  let phase=a.phase+u*s;
  let pos=mountainFoot(point(a.x0+herbDriftX*(Math.sin(phase)-Math.sin(a.phase)),a.y0+herbDriftY*Math.sin(u*1.65)));
  a.dir=pos.x<a.x?-1:1;
  Object.assign(a,pos);
  if(dist(runner,a)>herbReach)continue;
  a.taken=true;a.bloom=0;
  guild.rare[a.n]++;saveGuild();burstAt(a,rareColors[a.n]);
  let name=rareNames[a.n];d.loot.push(name+' × 1');
  impact(a,name+' +1',rareColors[a.n],106,.85);
  tone(592,.24,.045,784);tone(988,.43,.055,1397,'sine',.09)
 }
}
const floraFeet=[.938,.949,.952,.955,.935,.912];
function showPlant(a){
 if(a.bloom>=.82)return;
 const vine=a.n%2,color=rareColors[a.n],u=a.t*10;
 const bloom=a.bloom||0,x=a.x,y=a.y-92*bloom;
 const sheet=a.taken?'flora':'floraMove'+a.n;
 const pose=a.taken?a.n:playFrame(sheet,a.t);
 const h=vine?96:90;
 ctx.save();
 ctx.globalAlpha=sat((.82-bloom)*2);
 ellipse(a.x,a.y,39,9,'#291c184d');
 ellipse(a.x,a.y,39,9,color,3);
 halo(x,y-h*.45,69+bloom*154,color+'be');
 for(let j=0;j<8;j++){
  let angle=j*TAU/8+clock,radius=27+bloom*145;
  let px=x+Math.cos(angle)*radius,py=y-h*.5+Math.sin(angle)*radius;
  let k=(.65+.35*Math.sin(u+j))*(1+4*bloom);
  ellipse(px,py,k*1.6,k*6,cream);ellipse(px,py,k*5,k*1.3,color)
 }
 const size=h*(1+Math.sin(bloom*PI/.82)*.68);
 fitFigure(sheet,pose,x,y,size,size,a.dir,a.taken?1:floraFeet[a.n]);
 if(!a.taken){
  ctx.drawImage(black,x-62,y-h-34,124,39);
  textAt(rareNames[a.n],x,y-h-15,20,color)
 }
 ctx.restore()
}
