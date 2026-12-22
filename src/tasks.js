// 顺序同时对应旧存档的任务位和各城的队伍。商队保留原三章。
const sagas=[
 {name:'一斗新稻',theme:'稻种入城后，谁在冒领赈粮？'},
 {name:'竹溪寻源',theme:'一场怪病，把药师、茶农和古寺连在了一起。'},
 {name:'雪关来信',theme:'关桥断了，桥那头的孩子还在等一封回信。'},
 {name:'灯火归舟',theme:'河灯逆流而上，戏台下有人悄悄换了水令。'}
];
const jobs=[
 {team:'商队',name:'稻种护航',place:'西市车马行',npc:'陆掌柜',actor:1,unit:'商队',intro:'两架运输机要给朝阳城送稻种。沈砚，能请你和青羽为商队护航吗？',goal:'护送两架运输机，穿越三段航线。'},
 {team:'船队',name:'江上护航',place:'东岸码头',npc:'江船长',actor:2,unit:'船队',intro:'稻种落地那晚，有人拿着通关印来领赈粮。印是真的，收条却署着去世多年的老船长的名。护送药船过峡，咱们去查账。',goal:'护送两艘药船过峡，击退拦江的断江号。',scene:'river',kind:'boat',pay:245,leader:'断江号',waves:['gwmwgmg','gmwawmgg','Bmgamggm'],
  radio:[['江船长 · 红帆船队','我认得这笔迹。爹去世前手一直抖，可这张收条上的字，一笔也没颤。'],['青羽 · 僚机','断江号要抢收条！沈砚，守住两艘红帆船，我来盯住后方。']],
  ending:'药船靠岸。林捕头对过印泥，脸色一变。官匣里的通关印，已经被人换成了木头。'},
 {team:'巡捕队',name:'追捕飞贼',place:'北门岗哨',npc:'林捕头',actor:3,unit:'巡队',intro:'偷印的飞贼要去截走最后一船赈粮。黑帆号给他开路，你认准紫翼机，千万别让他带着真印出关。',goal:'保护巡逻机，击退黑帆号，逼停标有「飞贼」的座机。',scene:'night',kind:'patrol',pay:300,leader:'黑帆号',waves:['gmwgawgm','gmawgmgm','BwgTmamg'],
  radio:[['林捕头 · 巡捕队','巡逻机已跟上。前面是接应小偷的机群，他就藏在最后一队里。'],['沈砚 · 飞墨一号','收到。等标记出现，我来逼停他的座机。你们准备接人。']],
  ending:'真印归匣，赈粮逐户送到。来年春天，两岸的稻苗一齐返青。',
  farewell:[['林捕头 · 巡捕队','通关印找回来了。飞贼的账册里还夹着一张收条，写着明年第一斗新稻归他。'],['沈砚 · 飞墨一号','这一斗早就许给山君了。留在地里，往后年年都有。']]},
 {team:'药师队',name:'百草救急',npc:'苏药师',place:'西坡药圃',actor:4,unit:'药队',scene:'field',pay:165,
  errand:['药篓','收集','药材已经装机，去给山里送药吧。'],
  intro:'山坳里的孩子接连发热。奇怪的是，隔着一条溪，东岸却没人生病。帮我收好三只药篓，飞过去看看。',
  goal:'镇内收齐三只药篓，再掩护运输机穿越枫岭。',waves:['wwa','wmwm','awmgw'],
  radio:[['苏药师 · 百草堂','药篓已绑牢。前方山道塌了，只剩这条空路。'],['青羽 · 僚机','山后有截击机绕过来，别让它们追上药师。']],
  ending:'孩子们退了烧。苏药师在水缸底摸到一层蓝泥，茶帮送来的新茶上也沾着同样的泥。'},
 {team:'茶帮',name:'头春过峡',npc:'方茶农',place:'南岸栈桥',actor:5,unit:'茶船',kind:'boat',scene:'river',pay:205,
  intro:'蓝泥只在废窑旁才有，那里的水早该断了。我带春茶过峡，沿途找找哪条渠又开了口。',
  goal:'护送两艘茶船，抵挡前后夹击。',waves:['awaw','mwagw','wamawm'],
  radio:[['方茶农 · 茶帮','看后船拖出的水纹，过了第三座石墩，水就开始泛蓝。'],['沈砚 · 飞墨一号','我从空中跟住后船，青羽帮我看住另一侧。']],
  ending:'茶船在石墩下找到一道新开的暗渠。能查出上游闸口的水利图，昨夜刚从竹林寺失窃。'},
 {team:'护经队',name:'追索失卷',npc:'净远师父',place:'竹林寺门',actor:6,unit:'护经',kind:'patrol',scene:'night',pay:260,target:'窃卷者',
  intro:'盗图人要把废窑的污水引进茶田。他正往雨云里逃，图上的墨遇水就化，得赶在落雨前截住他。',
  goal:'跟随护经队，在最后一波截住窃卷者。',waves:['mwwgm','amgmww','mmTawgm'],
  radio:[['净远师父 · 竹林寺','失卷装在一只竹筒里。窃卷者的紫翼机藏在机群后面。'],['青羽 · 僚机','等紫翼机靠近，我来标出目标。']],
  ending:'暗渠封住了。竹林寺的水利图从此有了两份，一份藏在寺里，一份挂在村口。',
  farewell:[['净远师父 · 竹林寺','你看，旧图上这一笔不是山脊，是截水闸。敲三声钟，请茶帮落闸。'],['青羽 · 僚机','底下的孩子也在数钟声。三声了！溪水正一点点变清。']]},
 {team:'工匠队',name:'重铸关桥',npc:'鲁铁匠',place:'西炉铁坊',actor:7,unit:'工匠',scene:'town',pay:175,
  intro:'关桥断了。今早有人用绳子吊来一封信，信封上只写着“给桥那头的爹”。先帮我把修桥的铁索送过去。',
  goal:'护送架桥物资，重点提防重型机从上方袭击。',waves:['gw','wgmw','gawgwm'],
  radio:[['鲁铁匠 · 工匠队','铁索太沉，运输机爬不高。'],['沈砚 · 飞墨一号','保持航向。我会守住你们上方。']],
  ending:'铁索扣上了桥墩。试桥的第一辆邮车刚出城就遭到袭击，三袋家书散落在关内。'},
 {team:'驿递队',name:'雪夜寻邮',npc:'许驿使',place:'东驿马厩',actor:8,unit:'邮机',scene:'night',pay:220,
  errand:['邮袋','找回','信件已经装妥，护送邮机出关。'],
  intro:'铁隼号掀翻了邮车。找回三只邮袋，和我连夜飞到北哨。那封没写名字的信，我知道要交给谁。',
  goal:'在关内找回三只邮袋，再护送邮机夜航。',waves:['awwa','ammwg','magawm'],
  radio:[['许驿使 · 飞驿','家书都在了。最上面那封，是个孩子写给爹爹的。'],['青羽 · 僚机','我已看到边关灯火。还有几拨敌机，我们护你过去。']],
  ending:'白都尉认出女儿画的小桥。信纸上，孩子还画下了每天黄昏从桥洞下钻出的铁隼号。'},
 {team:'守关队',name:'破阵雁门',npc:'白都尉',place:'北城楼下',actor:9,unit:'守军',kind:'patrol',scene:'field',pay:285,leader:'铁隼号',
  intro:'我们一直盯着山脊，没想到铁隼号藏在桥下。天就要黑了。沈砚，跟我升空，护住新桥！',
  goal:'迎击重型编队，击退最后出现的铁隼号。',waves:['gwmwa','mgaawm','Bmgawwm'],
  radio:[['白都尉 · 雁回关','铁隼号还在云后。先头部队已经过了山脊。'],['沈砚 · 飞墨一号','我带青羽迎上去，你们别离开关口。',4]],
  ending:'关桥再度通行。小姑娘收到了回信，信纸上是父女俩手牵手走过新桥的画。',
  farewell:[['白都尉 · 雁回关','铁隼号撤了。劳你帮我捎个口信，就说爹看懂她的画了。'],['沈砚 · 飞墨一号','她托驿使带了两张纸。另一张空着，等你画回去呢。']]},
 {team:'灯彩坊',name:'一河星火',npc:'顾灯师',place:'西市灯棚',actor:10,unit:'灯船',kind:'boat',scene:'river',pay:180,
  errand:['河灯','点亮','河灯已经点亮，护送灯船驶向下游。'],
  intro:'昨夜放走的花灯，今早竟漂回戏台。点亮三盏引路灯，再护着灯船走一趟，看这水是从哪里倒流的。',
  goal:'点亮城中三盏河灯，再从空中守护灯船。',waves:['mwa','gwaa','wmamg'],
  radio:[['顾灯师 · 灯彩坊','三盏引路灯都亮了。头船已经驶离码头。'],['青羽 · 僚机','我会跟着灯影飞。敌机正从两岸逼近。']],
  ending:'灯船在回水湾打了个转。顾灯师捞起一盏戏班的莲花灯，灯座下压着半枚开闸令。'},
 {team:'河务司',name:'截回水令',npc:'严司丞',place:'东岸水署',actor:11,unit:'河务',kind:'patrol',scene:'town',pay:230,target:'伪令使',
  intro:'这半枚是试印。两名伪令使各拿了一半成印，要趁压轴戏开场骗开上游水闸。两人都得截住。',
  goal:'掩护河务巡逻机，先后拦截两名伪令使。',waves:['wmaw','aTwmw','gmTwam'],
  radio:[['严司丞 · 河务司','两个信使各带半枚假令。漏掉哪一个，都会留下后患。'],['沈砚 · 飞墨一号','收到。先拦住前队，再追后面的紫翼机。']],
  ending:'假令拼在一起，背面露出一只夜枭。戏班认出了它，正是昨晚逼他们交出水路图的夜枭号。'},
 {team:'梨园班',name:'压轴归航',npc:'云班主',place:'北街戏台',actor:12,unit:'戏班',scene:'night',pay:295,leader:'夜枭号',
  intro:'我们把试印藏在灯里，才送出了消息。如今水闸保住了，夜枭号却守在返乡的航路上。请带孩子们回家。',
  goal:'护送戏班返乡，在夜空中迎战夜枭号。',waves:['wwagm','mmmwag','Bawmmwg'],
  radio:[['云班主 · 梨园班','我们跟在你后面。孩子们说，想在云上再唱一折。'],['青羽 · 僚机','听见了。等夜枭号退去，这片夜空就是他们的戏台。']],
  ending:'夜枭号败退。戏班赶在落幕前回到了故乡，沿河人家都推开了窗。',
  farewell:[['云班主 · 梨园班','孩子们问，灯还会漂回来吗？'],['沈砚 · 飞墨一号','往机翼下面看。那盏莲花灯已经过了桥，正往你们家去。'],['云班主 · 梨园班','好。锣鼓起，最后这一折，唱《归舟》！']]},
 {team:'义仓',name:'山君还斗',place:'南埠粮栈',npc:'陆掌柜',actor:1,unit:'粮船',kind:'boat',scene:'river',pay:410,leader:'吞仓号',
 intro:'山君送还那只破斗，斗里钉了十八颗铜钉。每起一颗，就露出一个村名。吞仓号把持渡口，今夜我们得把新种送进十八山。',
 goal:'护住两条粮船，在雨雾里循灯入山，打通粮道。',waves:['ggamwgmm','mgaagwgm','Bggmamgw'],
 radio:[['陆掌柜 · 义仓','他们出十倍的价钱，买我们船上这斗米。'],['沈砚 · 飞墨一号','斗底的字我还记着。只许下地，不许上秤。']],
 farewell:[['山君 · 玄天号','还剩一颗钉，是留给谁的？'],['陆掌柜 · 义仓','去年替咱们点灯的人。他们没村名，住在船上。'],['青羽 · 僚机','看！他们把泥装上了船，船头已有一畦青。']],
 ending:'十八盏灯次第熄灭。沿河新订了借种的规矩，借一斗，来年只须替下一条船点一夜灯。'},
 {team:'泉社',name:'一盏分泉',place:'南坡茶棚',npc:'方茶农',actor:5,unit:'茶队',scene:'field',pay:355,leader:'断泉号',
 intro:'水清了，上游却砌起一道私堰，卖水比卖茶还贵。水利图背后还有半张分泉约。请你送我去旧窑，找会认这几个手印的人。',
 goal:'穿过五道风门，将分泉约送到窑口。',waves:['gmmwag','gamwmag','Bmwgmgaw'],
 radio:[['方茶农 · 泉社','当年旱得厉害，窑工把最后一缸水让给了茶田。'],['青羽 · 僚机','可断泉号上挂着窑工的旗。师傅，那旗怎么倒着挂？']],
 farewell:[['方茶农 · 泉社','倒挂窑旗，是请人来救火。窑工也被困在堰下了。'],['沈砚 · 飞墨一号','让我们一块把堰拆开。水流到哪儿，约就算到哪儿。']],
 ending:'两岸轮流守渠。茶棚多了一张长凳，窑工下工路过，第一盏茶从不收钱。'},
 {team:'修桥社',name:'无名桥碑',place:'南关碑亭',npc:'鲁铁匠',actor:7,unit:'桥工',scene:'night',pay:370,leader:'裂石号',
 intro:'桥头新碑只刻了一个捐资人的名。昨夜桥下传来凿声，天亮就少了七块桥板。去旧栈道找回桥契，桥可不能再收买路钱了。',
 goal:'在雪夜捡回两截桥契，击退裂石号。',waves:['mmggwa','aggmawm','Bggmamgw'],
 radio:[['鲁铁匠 · 修桥社','桥契是刻在铁片上的。谁家出了木头，谁家出了力，一笔不落。'],['沈砚 · 飞墨一号','桥板都铺在旧栈道上。他们想把过路人赶去那边。',3]],
 farewell:[['鲁铁匠 · 修桥社','这么多人的名字，碑背面也刻不下。'],['青羽 · 僚机','那孩子在碑脚写了四个字。师傅，够不够？'],['鲁铁匠 · 修桥社','众人之桥。够了！']],
 ending:'桥契嵌入碑心。七块旧板铺成了桥边的避雪亭，守亭人每晚替行客温一壶茶。'},
 {team:'渡灯会',name:'渡尽孤灯',place:'南门义渡',npc:'顾灯师',actor:10,unit:'渡船',kind:'boat',scene:'river',pay:390,leader:'沉璧号',
 intro:'戏唱完了，水上还有一盏灯没有熄。摆渡人说，回水湾的纤夫困在沙洲。沉璧号封了渡口，怕他们揭穿伪令的来路。',
 goal:'给失去方向的领航机引路，掩护渡船接人。',waves:['gmmagw','gmgaamw','Bmgwmgam'],
 radio:[['顾灯师 · 渡灯会','那盏灯的灯芯是旧戏服捻的，油早该烧干了。'],['青羽 · 僚机','沙洲上有人护着火苗！把渡船引到背风面。']],
 farewell:[['顾灯师 · 渡灯会','离岸时，最后上船的老人又点起一盏灯。'],['沈砚 · 飞墨一号','他还在等谁？',2],['顾灯师 · 渡灯会','等咱们。天这么黑，他说飞在天上的人也得认路。']],
 ending:'纤夫带回了伪令的铸模。回水湾从此有了一座不落锁的灯亭，谁都可以去添一勺油。'},

];

