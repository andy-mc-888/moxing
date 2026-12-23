// 快切记住刚才的两种形态。展开图谱时暂停战斗，可以从容看完再选。
function formHotkey(code,shift){
 const n=['Digit4','Digit5','Digit6'].indexOf(code.replace('Numpad','Digit'));
 if(n>=0)return firstJet+n;
 if(code==='KeyV'&&shift)return firstJet+(hero.flight.jet-firstJet+1)%jets.length;
 if(code==='KeyV')return pairedForm()
}
function flightKey(code,shift){
 if(overlay==='forms'){
  const buttons=[...$('panel').querySelectorAll('[data-form]:enabled')];
  const selected=buttons.find(b=>b===document.activeElement);
  if(code==='Escape'){closePanel();return true}
  if(code.startsWith('Arrow')){
   const here=selected||buttons[0];
   if(code==='ArrowUp'||code==='ArrowDown'){
    // 跨行时落到横向最接近且已解锁的一格。
    const rect=here.getBoundingClientRect(),x=rect.x+rect.width/2;
    const other=buttons.filter(b=>b.parentNode!==here.parentNode);
    const dist=b=>{const r=b.getBoundingClientRect();return Math.abs(r.x+r.width/2-x)};
    other.sort((a,b)=>dist(a)-dist(b))[0]?.focus()
   }else{
    const row=buttons.filter(b=>b.parentNode===here.parentNode);
    const d=code==='ArrowRight'?1:-1;
    row[(row.indexOf(here)+d+row.length)%row.length].focus()
   }
   return true
  }
  if(code==='KeyX'||code==='Enter'||code==='Space'||
     code==='KeyV'&&!shift&&selected&&+selected.dataset.form!==currentRide()){
   if(selected)selected.click();else closePanel();
   return true
  }
  const i=formHotkey(code,shift);
  if(i!=null)chooseRide(i);
  return true
 }
 if(overlay||mode!=='fight'||drawing)return false;
 if(code==='KeyX'){openForms();return true}
 const i=formHotkey(code,shift);
 if(i==null)return false;
 chooseRide(i);return true
}
function formClick(p){
 if(p.y<751||drawing)return false;
 if(Math.abs(p.x-527)<57){chooseRide(pairedForm());return true}
 if(Math.abs(p.x-1498)<80){openForms();return true}
 return false
}
function paintFormJets(dt){
 previewTime+=dt;
 for(const cv of $('panel').querySelectorAll('.jets canvas')){
  const g=cv.getContext('2d');
  g.clearRect(0,0,cv.width,cv.height);
  modelArt(g,+cv.parentNode.dataset.form,cv.width/2,cv.height/2,cv.width-8,cv.height-4,previewTime)
 }
}
function openForms(){
 resetInputs();overlay='forms';previewTime=clock;
 const active=currentRide();
 const row=jet=>formOrder.filter(i=>(i>=firstJet)===jet).map(i=>{
  const r=rides[i],ready=unlockedForm(i);
  return '<button data-form="'+i+'" aria-pressed="'+(i===active)+'" '+(ready?'':'disabled')+'>'+
   '<canvas width="'+(jet?555:234)+'" height="'+(jet?212:117)+'"></canvas>'+
   '<b>'+(jet?'<kbd>'+(4+i-firstJet)+'</kbd> ':'')+r.name+' · '+(ready?r.style:i*3+'级')+'</b>'+
   (jet?'<small>'+r.hint+'</small>':'')+'</button>'
 }).join('');
 $('panel').innerHTML='<section class="forms"><button class="icon" id="close" aria-label="收起">'+icon('M5 5 19 19 M5 19 19 5')+
  '</button><h2 class="orn"><i></i>墨化万形<i></i></h2>'+
  '<p>飞行暂停中　·　点选即切换　　<kbd>V</kbd> 战机与御风往返　　<kbd>Shift + V</kbd> 轮换战机</p>'+
  '<div class="jets">'+row(true)+'</div>'+
  '<h3>御风 · 收笔成壁</h3><p>乘笔、御剑或乘兽飞过，化机时留下墨迹，挡住飞弹。</p>'+
  '<div class="mounts">'+row(false)+'</div>'+
  '<footer>方向键选择　　Enter 或 X 确定　　Esc 取消　　·　　气血、墨意与招式冷却随身保留</footer></section>';
 $('shade').hidden=false;
 for(const b of $('panel').querySelectorAll('[data-form]')){
  const i=+b.dataset.form,cv=b.firstChild;
  modelArt(cv.getContext('2d'),i,cv.width/2,cv.height/2,cv.width-8,cv.height-4);
  if(i===active)b.focus({preventScroll:true})
 }
}
function flightSwitches(){
 const alt=pairedForm(),cur=currentRide();
 for(const [x,key,i,label] of [[527,'V',alt,alt<firstJet?rides[alt].style:rides[alt].name],[1498,'X',cur,'选形']]){
  const pick=key==='X';
  if(pick)ctx.drawImage(black,x-114,746,211,158);
  ctx.save();
  const hot=!drawing&&!firing&&Math.abs(mouse.x-x)<56&&mouse.y>=751;
  if(hot)halo(x,808,69,'#ffb24b75');
  ctx.shadowColor='#0c0814';ctx.shadowBlur=4;
  modelArt(ctx,i,x,796,pick?124:99,50);
  ctx.shadowBlur=0;
  textAt(pick?rides[cur].name:label,x,838,24,hot?'#ffe279':cream);
  textAt(key+(pick?' · '+label:' · 快切'),x,871,19,'#ffdc98','center','serif');
  ctx.restore()
 }
}
function markForm(){
 const i=currentRide();
 for(const b of $('rides').children)b.setAttribute('aria-pressed',+b.value===i)
}
function showFlightHint(){
 const f=hero.flight,r=rides[f.index];
 if(elapsed>(rehearsal?5:3.6)&&elapsed-f.changedAt>2.5)return;
 if(trial||raid||ult||sky||voyage||hero.y>599||bannerTime>0&&hero.y<277)return;
 const msg=r.nozzles?r.hint:'化机时，飞过的墨迹会留下来挡弹';
 ctx.drawImage(black,466,684,668,72);
 textAt((r.skill||'收笔成壁')+'　·　'+msg,800,720,21,'#ffedc9','center','serif')
}
