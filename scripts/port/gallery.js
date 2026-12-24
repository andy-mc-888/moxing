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
      const node=document.createElement('button'),c=document.createElement('canvas'),desc=document.createElement('small')
      const wing=actor.type==='wing',paw=actor.type==='paw'
      const unit=wing?300:paw?250:446
      const cx=320+(wing?44*f.dir:0),cy=wing?291:paw?240:542
      c.width=640;c.height=wing?660:paw?294:586
      const g=c.getContext('2d')
      g.fillStyle='#50493138'
      g.fillRect(0,cy,c.width,2);g.fillRect(cx,0,1,c.height)
      drawPose(g,bank[f.key][f.k],f,cx,cy,unit)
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

// 同尺只读原画与锚点。切格时六个位置一起推进，镜头和回放时刻都固定。
function setupMeasure(){
  const dialog=$('measure'),body=$('measureBody'),view=$('measureView'),slider=$('measurePhase')
  let resume,cells,phases,half,top,bottom
  function columns(bank){
    const direction=view.value
    const wing=actor.type==='wing'
    const move=wing?'巡航':actor.walk?'行走':bank.jog?'小跑':'跑动'
    const loop=mode==='cruise'&&bank.cruise?'cruise':bank.jog?'jog':'move'
    const action=bank===actor.hd&&stance()?'same':'act'
    const ordinary=[wing?['悬停',loop]:['待机','idle'],[move,loop],['出招',action]]
    if(direction==='action')return ordinary
    if(direction==='stop'||direction==='sprintStop'){
      const light=direction==='stop'
      return [['起步',light&&bank.jogStart?'jogStart':'start'],['收步',light&&bank.jogStop?'jogStop':'stop'],
        ['转向',bank.turn?'turn':bank.reverse?'reverse':'around']]
    }
    const depth=direction!=='side'
    const jog=depth?direction:loop
    const sprint=depth?(direction==='front'?'sprintFront':'sprintBack'):'sprint'
    const idle=depth?'stand':'idle'
    if(!hasGaits(actor.hd)&&!hasGaits(actor.old))
      return depth?[['待机',idle],[move,jog],['出招',action]]:ordinary
    return [['待机',idle],[move,jog],bank[sprint]?['冲刺',sprint]:['同姿加速',jog]]
  }
  function arrange(){
    body.replaceChildren()
    cells=[];half=.5;top=bottom=0
    const changes=new Set([0])
    for(const p of panels){
      const bank=actor[p.side]
      const title=document.createElement('h3')
      title.textContent=p.node.querySelector('strong').textContent
      body.append(title)
      for(const [label,key] of columns(bank)){
        const cell=document.createElement('div'),caption=document.createElement('div')
        const count=document.createElement('span'),canvas=document.createElement('canvas')
        caption.append(label,count);cell.append(caption,canvas);body.append(cell)
        const strip=key==='stand'?[bank.stand?.[Number(view.value==='back')]]:bank[key]
        if(!strip?.[0]){
          canvas.hidden=true;cell.append('暂无画稿')
          continue
        }
        const path=p.side==='hd'?actor.lift:actor.oldLift
        const lift=key==='act'&&path?.length===strip.length+1?path:null
        const ms=total(strip)
        let elapsed=0
        for(const [i,f] of strip.entries()){
          const [,,,w,h,ax,ay,s]=f
          // 向上取整，避免 1/18 等分数落回上一格。
          changes.add(Math.ceil(elapsed/ms*1e9)/1e9)
          elapsed+=f[8]
          half=Math.max(half,ax*s,(w-ax)*s)
          top=Math.max(top,ay*s+(lift?.[i]||0))
          bottom=Math.max(bottom,(h-ay)*s)
        }
        cells.push({canvas,count,strip,ms,lift})
      }
    }
    phases=[...changes].sort((a,b)=>a-b)
    slider.max=phases.length-1;slider.value=0
    paintMeasure()
  }
  function paintMeasure(){
    if(!cells.length)return
    const phase=phases[+slider.value],d=Math.min(3,devicePixelRatio||1)
    const {clientWidth:w,clientHeight:h}=cells[0].canvas
    const unit=.94*Math.min(w/(2*half),h/(top+bottom))
    const cy=(h+unit*(top-bottom))/2
    slider.style.setProperty('--pct',slider.value/Math.max(1,slider.max)*100+'%')
    for(const {canvas,count,strip,ms,lift} of cells){
      const {k,u}=expose(strip,phase*ms)
      set(count,(k+1)+' / '+strip.length)
      canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
      const g=canvas.getContext('2d')
      g.scale(d,d)
      g.fillStyle='#9c8155a6';g.fillRect(0,cy,w,1)
      const height=lift?lift[k]+u*(lift[k+1]-lift[k]):0
      drawPose(g,strip[k],{dir:1,lift:height},w/2,cy,unit)
    }
  }
  $('sameSize').onclick=()=>{
    if(!ready)return
    resume=!paused;play(false);clearHeld()
    set($('measureTitle'),actor.name+' · 同尺')
    view.replaceChildren(new Option('侧面','side'))
    if(actor.hd.front||actor.old.front)view.add(new Option('迎面','front'))
    if(actor.hd.back||actor.old.back)view.add(new Option('背向','back'))
    if([actor.old,actor.hd].some(b=>b.start||b.jogStart||b.stop||b.jogStop||b.turn||b.reverse||b.around))
      view.add(new Option('起停与转向','stop'))
    if(actor.hd.jogStart&&actor.hd.start)view.add(new Option('冲刺起停','sprintStop'))
    if(hasGaits(actor.hd)||hasGaits(actor.old))view.add(new Option('出招','action'))
    view.hidden=view.length===1
    dialog.showModal()
    arrange()
  }
  view.onchange=arrange;slider.oninput=paintMeasure
  $('measurePrev').onclick=()=>{slider.value=(+slider.value+phases.length-1)%phases.length;paintMeasure()}
  $('measureNext').onclick=()=>{slider.value=(+slider.value+1)%phases.length;paintMeasure()}
  $('measureExit').onclick=()=>dialog.close()
  dialog.onclose=()=>{body.replaceChildren();play(resume)}
  addEventListener('resize',()=>{if(dialog.open)paintMeasure()})
}
