// 商铺就在四境驿道的十字口。店铺和库存长期保留，来客在路口等候，离店不自动扣款。
const stallPoint=point(1590,870);
const nearStall=()=>outside&&dist(runner,stallPoint)<105;
const wareNames=[...tradeNames,'青羽扇','绣玉囊','紫晶镜'];
const wareEffects=['四城货栈也收购','四城货栈也收购','四城货栈也收购','持有时航速 +8%','持有时青羽威力 +24%','持有时锁定距离 +70'];
const shopPeople=[
 ['临水茶客','guestTea',0,'山里新茶到货了么？我这把扇子可是从海边带来的。'],
 ['织金娘子','guestWeaver',1,'一寸锦，一寸金。带两匹好绢去灯河，定能换个好价。'],
 ['行脚郎中','guestMedicine',2,'等我这匣药送到关外，雪也该化了。'],
 ['沙海驼商','guestCaravan',3,'没想到在这十字口也有人识得南海来的珠子。'],
 ['云游道人','guestMystic',1,'我看货，也看缘分。稀罕物件随身留一件就够了。'],
 ['驿路掌柜','guestBroker',0,'我要赶黄昏的渡船。开个价，合适咱们就成交。']
];
const shopState={line:[],leaving:[],spawn:0,msg:''};
// 每跨过一个排队位置正好走三步，到站时双脚合拢。折返时先转回侧身。
const counterX=stallPoint.x+119, queueGap=120, strideLength=queueGap*2/3;
function countWare(i){return i<3?guild.goods[i]:guild.wares[i-3]}
function addWare(i,n){if(i<3)guild.goods[i]+=n;else guild.wares[i-3]+=n}
function shopDesk(message=''){
 let s='<div class="postcard">'+guildIcon('bizprops',0,305,205)+'<div><h3>十字驿 · '+(guild.shop?'江南小铺':'等你开张')+'</h3><p>从南门走上四境驿道，到十字路口摆摊。各地客商会自己沿路过来，带货来卖，也会出价收货。</p><strong>'+(guild.shop?'已成交 '+guild.trades+' 笔　·　货物已入库':'开张免费，行会赠两包云茶、一匹绢帛。')+'</strong></div></div>';
 s+='<div class="travelRow">'+[3,4,5].map(i=>guildIcon('shopWares',i,63,66)+'<div>'+wareNames[i]+' × '+countWare(i)+'<small>'+wareEffects[i]+'</small></div>').join('')+'</div>';
 s+='<div class="rowActions">'+sideButton('shop',guild.shop?'回驿道看店':'前往驿道开店',!!errand,'redBtn')+sideButton('wholesale','四城货栈 · 订单')+'</div>';
 sidePanel(s+'<footer>'+(message||(errand?'完成或放弃当前委托后可以出城。城内货栈照常收货。':'这三件奇货只有客商出售，同名效果不叠加。卖掉最后一件时失去加成。'))+'</footer>',2)
}
function visitStall(){
 if(errand||mode!=='port'||duel)return;
 closePanel();clearRoute();
 if(nearStall()){openStall();return}
 marketRoute=8;
 if(outside)aimFor(stallPoint,'shop');else aimFor(gate,'exit')
}
function openStall(){
 if(!nearStall()||errand)return;
 resetInputs();clearRoute();overlay='stall';
 if(!guild.shop){
  guild.shop=1;guild.goods[0]+=2;guild.goods[1]++;
  shopState.msg='开张大吉　·　行会送来云茶 × 2、绢帛 × 1';saveGuild();tone(395,.34);tone(784,.47,.07,974,'sine',.13)
 }
 $('portNav').hidden=true;$('shade').hidden=false;
 tickStore(0);
 if(shopState.line[0]?.served)quoteCustomer(shopState.line[0]);
 showStall();paintPort()
}
function leaveStall(){
 $('portNav').hidden=false;closePanel();townBackground();paintPort()
}
function newCustomer(n){
 let actor=shopPeople[n%shopPeople.length];
 let stock=[3,4,5,1,3,5,4,0,5,3,4,2][n%12];
 let cost=[19,17,21,71,104,82][stock]+(n*13%19);
 return {x:counterX+3*queueGap,y:866,actor,n,offer:stock,cost,turn:0,served:false}
}
function walkCustomer(a,goal,dt,leaving=false){
 const dx=a.x-goal;
 if(dx<=0){
  a.turn=Math.min(.8,a.turn+dt);
  return
 }
 if(a.turn>0){
  a.turn=Math.max(0,a.turn-dt*3);
  return
 }
 a.x-=Math.min(dx,dt*(leaving?167:150));
 const lane=leaving?23*sat((counterX-a.x)/72):0;
 a.y=roadFoot(point(a.x,871)).q.y+lane
}
function quoteCustomer(a){
 // 到柜台时才看库存。队伍前面的人可能已经买走了最后一件货。
 let {n,actor,offer:stock}=a;
 let want=({3:3,4:4,6:5})[n%12]??actor[2];
 if(stock===want||!countWare(want)){
  let choices=wareNames.map((_,i)=>i).filter(i=>i!==stock&&countWare(i));
  want=choices.length?choices[n%choices.length]:(stock+1)%3
 }
 a.want=want;
 a.bid=[43,46,44,97,141,124][want]+(n*17%15)
}
function tickStore(dt){
 if(!guild.shop)return;
 let t=shopState;t.spawn-=dt;
 if(t.line.length<3&&t.spawn<=0){
  t.line.push(newCustomer(guild.visitors+t.line.length));t.spawn=2.85
 }
 for(let [i,a] of t.line.entries()){
  walkCustomer(a,counterX+i*queueGap,dt);
  if(!i&&a.x===counterX&&!a.served){
   a.served=true;quoteCustomer(a);
   if(overlay==='stall'){showStall();tone(645,.21,.043,895)}
  }
 }
 for(let a of t.leaving)walkCustomer(a,920,dt,true);
 t.leaving=t.leaving.filter(a=>a.x>920)
}
function showStall(){
 let t=shopState,a=t.line[0],ready=a?.served;
 let s='<section class="stallSheet"><header><h2>江南商行 · 十字驿</h2><span>成交 '+guild.trades+' 笔　　银铢 '+ship.money+'</span></header>';
 if(ready){
  let name=a.actor[0],i=a.offer,k=a.want;
  s+='<div class="seller">'+guildIcon(a.actor[1],1,77,71)+'<b>'+name+'</b>「'+a.actor[3]+'」'+sideButton('passer','下一客')+'</div><div class="offerGrid">';
  s+='<div class="bid">'+guildIcon('shopWares',i,83,87)+'<div><strong>'+wareNames[i]+'</strong><small>'+wareEffects[i]+'</small></div>'+sideButton('take','买入 '+a.cost+' 银',ship.money<a.cost)+'</div>';
  let warn=k>=3&&countWare(k)===1?'最后一件，卖出失效':'持有 '+countWare(k)+' 件';
  s+='<div class="bid">'+guildIcon('shopWares',k,83,87)+'<div><strong>求购'+wareNames[k]+'</strong><small>'+warn+'</small></div>'+sideButton('give','卖出 '+a.bid+' 银',!countWare(k))+'</div></div>'
 }else s+='<div class="seller"><b>候客</b>　客商正沿驿道赶来，请稍候。</div>';
 s+='<div class="stockroom">'+wareNames.map((name,i)=>'<span>'+name+' × '+countWare(i)+'</span>').join('')+'</div>';
 s+='<footer><b>'+(t.msg||'每位客商议一笔买卖。不合意就招呼下一客。')+'</b>'+sideButton('leaveShop','离店　Esc')+'</footer></section>'+sideEnd;
 $('panel').innerHTML=s;guildThumbnails()
}
function tradeCustomer(action){
 if(action==='leaveShop'){leaveStall();return}
 let t=shopState,a=t.line[0];
 if(!a?.served||!['take','give','passer'].includes(action))return;
 let buy=action==='take',id=buy?a.offer:a.want,amount=buy?-a.cost:a.bid;
 if(action!=='passer'){
  if(buy?ship.money<a.cost:!countWare(id))return;
  addWare(id,buy?1:-1);guild.trades++;
  t.msg=(buy?'购入':'售出')+wareNames[id]+'　'+(buy?'−':'+')+Math.abs(amount)+' 银铢'+(id>2?'　·　'+(countWare(id)?wareEffects[id]:'加成已卸下'):'');
  tone(580,.24,.06,930);tone(825,.38,.045,1185,'sine',.1)
 }else{amount=0;t.msg='此单未成交，等下一位客商。'}
 guild.visitors++;credit(amount);t.leaving.push(t.line.shift());t.spawn=Math.min(t.spawn,.48);
 showStall()
}
function stallClicked(p,dest){
 if(p.x<313&&p.y>700)return Math.hypot(p.x-168,p.y-780)<17;
 return Math.abs(dest.x-stallPoint.x+123)<148&&dest.y>stallPoint.y-270&&dest.y<stallPoint.y+18
}
function drawStall(){
 let p=stallPoint,x=p.x-125,y=p.y-118,t=shopState;
 ellipse(x,p.y-19,137,22,'#41261566');
 guildPicture(ctx,'bizprops',0,x,y,293,221);
 textAt(guild.shop?'江南商行':'十字驿',x,y-23,21,'#822710');
 if(!guild.shop){sign(x,p.y-246,'十字驿 · 开店',225,true);return}
 for(let a of [...t.line,...t.leaving]){
  const sheet=a.actor[1]+(a.turn?'Greet':'Walk');
  ellipse(a.x,a.y-3,28,7,'#3826113c');
  const step=.75+(counterX+3*queueGap-a.x)/strideLength;
  const frame=a.turn?playFrame(sheet,a.turn,false):Math.floor(step%1*figures[sheet].rects.length);
  drawFigure(sheet,frame,a.x,a.y,89,-1,.5,.972)
  if(a.served&&t.line[0]===a)sign(a.x,a.y-122,a.actor[0],163)
 }
 if(overlay==='stall'){
  for(let j=0;j<12;j++){
   let u=(clock*.48+j/12)%1;
   halo(x+Math.sin(j*9+u*2)*91,y+59-u*131,8,'#ffda779c')
  }
 }
}
