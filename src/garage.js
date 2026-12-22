const variants=[rects[0],[110,6,1038,393],[105,409,1068,393],[14,810,1226,441],[22,4,1209,407],[32,415,1197,377],[0,795,1254,459]];
const models=['飞墨','赤霄','青鸾','金凰','玉麟','紫蛟','天枢'];
const mods=['推进','闪避','锁定','机甲','飞墨','灵术','回气','僚机','护航'];
const benefits=['航速 +5%','冲刺冷却 −0.12秒','瞄准距离 +22','战机耐久 +16','飞墨威力 +6%','技能效果 +8%','招式冷却 −0.1秒','僚机威力 +12%','护送耐久 +18'];
const saveKey='moxingHangar1',maxRank=18;
let ship={money:0,tune:mods.map(()=>0)},earned=0,focusMod=0,canSave=true,forge=null,previewTime=0;
try{
 let data=JSON.parse(localStorage.getItem(saveKey));
 if(data&&Number.isInteger(data.money)&&data.money>=0&&Array.isArray(data.tune)&&[3,mods.length].includes(data.tune.length)&&data.tune.every(n=>Number.isInteger(n)&&n>=0)&&data.tune.reduce((a,b)=>a+b,0)<maxRank){
  ship={money:data.money,tune:mods.map((m,i)=>data.tune[i]||0)}
 }
}catch{canSave=false}
function saveShip(){
 try{localStorage.setItem(saveKey,JSON.stringify(ship));canSave=true}catch{canSave=false}
}
const rank=()=>ship.tune.reduce((a,b)=>a+b,1);
const tier=(level=rank())=>Math.floor(level/3);
const price=()=>80+10*rank();
const bounty=(i,c)=>i===0?[120,155,210][c]:jobs[i].pay;
function flightStats(level=rank(),t=ship.tune){
 let n=level-1;
 let convoy=errand&&guildFlight(job)?(escortJob(job)?166+escortCrew()*14:82):0;
 return {hull:120+20*Math.min(3,guild.vaultRounds)+12*guild.elixirs[0]+15*guild.runes[1]+12*n+16*t[3],power:1+.05*guild.elixirs[1]+.08*n+.06*t[4],skill:1+.08*guild.runes[0]+.1*n+.08*t[5],
  cooldown:+(7-.25*n-.1*t[6]).toFixed(2),wing:1+.12*t[7]+(guild.wares[1]? .24:0),cargo:220+18*guild.elixirs[2]+18*t[8]+convoy,
  response:13+n*.65,speed:1+(guild.wares[0]?.08:0)+.04*guild.runes[2]+t[0]*.05,dash:+(2.2-t[1]*.12).toFixed(2),aim:165+t[2]*22+(guild.wares[2]?70:0)}
}
let craft=flightStats();
function modelArt(g,stage,x,y,width,direction=1){
 let r=variants[stage],h=width*r[3]/r[2];
 g.save();g.translate(x,y);g.scale(direction,1);
 g.drawImage(stage>3?imgs.elite:stage?imgs.planes:imgs.cast,...r,-width/2,-h/2,width,h);g.restore()
}
function updateWallet(){
 $('garage').innerHTML='机库　Lv.'+rank()+'　<span>◈ '+ship.money+'</span>';
 $('garage').title='沿路前往机库 (H)'
}
// 本次整备的目的地仅在机库界面内保留，不覆盖已经接下的城镇委托。
let skyPass=null;
function garage(message='',departure=null){
 if(mode!=='port'||duel||!hangarNear())return;
 if(overlay!=='garage'){forge=null;previewTime=0;skyPass=departure}
 resetInputs();clearRoute();overlay='garage';
 let level=rank(),max=level===maxRank,n=Math.min(level+1,maxRank),stage=tier(),f=flightStats();
 let t=ship.tune.slice();if(!max)t[focusMod]++;
 let b=flightStats(n,t);
 let bonus=max?'全机型已解锁':(stage+1)*3+' 级解锁「'+models[stage+1]+'」';
 let line=(label,a,z)=>'<div><small>'+label+'</small><b>'+a+'</b>'+(max?'':'<span>→ '+z+'</span>')+'</div>';
 const pct=x=>Math.round(x*100)+'%';
 let extra=[['航速',pct(f.speed),pct(b.speed)],['冲刺间隔',f.dash+'s',b.dash+'s'],['锁定距离',f.aim,b.aim],['操控响应',pct(f.response/13),pct(b.response/13)],['操控响应',pct(f.response/13),pct(b.response/13)],['操控响应',pct(f.response/13),pct(b.response/13)],['操控响应',pct(f.response/13),pct(b.response/13)],['僚机威力',pct(f.wing),pct(b.wing)],['护送耐久',f.cargo,b.cargo]][focusMod];
 const status=skyPass?'天机坊 · '+(skyPass==='higher'?'下一层':forgeCamp().name)+'　云上解谜':
  ready()?(guildFlight(job)?jobs[job].name+' · '+jobs[job].legs[errand.leg||0].name+'起飞':(job?jobs[job].name:names[chosenChapter])+'　·　准予起飞'):errand?'地面任务尚未完成':'请先向城内队伍接取委托';
 $('panel').innerHTML=`<div class="hangar"><button class="icon" id="close" aria-label="关闭">${icon('M5 5 19 19 M5 19 19 5')}</button>
 <div class="garageTitle">${towns[city].name} · 机库 <span>◈　${ship.money} 银铢</span></div>
 <div class="display"><div><canvas width="920" height="414" id="previewJet"></canvas><div class="model">${models[stage]}　Lv.${level}　<small>${bonus}</small></div></div>
 <div class="specs">${line('机体耐久',f.hull,b.hull)+line('飞墨威力',pct(f.power),pct(b.power))+line('技能效果',pct(f.skill),pct(b.skill))+line('招式冷却',f.cooldown+'s',b.cooldown+'s')+line(...extra)}</div></div>
 <div class="strip">${models.map((m,i)=>'<div class="'+(i===stage?'current':i>stage?'future':'')+'"><canvas width="245" height="90" id="model'+i+'"></canvas><span>'+m+' · '+(i*3||1)+'</span></div>').join('')}</div>
 <div class="modTitle">${!canSave?'浏览器未允许存档，本次进度仅在当前页面保留。':message||(max?'全机型已解锁':ship.money<price()?'选一项强化　·　还差 '+(price()-ship.money)+' 银铢':'每次升级提升基础属性，再加装一项强化')}</div>
 <div class="mods">${mods.map((label,i)=>'<button data-tune="'+i+'" aria-pressed="'+(i===focusMod)+'">'+label+' × '+ship.tune[i]+'<small>'+benefits[i]+'</small></button>').join('')}</div>
 <div class="buy"><button id="upgrade" ${max||ship.money<price()?'disabled':''}>${max?'已满级':'升级 · '+price()+' 银铢'}</button><div>${status}</div><button class="stroke" id="launch" ${skyPass||ready()?'':'disabled'}>整备起飞</button></div>
 </div>`;
 for(let i=0;i<models.length;i++)modelArt($('model'+i).getContext('2d'),i,122,45,i===0?169:215);
 $('shade').hidden=false;paintGarage(0)
}
function upgrade(){
 if(overlay!=='garage'||rank()>=maxRank||ship.money<price()||forge&&forge.t<.85)return;
 let old=tier();ship.money-=price();ship.tune[focusMod]++;saveShip();updateWallet();
 forge={old,t:0,mod:focusMod};
 for(let [i,f] of [392,523,660,784,1046].entries())tone(f,.63,.061,f,'sine',i*.12);
 garage('已升至 '+rank()+' 级　·　'+(tier()!==old?'解锁「'+models[tier()]+'」':mods[focusMod]+'强化成功'))
}
function paintGarage(dt){
 previewTime+=dt;
 let g=$('previewJet').getContext('2d'),stage=tier();
 g.save();g.drawImage(imgs.apron,0,0,920,414);
 g.fillStyle='#32160338';g.fillRect(0,0,920,414);
 let t=forge?forge.t:3,change=forge&&forge.old!==stage;
 let shown=forge&&t<.46?forge.old:stage;
 let lift=Math.sin(previewTime*2)*5;
 let strength=Math.max(0,1-Math.abs(t-.55)/.55);
 ellipse(468,339,310,24,'#1a0e066b',0,g);
 for(let k=0;k<36;k++){
  let x=(k*137+previewTime*29)%924,y=405-(k*83+previewTime*24)%411;
  ellipse(x,y,2,2,'#ffe594b5',0,g)
 }
 g.save();g.shadowBlur=27;g.shadowColor='#0e0706bf';
 modelArt(g,shown,468,203+lift-28*strength,(shown?691:564)*(1+.09*strength));g.restore();
 if(forge){
  let color=change?'#ffda68':'#a9fcff';
  g.save();g.translate(466,200);g.globalAlpha=Math.min(1,2-t);
  for(let s of [-1,1]){
   g.save();g.rotate(s*t*2);g.strokeStyle=color;g.lineWidth=s>0?5:2;
   g.beginPath();g.arc(0,0,Math.min(345,80+t*250)+s*13,.3,5.6);g.stroke();
   for(let k=0;k<42;k++){
    g.rotate(2.4);let r=(k*53+t*317)%520;
    g.fillStyle=k%2?color:'#fffbe1';g.fillRect(r,0,k%5*7+5,3)
   }
   g.restore()
  }
  g.restore();
  let band=g.createLinearGradient(0,0,920,0),x=clamp(t*.82,.01,.99);
  band.addColorStop(Math.max(0,x-.14),'#ffef9b00');band.addColorStop(x,'#fffedbce');band.addColorStop(Math.min(1,x+.14),'#ffef9b00');
  g.fillStyle=band;g.fillRect(0,0,920,414);
  if(t>.43){
   g.globalAlpha=clamp((2-t)*3,0,1);g.drawImage(portRed,200,300,530,100);
   textAt(change?'新机型 · '+models[stage]:mods[forge.mod]+'强化　Lv.'+rank(),465,351,42,cream,'center','brush',g)
  }
  forge.t+=dt;if(forge.t>=2)forge=null
 }
 g.restore()
}
