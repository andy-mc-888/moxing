// 原有 0～15 号主线保持原编号。两道旧镖令沿用 16、17，药谷和各城的榜单排在后面。
const valleyJob=18,firstBoard=19;
const skyBeasts=[
 ['毕方','赤羽引火','认准地上红影，火羽落下前飞离'],
 ['白泽','云镜折光','蓝色冰镜会向两侧散开'],
 ['大鹏','扶摇风眼','翼下起风，避开横贯云层的风带'],
 ['化蛇','沧浪回卷','水珠飞到尽头会折返一次'],
 ['九尾狐','九尾流萤','狐火会转弯，可用墨墙截住'],
 ['铜鸢','天机雷枢','金轮散出交错的两层电光']
];
const notices=[
 {issuer:'江船长',actor:2,place:'三江潮眼',sky:'river',trial:'salvage',
  opening:'渔火灭一盏，江心就多出一只空船。最后失踪的是个替娘送药的小伙子。',
  clues:['船板下有几片银鳞。','有人用芦管吹哨，指挥怪鸟扑灭了渔灯。','失踪的船全在一片假月光下面打转。'],
  ending:'鱼市重新开张。渡口头一趟船，送的是劫后团圆的一家人。',
  targets:[['潮眼化蛇',3],['断桅铜鸢',5],['照水狐王',4]]},
 {issuer:'苏药师',actor:4,place:'竹海浮岚',sky:'teaSky',trial:'light',
  opening:'一夜之间，山脚的泉水逆流入云。去找泉眼的药徒，到今天也没回来。',
  clues:['竹梢有爪印，落在一条蜿蜒的云路上。','山泉在半空结成了镜，照出三条不相通的路。','落在药田里的火羽，摸起来竟是凉的。'],
  ending:'泉水回到了竹筒里。苏药师把第一碗留给了走失七日的徒儿。',
  targets:[['青丘狐影',4],['霁月白泽',1],['焚林毕方',0]]},
 {issuer:'白都尉',actor:9,place:'孤烽雪岭',sky:'night',trial:'guard',
  opening:'昨夜一座烽台回了三次信号。守台的兄弟全在城里，谁在雪里掌灯？',
  clues:['烽台上插着半片比门板还大的黑羽。','云上有东西按着更鼓的节拍传回了假信。','关外三座烽台一齐结了冰。'],
  ending:'烽火台拆掉了假灯。雪停时，最后一队运粮人也从关外回来了。',
  targets:[['负雪大鹏',2],['窃烽铜鸢',5],['霜岭白泽',1]]},
 {issuer:'顾灯师',actor:10,place:'万灯回廊',sky:'town',trial:'gates',
  opening:'今夜河上放了一百盏灯，回来一百零一盏。多出的那盏，一直在替谁引路。',
  clues:['灯芯里落了一根红羽，昨夜的火从天上来。','水上的倒影正沿着灯阵逆流而上。','天光被一双大翅膀遮了三天。'],
  ending:'第百零一盏灯旁系着平安信。灯师替寄信的人念给了整条街听。',
  targets:[['夜巡毕方',0],['沉灯化蛇',3],['卷帘大鹏',2]]}
];
function leg(name,scene,squadrons,challenge,clue){
 return {name,scene,waves:squadrons.split(' '),challenge,clue}
}
function configureContract(i,brief){
 brief.count=brief.legs.reduce((n,l)=>n+l.waves.length,0);
 brief.scene=brief.legs[0].scene;
 jobs[i]=brief
}
configureContract(16,{
 team:'万里镖局',name:'千里茶镖',unit:'镖队',npc:'方茶农',actor:5,pay:1260,grade:5,
 radio:[['方茶农 · 万里镖局','这批秋茶换的是山下七村的口粮。拆开看，茶砖里还封着被人抹掉的田契。'],['青羽 · 孔雀翎','敌人盯的是镖尾。你盯住后方，我会把雷雨落点标在云上。']],
 ending:'茶砖到了县衙。七村老人撬开封泥，从一方小小的茶砖里取回了祖辈的田地。',
 legs:[
  leg('雾渡','teaSky','wamw amggw wamma Bgwma','gates','过了雾渡，镖尾上多了一截陌生的红绳。'),
  leg('风陵','field','gaaww mamwg wagaam Bmgwam','salvage','捞回两只镖匣。少掉的那张契，夹在领镖人的袖里。'),
  leg('夜探','night','mgwwa aammgg gmaaaw Bwwmga','lens','留影里，蒙面客的扳指正是伪造田契的那一枚。'),
  leg('断云','ironSky','awgmam gawwmg mgwaagm Bmgwaag',null,'')
 ],leaders:['飞蝗号','庚金号','雾隐号','断云总舵']
});
configureContract(17,{
 team:'万里镖局',name:'雪夜重镖',unit:'镖队',npc:'许驿使',actor:8,pay:1980,grade:6,
 radio:[['许驿使 · 万里镖局','关外雪埋了三条山道。这一镖是两千件冬衣，每一件领口都缝着家书。'],['青羽 · 孔雀翎','黑旗军布下五道封锁。雷云穿过红影时用空格冲刺，护住镖舟才能过关。']],
 ending:'驿使收回两千枚报平安的指印。最后一枚有点歪，是守关孩子蘸着糖画的。',
 legs:[
  leg('出关','field','mwaga agwwgm gmgaww Bamgwg','guard','守桥人举起第三盏灯，领航舟终于等到了接应。'),
  leg('烽海','ironSky','mgaawm wammag aawgmgg Bagmwgm','light','沿烽台排出的灯路往前，前哨已被人占了。'),
  leg('沉星','night','awmaag gmawgmg wammgaw Bmwagma','lens','留影指向那艘没点灯的云舟。它正在调遣拦路的追兵。'),
  leg('危崖','ironSky','agmwgma mggawaw gwmmaga Bagwgmm','salvage','冬衣一件不少。连封在衣领里的信，也都在。'),
  leg('长夜','night','mmaagww gmmwgaa gawamwmg Bawmmagg',null,'')
 ],leaders:['飞雪号','赤烽号','夜巡号','金翎号','夜猎号']
});
configureContract(valleyJob,{
 team:'百草药谷',name:'云上采药',unit:'药舟',npc:'苏药师',actor:4,pay:335,grade:1,valley:true,
 radio:[['苏药师 · 百草堂','每隔十年，药谷的三片浮岛就会升入云中。跟着药舟上去，只有异兽振翅时，药花才开。'],['沈砚 · 御风少年','贴近灵草，把它们收进药舟。彩色花露要留着炼丹。']],
 ending:'三岛沉入白雾，药香落满了船舱。带回的灵草和花露已经送到丹炉旁。',
 legs:[
  leg('青崖','teaSky','01 301','gates','青崖见光。药舟捧回一瓶还沾着晨雾的花露。'),
  leg('丹霞','field','043 410','light','三盏药灯齐明，风中传来另一声清啼。'),
  leg('玉泉','teaSky','342 X10',null,'')
 ],quarry:2,leaders:['毕方','九尾狐','守谷大鹏']
});
function postBounty(town){
 const d=notices[town],cycle=guild.boards[town]%3,[name,k]=d.targets[cycle];
 let wing=d.targets[(cycle+1)%3][1],ally=d.targets[(cycle+2)%3][1];
 configureContract(firstBoard+town,{
  team:'山海悬赏录',name,unit:'巡队',kind:'patrol',npc:d.issuer,actor:d.actor,pay:595+cycle*115,grade:3+cycle*.5,
  town,quarry:k,leaders:['探路哨','破阵使',name],ending:d.ending,
  radio:[[d.issuer+' · '+towns[town].name,d.opening],[d.issuer+' · 悬赏令',d.clues[cycle]+'请你带巡队上天，去'+d.place+'查个明白。'],['青羽 · 孔雀翎',name+'的绝技是'+skyBeasts[k][1]+'。'+skyBeasts[k][2]+'。']],
  legs:[
   leg('探踪',d.sky,'w'+wing+'a '+k+'maw g'+ally+'w'+wing,d.trial,d.clues[cycle]),
   leg('辨影',town===2?'ironSky':'night',ally+'maw '+wing+'ga'+k+' B'+k+'m'+ally,'lens','影中缠着旧封条，认准'+name+'，追到'+d.place+'。'),
   leg('合围',d.sky,'ga'+wing+'w '+ally+'ma'+wing+' X'+wing+'w'+ally,null,'')
  ]
 })
}
for(let i=0;i<4;i++)postBounty(i);
function commissionFlight(i){
 if(duel||outside||errand||mode!=='port'||!guildFlight(i)||!jobs[i]||townFor(i)!==city)return;
 job=i;chosenChapter=0;startErrand();
 visitGarage()
}
function flightSegment(j,n){
 return j.legs.slice(0,n).reduce((total,l)=>total+l.waves.length,0)
}
function contractCard(id){
 let j=jobs[job],pause=id==='pause',lost=id==='loss',title=pause?'飞行暂停':lost?'航线受阻':j.team+' · 交卷';
 let index=voyage.leg+1;
 let failure=hero.hp<=0?'沈砚气血耗尽。':j.unit+'未能抵达。';
 let head=pause?j.name+' · '+j.legs[index-1].name:lost?failure:j.ending;
 let line=pause||lost?'第 '+index+' / '+j.legs.length+' 段　·　第 '+wave+' / '+j.count+' 波<br>返回御风阁后可从「'+j.legs[index-1].name+'」重新起飞。':
  '击退 '+kills+' 敌　·　<em>赏银 +'+earned+'　·　现有 '+ship.money+' 银铢</em><span class="prize">'+voyage.prize+'</span>';
 let action=pause?'继续飞行':lost?'回御风阁再战':'返回城镇';
 let links=pause?'<button id="learn">招式谱</button><b></b><button id="reset">返回御风阁</button>':lost?'':'<button id="toGarage">修习御风术</button>';
 if(pause||lost)links+=(links?'<b></b>':'')+'<button id="dock">返回城镇</button>';
 if(!pause&&!lost&&j.valley)links+='<b></b><button data-side="alchemy">去炼丹</button>';
 return {title,body:'<div id="results">'+head+'<br>'+line+'</div><button class="stroke" id="primary">'+action+'</button><div class="links">'+links+'<b></b><button id="leave">返回主界面</button></div>'}
}
