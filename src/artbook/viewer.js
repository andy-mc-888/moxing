const el = id => document.getElementById(id)
const box = el('viewer'), mount = el('mount'), canvas = el('cel'), ctx = canvas.getContext('2d')
const atlas = new Image(), sections = ['全卷', ...new Set(catalog.map(c=>c.section))]
const originals = new Map()
for (const item of catalog) for (const p of item.pages) {
  if (!p.ms) originals.set('art/'+p.path, {name:item.name, page:p})
}
let category = '全卷', current, page, frame = 0, playing = false, speed = 1
let handle, start, small = false, ready = false, comparing = false

function button(label, click, active=false) {
  const b = document.createElement('button')
  b.textContent=label
  b.onclick=click
  if (active) b.setAttribute('aria-current','true')
  return b
}
function mark(container, selected) {
  for(const b of container.querySelectorAll('button')) {
    if(b===selected)b.setAttribute('aria-current','true')
    else b.removeAttribute('aria-current')
  }
}
function choose(categoryName) {
  category=categoryName
  el('search').value=''
  mark(el('categories'),el('categories').children[sections.indexOf(category)])
  showList()
}
function showList() {
  const text=el('search').value.trim()
  const rows=catalog.filter(s=>(category==='全卷'||category===s.section) &&
    [s.name,s.caption,s.section,...s.pages.map(p=>p.label)].some(t=>t.includes(text)))
  const list=el('subjects')
  list.replaceChildren()
  el('volume').textContent=category
  el('count').textContent=rows.length+' 组'
  rows.forEach(item=>{
    const row=button('',()=>select(item),item===current)
    row.className='row'
    const icon=new Image()
    icon.src=item.icon
    icon.alt=''
    const label=document.createElement('span'),title=document.createElement('b'),sub=document.createElement('small')
    title.textContent=item.name
    sub.textContent=item.caption
    label.append(title,sub)
    row.append(icon,label)
    row.dataset.i=catalog.indexOf(item)
    list.append(row)
  })
  el('nothing').hidden=!!rows.length
  el('detail').hidden=box.hidden=!rows.length
  if (!rows.length) { pause(); return }
  const item=rows.includes(current)?current:rows[0]
  const i=text ? item.pages.findIndex(p=>p.label.includes(text)) : -1
  select(item,i>=0?i:0)
}
function select(item,index=0) {
  current=item
  const n=catalog.indexOf(item)
  const active=el('subjects').querySelector('[data-i="'+n+'"]')
  mark(el('subjects'),active)
  active.scrollIntoView({block:'nearest',inline:'nearest'})
  el('title').textContent=item.name
  el('caption').textContent=item.caption
  el('type').textContent=item.section+'　/　'+String(n+1).padStart(2,'0')
  const works=el('works')
  works.replaceChildren()
  for(const motion of [false,true]) {
    const items=item.pages.filter(p=>!!p.ms===motion)
    if (!items.length) continue
    const h=document.createElement('h3')
    h.textContent=motion?'游戏动作':'原画设定'
    works.append(h)
    for(const p of items) {
      const b=button(p.label,()=>{
        display(p)
        if (box.getBoundingClientRect().top<0) box.scrollIntoView({block:'start',behavior:'instant'})
      })
      const note=document.createElement('span')
      note.textContent=motion?p.ms.length+' 帧':'PNG'
      b.append(note)
      b.dataset.page=item.pages.indexOf(p)
      works.append(b)
    }
  }
  works.scrollTop=0
  display(item.pages[index])
}
function display(p) {
  pause()
  page=p
  const i=current.pages.indexOf(p)
  const actual=el('works').querySelector('[data-page="'+i+'"]')
  mark(el('works'),actual)
  if (el('works').scrollHeight>el('works').clientHeight) actual.scrollIntoView({block:'nearest'})
  el('label').textContent=p.label
  el('original').href='../art/'+p.path
  el('original').textContent=p.ms?'打开 GIF ↗':'原始 PNG ↗'
  el('source').textContent=p.prompt?'生成记录':'原件位置'
  el('format').hidden=!p.ms
  el('small').hidden=!p.small
  canvas.hidden=el('motion').hidden=true
  el('sheet').hidden=false
  el('sheet').onerror=null
  el('sheet').alt=current.name+' · '+p.label
  ready=small=false
  frame=0
  natural(false)
  pair()
  const hash='#'+p.path
  if(location.hash!==hash)history.replaceState(null,'',hash)
  if (!p.ms) {
    el('sheet').src=p.image
    el('meta').textContent=p.width+' × '+p.height
    return
  }
  canvas.setAttribute('aria-label',current.name+' · '+p.label)
  ctx.clearRect(0,0,canvas.width,canvas.height)
  el('scrub').max=p.ms.length-1
  atlas.onload=()=>{
    if(page!==p)return
    ready=true
    if(!canvas.hidden) {
      paint(frame)
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)play()
    }
  }
  atlas.src=p.image
  // 搬走单页后，内嵌图集依然可以播放，原件只从项目目录读取。
  el('native').hidden=false
  el('sheet').onerror=()=>{
    el('native').hidden=true
    if(page===p&&canvas.hidden)showMotion('game')
  }
  el('sheet').src=el('original').href
  showMotion('game')
}
// 左边只取这次生成实际使用的参考图。记录窗口列出全部参考文件。
function pair() {
  const source=page.refs?.map(path=>originals.get(path)).find(Boolean)
  const active=comparing&&!!source
  el('compare').hidden=!source
  el('compare').setAttribute('aria-pressed',String(active))
  el('basis').hidden=el('pairTitles').hidden=!active
  mount.classList.toggle('paired',active)
  el('natural').hidden=active
  if (active) {
    el('basis').src=source.page.image
    el('basis').alt=el('from').textContent=source.name+' · '+source.page.label
    el('dest').textContent=current.name+' · '+page.label
  } else el('basis').removeAttribute('src')
  mount.scrollLeft=mount.scrollTop=0
}
function showMotion(mode) {
  const native=mode==='native',wasPlaying=playing||canvas.hidden
  pause()
  small=mode==='small'
  for(const b of el('format').children)b.setAttribute('aria-pressed',String(b.id===mode))
  canvas.hidden=el('motion').hidden=native
  el('sheet').hidden=!native
  natural(!native)
  if(native) {
    el('meta').textContent=page.width+' × '+page.height+'　·　原片 '+page.originalMs.length+' 帧'
  } else if (ready) {
    paint(frame)
    if(wasPlaying&&!matchMedia('(prefers-reduced-motion: reduce)').matches)play()
  }
}
function natural(on) {
  mount.classList.toggle('natural',on)
  el('natural').setAttribute('aria-pressed',String(on))
  mount.scrollTop=mount.scrollLeft=0
}
function paint(n) {
  if(!ready)return
  frame=(n+page.ms.length)%page.ms.length
  const [x,y,w,h,dx=0,dy=0,width=w,height=h]=(small?page.small:page.rects)[frame]
  if(canvas.width!==width||canvas.height!==height){
    canvas.width=width
    canvas.height=height
  }
  ctx.clearRect(0,0,width,height)
  ctx.drawImage(atlas,x,y,w,h,dx,dy,w,h)
  el('scrub').value=frame
  el('number').textContent=(frame+1)+' / '+page.ms.length
  const seconds=page.ms.reduce((a,b)=>a+b,0)/1000
  el('meta').textContent=width+' × '+height+'　·　'+seconds.toFixed(2)+' 秒　·　'+(page.once?'单次':'循环')
}
function advance(time) {
  const ms=page.ms
  const duration=ms.reduce((a,b)=>a+b,0)
  let left=Math.max(0,time-start)*speed,n=0
  if(page.once&&left>=duration){
    paint(ms.length-1)
    pause()
    el('play').textContent='重播'
    return
  }
  left%=duration
  while(n<ms.length-1&&left>=ms[n])left-=ms[n++]
  if(n!==frame)paint(n)
  handle=requestAnimationFrame(advance)
}
function play(){
  if(!ready)return
  cancelAnimationFrame(handle)
  if(page.once&&frame===page.ms.length-1)paint(0)
  playing=true
  el('play').textContent='暂停'
  start=performance.now()-page.ms.slice(0,frame).reduce((a,b)=>a+b,0)/speed
  handle=requestAnimationFrame(advance)
}
function pause(){
  cancelAnimationFrame(handle)
  playing=false
  el('play').textContent='播放'
}
function step(n){pause();paint(n)}
function expand(){
  el('expand').textContent=box.classList.toggle('expand')?'收起':'放大'
}
function record(){
  if (playing)pause()
  el('recordTitle').textContent=current.name+' · '+page.label
  el('location').textContent='art/'+page.path+'　·　'+page.width+' × '+page.height+
    (page.ms?'　·　原片 '+page.originalMs.length+' 帧，每帧 '+[...new Set(page.originalMs)].join(' / ')+' 毫秒':'')
  el('promptLabel').hidden=!page.prompt
  el('prompt').textContent=page.prompt||''
  el('references').replaceChildren()
  if(page.refs?.length){
    const h=document.createElement('h3')
    h.textContent='使用的参考图'
    el('references').append(h)
    for(const ref of page.refs){
      const a=document.createElement('a')
      a.href='../'+ref; a.textContent=ref+' ↗'; a.target='_blank'; a.rel='noopener'
      el('references').append(a)
    }
  }
  el('record').showModal()
}
el('play').onclick=()=>playing?pause():play()
el('previous').onclick=()=>step(frame-1)
el('next').onclick=()=>step(frame+1)
el('scrub').oninput=e=>step(+e.target.value)
el('speed').onclick=()=>{
  speed=speed===1?.5:speed===.5?.25:1
  el('speed').textContent=speed+'×'
  if(playing)play()
}
el('expand').onclick=mount.ondblclick=expand
el('compare').onclick=()=>{comparing=!comparing;pair()}
el('natural').onclick=()=>natural(!mount.classList.contains('natural'))
for(const b of el('format').children)b.onclick=()=>showMotion(b.id)
el('source').onclick=record
el('clear').onclick=()=>choose('全卷')
el('search').oninput=showList
for (const [i,b] of [...el('surfaces').children].entries()) b.onclick=()=>{
  for(const node of el('surfaces').children)node.setAttribute('aria-pressed',String(node===b))
  box.classList.toggle('dark',i===1);box.classList.toggle('grid',i===2)
}
document.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||el('record').open||box.hidden)return
  if(e.key==='Escape'&&box.classList.contains('expand'))expand()
  if(e.code==='Space'&&page.ms&&e.target.tagName!=='BUTTON'){
    e.preventDefault()
    if(canvas.hidden){ showMotion('game'); pause() } else el('play').click()
  }
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    e.preventDefault()
    const d=e.key==='ArrowLeft'?-1:1
    if(page.ms){
      if(canvas.hidden) showMotion('game')
      step(frame+d)
    }
    else display(current.pages[(current.pages.indexOf(page)+d+current.pages.length)%current.pages.length])
  }
})
for (const categoryName of sections) el('categories').append(button(categoryName,()=>choose(categoryName),categoryName==='全卷'))
const first=catalog.find(item=>item.pages.some(p=>'#'+p.path===location.hash))
current=first
const firstPath=location.hash
showList()
if(first)display(first.pages.find(p=>'#'+p.path===firstPath))
