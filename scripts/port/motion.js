// 常规人形、跑兽与飞兽共用同一时钟。原图变化只发生在换格上。
const hz=120, dt=1/hz, H=110
const extensions=Object.create(null)
const limit=(x,a,b)=>Math.max(a,Math.min(x,b))
const total=frames=>frames.reduce((t,f)=>t+f[8],0)
const duration=(frames,i)=>frames.slice(0,i).reduce((t,f)=>t+f[8],0)
const hitTime=(actor,side)=>{
  const k=side==='old'?actor.oldImpact:actor.impact
  return k==null?null:duration(actor[side].act,k)
}
function expose(frames,ms,loop=false) {
  if(loop)ms%=total(frames)
  for(let k=0;k<frames.length;k++){
    if(ms+1e-6<frames[k][8])return {k,u:ms/frames[k][8]}
    ms-=frames[k][8]
  }
  return {k:frames.length-1,u:1}
}

// 港口石坪边界。预览页不读写任何存档。
const quay=[[380,337],[1135,337],[1248,554],[1280,630],[885,782],[715,782],[277,629]]
function confine(x,y){
  let inside=true, near, dist=Infinity
  for(let i=0;i<quay.length;i++){
    const [a,b]=quay[i], [c,d]=quay[(i+1)%quay.length], u=c-a,v=d-b
    if(u*(y-b)<v*(x-a))inside=false
    const t=limit(((x-a)*u+(y-b)*v)/(u*u+v*v),0,1)
    const e=a+t*u,f=b+t*v,s=(e-x)**2+(f-y)**2
    if(s<dist){dist=s;near=[e,f]}
  }
  return inside?[x,y]:near
}

// 两套整身稿共用落脚相位。0 与 0.5 为两脚接地，切换时不倒带、不叠化。
function hasGaits(book){
  return !!(book.jog||book.sprint||book.sprintFront||book.sprintBack)
}
function gaitCycle(a,book){
  const base=a.speed||H*a.size*a.stride*1000/total(book.move)
  let sprint=false
  return (phase,speed,view,boost,launch=false,braking=false)=>{
    // 起跑和蹬地反向时可以直接进冲刺。连续跑改按实际速度换挡，避免临界点反复切。
    if(!braking)sprint=boost ? launch||speed>base*(sprint ? .8 : 1.26) : sprint&&speed>base*1.13
    let key=book.jog?'jog':'move'
    if(view===1)key=sprint&&book.sprintFront?'sprintFront':'front'
    else if(view===-1)key=sprint&&book.sprintBack?'sprintBack':'back'
    else if(sprint&&book.sprint)key='sprint'
    const stride=(key==='jog'?a.jogStride:key==='sprint'?a.sprintStride:0)||a.stride
    phase=(phase+speed*dt/(H*a.size*stride))%1
    const frames=book[key]
    const k=expose(frames,total(frames)*phase,true).k
    return {key,k,phase}
  }
}

