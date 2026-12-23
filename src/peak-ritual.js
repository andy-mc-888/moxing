// 传承按击败、出拳、开匣三个事件落档。回看只读，跳过与自然播放经过同样的事件。
let peakMovie=null;
const peakFistAt=7.02,peakLatchAt=9.31,peakOpenAt=9.56,peakReadAt=11.18;
const riteMottos=[
 '风过不留痕，落足已在千山外。','山不拒雨，甲不拒锋。','心中有月，双泉自来。','九焰随心，莫使心随焰走。',
 '羽落荒山处，明春又一林。','听雷之前，先听自己的心跳。','一拳有四影，四影归一心。','逐浪须知，潮去还有潮来。',
 '星沉林愈静，藏影待风起。','烧尽旧枝，才能长出新羽。','破阵先破惧，出拳勿回头。','留一星火，照归人夜路。',
 '水可绕指，亦可上九天。','若为不平事，胸中自有雷。','风雪扑面时，正好出爪。','长夜再深，终有鸡鸣。',
 '定心如冰，听万壑回声。','一目分昼夜，一拳开天地。'
];
const peakEase=t=>{t=sat(t);return t*t*(3-2*t)};
function peakScreen(page){
 worldScale(1);
 closePanel();overlay=page;$('portNav').hidden=true;$('world').style.cursor='pointer'
}
function leavePeakScreen(){
 closePanel();$('portNav').hidden=!!duel;paintPort()
}
function pendingRite(){
 if(!guild.pendingPeaks||overlay)return false;
 let next=peakArts.find(a=>guild.pendingPeaks&1<<a.i);
 if(!next)return false;
 beginRite(next.i,false);return true
}
function beginRite(i,replay){
 peakScreen('ritual');
 peakMovie={i,age:0,paused:false,replay};
 if(!replay&&duel){
  // 停下原先的持续攻击，避免过场结束时，留在原地的气浪和蓄势造成偷袭。
  duel.rings=[];duel.peakHazards=[];duel.peakCast=null;duel.effects=[];duel.palm=null;duel.echo=null;
  duel.freeze=duel.shock=duel.slowTime=duel.riposte=duel.guard=duel.pose=duel.recover=0;visions=[];
  for(let m of duel.foes)if(m.hp&&m.alert){m.wait=1;m.wind=m.combo=0}
 }
 tone(73.42,2.6,.074,98);tone(293.66,1.62,.047,291);tone(440,1.96,.039,439,'sine',.24);
 drawRite(peakMovie)
}
function endRite(view=false){
 let {i,replay}=peakMovie;peakMovie=null;
 if(!replay&&duel)duel.inv=Math.max(duel.inv,2);
 if(replay||view){openPeakBook(i);return}
 leavePeakScreen();pendingRite()
}
function skipRite(){
 let f=peakMovie;
 if(f.replay){endRite();return}
 f.paused=false;seekRite(f,peakReadAt,true);drawRite(f)
}
function seekRite(f,time,skip=false){
 let past=f.age;f.age=time;
 const crossed=t=>past<t&&time>=t;
 if(crossed(peakFistAt)&&!f.replay)learnPeak(f.i);
 if(crossed(peakOpenAt)&&!f.replay)claimPeak(f.i);
 if(skip){tone(784,.76,.054,1050);return}
 // 清磬、引气、吐劲、开锁各有自己的节拍。暂停期间不推进声效。
 let base=[293.66,329.63,392,440,493.88,523.25][f.i%6];
 for(let [n,at] of [.73,1.03,1.29,1.63,1.96,2.17,2.34,2.46,3.16,3.64,4.04,4.43,4.78,5.02,5.23,5.4].entries()){
  if(crossed(at)){
   let freq=base*[1,1.125,1.5,1.68,2,2.25,3,4][n%8];
   tone(freq,.92,.032,freq*1.01);tone(freq/2,1.2,.018)
  }
 }
 if(crossed(1.96))tone(120,1.05,.053,710,'triangle');
 if(crossed(2.91))tone(146.83,2.94,.064,220);
 if(crossed(4.63))tone(70,.89,.09,103);
 if(crossed(5.14))tone(87,.62,.098,55,'triangle');
 if(crossed(5.96)){tone(1048,.61,.074,1660);tone(97,.39,.093,36,'triangle')}
 if(crossed(6.45))tone(169,.58,.075,501,'triangle');
 if(crossed(peakFistAt)){
  tone(223,.69,.17,31,'triangle');tone(76,1.15,.125,30);tone(590,.55,.049,73,'triangle');
  tone(866,.94,.043,197,'sine',.14);tone(base,1.37,.04,base*.99,'sine',.4)
 }
 if(crossed(8.92))tone(262,.35,.062,82,'triangle');
 if(crossed(peakLatchAt))tone(659,.24,.051,1175);
 if(crossed(peakOpenAt)){
  for(let [j,freq] of [392,587.33,783.99,1174.66,1568].entries())tone(freq,1.8,.048,freq*1.004,'sine',.103*j);
  tone(130.8,2,.068,196)
 }
}
function tickRite(dt){
 let f=peakMovie;if(!f||f.paused)return;
 seekRite(f,f.age+dt);drawRite(f)
}
function peakTint(c,alpha){
 if(alpha<=0)return;ctx.save();ctx.globalAlpha*=sat(alpha);ctx.fillStyle=c;ctx.fillRect(0,0,W,H);ctx.restore()
}
function altarView(t,scale=1,c='#111e30',shade=.2,backdrop=imgs.mountaltar){
 ctx.save();ctx.translate(800,444);ctx.scale(scale,scale);
 ctx.drawImage(prepared(backdrop),-800,-444,1600,900);ctx.restore();
 peakTint(c,shade);
 let v=ctx.createRadialGradient(800,410,203,800,430,915);
 v.addColorStop(0,'#06101d00');v.addColorStop(.75,'#050e223f');v.addColorStop(1,'#030a18d0');
 ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
 for(let j=0;j<61;j++){
  let x=(j*647+t*(j%5+1)*6)%1700-50;
  let y=882-((j*321+t*(34+j%11*5))%916);
  let r=1+1.8*(1+Math.cos(j+3*t));
  if(j%9===0)starLight(x,y,r*2.7,'#ffedb9');
  else ellipse(x,y,r,r*.68,j%4?'#ffe49bd1':'#f99337')
 }
}
function riteText(s,x,y,sz,c=cream,align='center',font='brush'){
 ctx.save();ctx.shadowColor='#070d17ed';ctx.shadowBlur=9;ctx.shadowOffsetY=3;
 textAt(s,x,y,sz,c,align,font);ctx.restore()
}
// 金光先从神兽周身逐束伸出，然后在下一镜收束到沈砚心口。
function sunRays(x,y,r,t,strength,c='#ffd166',count=48){
 if(!strength)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(t*.14);
 ctx.globalAlpha*=strength;
 let g=ctx.createLinearGradient(0,0,r,0);
 g.addColorStop(0,'#fff8db00');g.addColorStop(.18,'#fff6cbca');
 g.addColorStop(.6,c+'85');g.addColorStop(1,c+'00');
 for(let j=0;j<count;j++){
  ctx.rotate(TAU/count);
  let l=(.71+.26*Math.sin(j*341+t*.87)),w=(j%4===0?.029:.008)*r;
  ctx.save();ctx.scale(l,1);
  path([point(8,0),point(r,-w),point(r,w*.21)],g,0,true,true);
  ctx.restore()
 }
 ctx.restore()
}
function keeperRevelation(i,t){
 let art=peakArts[i],c=art.color,breathe=Math.sin(t*3.6);
 let p=peakEase((t-.56)/1.43),s=peakEase((t-1.91)/.94);
 altarView(t,1+.069*t/3,'#091322',.19+.3*p);
 ctx.save();ctx.translate(800,440);ctx.scale(1+t*.032+s*.11,1+t*.032+s*.11);ctx.translate(-800,-440);
 halo(800,413,564,c+'95');ellipse(800,713,235,43,'#0a071775');
 if(p>0){
  peakWheel(800,414,235+96*p,t*1.84,'#fdd375');
  peakWheel(800,705,297+164*p,-t*2.4,'#ffdd8a',.188);
  sunRays(800,411,380+p*917,t,p,'#ffbd48');
  halo(800,405,272+p*213,'#ffda83ee')
 }
 let hover=[4,7,9,11,12,15,17].includes(i)?25+breathe*8:0;
 keeperPortrait(i,800,713-hover,720,581+breathe*4);
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(let j=0;j<79;j++){
  let phase=(t-.53-(j%27)*.042)/1.18;if(phase<=0)continue;
  let u=phase%1,a=j*2.4+.13*t;
  let r=96+64*(j%7)/7+(442+s*349)*u*u;
  let x=800+Math.cos(a)*r,y=423+Math.sin(a)*r;
  ctx.save();ctx.globalAlpha*=p*Math.sin(u*PI);
  path([point(x,y),point(800+Math.cos(a)*(r-u*115),423+Math.sin(a)*(r-u*115))],j%2?'#f7a229':'#ffef8e',j%4+1);
  starLight(x,y,3+9*u);ctx.restore()
 }
 ctx.restore();ctx.restore();
 ctx.save();ctx.globalAlpha*=1-peakEase((t-2.06)/.55);
 let x=246+29*peakEase(t/.74);
 ctx.drawImage(black,x-205,268,410,262);
 riteText(mountainNames[i]+'  ·  '+peakNames[i],x,330,28,'#fbd38a','center','serif');
 riteText(art.beast,x,423,93,'#fff0c1');
 ctx.drawImage(portRed,x-68,482,136,67);textAt('守 峰',x,516,26,cream);
 let quote=riteMottos[i];
 ctx.drawImage(black,354,743,892,89);
 riteText(quote,800,789,31,'#ffe9b4','center','serif');
 ctx.restore();
 if(s>0){halo(800,408,1151*s,'#ffe69bda');peakTint('#fff6dc',s*s)}
}
function heartStreams(t,x,y,power,c){
 ctx.save();ctx.globalCompositeOperation='lighter';
 // 分批引气。曲线的末端始终落在心口，每束留下单独的长尾。
 for(let j=0;j<48;j++){
  let u=(t-.04-(j%17)*.078)/(.88+(j%7)*.089);
  if(u<0||u>1.26)continue;
  let a=j*2.39996+.21*t,spin=(j%2?1:-1)*(.5+.43*Math.sin(j*51));
  let reach=850+21*(j%13),px,py;
  ctx.save();ctx.globalAlpha*=sat(u*5)*sat((1.26-u)*4);
  for(let n=0;n<=15;n++){
   let q=sat(u-.019*n),v=1-peakEase(q),b=a+spin*q*1.8;
   let nx=x+Math.cos(b)*reach*v,ny=y+Math.sin(b)*reach*.69*v;
   if(n){
    let fac=1-n/16;
    path([point(px,py),point(nx,ny)],j%6?('#ed9c2b'+Math.round(155*fac).toString(16).padStart(2,'0')):c+'58',fac*11);
    path([point(px,py),point(nx,ny)],'#ffdc76',fac*2.6)
   }else{starLight(nx,ny,7+j%8,'#fffbe1');halo(nx,ny,22,'#ffb523cb')}
   px=nx;py=ny
  }
  ctx.restore()
 }
 halo(x,y,77+power*121,'#ffae3a95');halo(x,y,18+power*67,'#fffca7e6');
 starLight(x,y,22+power*96,'#fff6bf');ctx.restore()
}
function seatedRite(i,t){
 let c=peakArts[i].color,q=t-2.83,breath=Math.sin(q*3.72),power=peakEase((q-.67)/1.94);
 altarView(t,1.065+q*.033,'#0c1328',.48);
 ctx.save();ctx.translate(800,419);
 let zoom=1+.047*q+.063*power;ctx.scale(zoom,zoom);
 ctx.translate(-800,-419);
 halo(800,404,418,c+'85');
 peakWheel(800,407,267+29*power,q,'#ffd176');
 peakWheel(800,737,411,-q*2.26,'#ffdc8d',.182);
 sunRays(800,407,857,q,power*.75);
 ellipse(800,753,296,41,'#09091875');
 let size=665+3*breath,top=761-size-12*power;
 drawFigure('shenZen',0,800,top,size,1,.54,0);
 let heart=top+size*.462;
 heartStreams(q,800,heart,power,c);
 for(let j=0;j<21;j++){
  let a=j*2.42+q*2.6;
  let h=power*75+204+j*6;
  let v=(j*.614+q*.58)%1;
  let x=800+Math.cos(a)*h,y=740+Math.sin(a)*h*.17-v*226;
  starLight(x,y,(3+7*power)*Math.sin(v*PI),'#ffdc76')
 }
 ctx.restore();
 peakTint('#fff6dc',1-peakEase(q/.46));
 peakTint('#100f19',peakEase((q-2.55)/.26))
}
function suddenGaze(t){
 let opened=t>=5.96,u=t-5.58;
 peakTint('#030915',1);
 let z=1.08+.051*u+(opened?.09:0),w=W*z;
 let h=(opened?459:318)*peakEase(u/.124)*(1-peakEase((u-.66)/.143));
 let x=800,y=434;
 ctx.save();ctx.beginPath();ctx.rect(0,y-h/2,W,h);ctx.clip();
 drawFigure('shenGaze',+opened,x,y,w*.5,1,.506,opened?.51:.56);
 if(opened){
  let v=t-5.96;
  for(let side of [-1,1]){
   let ex=x+w*side*.20;
   ctx.save();ctx.globalCompositeOperation='lighter';
   halo(ex,y,142,'#ff9f3a84');starLight(ex,y,65*(1-sat(v/.36)),'#fff4ae');
   let g=ctx.createLinearGradient(ex-467,0,ex+467,0);g.addColorStop(0,'#fb962300');g.addColorStop(.5,'#ffdf93');g.addColorStop(1,'#ffac2900');
   ellipse(ex,y,467,3.8*(1-sat(v/.45)),g);ctx.restore()
  }
 }
 ctx.restore();
 for(let side of [-1,1])path([point(0,y+side*h/2),point(1600,y+side*h/2)],'#ffc85e',2);
 if(opened)peakTint('#ffeead',.52*(1-sat((t-5.96)/.125)))
}
// 以蹬地的后脚作支点，留出前腿跨步和肩胯往前送的距离。
const riseFeet=[[82,396],[80,396],[72,395],[79,401],[70,405],[61,404],[57,401],[48,402],[31,402]];
function fistPose(n,x,y){
 const [bx,by]=riseFeet[n];
 drawFigure('shenRise',n,x,y,650,1,bx/416,by/416)
}
// 主浪是向前卷起的弧面，内侧几道水脊延迟跟进。飞沫离开浪尖后按抛物线落下。
function peakBreaker(x,y,w,h,c,phase){
 ctx.save();ctx.translate(x,y);ctx.scale(w/860,h/344);
 const crest=(n)=>{
  ctx.beginPath();ctx.moveTo(-23,92+n);
  ctx.bezierCurveTo(410,143+n,354,-395+n,701,-291+n);
  ctx.bezierCurveTo(775,-269+n,797,-208+n,760,-132+n);
  ctx.bezierCurveTo(742,-243+n,615,-214+n,614,-121+n);
  ctx.bezierCurveTo(618,8+n,798,-54+n,889,92+n)
 };
 let g=ctx.createLinearGradient(0,-271,0,115);
 g.addColorStop(0,'#fffdda');g.addColorStop(.15,c);g.addColorStop(.45,'#4ca4b4ed');g.addColorStop(.82,'#104666db');g.addColorStop(1,'#092f4100');
 crest(0);ctx.lineTo(9,185);ctx.closePath();ctx.fillStyle=g;ctx.fill();
 for(let j=0;j<13;j++){
  ctx.save();ctx.translate(-j*4+j*6*Math.sin(phase*4+j),2*j);
  crest(j*2);ctx.lineWidth=j===0?11:1.2+(j%4);
  ctx.strokeStyle=j===0?'#fffcea':j%3?c+'85':'#ffeeba';ctx.stroke();ctx.restore()
 }
 for(let j=0;j<83;j++){
  let u=j/82,v=1-u;
  let dx=v**3*(-23)+3*v*v*u*410+3*v*u*u*354+u**3*701;
  let dy=v**3*92+3*v*v*u*143-3*v*u*u*395-u**3*291;
  let p=(phase*1.5+j*.619)%1,fall=-p*(75+j%8*22)+132*p*p;
  ellipse(dx+(j%3===0?-1:1)*Math.sin(j*24)*p*136,dy+fall,2+(1-p)*(j%9+5),2+(1-p)*7,j%4?'#fffde6':'#a1f7ff');
  ellipse(dx,dy,7+j%9,5+j%7,'#fff4c4')
 }
 ctx.restore()
}
function fistTide(x,y,t,c){
 let e=1-Math.exp(-t*4.7),s=.1+.95*e;
 ctx.save();ctx.globalAlpha*=sat(t/.075);
 peakBreaker(x,y+89,906*s,294*s,c,t);
 ctx.save();ctx.translate(x,y);ctx.scale(1,-.46);ctx.globalAlpha*=.6;
 peakBreaker(0,44,780*s,260*s,c,t+.4);ctx.restore();
 for(let j=0;j<47;j++){
  let u=(j*.618+t*1.21)%1;
  let a=Math.cos(j*7.78)*.39,d=1170*u;
  let dx=x+Math.cos(a)*d,dy=y+Math.sin(a)*d;
  path([point(dx,dy),point(dx-u*291,dy-Math.sin(a)*u*284)],j%3?'#ffeda7db':c+'bd',1+j%5);
  if(j%5===0)starLight(dx,dy,5+(1-u)*15)
 }
 for(let j=0;j<5;j++){
  let v=(t-j*.12)*1.28;
  if(v<0||v>1)continue;
  let cx=x+v*876,r=44+Math.sqrt(v)*292;
  ctx.save();ctx.globalAlpha*=1-v*v;
  ellipse(cx,y,r*.38,r,c+'aa',21);ellipse(cx,y,r*.38,r,'#fff6ad',7);
  ellipse(cx-6,y,r*.35,r*.905,'#fff8cf',2);
  for(let k=0;k<44;k++){
   let a=k*2.4-t*1.2,d=r*(1+.11*Math.sin(t*15+k*7));
   let tx=cx+.38*d*Math.cos(a),ty=y+d*Math.sin(a);
   ellipse(tx,ty,3+k%9,1+k%4,k%4?'#fff4c7':c)
  }
  ctx.restore()
 }
 ctx.restore()
}
function strikeRite(i,t){
 let q=t-6.38,v=t-peakFistAt,e=peakEase(v/.51),art=peakArts[i],c=art.color;
 const n=v>=0?8:Math.floor(q*8/(peakFistAt-6.38));
 const back=240,base=797,x=444+63*peakEase(q/.64);
 // 起势用九帧动画，拳锋爆闪后用同一招的高清原画定姿。
 const held=v>=.067,sx=held?812:800,sy=held?355:374;
 let kick=v<0?0:Math.exp(-6*v);
 ctx.save();ctx.translate(Math.cos(t*102)*16*kick,Math.sin(t*88)*12*kick);
 altarView(t,1.11-.049*e,'#041324',.36);
 if(n>=6){
  let a=sat((q-.47)*3.47);
  ctx.save();ctx.globalAlpha*=.61*a*(1-.64*peakEase((v-.63)/.7));
  halo(357,335,458,c+'d7');
  flowFrame(i,Math.max(0,q-.5),341-37*e+18*Math.sin(q*4),321-49*e+14*Math.cos(q*6),419+24*e,1);
  ctx.restore()
 }
 let energy=v<0?peakEase(q/.62):1;
 halo(527,475,512,c+'83');peakWheel(x,759,337+85*energy,t*2,'#ffcc6e',.18);
 ellipse(x,772,314,36,'#0614199a');
 if(v<0){
  for(let j=0;j<7;j++)peakSlash(x+23,658-j*50,123+q*294,-.3+j*.095,'#ffdf84',q)
 }else{
  sunRays(sx,sy,1063,v,Math.max(.13,kick),'#fff290',39);
  fistTide(sx,sy,v,c);
  peakSignature(i,sx,sy,v);
  for(let j=0;j<3;j++){
   ctx.save();ctx.globalAlpha*=.24*(1-j/4)*(1-sat(v));
   fistPose(7-j,back-j*42-45,base);ctx.restore()
  }
 }
 if(held)drawFigure('shenFist',0,back,base,593,1,27/500,478/481);
 else fistPose(n,back,base);
 if(v>=0){
  ctx.save();ctx.globalCompositeOperation='lighter';
  halo(sx,sy,121+131*kick,'#fabb39dd');
  starLight(sx,sy,73+kick*168,'#fff26e');
  starLight(sx,sy,54,'#ffffff');
  ctx.restore();
  ctx.save();ctx.globalAlpha*=.44*(1-sat(v/.76));
  for(let j=0;j<3;j++)peakSlash(sx+359+v*189,sy+47+j*24,350+v*54,-.24+.084*j,j%2?c:'#fff5b3',v);
  ctx.restore()
 }
 ctx.restore();
 if(v>=0){
  peakTint('#fffce0',.76*(1-sat(v/.125)));
  ctx.save();ctx.globalAlpha*=peakEase(v/.2);
  let x=1155+104*(1-e);
  ctx.translate(x,647);ctx.rotate(-.05);
  ctx.drawImage(black,-365,-66,730,208);
  ctx.drawImage(portRed,-110,-98,220,70);textAt('绝 学 领 悟',0,-62,30,cream);
  riteText(art.name,0,43,100,'#ffdf8e');
  ctx.restore()
 }
 peakTint('#0b101d',1-peakEase(q/.1));peakTint('#080f18',peakEase((v-1.21)/.34))
}
function goldRule(x,y,w){
 let g=ctx.createLinearGradient(x-w/2,0,x+w/2,0);
 g.addColorStop(0,'#f9c97400');g.addColorStop(.45,'#ffdf98bb');g.addColorStop(.55,'#ffdf98bb');g.addColorStop(1,'#f9c97400');
 path([point(x-w/2,y),point(x+w/2,y)],g,2);starLight(x,y,11,'#ffe398')
}
function riteBox(x,y,w,h,active=false,fill='#0a1b28dc'){
 ctx.save();
 ctx.fillStyle=active?'#79321cee':fill;ctx.fillRect(x,y,w,h);
 ctx.strokeStyle=active?'#ffd18a':'#bf976a98';ctx.lineWidth=active?2:1;ctx.strokeRect(x+1,y+1,w-2,h-2);
 for(let a of [0,1])for(let b of [0,1]){
  let px=x+5+(w-10)*a,py=y+5+(h-10)*b;
  path([point(px+12*(1-2*a),py),point(px,py),point(px,py+9*(1-2*b))],active?'#ffe9ad':'#e2bb8299',1)
 }
 ctx.restore()
}
function riteButton(x,y,w,title,hot=false,enabled=true,size=25){
 ctx.save();if(!enabled)ctx.globalAlpha*=.51;
 riteBox(x-w/2,y-31,w,62,hot,'#111e2df0');
 textAt(title,x,y+1,size,hot?cream:'#f8d293','center','serif');ctx.restore()
}
function treasureRite(f){
 let {age:t,i,replay}=f,art=peakArts[i],reward=peakBounty(i),v=t-8.57,o=t-peakOpenAt;
 let spread=peakEase((o-.79)/.75),x=800-383*spread;
 let size=483-97*spread,ground=655-88*spread;
 let y=ground-503*(1-peakEase(v/.41))-Math.max(0,Math.sin((v-.41)*16))*25*sat(1-(v-.41)*5);
 altarView(t,1.095,'#061323',.62+.12*spread);
 halo(x,y-215,597,'#ffc23e61');ellipse(x,ground+3,224,37,'#0409118a');
 peakWheel(x,ground,345-64*spread,t,'#ffd07a',.159);
 if(o>=0){
  let strength=1-.52*peakEase(o/1.2);
  sunRays(x,y-size*.49,852,t,strength,'#ffce6d');
  peakWheel(x,y-size*.516,248+8*Math.cos(t*2),t,'#ffcb70')
 }
 // 听到锁扣声时进入第二帧。掀盖后停在末帧，珍材与奖励沿用原时点。
 const lid=clamp(1+Math.floor((t-peakLatchAt)/.09),0,7);
 peakTreasure(lid,x,y,size);
 if(o>=0){
  halo(x,y-size*.51,154,'#ffce3cc4');
  for(let j=0;j<63;j++){
   let q=(o*(.47+j%5*.072)+j*.72)%1;
   let px=x+Math.sin(j*37+q)*q*361,py=y-size*.47-q*489+261*q*q;
   starLight(px,py,Math.sin(PI*q)*(4+j%8))
  }
  peakTint('#ffe59f',.72*(1-sat(o/.22)))
 }
 peakTint('#080f18',1-peakEase(v/.23));
 if(v>.21){
  riteText(replay?'传承回忆':art.beast+'传承宝匣',800,91,58,'#ffe5a3');
  goldRule(800,147,702)
 }
 if(o<=0)return;
 if(o<=1.04){showPeakGem(i,t,o,spread,reward);return}
 ctx.save();ctx.globalAlpha*=peakEase((o-1.04)/.48);
 let info=replay?'回看传承，不重复发放奖励':'已习得并装备　·　地面战斗按 5';
 riteText(art.name,417,653,62,'#ffdc83');
 riteText(info,417,712,25,'#ffedc7','center','serif');
 ctx.translate(77*(1-spread),0);
 riteBox(744,197,730,526,false,'#0b1827dd');
 textAt(art.relic+'  × '+reward.gem,932,262,39,'#ffe097','left');
 textAt('专属珍材　·　用于精进「'+art.name+'」',934,315,23,'#dec9a9','left','serif');
 goldRule(1108,365,639);
 let rows=[
  ['银铢',reward.silver,'天机坊机芯',reward.cores],
  [myths[0][1],reward.ore,myths[1][1],reward.ore],
  [myths[2][1],reward.ore,myths[3][1],reward.ore],
  [rareNames[reward.plant[0]],reward.roots,rareNames[reward.plant[1]],reward.roots]
 ];
 for(let [j,row] of rows.entries()){
  for(let k=0;k<2;k++){
   let px=801+k*338,py=418+j*55;
   starLight(px,py,7,k?'#71d8c5':'#edb557');
   textAt(row[2*k],px+23,py,25,'#ffebc4','left','serif');
   textAt('× '+row[2*k+1],px+245,py,25,'#fdd082','right','serif')
  }
 }
 goldRule(1108,629,626);
 textAt('回春丸  × '+reward.remedy+(duel?.trail&&!replay?'　　　气血已回满':''),1109,671,26,'#ace3b5','center','serif');
 ctx.restore();
 showPeakGem(i,t,o,spread,reward);
 if(t>=peakReadAt){
  if(replay)riteButton(800,812,342,'Enter　返回传承谱',true);
  else{
   riteButton(635,812,277,'V　传承谱');
   riteButton(964,812,294,duel?.trail?'Enter　继续探山':'Enter　返回城镇',true)
  }
 }
}
function showPeakGem(i,t,o,spread,reward){
 // 本命珍材从匣中升起，再沿弧线落入右侧的物品栏。
 let rise=peakEase(o/.49);
 let gemX=mix(800,839,spread)+73*Math.sin(spread*PI);
 let gemY=mix(426-190*rise,279,spread)-46*Math.sin(PI*spread);
 let width=mix(204,112,spread)*(.3+.7*rise);
 ctx.save();ctx.globalAlpha*=rise;
 halo(gemX,gemY,width*.86,spread>.9?'#ffba6066':'#ffba60da');
 peakMaterial(i,gemX,gemY,width);
 for(let n=0;n<9;n++){
  let a=n*TAU/9+t,r=width*(.49+.054*Math.cos(a*5+t));
  starLight(gemX+Math.cos(a)*r,gemY+Math.sin(a)*r,7+3*Math.sin(o*6+n))
 }
 if(spread<.64){
  ctx.globalAlpha*=1-spread/.64;
  ctx.drawImage(black,565,693,470,90);
  riteText(peakArts[i].relic+'  × '+reward.gem,800,739,42,'#ffe08e')
 }
 ctx.restore();
}
function drawRite(f){
 let t=f.age;
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 if(t<2.83)keeperRevelation(f.i,t);
 else if(t<5.58)seatedRite(f.i,t);
 else if(t<6.38)suddenGaze(t);
 else if(t<8.57)strikeRite(f.i,t);
 else treasureRite(f);
 if(t<peakReadAt){
  if(t>=2.83&&t<8.57){
   ctx.drawImage(black,21,32,327,69);
   textAt(peakArts[f.i].beast+'  ·  '+(t<5.58?'金光入体':t<6.38?'开眼':'拳震山河'),182,66,25,'#ffe2a5')
  }
  if(f.paused){
   peakTint('#041120',.63);riteText('传承暂停',800,350,69);
   riteButton(800,468,330,'P　继续播放',true)
  }
  ctx.drawImage(black,1231,808,348,66);
  textAt((f.paused?'P 继续':'P 暂停')+'　　空格 '+(f.replay?'返回':'跳过'),1403,841,21,'#ffedc6','center','serif');
  path([point(0,896),point(W*t/peakReadAt,896)],'#ffc458',4)
 }
 ctx.restore()
}
