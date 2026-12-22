// 每支队伍按本行所长备一份谢礼。顺序和旧委托编号一致。
const goods=[
 ['回春丸','武场','R','恢复 65 点气血'],
 ['醒神茶','武场','T','立即恢复踏风、震雷、回春'],
 ['修缮匣','空战','R','修复战机 85 点耐久'],
 ['护航符','空战','T','修复护送目标 70 点耐久'],
 ['松烟墨','空战','G','补充 55 点墨意']
];
const gifts=[
 [[0,1],[2,1]],[[3,2]],[[4,2]],[[0,3]],[[1,3]],[[4,2],[1,1]],
 [[2,2]],[[0,1],[3,1]],[[2,2],[3,1]],[[3,2]],[[3,1],[4,1]],[[0,2],[4,2]],
 [[3,3],[0,2]],[[1,3],[0,2]],[[2,3],[4,2]],[[3,3],[4,2]],[[1,2]],[[2,1],[0,2]]
];
const giftText=i=>gifts[i].map(([n,k])=>goods[n][0]+' × '+k).join('　');
const bagKey='moxingSupplies1';
let stock=[2,1,1,1,1],supplyCD=0,bagPage=0;
try{
 let saved=JSON.parse(localStorage.getItem(bagKey));
 if(Array.isArray(saved)&&saved.length===goods.length&&saved.every(n=>Number.isSafeInteger(n)&&n>=0))stock=saved
}catch{}
function saveGoods(){try{localStorage.setItem(bagKey,JSON.stringify(stock))}catch{}}
function receiveGift(){for(let [i,n] of gifts[job])stock[i]+=n;saveGoods()}
function useGood(code){
 let i=(duel?['KeyR','KeyT']:['KeyR','KeyT','KeyG']).indexOf(code);
 if(i<0||overlay||!duel&&mode!=='fight')return false;
 if(!duel)i+=2;
 if(sky&&i===3)return false;
 if(supplyCD>0||duel&&duel.wait>0)return true;
 let say=s=>duel?impact(runner,s,'#ffec9b',100):announce(s,1.2);
 if(!stock[i]){say(goods[i][0]+'已用尽');return true}
 let obj=i===0?duel:i===3?cart:hero;
 if(i===1){
  if(!duel.cd.slice(3,6).some(v=>v>0)){say('招式已就绪');return true}
  duel.cd.fill(0,3,6)
 }else if(i===4){
  if(hero.power===100){say('墨意已满');return true}
  hero.power=Math.min(100,hero.power+55)
 }else{
  let max=duel?160:obj.max;
  if(obj.hp>=max){say(duel?'气血已满':'耐久已满');return true}
  obj.hp=Math.min(max,obj.hp+[65,0,85,70][i])
 }
 stock[i]--;saveGoods();supplyCD=2.5;say(goods[i][0]+'　余 '+stock[i]);
 if(duel)burstAt(runner,'#7af7bf');else{particle(obj.x,obj.y,'#68ffcf',32,240,8);effect('ring',obj.x,obj.y,'#7cffca',.45,147)}
 tone(523,.48);tone(784,.5,.05,784,'sine',.14);return true
}
function supplyHud(){
 let range=duel?[0,1]:sky?[2,4]:[2,3,4];
 for(let [k,i] of range.entries()){
  let x=duel?84:99,y=duel?771+k*70:651+k*51;
  ctx.drawImage(black,x-86,y-30,172,60);
  guildPicture(ctx,'toolsBag',i,x-56,y,31,31);
  textAt(goods[i][2]+' '+goods[i][0]+' ×'+stock[i],x+14,y,18,stock[i]&&supplyCD<=0?'#ffdf98':'#cab9a7','center','serif')
 }
}
function supplyClick(p){
 if(p.x>(duel?156:168))return false;
 let start=duel?771:651,dy=duel?70:51;
 let index=Math.round((p.y-start)/dy);
 if(index<0||index>(duel?1:2)||Math.abs(p.y-start-index*dy)>26)return false;
 return useGood((sky?['KeyR','KeyG']:['KeyR','KeyT','KeyG'])[index])
}
const guardians=[
 ['渡头客','你护着一城粮，我只寻一封信。若你肯把拳收住半寸，我便信你。','他把旧账撕成两半，一半折成纸船，一半塞给了沈砚。上面没有欠粮人的姓名，只有一排已经结清的红指印。'],
 ['听泉客','当年我守住了寺里的图，却没守住山下的一口井。今日且看你会救哪一个。','听泉客给新誊的水利图添了两笔。第一笔是山门外的井，第二笔是井旁卖茶的棚子。卖茶人说，过路人第一碗不要钱。'],
 ['断桥客','这条路，我许过一个人，谁也不放过去。她说过若是送信的来，要先试试他的胆量。','他把一张空白的信纸夹进掌心。三十年前他在雪里等过一封回信。今夜，他要亲自去点亮桥头的第一盏灯。'],
 ['藏灯客','台上十年功，台下无人认。小兄弟，要救这一班人，先接我最后一折。','锣声歇了，台下还站着四个空凳。云班主让孩子们放上四盏茶，敬那些出手相助、却从不肯留下姓名的过客。']
];
function satchel(page=0){
 if(mode!=='port'||duel)return;
 clearRoute();resetInputs();overlay='bag';bagPage=page;
 if(page===3){closePanel();openPeakBook();return}
 let tabs=['行囊','江湖志','武学','传承谱'].map((name,i)=>'<button data-bag="'+i+'" aria-pressed="'+(page===i)+'">'+name+'</button>').join('');
 let body=page===2?manuals.map(([name,text],i)=>'<article><b>'+name+'　·　'+(guild.xp>i?'已习得':'历练 '+(i+1)+' 解锁')+'</b><p>'+text+'</p></article>').join('')+'<footer>武学历练 '+guild.xp+'　·　武场切磋或山海悬赏每胜一场，历练 +1。</footer>':page?guardians.map(([who,line,epilogue],i)=>{
  let done=completed(i)>=3;
  return '<article class="guardian">'+guildIcon(masterStyles[i].portrait,done?0:1,78,77)+'<div><b>'+towns[i].name+' · '+who+'</b><p>'+(done?epilogue:'完成本城三回主线，解开'+who+'的往事。')+'</p></div></article>'
 }).join('')+ (jobs.slice(0,storyCount).every((j,i)=>jobDone(i))?'<footer>四境终章　·　来年春，第一斗新稻送到了桥边的茶棚。有人问该谢谁。沈砚把茶钱压在碗底，笑着说，谢下一位帮你扶住门的人吧。</footer>':'<footer>四城主线全部完成后，揭晓终章。</footer>'):
 goods.map(([name,where,key,note],i)=>'<div class="good">'+guildIcon('toolsBag',i,60,57)+'<b>'+name+' × '+stock[i]+'</b><span>'+where+'　<kbd>'+key+'</kbd></span><small>'+note+'</small></div>').join('')+'<footer>战斗时按快捷键或点击左下角道具。共用 2.5 秒冷却，满值时不消耗。</footer>';
 $('panel').innerHTML='<div class="places bagTabs">'+tabs+'</div><div class="inventory">'+body+'</div><button id="close" class="icon" aria-label="关闭">'+icon('M5 5 19 19 M5 19 19 5')+'</button>';
 guildThumbnails();$('shade').hidden=false
}
$('bag').onclick=()=>{tap();satchel()}