function walker(a,side,cruise){
  const hd=side==='hd', book=a[side], air=a.type==='wing'
  let x=800,y=559,vx=0,vy=0,phase=0,dir=1,elapsed=0,clock=0
  let clip='idle',wasMoving=false,view=0,wasSprinting=false
  const loop=cruise&&hd?'cruise':'move'
  const gait=hasGaits(book)&&gaitCycle(a,book)
  return cmd=>{
    const mag=Math.hypot(cmd.x,cmd.y)||1
    const speed=(a.speed||H*a.size*a.stride*1000/total(book.move))*(cmd.boost?1.78:1)
    const tx=cmd.x*speed/mag,ty=cmd.y*speed/mag
    const flip=cmd.x*dir<0
    const gap=Math.hypot(tx-vx,ty-vy)
    const f=hd?Math.min(1,dt*speed*(flip?13:air?6:9)/(gap||1)):1
    vx+=(tx-vx)*f;vy+=(ty-vy)*f
    if(hd&&cmd.push)[x,y]=confine(x+cmd.push,y)
    const [nx,ny]=confine(x+vx*dt,y+vy*dt)
    vx=(nx-x)/dt;vy=(ny-y)/dt
    const ds=Math.hypot(nx-x,ny-y)
    x=nx;y=ny
    const moving=ds>.001,reverse=moving&&vx*dir<-.1
    if(reverse)dir=-dir
    if(cmd.face && !moving)dir=cmd.face
    const go=moving&&!wasMoving,stop=!moving&&wasMoving
    if(go||stop||reverse){
      const short=go?'jogStart':'jogStop'
      const side=go?Math.abs(ty)<=Math.abs(tx)*1.65:!view
      const light=side&&!reverse&&!(go?cmd.boost:wasSprinting)&&book[short]?.length
      const key=light?short:reverse?'turn':go?'start':'stop'
      clip=hd&&book[key]?.length?key:moving?'move':'idle'
      elapsed=0
      if(!air&&(go||reverse&&clip==='turn'))phase=0
    }
    if(!['move','idle'].includes(clip)&&elapsed>=total(book[clip])){
      clip=moving?'move':'idle';elapsed=0
    }
    if(moving&&clip==='move'&&!gait)phase=(phase+ds/(H*a.size*a.stride))%1
    // 吐焰末格回到双翼举起；只在右侧续接巡航起始相位。原版本身保持连续。
    if(cmd.cycle && air && !a.syncWing)clock=0
    else clock+=dt*1000
    let key=clip==='move'||air&&clip==='idle'?loop:clip
    if(book.front&&book.back&&book.stand){
      if(moving)view=Math.abs(vy)>Math.abs(vx)*1.65?Math.sign(vy):0
      else if(cmd.face)view=0
      if(view&&clip==='move')key=view>0?'front':'back'
      if(view&&clip==='idle')key='stand'
    }
    if(moving)wasSprinting=!!cmd.boost
    // 翼拍即使悬停仍继续，手脚的步相才跟随走过的距离。
    let k
    if(gait&&clip==='move'){
      ;({key,k,phase}=gait(phase,ds/dt,view,cmd.boost,go||reverse,!tx&&!ty))
      wasSprinting=key.startsWith('sprint')
    }else{
      const frames=book[key]
      const t=clip==='move'||air&&clip==='idle'?(air?clock:phase*total(frames)):elapsed
      k=key==='stand'?Number(view<0):expose(frames,t,true).k
    }
    wasMoving=moving;elapsed+=dt*1000
    return {x,y,view,dir:view?1:dir,facing:dir,speed:ds/dt,key,k,phase,action:clip==='move'?'run':clip}
  }
}

