// 四城各有一座可以靠近揭榜的榜亭。江湖菜单也可为玩家引路。
const boardFeet=[point(988,658),point(940,659),point(970,654),point(961,652)];
const boardSite=()=>boardFeet[city];
const nearBoard=()=>!outside&&!errand&&dist(runner,boardSite())<113;
const mathBoardData=[
 {title:'云津粮仓的分配',question:'云津港收来 48 袋粮食，每袋 25 千克。先把总粮食的 3/8 运往北门，剩下的粮食有多少千克？',answer:750,hint:'先算总重量，再算还剩总量的几分之几。'},
 {title:'青竹镇的方竹圃',question:'一块长方形竹圃的周长是 320 米，长是宽的 3 倍。这块竹圃的面积是多少平方米？',answer:4800,hint:'先用周长求出一条长和一条宽，再计算面积。'},
 {title:'雁回关的补给队',question:'三支补给队共有 168 箱药材。第一队比第二队少 12 箱，第三队和第二队一样多。第二队有多少箱？',answer:60,hint:'把第一队看成“第二队少 12”，第三队和第二队相同。'},
 {title:'灯河城的灯阵',question:'灯河城要把 5 排灯笼摆成方阵。每排比上一排多 4 盏，第一排 12 盏。五排一共有多少盏？',answer:100,hint:'先写出五排的数量，再求总和。'}
];
const mathRewards=[
 {silver:1200,supplies:[[0,3],[2,2]],ore:2,cores:1,text:'回春丸 × 3　·　回气匣 × 2　·　灵材 × 2　·　天机芯 × 1'},
 {silver:1500,supplies:[[1,3],[3,2]],ore:3,cores:1,text:'醒神茶 × 3　·　护航符 × 2　·　灵材 × 3　·　天机芯 × 1'},
 {silver:1800,supplies:[[2,3],[4,2]],ore:3,cores:2,text:'回气匣 × 3　·　松烟墨 × 2　·　灵材 × 3　·　天机芯 × 2'},
 {silver:2200,supplies:[[0,4],[1,3]],ore:4,cores:3,text:'回春丸 × 4　·　醒神茶 × 3　·　灵材 × 4　·　天机芯 × 3'}
];
const mathSolved=()=>!!guild.mathSolved?.[city];
const mathConfetti=['#ff5a45','#ffd35a','#56d8ff','#b68cff','#72df8d','#ff8bc4'];
function mathHandSvg(i){
 let sleeve=['#8e2d20','#245b68','#5a3d85','#9b5a25'][i%4],skin=['#f2b37e','#e8a26c','#f5c28c'][i%3],cone=['#e64f35','#d88d2f','#3a9ca4','#8c5bc7'][i%4];
 return '<svg viewBox="0 0 100 180" aria-hidden="true"><defs><linearGradient id="cone'+i+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".22" stop-color="'+cone+'"/><stop offset="1" stop-color="#48251d"/></linearGradient></defs><path d="M24 180v-28c0-17 9-26 26-26s26 9 26 26v28z" fill="'+sleeve+'" stroke="#3b211d" stroke-width="2"/><path d="M34 119 66 119 53 50 47 50z" fill="url(#cone'+i+')" stroke="#512a22" stroke-width="2"/><path d="M38 69h24M40 82h20M43 96h14" stroke="#ffe9a0" stroke-width="2" opacity=".8"/><path d="M50 50V36" stroke="#ffbd55" stroke-width="2"/><circle cx="50" cy="32" r="4" fill="#fff4b1"/><path d="M31 142c-5-9-3-25 5-35l3-11c1-5 7-4 7 2l-1 17 4-22c1-6 7-5 7 1l-2 22 5-18c1-5 7-3 6 2l-5 22 5-12c2-5 8-2 6 3l-8 24c-4 12-15 18-27 16z" fill="'+skin+'" stroke="#5a3024" stroke-width="2"/><path d="M36 135c7 3 15 3 22-1M42 120l-2 14M50 118l-2 16" fill="none" stroke="#b8684d" stroke-width="1.5" opacity=".8"/></svg>'
}
function mathFireworkHand(i){
 let confetti=Array.from({length:16},(_,j)=>{let a=(-2.72+j*.19+(i%3)*.05),d=72+(j%5)*18,x=Math.round(Math.cos(a)*d),y=Math.round(Math.sin(a)*d-30),rot=(j*37+i*19)%240-120,delay=(.54+(j%4)*.06+i*.015).toFixed(2),color=mathConfetti[(i+j)%mathConfetti.length];return '<b style="--x:'+x+'px;--y:'+y+'px;--r:'+rot+'deg;--c:'+color+';--delay:'+delay+'s"></b>'}).join('');
 return '<span class="fireworkHand hand'+i+'">'+mathHandSvg(i)+'<span class="confetti">'+confetti+'</span></span>'
}
const postRadius=62;
function clearOfPost(p){
 let b=boardSite();
 if(dist(b,p)>=postRadius)return p;
 let angle=Math.atan2(p.y-b.y,p.x-b.x);
 return point(b.x+postRadius*Math.cos(angle),b.y+postRadius*Math.sin(angle))
}
// 亭子只在没有委托时摆出。自动引路沿亭外较短的一侧绕行，折线的弦也要避开亭脚。
function plazaRoute(p){
 let to=onSquare(p);
 if(errand)return [to];
 let b=boardSite();
 to=clearOfPost(to);
 if(dist(runner,to)<.01||dist(closestOnLine(b,runner,to),b)>=postRadius)return [to];
 let start=Math.atan2(runner.y-b.y,runner.x-b.x);
 let delta=Math.atan2(to.y-b.y,to.x-b.x)-start;
 let arc=Math.atan2(Math.sin(delta),Math.cos(delta));
 let steps=Math.max(1,Math.ceil(Math.abs(arc)/(PI/4)));
 let path=[],radius=postRadius+8;
 for(let n=0;n<=steps;n++){
  let angle=start+arc*n/steps;
  path.push(point(b.x+radius*Math.cos(angle),b.y+radius*Math.sin(angle)))
 }
 path.push(to);return path
}
function openPost(){
 if(!nearBoard())return;
 clearRoute();sideTab(4)
}
function mathDesk(message='',celebrate=false){
 let d=mathBoardData[city],r=mathRewards[city];
 let fireworks=Array.from({length:10},(_,i)=>mathFireworkHand(i)).join('');
 let body=celebrate
  ? '<div class="mathBoard solved ceremony"><div class="boardSeal">解题成功</div><h3>世界难题榜 · 兑现承诺</h3><div class="fireworkStage">'+fireworks+'<div class="rewardChest">◈<small>榜上重诺</small></div></div><p class="pledge">若能解出这道题，双手奉上极其丰厚的奖励。</p><strong class="rewardReveal">奖励已入账　'+r.silver+' 银铢　·　'+r.text+'</strong><div class="ceremonyNote">城主与榜亭众人共同见证，难题榜已留下你的名字。</div></div>'
  : mathSolved()
  ? '<div class="mathBoard solved"><h3>世界难题榜 · 已解</h3><p>这道题已经被你解出，城主按榜上约定兑现了奖励。</p><strong>已领取　'+r.silver+' 银铢　·　'+r.text+'</strong></div>'
  : '<div class="mathBoard reveal"><div class="boardSeal">榜文揭示</div><h3>世界难题榜 <span class="stamp">五年级思维题</span></h3><p class="pledge">若能解出这道题，双手奉上极其丰厚的奖励。</p><p>题目只用小学五年级知识，但需要分两到三步推理。</p><div class="mathQuestion">'+d.question+'</div><small class="mathHint">提示　'+d.hint+'</small><div class="mathAnswer"><input id="mathAnswer" type="number" inputmode="numeric" autocomplete="off" placeholder="填写整数答案"><button data-side="mathSubmit" class="redBtn">提交答案</button></div></div>';
 sidePanel(body+'<footer>'+(message||(mathSolved()?'本城难题榜已完成。':'答错不会扣除任何物品，可以重新思考后再答。'))+'</footer>',4,towns[city].name+' · 世界难题榜')
}
function submitMathAnswer(){
 if(mathSolved())return mathDesk();
 let d=mathBoardData[city],raw=document.querySelector('#mathAnswer')?.value.trim(),answer=Number(raw);
 if(!raw||!Number.isInteger(answer))return mathDesk('请填写一个整数答案。');
 if(answer!==d.answer){mathDesk('答案还不对，再检查计算步骤。榜单不会消失，也不会扣除奖励。');return}
 let reward=mathRewards[city];guild.mathSolved[city]=1;guild.ore[city]+=reward.ore;guild.cores+=reward.cores;
 for(let [i,n] of reward.supplies)stock[i]+=n;
 saveGoods();credit(reward.silver);tone(523,.35);tone(784,.55,.06,1046,'triangle',.12);
 mathDesk('解题成功。城主兑现了榜上承诺，奖励已经放入你的钱袋和行囊。',true);
}
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&overlay==='jianghu'&&document.activeElement?.id==='mathAnswer'){
  e.preventDefault();submitMathAnswer()
 }
});
function visitPost(){
 closePanel();clearRoute();
 if(nearBoard())openPost();
 else{
  let b=boardSite(),v=unit(b,runner);
  aimFor(point(b.x+v.x*73,b.y+v.y*73),'board')
 }
}
function boardArt(){
 let p=boardSite(),hover=nearBoard();
 ellipse(p.x,p.y,61,11,'#34211650');
 guildPicture(ctx,'bizprops',1,p.x,p.y-59,160,137);
 for(let j=0;j<4;j++){
  let u=(j*.25+clock*.43)%1;
  halo(p.x-40+27*j,p.y-32-u*90,12,'#ffcf5dbb')
 }
 let x=p.x+13,y=p.y-146;
 if(Math.abs(runner.x-x)<117&&Math.abs(runner.y-y)<85)y=p.y+38;
 sign(x,y,'山海悬赏榜',202,hover)
 sign(x,y+59,'世界难题榜',190,hover)
}
function escortDesk(){
 let s='<div class="dispatch">门下 '+guild.crew+' 人　·　随身 '+helpers()+' 人　·　押镖 '+escortCrew()+' 人'+sideButton('crew -1','撤回',!escortCrew())+sideButton('crew 1','派遣',!helpers()||escortCrew()>=6)+'</div>';
 for(let i of [16,17]){
  let j=jobs[i];
  s+='<div class="sideRow folioRow">'+guildIcon('bizprops',3,146,102)+'<div><b>'+j.name+'</b><span class="stamp">'+(i===16?'极难':'绝险')+'</span>'+j.legs.length+' 段 · '+j.count+' 波<small>'+j.legs.map(x=>x.name).join(' → ')+'　·　'+(i===16?'护送茶契':'雪关送冬衣')+'</small></div>'+sideButton('escort '+i,'接镖　'+(j.pay+escortBonus(i))+' 银',!!errand,'redBtn')+'</div>'
 }
 return s+'<small>每派一人，镖队耐久 +14、佣金 +16。长途风压会削弱灵术修复，请带足补给。</small>'
}
function bountyDesk(){
 let i=firstBoard+city;
 if(!errand||job!==i)postBounty(city);
 let j=jobs[i],k=j.quarry,d=notices[city],a=skyBeasts[k];
 let s='<div class="travelRow">'+towns.map((t,n)=>sideButton('toPost '+n,t.name+' · '+guild.boards[n]+' 令',n!==city&&!!errand,n===city?'chosen':'')).join('')+'</div>';
 s+='<div class="postcard">'+guildIcon('celestial',k,286,226)+'<div><h3>'+j.name+'<span class="stamp">第 '+(1+guild.boards[city]%3)+' 令</span></h3><p>'+d.issuer+'　·　'+d.opening+'</p><p>'+a[1]+'　·　'+a[2]+'</p><strong>三段空战 · '+j.count+' 波　赏银 '+j.pay+'　异宝 × 3　历练 +1</strong></div></div>';
 s+='<div class="mathBoard teaser"><h3>世界难题榜 <span class="stamp">'+(mathSolved()?'已解':'本城一题')+'</span></h3><p>若能解出这道题，双手奉上极其丰厚的奖励。</p><strong>'+ (mathSolved()?'本城榜题已完成':'五年级思维题 · 需要两到三步推理') +'</strong>'+sideButton('math',mathSolved()?'查看已领取奖励':'尝试解题',false,'redBtn')+'</div>';
 return s+'<div class="rowActions">'+(nearBoard()?sideButton('hunt','揭榜 · 前往御风阁',!!errand,'redBtn'):sideButton('post','前往城内悬赏榜',!!errand,'redBtn'))+'</div>'
}
function valleyDesk(){
 return '<div class="postcard">'+guildIcon('celestial',0,280,222)+'<div><h3>云上采药<span class="stamp">六波试炼</span></h3><p>药舟要飞过青崖、丹霞和玉泉。避开毕方的火羽，跟随药灯收集云露，最后击退守谷大鹏。</p><p>飞近灵草即可采集。每多收四株，结算多得一瓶云露。</p><strong>赏银 335　·　灵草 6 株起　·　云露 3 瓶起</strong></div></div>'+
 '<div class="rowActions">'+sideButton('valley','入谷 · 前往御风阁',!!errand,'redBtn')+sideButton('alchemy','云露丹房')+sideButton('shelf','山珍丹房')+'</div><small>现有灵草 '+guild.herb+' 株　·　云露 '+guild.dew+' 瓶　·　十八山药材 '+(fullSatchel()-guild.herb)+' 株</small>'
}
function flightDesk(k){
 let s=k===1?escortDesk():k===3?valleyDesk():bountyDesk();
 let hint=errand?'正在执行「'+jobs[job].name+'」。保留进度，完成或放弃后再接下一单。':
  k===1?'每段三道镖令须完成两道。每段结束自动存档，失利可从该段重新起飞。':
  k===3?'通关采药可反复挑战，丹房炼成的丹药能持续提升御风术。':
  '每城有三道轮换悬赏。可点城名沿驿道赶路，走到榜前按 F 揭榜。';
 sidePanel(s+'<footer>'+hint+'</footer>',k,k===4?towns[city].name+' · 山海悬赏录':'')
}
