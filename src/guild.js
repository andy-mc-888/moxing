// 商路、山场和行会独立存档。银铢和药品使用原有的钱袋与行囊。
const guildKey='moxingGuild1';
const guild={
 waymarks:Array(19).fill(0),mathSolved:Array(4).fill(0),
 boards:[0,0,0,0],dew:0,elixirs:[0,0,0],shop:0,trades:0,visitors:0,wares:[0,0,0],
 vaultSeals:0,vaultLoot:0,secretLoot:0,vaultCleared:0,vaultSeen:0,vaultRounds:0,vaultCamp:0,cores:0,
 peakArts:0,pendingPeaks:0,peakEquip:0,artRanks:Array(18).fill(0),relics:Array(18).fill(0),
 crowned:0,seen:0,chests:0,rare:[0,0,0,0,0,0],tonics:[0,0,0],xp:0,crew:0,escort:0,herb:0,runes:[0,0,0,0],ore:[0,0,0,0],goods:[0,0,0],won:0,orders:0,hunts:0,runs:0,escortRuns:0};
try{
 let saved=JSON.parse(localStorage.getItem(guildKey));
 const valid=n=>Number.isSafeInteger(n)&&n>=0;
 if(saved)for(let [k,v] of Object.entries(guild)){
  let x=saved[k];
  if(Array.isArray(v)?Array.isArray(x)&&x.length===v.length&&x.every(valid):valid(x))guild[k]=x
 }
}catch{}
const myths=[
 ['九尾狐','赤狐灵髓','狐火连珠','远处追击，连续落下狐火'],
 ['旋龟','玄纹甲','玄甲震地','缩甲格挡，重击破架'],
 ['鹿蜀','赤尾缨','踏风三叠','迅疾突进，三次追身'],
 ['夔','雷纹骨','独足惊雷','落雷震地，留心脚下']
];
const mountainNames='招摇山 堂庭山 杻阳山 青丘山 羽山 流波山 长右山 浮玉山 亶爰山 丹穴山 柢山 瞿父山 箕尾山 石城山 令丘山 鸡山 柜山 天虞山'.split(' ');
const mountainBeasts=[2,1,2,0,1,3,0,2,3,0,1,2,0,1,3,2,0,3];
const banditNames=['青巾客','铁衣客','飞砂客'];
const tradeNames=['云茶','绢帛','药材'];
const tradePrice=[[38,17,28],[14,32,25],[36,37,43],[31,44,16]];
const runeNames=['朱雀灵印','玄甲机身','踏风翼','奔雷拳谱'];
const runeEffects=['空战灵术 +8%','机身耐久 +15','飞行速度 +4%','地面伤害 +7%'];
const titles=['连绵十八山','万里镖局','江南商行','百草药谷','山海悬赏录','天机坊'];
const escortCrew=()=>Math.min(6,guild.escort,guild.crew);
const escortBonus=i=>escortJob(i)?escortCrew()*16:0;
const helpers=()=>guild.crew-escortCrew();
function saveGuild(){
 try{localStorage.setItem(guildKey,JSON.stringify(guild))}catch{canSave=false}
}
function credit(amount){
 ship.money+=amount;saveShip();saveGuild();updateWallet()
}
function order(){
 let n=guild.orders;
 return {city:[2,3,0,1][n%4],item:[2,0,0,1,0,1,2,2][n%8],qty:2+n%3,extra:60+10*(n%5)}
}
const manuals=[
 ['穿云步','踏风留下第二道劲风，额外造成 18 点伤害'],
 ['回风诀','卸势成功时恢复 12 点气血'],
 ['惊雷引','震雷命中时跳出第二道落雷，追加 20 点伤害']
];
function martialReward(){
 let old=guild.xp;guild.xp++;saveGuild();
 return old<manuals.length?'习得「'+manuals[old][0]+'」':'武学历练 '+guild.xp
}
const sideButton=(action,body,disabled=false,cls='')=>'<button class="'+cls+'" data-side="'+action+'" '+(disabled?'disabled':'')+'>'+body+'</button>';
const sideEnd='<button class="icon" id="close" aria-label="返回城镇">'+icon('M5 5 19 19 M5 19 19 5')+'</button>';
function sidePanel(content,section=-1,caption=''){
 resetInputs();clearRoute();overlay='jianghu';
 const nav=section<0?'':('<div class="guildNav">'+sideButton('home','‹ 江湖')+titles.map((name,i)=>sideButton('tab '+i,name,false,i===section?'chosen':'')).join('')+'</div>');
 $('panel').innerHTML='<section class="guild"><header><b>'+(caption||titles[section]||'江湖行记')+'</b><span>'+towns[city].name+'　·　门下 '+guild.crew+' 人　·　银铢 '+ship.money+'</span></header>'+nav+content+'</section>'+sideEnd;
 $('shade').hidden=false;guildThumbnails()
}
function openJianghu(){
 if(duel||outside||mode!=='port')return;
 let counts=[bits18(guild.seen|guild.won)+' / 18 山',guild.escortRuns+' 趟',guild.trades+' 笔',fullSatchel()+' 株',guild.hunts+' 令',guild.vaultRounds+' 次'];
 let details=['采药寻宝，守峰传承','极难空战，长途护镖','驿道开店，客商来往','空中斗兽，采露炼丹','四城揭榜，追凶云上','驾机解阵，空战夺印'];
 let html='<div class="guildCards">'+titles.map((title,i)=>sideButton('tab '+i,'<i>'+['山','镖','商','药','赏','铸'][i]+'</i><div><b>'+title+'</b><small>'+details[i]+'</small></div><em>'+counts[i]+'</em>')).join('')+'</div>';
 sidePanel(html+'<footer>四城常设　·　可重复挑战　｜　'+(errand?'已保留委托「'+jobs[job].name+'」':'按 N 或 Esc 返回城镇')+'</footer>')
}
$('jianghu').onclick=()=>{tap();if(outside)visitStall();else openJianghu()};
function sideTab(k,message=''){
 if(k===0){startDuel(false,{kind:0,name:'连绵十八山',level:0});return}
 if(k===1||k===3||k===4){flightDesk(k);return}
 if(k===5){foundryDesk(message);return}
 shopDesk(message)
}
function wholesale(message=''){
  let s='';
  let o=order();
  s='<div class="dispatch">'+towns[o.city].name+' 求购 '+tradeNames[o.item]+' × '+o.qty+'　·　照当地价另赏 '+o.extra+' 银'+sideButton('order','交货',city!==o.city||guild.goods[o.item]<o.qty)+'</div>';
  s+='<div class="priceTable"><b>货品</b>'+towns.map((t,i)=>'<b class="'+(city===i?'here':'')+'">'+t.name+'</b>').join('')+'<b>持有</b><b>本地交易</b>';
  tradeNames.forEach((name,i)=>{
   s+='<b>'+name+'</b>'+tradePrice.map((row,j)=>'<span class="'+(j===city?'here':'')+'">'+row[i]+'</span>').join('')+'<b>'+guild.goods[i]+'</b><div>'+sideButton('buy '+i,'买',ship.money<tradePrice[city][i])+sideButton('sell '+i,'卖',!guild.goods[i])+'</div>'
  });
  s+='</div><div class="dispatch">沿驿道前往'+towns.map((t,i)=>sideButton('travel '+i,t.name,city===i||!!errand)).join('')+'</div>';
  message=message||(errand?'带着委托时只能在本城买卖。':'在低价城镇进货，按 N 经营驿道商铺。可先去十八山赚取本钱。')
 sidePanel(s+'<footer>'+message+'</footer>',2,'四城货栈')
}
function runeDesk(message=''){
 let s='<div class="runeList">'+runeNames.map((title,i)=>{
   let n=guild.runes[i],cost=35+25*n,need=n+1;
   return '<div class="sideRow"><div><b>'+title+'　'+n+' / 5</b><small>'+runeEffects[i]+'　·　'+myths[i][1]+' × '+guild.ore[i]+'</small></div>'+sideButton('forge '+i,n===5?'已圆满':'淬炼　'+need+' 件 + '+cost+' 银',n===5||guild.ore[i]<need||ship.money<cost,'redBtn')+'</div>'
  }).join('')+'</div>';
 sidePanel(s+'<footer>'+(message||'击败山海异兽、完成悬赏和探索天机坊可得异宝。点天机坊返回地图入口。')+'</footer>',5,'天机坊 · 淬炼')
}
function sideClick(command){
 let [op,n]=command.split(' ');n=Number(n);
 if(overlay==='prisoner'){
  if(!['recruit','jail'].includes(op))return;
  let d=duel,m=d.prisoners.shift(),join=op==='recruit';
  if(join)guild.crew++;
  let msg=join?m.name+'归队':m.name+'押送 +'+m.fee+' 银';
  d.loot.push(msg);credit(join?0:m.fee);closePanel();impact(runner,msg,'#ffda74',125,.87);resolveBandit();return
 }
 if(sky){skyPanelAction(op);return}
 if(overlay==='stall'){tradeCustomer(op);return}
 if(op==='alchemy'&&overlay==='win'&&voyage&&job===valleyJob){goPort();elixirDesk();return}
 if(overlay!=='jianghu')return;
 if(op==='post')visitPost();
 if(op==='toPost'&&!errand){
  if(n===city)visitPost();
  else{closePanel();clearRoute();marketRoute=4+n;aimFor(gate,'exit')}
 }
 if(op==='shop')visitStall();
 if(op==='wholesale')wholesale();
 if(op==='alchemy')elixirDesk();
 if(op==='refine')makeElixir(n);
 if(op==='workbench')runeDesk();
 if(op==='foundry')enterFoundry();
 if(op==='exchange')coreDesk();
 if(op==='descend'||op==='deeper')nextFoundry(op==='deeper');
 if(op==='relic')exchangeCore(n);
 if(op==='shelf')apothecary();
 if(op==='tonic'||op==='herbsale')refinePlant(op,n);
 if(op==='home')openJianghu();
 if(op==='tab')sideTab(n);
 if(op==='math'){mathDesk();return}
 if(op==='mathSubmit'){submitMathAnswer();return}
 if(op==='valley')commissionFlight(valleyJob);
 if(op==='hunt'&&nearBoard())commissionFlight(firstBoard+city);
 if(op==='crew'){
  guild.escort=clamp(guild.escort+n,0,Math.min(6,guild.crew));saveGuild();sideTab(1)
 }
 if(op==='escort')commissionFlight(n);
 if(op==='buy'||op==='sell'){
  let count=op==='buy'?1:-1,amount=-count*tradePrice[city][n];
  if(ship.money+amount<0||guild.goods[n]+count<0)return;
  guild.goods[n]+=count;credit(amount);wholesale((count===1?'购入':'售出')+tradeNames[n]+'　'+(amount>0?'+':'')+amount+' 银铢')
 }
 if(op==='order'){
  let o=order();if(city!==o.city||guild.goods[o.item]<o.qty)return;
  guild.goods[o.item]-=o.qty;guild.orders++;
  let pay=o.extra+tradePrice[city][o.item]*o.qty;credit(pay);wholesale('货款与赏银共 +'+pay+' 银铢　·　新订单已到')
 }
 if(op==='travel'&&!errand){closePanel();marketRoute=n;aimFor(gate,'exit')}
 if(op==='brew'){
  let cost=n===4?4:2+n;if(guild.herb<cost)return;
  guild.herb-=cost;stock[n]++;saveGoods();saveGuild();tone(773,.43);elixirDesk('炼成 '+goods[n][0]+'　·　行囊现有 '+stock[n]+' 份')
 }
 if(op==='forge'){
  let rank=guild.runes[n],cost=35+25*rank;
  if(rank>=5||guild.ore[n]<=rank||ship.money<cost)return;
  guild.ore[n]-=rank+1;guild.runes[n]++;credit(-cost);
  runeDesk(runeNames[n]+' 淬炼成功　·　'+runeEffects[n]);
  let row=document.querySelectorAll('.runeList .sideRow')[n];
  row.animate([{background:'#ffd474',transform:'scale(1.04)'},{background:'#fff2cb00',transform:'scale(1)'}],690);
  tone(188,.67,.1,740,'triangle');tone(815,.54,.06,1300,'sine',.21)
 }
}
let marketRoute=null;
function tripDrop(m){
 let d=duel;
 if(m.beast!=null){
  let n=m.master?2:1;
  guild.ore[m.beast]+=n;
  if(m.peakBoss)peakVictory(m);
  saveGuild();
  let label=myths[m.beast][1]+' × '+n;
  impact(m,label,'#ffe87a',93,1.2);d.loot.push(label)
 }else d.prisoners.push({name:m.alias,fee:(m.master?86:32)+(m.level??d.level)*12});
 if(d.trail)peakCleared(d,m)
}
function resolveBandit(){
 let d=duel,m=d.prisoners[0];if(!m)return false;
 if(overlay)return true;
 resetInputs();overlay='prisoner';
 $('panel').innerHTML='<h2 class="orn"><i></i>'+m.name+'俯首<i></i></h2><div id="results">「若肯给条生路，我愿替你守这条商道。」<br>门下已有 '+guild.crew+' 人，随行可助战，也可派去押镖。</div><div class="dispatch">'+sideButton('recruit','劝其归正 · 收为手下',false,'redBtn')+sideButton('jail','送往镖局 · +'+m.fee+' 银')+'</div>';
 $('shade').hidden=false;return true
}
function assistAttack(d,dt){
 if(!helpers()||(d.assist-=dt)>0)return;
 let target=d.foes.find(m=>m.hp>0&&(!d.trail||m.alert&&dist(m,runner)<520));if(!target)return;
 d.assist=Math.max(2.65,5.6-helpers()*.32);
 d.helper={x:target.x,y:target.y,t:clock,dir:runner.x<target.x?1:-1};
 impact(target,'同伴助阵','#ffe58f',78);
 martialStrike(target,13+Math.min(helpers(),10)*3,.23,9,'#ffbf47')
}
function showHelpers(d){
 if(d.trail)for(let a of d.herbs)if(inRange(a,1140,755))showPlant(a);
 if(!d.helper)return;
 let a=d.helper,u=(clock-a.t)/.58;if(u>1)return;
 ctx.save();ctx.globalAlpha=Math.sin(u*PI);
 fighterArt(0,point(a.x-a.dir*(61+123*(1-u)**3),a.y+21-19*Math.sin(u*PI)),121,a.dir,Math.round(u*13));ctx.restore()
}
function beastArt(m,body,h,lunge){
 let w=h*1.62;
 ellipse(body.x,body.y,w*.39,15,'#1e161354');
 halo(body.x,body.y-76,130,['#ff684242','#edc97748','#ff9e4248','#5ee5ff78'][m.beast]);
 if(m.beast===1){
  let pose=m.attack?3:m.guard||m.wind>0?2:Math.floor(m.step*.52)%2;
  let height=w*poses.crawlbeast[pose][3]/poses.crawlbeast[pose][2];
  spiritSprite('crawlbeast',pose,body.x,body.y-height/2,w,-m.dir);return
 }
 spiritSprite('bestiary',m.beast,body.x,body.y-h*.56-lunge*27,w,-m.dir,m.dir*(.08*Math.sin(m.step)-.19*lunge))
}
