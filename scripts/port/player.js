const $=id=>document.getElementById(id)
const panels=['left','right'].map((id,index)=>{
  const node=$(id),canvas=node.querySelector('canvas')
  return {node,canvas,g:canvas.getContext('2d',{alpha:false}),side:index?'hd':'old',
    note:node.querySelector('.tag i'),label:node.querySelector('.foot span'),
    step:node.querySelector('.foot b'),expand:node.querySelector('.expand')}
})
const images={}, keys=new Set(), speed=$('rate'), rail=$('seek'), scenes=$('script')
const shortNames={idle:'待机',start:'起步',jogStart:'起步',jogStop:'收步',run:'跑动',reverse:'反向',turn:'转身',stop:'制动',act:'出招'}
const titles={pace:'跑步与冲刺',cancel:'出招反向',action:'出招回放',turn:'急停反向',route:'四向往返',chain:'连贯回放',live:'自由操控'}
const keyDir={KeyA:'left',KeyD:'right',KeyW:'up',KeyS:'down',ArrowLeft:'left',ArrowRight:'right',
  ArrowUp:'up',ArrowDown:'down',ShiftLeft:'boost',ShiftRight:'boost'}
const set=(el,text)=>{if(el.textContent!==text)el.textContent=text}
const press=(b,on)=>b.setAttribute('aria-pressed',!!on)
let actor,frames=[],cursor=0,take,mode='new',route='chain',paused=false,zoom=0,guide=false
let pending=false,drag=null,focused=null,prior=0,carry=0,ready=false,resumeAfterHelp=false,dirty=true
let historyStart=0,flame=true,otherTake,otherFrames=[]
function nextMode(){
  if(mode!=='new')return 'new'
  return actor.hd.same?.length?'same':actor.hd.cruise?.length?'cruise':mode
}
const live=()=>route==='live'
const stance=()=>mode==='same'&&actor.hd.same?.length
function readCmd(){
  const vx=Number(keys.has('right'))-Number(keys.has('left')),vy=Number(keys.has('down'))-Number(keys.has('up'))
  const stroll=drag&&Math.hypot(drag.x,drag.y)>6
  const act=pending;pending=false
  return {x:stroll?drag.x:vx,y:stroll?drag.y:vy,boost:keys.has('boost')||!!(stroll&&Math.hypot(drag.x,drag.y)>62),act}
}
function updateTitles(){
  const plain=actor.oldAction||actor.action
  set(panels[0].note,actor.leftNote||plain)
  set(panels[1].note,actor.rightNote||(stance()?plain+' · 同源':mode==='cruise'?'原巡航接新招':actor.action))
  for(const [j,txt] of [actor.leftTitle||'原版逐帧',actor.rightTitle||'程序带原画'].entries()){
    set(panels[j].node.querySelector('strong'),txt)
    set(j?$('sheetRight'):$('sheetLeft'),txt)
    panels[j].canvas.setAttribute('aria-label',txt+'操作区域')
    if(!focused){
      panels[j].expand.title='单看'+txt
      panels[j].expand.setAttribute('aria-label',panels[j].expand.title)
    }
  }
  set($('act').querySelector('span'),stance()?plain:actor.action)
  set($('mode'),actor.hd.same?.length?'同招对照':actor.preferCruise?'六格巡航':'原版巡航')
  $('flame').hidden=actor.type!=='wing'||!extensions.breath
  press($('flame'),flame)
  $('mode').hidden=!actor.hd.same?.length&&!actor.hd.cruise?.length
  press($('mode'),mode!==(actor.preferCruise?'cruise':'new'))
  set($('about'),actor.name+'　'+actor.description+' '+(actor.oldNote||''))
  set($('details'),(actor.extra||'侧视试演。可前后移动，保持侧向原画。')+' 对照范围为画格、移动和出招时序，不计算伤害。')
  $('script').querySelector('[value=route]').textContent=actor.hd.front?'四向往返':'纵深往返'
  set($('guide'),actor.type==='wing'?'喙尖线':'落脚线')
  set($('tip'),actor.impact==null&&!stance()?'发力格待标注':'金线标记发力')
}
function makeMarks(){
  const marks=$('marks')
  marks.replaceChildren()
  if(!frames.length)return
  for(let j=0;j<frames.length;j++){
    const f=frames[j][1]
    if(f.action!=='act'||!Number.isFinite(f.age)||f.age>=1000/hz-.0001)continue
    const tick=document.createElement('i')
    tick.style.left=(100*j/(frames.length-1))+'%'
    marks.appendChild(tick)
  }
}
function play(yes){
  paused=!yes;carry=0;prior=0
  if(yes&&live()&&cursor===frames.length-1)follow=true
  if(!yes&&live())makeMarks()
  if(yes&&live()&&follow)$('marks').replaceChildren()
  set($('play'),paused?'播放':'暂停')
  dirty=true
}
let follow=true
function scene(id,autoplay=true){
  route=id;scenes.value=id;historyStart=0;cursor=0;pending=false
  follow=true
  if(live()){
    take=createPair(actor,mode)
    frames=[take({x:0,y:0})]
    otherTake=nextMode()!==mode?createPair(actor,nextMode()):null
    otherFrames=otherTake?[otherTake({x:0,y:0})]:[]
  }else frames=demo(actor,mode,id)
  makeMarks()
  press($('run'),live())
  play(autoplay)
}
function choose(i){
  actor=data.actors[i];mode=actor.preferCruise?'cruise':'new'
  if(hasGaits(actor.hd)&&!ready)route='pace'
  for(const [n,button] of [...$('actors').children].entries())press(button,n===i)
  updateTitles()
  scene(route)
}
function startInput(action=false){
  if(!ready||document.querySelector('dialog[open]'))return
  if(!live())scene('live')
  if(action)pending=true
  cursor=frames.length-1;follow=true
  if(paused)play(true)
}
function seek(n){
  play(false);follow=false
  cursor=limit(n,0,frames.length-1)
}
function step(d){
  if(!frames.length)return
  const current=frames[cursor]
  let i=cursor
  for(let n=0;n<frames.length;n++){
    const next=i+d
    if(live()&&(next<0||next>=frames.length))break
    i=(next+frames.length)%frames.length
    if(frames[i].some((f,j)=>(!focused||focused===panels[j])&&
     (f.key!==current[j].key||f.k!==current[j].k||f.dir!==current[j].dir)))break
  }
  seek(i)
}
function zoomIn(){
  zoom=(zoom+1)%3
  set($('zoom'),['近看','全景','常规'][zoom]);press($('zoom'),zoom!==0);dirty=true
}
function showPanel(p){
  focused=focused===p?null:p
  document.querySelector('main').classList.toggle('solo',!!focused)
  for(const q of panels){
    q.node.hidden=!!focused&&q!==focused
    set(q.expand,focused?'↙':'↗')
    q.expand.title=focused?'恢复同屏':'单看'+q.node.querySelector('strong').textContent
    q.expand.setAttribute('aria-label',q.expand.title)
  }
  dirty=true
}
function drawPose(g,item,f,cx,cy,size){
  const [file,sx,sy,sw,sh,ax,ay,scale,,orient=1]=item
  const dir=f.dir*orient,k=scale*size,ox=cx+(f.dx||0)*size*dir,oy=cy-(f.lift||0)*size
  g.save();g.translate(ox,oy);g.scale(dir,1);g.imageSmoothingQuality='medium'
  g.drawImage(images[file],sx,sy,sw,sh,-ax*k,-ay*k,sw*k,sh*k)
  g.restore()
  return f.beak&&[ox+dir*(f.beak[0]-ax)*k,oy+(f.beak[1]-ay)*k]
}
function draw(p,f){
  if(p.node.hidden)return
  const {canvas,g,side}=p
  const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(3,devicePixelRatio||1)
  if(!w||!h)return
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  }
  const air=actor.type==='wing', beast=actor.type==='paw'
  const factor=actor.size, near=zoom===1
  // 跑兽腾空时尾巴离锚点最远。整段预留同一宽度，避免镜头随每帧收放。
  const hh=near?.628:.475, ww=air?(near?.42:.335):beast?(near?.395:.34):near?.72:.56
  const framing=zoom===2?Math.min(w/1280,h/710):Math.min(h*(air?(near?.488:.395):hh)/H,w*ww/(H*factor))
  const z=Math.max(h/900,w/1600,framing)
  const size=H*factor*z
  const cx=limit(w*.5,(f.x-1600)*z+w,f.x*z)
  const cy=limit(h*.5+size*(air?-.055:beast?.345:near?.484:.445),(f.y-900)*z+h,f.y*z)
  const bank=actor[side],strip=bank[f.key],item=strip[f.k]
  g.setTransform(d,0,0,d,0,0)
  g.imageSmoothingEnabled=true
  g.imageSmoothingQuality='low'
  g.drawImage(images[data.port],cx-f.x*z,cy-f.y*z,1600*z,900*z)
  const ground=cy+(air?.73*size:0)
  g.save()
  g.translate(cx,ground)
  const footprint=(beast?.58:.355)*size
  g.scale(footprint,footprint*(air?.18:.136))
  g.globalAlpha=air?.45:limit(1-(f.lift||0)*2,.38,1)
  const shade=g.createRadialGradient(0,0,.06,0,0,1)
  shade.addColorStop(0,'#41291570');shade.addColorStop(.6,'#51362040');shade.addColorStop(1,'#43291c00')
  g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore()
  if(guide){
    g.save();g.beginPath()
    g.moveTo(0,cy);g.lineTo(w,cy);g.strokeStyle='#254847d4';g.stroke()
    g.strokeStyle='#25484780';g.beginPath()
    for(let n=-10;n<=10;n++){
      const x=cx+(Math.floor(f.x/25)*25+n*25-f.x)*z
      g.moveTo(x,cy);g.lineTo(x,cy+(n%2?5:9))
    }
    g.stroke()
    g.strokeStyle='#a24429ba';g.beginPath();g.moveTo(cx,cy-size*.88);g.lineTo(cx,cy+10);g.stroke()
    g.restore()
  }
  const point=drawPose(g,item,f,cx,cy,size)
  if(point&&flame&&extensions.breath)extensions.breath(g,f,point,size,w,h)
  if(point&&guide){
    const [x,y]=point
    g.save();g.strokeStyle='#8b3824';g.lineWidth=1.5;g.beginPath()
    g.arc(x,y,6,0,Math.PI*2);g.moveTo(x+dir*5,y);g.lineTo(x+dir*67,y);g.stroke()
    g.restore()
  }
  if(drag?.p===p){
    g.save();g.beginPath();g.arc(drag.a,drag.b,28,0,7)
    g.moveTo(drag.a,drag.b);g.lineTo(drag.a+drag.x,drag.b+drag.y)
    g.strokeStyle='#fffae5';g.lineWidth=2;g.stroke();g.restore()
  }
  const active=f.action==='act', running=f.action==='run'
  let name=shortNames[f.action]||f.action
  if(active)name=side==='old'||stance()?actor.oldAction||actor.action:actor.action
  else if(air)name=running?'巡航':'悬停'
  else if(running){
    const fast=f.speed>(actor.speed||260)*1.23
    if(!hasGaits(bank))name=fast?'冲刺':actor.walk?'行走':'跑动'
    else if(f.key.startsWith('sprint'))name='冲刺'
    else if(f.key==='jog'||f.view&&bank.jog)name='小跑'
    else name=fast?'加速跑':actor.walk?'行走':'跑动'
  }
  set(p.label,name)
  const hit=active&&f.age>=0&&f.age<100
  const station=f.join||(active&&f.age===Infinity?'起势':active?'收势':(f.view===1?'迎面':f.view===-1?'背向':''))
  set(p.step,(hit?'发力 · ':station?station+' · ':'')+(f.k+1)+' / '+strip.length)
  p.step.classList.toggle('strike',!!hit)
}
function paint(){
  if(!ready||!frames[cursor])return
  const frame=frames[cursor]
  panels.forEach((p,i)=>draw(p,frame[i]))
  const end=frames.length-1
  rail.max=Math.max(1,end);rail.value=cursor
  rail.style.setProperty('--pct',100*cursor/Math.max(1,end)+'%')
  set($('state'),live()&&!follow?'操作回看':titles[route])
  const length=live()?historyStart+end:frames.length
  set($('clock'),((historyStart+cursor)/hz).toFixed(2)+' / '+(length/hz).toFixed(2)+' s')
  $('act').classList.toggle('on',frame[1].action==='act')
  dirty=false
}
function advance(){
  if(!live()){cursor=(cursor+1)%frames.length;return}
  if(!follow){
    if(cursor+1<frames.length)cursor++
    else play(false)
    return
  }
  const cmd=readCmd()
  frames.push(take(cmd))
  if(otherTake)otherFrames.push(otherTake(cmd))
  if(frames.length>hz*18){
    frames.splice(0,hz);otherFrames.splice(0,hz);historyStart+=hz
  }
  cursor=frames.length-1
}
function tick(t){
  if(!paused&&ready){
    carry+=prior?Math.min(.10,(t-prior)/1000)*Number(speed.value):0
    while(carry>=dt&&!paused){carry-=dt;advance();dirty=true}
  }
  prior=t
  if(dirty)paint()
  requestAnimationFrame(tick)
}
function clearHeld(){keys.clear();drag=null;pending=false;prior=0;dirty=true}
function connect(){
  if(data.actors.some(a=>hasGaits(a.hd)))scenes.prepend(new Option('小跑与冲刺','pace'))
  for(const [i,a] of data.actors.entries()){
    const b=document.createElement('button');b.textContent=a.name;b.onclick=()=>choose(i)
    b.title=a.name+' · '+a.action+' ('+(i+1)+')';$('actors').appendChild(b)
  }
  for(const p of panels){
    p.expand.onclick=()=>showPanel(p)
    const c=p.canvas
    c.onpointerdown=e=>{
      if(drag)return
      c.setPointerCapture(e.pointerId)
      drag={p,id:e.pointerId,a:e.offsetX,b:e.offsetY,x:0,y:0};startInput()
    }
    c.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return
      drag.x=e.offsetX-drag.a;drag.y=e.offsetY-drag.b;dirty=true
    }
    c.onpointerup=c.onpointercancel=c.onlostpointercapture=e=>{if(drag?.id===e.pointerId){drag=null;dirty=true}}
  }
  rail.oninput=()=>seek(+rail.value)
  scenes.onchange=()=>{scene(scenes.value);scenes.blur()}
  speed.onchange=()=>{speed.blur();prior=0}
  // 多指触控时浏览器可能省略 click。按下出招，保留鼠标及键盘触发方式。
  $('act').onpointerdown=e=>{
    if(e.pointerType==='touch'||e.pointerType==='pen'){
      e.preventDefault();startInput(true)
    }
  }
  $('act').onclick=e=>{if(!e.pointerType||e.pointerType==='mouse')startInput(true)}
  $('run').onclick=()=>scene(live()?'chain':'live')
  $('play').onclick=()=>play(paused)
  $('reset').onclick=()=>scene(route)
  $('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1)
  $('mode').onclick=()=>{
    const at=cursor
    mode=nextMode()
    updateTitles()
    if(live()&&otherTake){
      // 两套动作读同一次操控。切换时保持位置和记录指针。
      ;[frames,otherFrames]=[otherFrames,frames]
      ;[take,otherTake]=[otherTake,take]
      if(!follow||paused)makeMarks()
      dirty=true
    }else{
      scene(route,!paused);cursor=Math.min(at,frames.length-1)
    }
  }
  $('guide').onclick=()=>{guide=!guide;press($('guide'),guide);dirty=true}
  $('flame').onclick=()=>{flame=!flame;press($('flame'),flame);dirty=true}
  $('zoom').onclick=zoomIn
  $('full').onclick=async()=>{try{
    if(!document.fullscreenElement)await document.documentElement.requestFullscreen()
    else await document.exitFullscreen()
  }catch{$('full').hidden=true}}
  setupGallery()
  setupMeasure()
  $('help').onclick=()=>{resumeAfterHelp=!paused;play(false);clearHeld();$('hints').showModal()}
  $('close').onclick=()=>$('hints').close()
  $('hints').onclose=()=>play(resumeAfterHelp)
  addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]')||e.ctrlKey||e.metaKey||e.altKey||!ready)return
    const code=e.code, dir=keyDir[code]
    if(e.target.tagName==='SELECT'&&code.startsWith('Arrow'))return
    if(dir){
      e.preventDefault()
      if(!e.repeat){keys.add(dir);if(dir!=='boost')startInput()}
      return
    }
    if(e.repeat&&!['Period','Comma'].includes(code))return
    const key={Space:'play',KeyJ:'act',Period:'next',Comma:'prev',KeyR:'reset',KeyL:'guide',KeyZ:'zoom',KeyF:'full',KeyG:'sheet'}[code]
    if(key){e.preventDefault();$(key).click()}
    if(/^Digit[1-9]$/.test(code)&&data.actors[+code.slice(-1)-1])choose(+code.slice(-1)-1)
    if(code==='Escape'&&focused)showPanel(focused)
  })
  addEventListener('keyup',e=>{if(keyDir[e.code])keys.delete(keyDir[e.code])})
  addEventListener('blur',clearHeld)
  document.addEventListener('visibilitychange',clearHeld)
  addEventListener('resize',()=>{dirty=true})
}
async function init(){
  await Promise.all(Object.entries(data.images).map(async ([key,src])=>{
    const img=new Image();img.src=src;await img.decode();images[key]=img
  }))
  connect();choose(0);ready=true;$('load').hidden=true
  paint();requestAnimationFrame(tick)
}
init().catch(error=>{set($('load'),'未能打开试演　'+error.message);console.error(error)})
