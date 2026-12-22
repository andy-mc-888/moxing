// 每一山有一种参、一种藤，各有自己的动作周期。草药独立于敌人的战斗状态。
const rareNames=['朱果参','紫星藤','金须参','月华藤','雪玉参','赤霞藤'];
const rareColors=['#ffbd57','#ddbeff','#ffe27b','#8bffff','#e8ffff','#ffa376'];
const rarePrice=[15,16,19,22,26,30];
const recipes=[
 ['长春丹','回春额外恢复 6 点气血'],
 ['御风丹','踏风冷却缩短 0.2 秒'],
 ['归海丹','回澜额外修复战机与护送目标各 5 点']
];
const mountainFlora=i=>[i%3*2,1+2*((i+Math.floor(i/3))%3)];
const floraLabel=i=>mountainFlora(i).map(n=>rareNames[n]).join('、');
const fullSatchel=()=>guild.herb+guild.rare.reduce((a,b)=>a+b,0);
function apothecary(message=''){
 const plants=rareNames.map((name,i)=>'<div class="plant"><canvas width="156" height="130"></canvas><b>'+name+' × '+guild.rare[i]+'</b>'+sideButton('herbsale '+i,'售一株 · '+rarePrice[i]+' 银',!guild.rare[i])+'</div>').join('');
 const list=recipes.map(([name,effect],i)=>{
  let n=guild.tonics[i],need=n+1;
  return '<div class="sideRow"><div><b>'+name+'　'+n+' / 3</b><small>'+effect+'</small></div>'+sideButton('tonic '+i,n===3?'已圆满':rareNames[i*2]+'、'+rareNames[i*2+1]+' 各 '+need+' 株',n===3||guild.rare[i*2]<need||guild.rare[i*2+1]<need,'redBtn')+'</div>'
 }).join('');
 sidePanel('<div class="plantShelf">'+plants+'</div>'+list+'<footer>'+(message||'在十八山靠近行走的参、爬行的藤即可采集。炼成后自动服用，效果永久叠加。')+'</footer>',3,'山珍丹房');
 document.querySelectorAll('.plant canvas').forEach((cv,i)=>{
  let [sheet,r]=plantPose(i,5),g=cv.getContext('2d'),w=Math.min(148,124*r[2]/r[3]),h=w*r[3]/r[2];
  g.filter=plantFilter(i);g.drawImage(imgs[sheet],...r,78-w/2,65-h/2,w,h)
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
const plantFilter=i=>['none','none','hue-rotate(43deg)','hue-rotate(-57deg)','saturate(.33) brightness(1.32)','hue-rotate(106deg)'][i];
function plantPose(n,i){
 let sheet=n%2?'herbcrawl':'herbwalk';
 return [sheet,poses[sheet][i]]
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
function showPlant(a){
 if(a.bloom>=.82)return;
 let vine=a.n%2,color=rareColors[a.n],u=a.t*10;
 let pose=a.t<.46?Math.floor(a.t*4.34):vine?[2,3,4,3][Math.floor(u*.82)%4]:[2,3,4,3][Math.floor(u)%4];
 let bloom=a.bloom||0;
 if(a.taken)pose=5;
 let [sheet,r]=plantPose(a.n,pose),w=vine?97:Math.min(92,88*r[2]/r[3]),h=w*r[3]/r[2];
 let x=a.x,y=a.y-(!vine&&a.t>.46?Math.abs(Math.sin(PI*u*.5))*9:0)-92*bloom;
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
 ctx.save();ctx.filter=plantFilter(a.n);
 spiritSprite(sheet,pose,x,y-h/2,w*(1+Math.sin(bloom*PI/.82)*.68),a.dir);
 ctx.restore();
 if(!a.taken){
  ctx.drawImage(black,x-62,y-h-34,124,39);
  textAt(rareNames[a.n],x,y-h-15,20,color)
 }
 ctx.restore()
}
function avatarAttack(d,a){
 let t=sat(1-d.pose/d.moveTime);
 let seq=d.move===1?[3,3,4,4,4,5,5,0]:d.move===3?[3,4,4,5]:!d.sequence?[0,2,2,5]:d.sequence===1?[0,1,1,5]:[3,4,4,5];
 let k=seq[Math.min(seq.length-1,Math.floor(t*seq.length))];
 let r=poses.kungstrike[k],h=[130,123,117,107,113,125][k],w=h*r[2]/r[3];
 let lift=k===2?Math.sin(t*PI)*26:0;
 ellipse(a.x,a.y-2,49,10,'#28150856');
 spiritSprite('kungstrike',k,a.x+a.dir*Math.sin(t*PI)*13,a.y-h*.5-lift,w,a.dir)
}
