// 使用屏幕已经选中的格号和锚点。在统一标尺下检查遮挡、脚底、衣领和接缝。
function setupGallery(){
  const dialog=$('gallery'),grid=$('grid'),pageSize=12
  const names={idle:'待机',move:'行进',cruise:'振翅',stand:'转身',front:'迎面',back:'背向',
    jog:'小跑',jogStart:'小跑起步',jogStop:'小跑收步',sprint:'冲刺',sprintFront:'迎面冲刺',sprintBack:'背向冲刺',
    start:'起步',stop:'制动',turn:'转向',reverse:'转身',around:'转身',pivot:'落地转身',act:'出招',same:'出招'}
  let events=[],page=0,side=1,resume=false,now=0
  function chooseSide(index){
    side=index
    press($('sheetRight'),!!index)
    press($('sheetLeft'),!index)
    events=[]
    frames.forEach((row,i)=>{
      const f=row[side],prev=frames[i-1]?.[side]
      if(!prev||f.k!==prev.k||f.key!==prev.key||f.dir!==prev.dir||f.action!==prev.action)events.push(i)
    })
    now=events.findLastIndex(n=>n<=cursor)
    render(Math.floor(now/pageSize))
    grid.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'})
  }
  function render(index){
    page=index
    // 最后一页也保留上下文，抬手暂停不会只剩下末尾一两张。
    const start=Math.min(index*pageSize,Math.max(0,events.length-pageSize)),bank=side?actor.hd:actor.old
    const end=Math.min(events.length,start+pageSize)
    $('earlier').disabled=index===0
    $('later').disabled=end===events.length
    set($('sheetCount'),(start+1)+'–'+end+' / '+events.length+' 格')
    grid.replaceChildren()
    for(let i=start;i<end;i++){
      const n=events[i],f=frames[n][side]
      const [file,x,y,w,h,ax,ay,scale,,orient=1]=bank[f.key][f.k]
      const node=document.createElement('button'),c=document.createElement('canvas'),desc=document.createElement('small')
      const wing=actor.type==='wing',paw=actor.type==='paw'
      const unit=wing?300:paw?270:446
      const cx=320+(wing?44*f.dir:0),cy=wing?291:paw?240:542,k=unit*scale,dir=f.dir*orient
      c.width=640;c.height=wing?660:paw?294:586
      const g=c.getContext('2d')
      g.fillStyle='#50493138'
      g.fillRect(0,cy,c.width,2);g.fillRect(cx,0,1,c.height)
      g.translate(cx+dir*(f.dx||0)*unit,cy-(f.lift||0)*unit);g.scale(dir,1)
      g.imageSmoothingQuality='medium'
      g.drawImage(images[file],x,y,w,h,-ax*k,-ay*k,w*k,h*k)
      const t=((historyStart+n)/hz).toFixed(2)+' s'
      desc.textContent=t+'　'+(f.join||names[f.key]||f.key)+' '+(1+f.k)
      node.title=t+' · '+(i+1)+' / '+events.length+' · 点击回看'
      node.setAttribute('aria-current',i===now)
      node.append(c,desc)
      node.onclick=()=>{resume=false;seek(n);dialog.close()}
      grid.append(node)
    }
    grid.scrollTop=0
  }
  $('sheet').onclick=()=>{
    resume=!paused;play(false);clearHeld()
    set($('sheetTitle'),actor.name+' · 逐格')
    dialog.showModal()
    chooseSide(focused===panels[0]?0:1)
  }
  $('sheetLeft').onclick=()=>chooseSide(0)
  $('sheetRight').onclick=()=>chooseSide(1)
  $('earlier').onclick=()=>render(page-1)
  $('later').onclick=()=>render(page+1)
  $('sheetExit').onclick=()=>dialog.close()
  dialog.onclose=()=>{grid.replaceChildren();play(resume)}
}
