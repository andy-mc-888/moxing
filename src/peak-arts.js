// 守峰、演武、传承谱共用山号。每行依次记录神兽、领悟的招式、本命珍材、灵光、冷却和招式说明。
const peakArts=[
 ['鹿蜀','踏风惊尘','逐风赤鬃','#7ef4ce',7,'掠至敌前，连出三道风刃。踏风期间可避开攻击。'],
 ['旋龟','玄甲镇山','玄山甲心','#ffdb79',10,'震退近敌，以玄甲护体两息，受击时自动卸势。'],
 ['瑶鹿','双泉映月','月白灵角','#88edf9',9,'两口灵泉接连涌起，将群敌引到身前，再掀起水浪。'],
 ['九尾狐','九焰追魂','九尾灵绡','#ff8766',10,'九点狐火逐个追击。若只剩一敌，九焰便归于一处。'],
 ['青鸾','青羽返生','青鸾碧羽','#68f6b1',15,'青羽回旋两周，击退群敌，自身恢复 48 点气血。'],
 ['夔','夔雷震野','夔鼓雷髓','#b1b6ff',12,'在每个敌人头顶连降三道雷，打断蓄势。'],
 ['长右','四影崩云','长右灵骨','#ffb777',8,'四道拳影围攻最近的敌人。第一拳破架，末拳击退。'],
 ['文鳐','飞鳞逐浪','文鳐流鳞','#5ddcef',9,'鳞翼破水而出，去时推开敌人，折返时卷回身边。'],
 ['玄豹','玄豹掠影','玄豹夜瞳','#deb0fb',9,'四次踏影追击，穿行时避开攻击，每次优先撕裂弱敌。'],
 ['凤凰','丹凤燎原','涅槃真翎','#ff7550',14,'凤火焚地四次，每次命中恢复 9 点气血。'],
 ['金犀','金犀破阵','金犀星角','#ffd066',8,'迎面冲撞，撞破架势，再用一记重拳击飞敌人。'],
 ['毕方','毕方天火','毕方丹喙','#ff9880',11,'在敌群脚下埋下三枚火印，接连引爆，余火再烧一次。'],
 ['应龙','龙卷沧澜','应龙苍珠','#6fe9ff',12,'龙卷四次将敌人吸入水心，收势时掀起滔天巨浪。'],
 ['狻猊','狻猊震魄','狻猊金铃','#ffc278',11,'金吼震散来袭气浪，击破架势，令群敌两息内无法出手。'],
 ['白虎','白虎断雪','虎魄寒牙','#dfecff',10,'三道交错爪痕斩过四周。敌人气血不足三成时威力翻倍。'],
 ['重明鸟','重明破晓','重明日珀','#fff097',16,'曙光震退群敌，恢复 38 点气血，卸势与踏风立即可用。'],
 ['玄武','玄武凝霜','玄武冰心','#89defb',14,'冰封群敌三息，寒气护身，冰层碎裂时再伤一次。'],
 ['烛龙','烛龙开天','烛龙逆鳞','#ffa354',16,'昼夜交替，烛龙四次卷起群敌，以开天一拳震碎防御。']
].map(([beast,name,relic,color,cool,info],i)=>({i,beast,name,relic,color,cool,info}));
const artKnown=i=>!!(guild.peakArts&1<<i);
const equippedPeak=()=>artKnown(guild.peakEquip-1)?peakArts[guild.peakEquip-1]:null;
const artPower=i=>1+.15*guild.artRanks[i];
const artDelay=i=>+(peakArts[i].cool-.4*guild.artRanks[i]).toFixed(1);
const peakPart=i=>Math.floor(i/6);
function peakBounty(i){
 let tier=peakPart(i),plant=mountainFlora(i);
 return {silver:i===17?1888:688+300*tier+38*(i%6),cores:3+tier,ore:3+tier,
  roots:3+tier,plant,remedy:3+tier,gem:3}
}
// 击败时先记下待传承的山峰。若关闭页面，下次进入游戏会接上。出拳和开匣各有自己的存档节点。
function peakVictory(m){
 let i=m.peak,bit=1<<i;
 if(guild.pendingPeaks&bit)return;
 if(artKnown(i)){
  guild.relics[i]+=1;
  let gift=peakArts[i].relic+' × 1';
  duel.loot.push(gift);noticeTrail('再胜'+peakArts[i].beast+'　·　'+gift+'　·　V 传承谱',3.5);
  burstAt(m,peakArts[i].color);return
 }
 guild.pendingPeaks|=bit
}
function learnPeak(i){
 if(!(guild.pendingPeaks&1<<i)||artKnown(i))return;
 guild.peakArts|=1<<i;guild.peakEquip=i+1;saveGuild()
}
function claimPeak(i){
 let bit=1<<i;
 if(!(guild.pendingPeaks&bit)||!artKnown(i))return;
 let r=peakBounty(i);
 guild.pendingPeaks&=~bit;
 guild.relics[i]+=r.gem;guild.cores+=r.cores;
 guild.ore=guild.ore.map(n=>n+r.ore);
 for(let k of r.plant)guild.rare[k]+=r.roots;
 stock[0]+=r.remedy;saveGoods();credit(r.silver);
 if(duel?.trail){
  duel.hp=160;duel.peakWait=0;duel.peakMax=0;
  duel.loot.push(peakArts[i].name+'　·　传承宝匣');
  noticeTrail('已领悟「'+peakArts[i].name+'」　·　5 施展　·　V 切换',5)
 }
}
function cultivatePeak(i){
 let need=guild.artRanks[i]+1;
 if(!artKnown(i)||need>3||guild.relics[i]<need)return false;
 guild.relics[i]-=need;guild.artRanks[i]++;saveGuild();
 tone(392,.38,.05,771);tone(880,.63,.07,1047,'sine',.13);
 return true
}
