const mods=['御风','闪避','锁定','护体','飞墨','灵术','回气','合击','护航'];
const benefits=['航速 +5%','冲刺冷却 −0.12秒','瞄准距离 +22','沈砚气血 +16','飞墨威力 +6%','技能效果 +8%','招式冷却 −0.1秒','青羽威力 +12%','护送耐久 +18'];
const saveKey='moxingHangar1',maxRank=18;
let ship={money:0,tune:mods.map(()=>0)},earned=0,focusMod=0,canSave=true,forge=null,previewTime=0;
const rank=()=>ship.tune.reduce((a,b)=>a+b,1);
const tier=(level=rank())=>Math.floor(level/3);
try{
 let data=JSON.parse(localStorage.getItem(saveKey));
 if(data&&Number.isInteger(data.money)&&data.money>=0&&Array.isArray(data.tune)&&[3,mods.length].includes(data.tune.length)&&data.tune.every(n=>Number.isInteger(n)&&n>=0)&&data.tune.reduce((a,b)=>a+b,0)<maxRank){
  ship={money:data.money,tune:mods.map((m,i)=>data.tune[i]||0)}
  if(Number.isInteger(data.ride)&&data.ride>=0&&data.ride<=tier())ship.ride=data.ride
  if(Number.isInteger(data.jet)&&jets[data.jet])ship.jet=data.jet;
  if(data.mount===true)ship.mount=true
 }
}catch{canSave=false}
function saveShip(){
 try{localStorage.setItem(saveKey,JSON.stringify(ship));canSave=true}catch{canSave=false}
}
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
function equipRide(i){
 if(overlay!=='garage'||!unlockedForm(i)||i===currentRide())return;
 ship.mount=i<firstJet;
 if(ship.mount)ship.ride=i;else ship.jet=i-firstJet;
 forge=null;saveShip();garage()
}
function updateWallet(){
 $('garage').innerHTML='御风阁　Lv.'+rank()+'　<span>◈ '+ship.money+'</span>';
 $('garage').title='沿路前往御风阁 (H)'
}
// 本次整备的目的地仅在御风阁界面内保留，不覆盖已经接下的城镇委托。
let skyPass=null;
function garage(message='',departure=null){
 if(mode!=='port'||duel||!hangarNear())return;
 if(overlay!=='garage'){forge=null;previewTime=0;skyPass=departure}
 resetInputs();clearRoute();overlay='garage';
 let level=rank(),max=level===maxRank,n=Math.min(level+1,maxRank),stage=tier(),chosen=currentRide(),f=flightStats();
 let t=ship.tune.slice();if(!max)t[focusMod]++;
 let b=flightStats(n,t);
 let bonus=max?'七式已齐':(stage+1)*3+' 级解锁「'+rides[stage+1].name+'」';
 let line=(label,a,z)=>'<div><small>'+label+'</small><b>'+a+'</b>'+(max?'':'<span>→ '+z+'</span>')+'</div>';
 const pct=x=>Math.round(x*100)+'%',speed=rides[chosen].speed||1;
 let extra=[['航速',pct(f.speed*speed),pct(b.speed*speed)],['冲刺间隔',f.dash+'s',b.dash+'s'],['锁定距离',f.aim,b.aim],['操控响应',pct(f.response/13),pct(b.response/13)],['操控响应',pct(f.response/13),pct(b.response/13)],['操控响应',pct(f.response/13),pct(b.response/13)],['操控响应',pct(f.response/13),pct(b.response/13)],['青羽威力',pct(f.wing),pct(b.wing)],['护送耐久',f.cargo,b.cargo]][focusMod];
 const status=skyPass?'天机坊 · '+(skyPass==='higher'?'下一层':forgeCamp().name)+'　云上解谜':
  ready()?(guildFlight(job)?jobs[job].name+' · '+jobs[job].legs[errand.leg||0].name+'起飞':(job?jobs[job].name:names[chosenChapter])+'　·　准予起飞'):errand?'地面任务尚未完成':'请先向城内队伍接取委托';
 $('panel').innerHTML=`<div class="hangar"><button class="icon" id="close" aria-label="关闭">${icon('M5 5 19 19 M5 19 19 5')}</button>
 <div class="garageTitle">${towns[city].name} · 御风阁 <span>◈　${ship.money} 银铢</span></div>
 <div class="display"><div><canvas width="920" height="414" id="previewRide"></canvas><div class="model">${rideName(chosen)}　Lv.${level}　<small>${bonus}</small></div></div>
 <div class="specs">${line('沈砚气血',f.hull,b.hull)+line('飞墨威力',pct(f.power),pct(b.power))+line('技能效果',pct(f.skill),pct(b.skill))+line('招式冷却',f.cooldown+'s',b.cooldown+'s')+line(...extra)}</div></div>
 <div class="strip flightStrip">${formOrder.map(i=>'<button data-ride="'+i+'" class="'+(i===chosen?'current':!unlockedForm(i)?'future':'')+'" title="'+rideName(i)+'" aria-pressed="'+(i===chosen)+'" '+(!unlockedForm(i)?'disabled':'')+'><canvas width="238" height="98" id="model'+i+'"></canvas><span>'+(i>=firstJet?rides[i].name:i>stage?rides[i].style+' '+(i*3)+'级':rides[i].style)+'</span></button>').join('')}</div>
 <div class="modTitle">${!canSave?'浏览器未允许存档，本次进度仅在当前页面保留。':message||((rides[chosen].hint||'飞过后化机，墨迹留在空中挡弹')+'　·　V 快切　X 选形')}</div>
 <div class="mods">${mods.map((label,i)=>'<button data-tune="'+i+'" aria-pressed="'+(i===focusMod)+'">'+label+' × '+ship.tune[i]+'<small>'+benefits[i]+'</small></button>').join('')}</div>
 <div class="buy"><button id="upgrade" ${max||ship.money<price()?'disabled':''}>${max?'已满级':'升级 · '+price()+' 银铢'}</button><div>${status}</div><button class="stroke" id="launch" ${skyPass||ready()?'':'disabled'}>整备起飞</button></div>
 </div>`;
 for(let i=0;i<rides.length;i++)modelArt($('model'+i).getContext('2d'),i,119,49,209,91);
 $('shade').hidden=false;paintGarage(0)
}
function upgrade(){
 if(overlay!=='garage'||rank()>=maxRank||ship.money<price()||forge&&forge.t<.85)return;
 let old=currentRide(),previous=tier();ship.money-=price();ship.tune[focusMod]++;
 if(tier()!==previous&&ship.mount)delete ship.ride;
 saveShip();updateWallet();
 forge={old,t:0,mod:focusMod};
 for(let [i,f] of [392,523,660,784,1046].entries())tone(f,.63,.061,f,'sine',i*.12);
 garage('已升至 '+rank()+' 级　·　'+(tier()!==previous?'解锁「'+rideName(tier())+'」':mods[focusMod]+'强化成功'))
}
function paintGarage(dt){
 previewTime+=dt;
 let g=$('previewRide').getContext('2d'),stage=currentRide();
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
 modelArt(g,shown,493,203+lift-28*strength,668*(1+.06*strength),344,previewTime,.17+strength*.42);g.restore();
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
   textAt(change?'新御风式 · '+rides[stage].name:mods[forge.mod]+'强化　Lv.'+rank(),465,351,42,cream,'center','brush',g)
  }
  forge.t+=dt;if(forge.t>=2)forge=null
 }
 g.restore()
}