const storyCount=16;
const guildFlight=i=>i>=storyCount;
const escortJob=i=>i===16||i===17;
const chapterNo=i=>i<12?i%3:escortJob(i)?(i===16?0:2):3;
const previousJob=i=>i<12?i-1:(i-12)*3+2;
let job=0,doneBits=0,chosenChapter=0;
try{doneBits=Number(localStorage.getItem('moxingAirJobs'))||0}catch{}
const jobDone=i=>i===0?finished:!!(doneBits&(1<<i));
// 旧版本允许跳着做委托。已完成的可重玩，未完成的按本城顺序开放。
const nextJob=t=>indices(t).find(i=>!jobDone(i));
const jobOpen=i=>guildFlight(i)||jobDone(i)||nextJob(townFor(i))===i;
const difficulty=(i,c)=>'难度 '+(i===0?c+1:i<3?i+3:i===12?6:chapterNo(i)+1);
let unlocked;
const missionTitle=()=>guildFlight(job)?jobs[job].team+' · '+jobs[job].name:job?sagas[townFor(job)].name+' · '+jobs[job].name:'第'+iz[ch]+'章　'+names[ch];
const missionScene=()=>voyage?currentLeg().scene:job?jobs[job].scene:scenes[ch];
function offer(i){
 if(mode!=='port'||nearby()!==i)return;
 if(!jobOpen(i)){
  const first=nextJob(city);
  resetInputs();overlay='locked';
  $('panel').innerHTML='<h2 class="orn"><i></i>'+jobs[i].name+'<i></i></h2><div id="results">先完成「'+jobs[previousJob(i)].name+'」才能接下这项委托。<br>当前主线　'+jobs[first].name+' · '+jobs[first].team+'</div><button class="stroke" data-walk="'+first+'">前往队伍</button><div><button class="backlink" id="close">返回城镇　Esc</button></div>';
  $('shade').hidden=false;return
 }
 resetInputs();overlay='offer';job=i;chosenChapter=finished?0:highest;
 const j=jobs[i];
 let choices='';
 if(!i){
  choices='<div class="chapters">'+names.map((name,k)=>'<button data-chapter="'+k+'" '+(k>highest?'disabled':'')+' aria-pressed="'+(k===chosenChapter)+'">'+iz[k]+' · '+name+(k>highest?'（未开）':'')+'</button>').join('')+'</div>'
 }
 $('panel').innerHTML='<div class="brief"><small>'+towns[city].name+'主线　·　'+sagas[city].name+'　 /　第'+iz[chapterNo(i)]+'回'+'</small><h2 class="orn"><i></i>'+j.name+'<i></i></h2>'+
 '<div class="request"><canvas width="200" height="220" id="client"></canvas><div><strong>'+j.npc+' · '+j.team+'</strong><div>'+j.intro+'</div></div></div>'+
 choices+'<div class="goal"><span id="itinerary">'+itinerary()+'</span><br>'+j.goal+'<br><span id="difficulty">'+difficulty(i,chosenChapter)+'</span>　·　酬金 <b id="pay">'+bounty(i,chosenChapter)+'</b> 银铢　·　'+giftText(i)+'</div><button id="accept"  class="stroke">'+'接受委托'+'</button><div><button class="backlink" id="close">稍后再来　Esc</button></div></div>';
 $('shade').hidden=false;
 const g=$('client').getContext('2d'),r=folks[j.actor],w=196*r[2]/r[3];
 g.drawImage(actorSheet(j.actor),...r,100-w/2,12,w,196)
}
function accept(){
 if(overlay!=='offer'||nearby()!==job||!jobOpen(job))return;
 startErrand()
}
function resultCard(id){
 if(voyage)return contractCard(id);
 const j=jobs[job],pause=id==='pause',lost=id==='loss',next=id==='win'&&!job;
 const saga=sagas[townFor(job)];
 let title=pause?'飞行暂停':lost?'任务失利':next?'平安抵达':job>=12&&j.farewell?'卷终 · '+saga.name:'委托完成';
 let desc=pause?missionTitle():lost?(cart.hp<=0?j.unit+'未能抵达，任务中断。':'飞墨一号失去动力，任务中断。'):next?names[ch]+'已过，下一站 · '+names[ch+1]:job?j.ending:'两架运输机平安降落。返航时，江船长送来一张盖着通关印的可疑收条。';
 let primary=pause?'继续飞行':lost?'回到机库':next?'准备下章':'返回城镇';
 let links=!pause&&!lost?'<button id="toGarage">战机升级</button><b></b>':pause?'<button id="learn">招式谱</button><b></b><button id="reset">返回机库</button><b></b>':'';
 if(pause||lost||next)links+='<button id="dock">返回城镇</button><b></b>';
 links+='<button id="leave">返回主界面</button>';
 let clue='';
 if(unlocked!=null&&!pause&&!lost){
  const n=jobs[unlocked];
  clue='<button class="lead" data-walk="'+unlocked+'">新主线已解锁　'+n.name+'　·　前往'+n.team+' 〉</button>'
 }
 let body='<div id="results">'+desc+'<br>击退敌机 '+kills+' 架　·　'+j.unit+'耐久 '+Math.ceil(Math.max(cart.hp,0)/cart.max*100)+'%'+(earned?'<br><em>酬金 +'+earned+' 银铢　·　现有 '+ship.money+' 银铢</em><span class="prize">'+j.team+'谢礼　'+giftText(job)+'</span>':'')+clue+'</div><button class="stroke" id="primary">'+primary+'</button><div class="links">'+links+'</div>';
 return {body,title}
}
function drawBoats(){
 for(let a of [secondPlane(),cart]){
  let w=a===cart?213:148,h=w*boatCrop[3]/boatCrop[2],water=a.y+h*.37;
  ctx.save();ctx.translate(a.x,water);
  for(let i=0;i<15;i++){
   let t=(i/15+clock*.58)%1;
   path([point(-w*(.4+t*.66),i%2?6:-3),point(-w*(.2+t*.5),Math.sin(i)*5)],'rgba(255,255,238,'+(1-t)*.87+')',2)
  }
  ctx.rotate(Math.sin(clock*2.65+a.x*.01)*.022);
  if(cart.ifr>.16)ctx.filter='brightness(1.55)';
  ctx.drawImage(imgs.boat,...boatCrop,-w/2,-h+3,w,h);ctx.restore()
 }
}