function createPair(a,mode='new'){
  const same=mode==='same'&&a.hd.same?.length
  const raw=mode==='cruise'&&a.hd.cruise?.length
  const left=walker(a,'old'),right=walker(a,'hd',raw)
  const pair=extensions[a.id]?.(a) || ((_,cmd)=>[
    left(cmd.hold?{x:0,y:0,face:cmd.face}:cmd),right(cmd)
  ])
  const banks=[a.old.act,same?a.hd.same:a.hd.act]
  const ends=banks.map(total),finish=Math.max(...ends)
  const returnMs=same?0:a.recoverMs||0
  const pathValue=(path,p)=>path?path[p.k]+(path[p.k+1]-path[p.k])*p.u:0
  let last,active=false,tick=0,face=1,queued=false,travel=0,entrance=null,rest=0
  function atRest(f){
    if(!rest||a.type==='wing'||f.action!=='idle')return f
    return {...f,dir:rest,facing:rest,view:0,key:'idle',k:f.key==='idle'?f.k:0}
  }
  return cmd=>{
    if(cmd.act && (!active||tick*1000/hz>=finish-150))queued=true
    if(queued&&!active){
      active=true;queued=false;tick=0;travel=0
      face=Math.sign(cmd.x)||last?.[1].facing||1
      const from=last?.[1]
      entrance=!same&&from&&from.facing===face?from:null
      rest=face
    }
    if(!active){
      if(cmd.x||cmd.y)rest=0
      const f=pair(dt,cmd)
      return last=rest?f.map(atRest):f
    }
    const ms=tick*1000/hz
    const p=expose(banks[1],ms)
    let step=same?0:pathValue(a.travel,p)
    // 把跑进招式时的余速分给收步和腾空。蹲稳时位移为常量，电机不再推第二次。
    const entry=entrance&&entrance.speed>1&&a.entry
    if(entry){
      const u=Math.min(1,ms/entry.duration)
      const speed=Math.min(entrance.speed/(H*a.size),4.3)
      step=step*(1+(entry.carry||0)*speed/4.3)+speed*entry.duration/2000*u*(2-u)
    }
    const push=(step-travel)*face*H*a.size
    travel=step
    // 最后一次落地后就能接下一步。行进方向始终取当前按键，空中保持原朝向。
    const remaining=ends[1]-ms,release=remaining<=returnMs
    const drive=release&&(cmd.x||cmd.y)
    if(drive)rest=0
    const steer=drive||remaining<=0
    const poses=pair(dt,{x:steer?cmd.x:0,y:steer?cmd.y:0,boost:!!(steer&&cmd.boost),
      push,face,plant:!!a.entry&&!steer,hold:ms<ends[0],cycle:remaining<=1000/hz})
    const next=poses.map((s,index)=>{
      if(ms>=ends[index])return atRest(s)
      const hd=index===1,special=hd&&!same
      let k=expose(banks[index],ms).k,key=hd&&same?'same':'act'
      const beaks=hd?(same?a.sameBeak:a.hdBeak):a.oldBeak
      // 原版的飞行在吐焰时不中断，保留切入瞬间的翼拍和每帧喙尖。
      if(a.continueWing&&(!hd||a.syncWing||same))k=s.k
      let beak=beaks?.[k]
      const contact=hitTime(a,special?'hd':'old')
      const hits=(special?a.hits:a.oldHits||a.hits)??(contact==null?[]:[contact])
      const age=Math.min(...hits.filter(t=>t<=ms).map(t=>ms-t))
      let join=''
      if(special){
        // 跑进招式时允许省略站直的首格。只有收脚的格子能接回移动。
        if(entry&&ms<entry.duration){
          const i=entrance.key==='move'?entry.fromMove?.[entrance.k]:null
          if(i!=null){key='move';k=i}
          else if(entrance.key==='jog'||entrance.key==='sprint'){
            // 用入招前的步相加上已走出的路程。急收步到落脚时停止推进，
            // 避免身体已经开始蓄力，前脚还往下一次腾空迈。
            const strip=a.hd[entrance.key]
            key=entrance.key
            if(entry.followStride){
              const stride=(key==='jog'?a.jogStride:a.sprintStride)||a.stride
              const phase=entrance.phase
              const plant=(Math.floor(phase*2)+1)/2
              const at=Math.min(plant,phase+Math.max(0,step)/stride)
              k=expose(strip,at*total(strip),true).k
            }else k=(entrance.k+1)%strip.length
          }
          else k=entry.k
          join='接招'
        }
        const land=a.landing
        if(land&&entrance&&ms<land.duration&&['move','cruise'].includes(entrance.key)){
          const from=entrance.key==='cruise'?land.cruise:land.frames
          if(from?.includes(entrance.k)){
            key='move';k=land.to[Math.floor(ms*land.to.length/land.duration)]
            join='接招';beak=null
          }
        }
        if(drive&&remaining<=returnMs){
          if(cmd.x*face<0&&a.hd.pivot?.length){
            key='pivot';k=expose(a.hd.pivot,returnMs-remaining).k;join='转身'
          }else if(a.exit!=null){
            if(cmd.x*face>0&&s.key==='start'&&s.k>=2){
              key=s.key;k=s.k
            }else k=a.exit
            join='落地'
          }
        }
      }
      return {...s,k,key,join,action:'act',age,ms,dir:face,dx:0,view:0,
        facing:face,beak,lift:special?pathValue(a.lift,p):0}
    })
    if(++tick*1000/hz>=finish)active=false
    return last=next
  }
}

// 以固定的输入序列复现侧跑、短按、突然反向和连续出招。各列总是同一拍收到按键。
function demo(a,mode,which){
  const sim=createPair(a,mode), frames=[]
  const book=mode==='same'&&a.hd.same?.length?a.hd.same:a.hd.act
  const period=Math.ceil(Math.max(total(a.old.act),total(book))*hz/1000)
  function hold(ticks,x=0,y=0,boost=false,act=false){
    for(let i=0;i<ticks;i++)frames.push(sim({x,y,boost,act:act&&i===0}))
  }
  hold(42)
  if(which==='pace'){
    hold(88,1);hold(54,1,0,true);hold(92,-1,0,true)
    hold(91,-1);hold(55);hold(67,1);hold(60)
  }else if(which==='action'){
    hold(period,0,0,false,true);hold(64)
  }else if(which==='cancel'){
    hold(58,1);hold(51,1,0,true)
    hold(Math.floor(.55*period),1,0,true,true)
    hold(Math.ceil(.45*period)+45,-1,0,true);hold(58)
    hold(40,-1);hold(period,0,0,false,true);hold(58)
  }else if(which==='turn'){
    hold(58,1);hold(46,1,0,true);hold(101,-1,0,true)
    hold(62);hold(19,1);hold(54);hold(43,-1);hold(54,1);hold(72)
  }else if(which==='route'){
    hold(69,0,-1);hold(61,1,0,true);hold(82,0,1);hold(76,-1,0,true);hold(68)
  }else{
    hold(54,1);hold(37,1,0,true);hold(period,1,0,false,true)
    hold(22,1);hold(93,-1,0,true);hold(58)
    hold(period,-1,0,false,true);hold(36,-1);hold(86)
  }
  return frames
}
