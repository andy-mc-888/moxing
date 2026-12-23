// 用独立的浏览器存档测试成品。手动时钟只用于复现命中帧，帧率另测。
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const software=process.env.MOXING_SOFTWARE_GL==='1'

async function gamePage(browser,url,{fallback=false,manual=true,classic=false}={}){
  const page=await browser.newPage({viewport:{width:1600,height:900},offline:url.startsWith('file:'),
    reducedMotion:fallback?'reduce':'no-preference'})
  if(software)page.setDefaultTimeout(120000)
  const root=new URL('.',url).href
  const errors=[],files=new Set()
  page.on('request',req=>{
    if(/^https?:/.test(req.url())&&!req.url().startsWith(root))
      errors.push('成品请求了目录外的资源 '+req.url())
    if(!/^https?:.*\.webp$/.test(req.url()))return
    if(files.has(req.url()))errors.push('图片重复请求 '+req.url())
    files.add(req.url())
  })
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url().slice(0,160))})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
  page.verify=()=>assert.deepEqual(errors,[])
  if(manual)await page.addInitScript(({disable,rate})=>{
    const real=requestAnimationFrame.bind(window),get=HTMLCanvasElement.prototype.getContext
    window.requestAnimationFrame=fn=>fn.name==='frame'?0:real(fn)
    // 没有传送字段的旧版记录。所有修改仅发生在当前无痕上下文中。
    localStorage.setItem('moxingGuild1',JSON.stringify({crowned:1,chests:1,shop:1,ore:[3,2,1,0]}))
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      if(disable&&type==='webgl2')return null
      const api=get.call(this,type,...args)
      if(type==='webgl2'&&!this.id)window.testGL=api
      if(type==='webgl2'&&this.id==='lightTheatre')window.testThree=api
      return api
    }
    window.stepGame=(t=0)=>{
      // 软件渲染时降低连续动画的采样频率，单步仍在游戏的 66 毫秒上限内。
      const steps=Math.max(1,Math.ceil(t*rate))
      for(let i=0;i<steps;i++)frame(last+t*1000/steps)
    }
    window.check=(ok,reason)=>{if(!ok)throw Error(reason)}
    // 演招与真正的武场、空战都要看刚绘制的一帧，防止读到上一招留下的统计。
    window.checkScene=(name,draw,...layers)=>{
      const before=lightPlay.stats().frames
      draw()
      if(disable)return
      const {frames,ready,failed,effects,dropped}=lightPlay.stats()
      check(ready&&!failed&&frames>before&&effects.light,name+' 光影中断')
      for(const layer of layers)check(effects[layer]>0,name+' 缺少 '+layer)
      check(dropped===0,name+' 的光影有 '+dropped+' 项超过容量')
    }
  },{disable:fallback,rate:software&&!fallback?16:60})
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:75000})
  await page.waitForFunction(()=>!document.querySelector('#loading'),null,{timeout:30000})
  await page.evaluate(async classic=>{
    await document.fonts.ready
    for(const family of ['brush','wild']){
      if(![...document.fonts].some(f=>f.family===family&&f.status==='loaded'))throw Error('字体未加载 '+family)
    }
    sound=false
    if(classic)return
    inkFX.prepare()
    if(typeof lightPlay!=='undefined')await lightPlay.prepare()
  },classic)
  if(manual&&!classic){
    assert.equal(await page.evaluate(()=>inkFX.ready),!fallback,'显卡特效状态与测试环境不符')
    assert.equal(await page.evaluate(()=>lightPlay.ready),!fallback,'场景光影未按预期开启或降级')
  }
  page.verify()
  return page
}
// 独立读取游戏画面，避开控制条和文字，不把主画布切换到软件绘制。
async function lightSample(page,reference=false){
  return page.evaluate(reference=>{
    const s=peakBook.stage
    const sample=document.createElement('canvas')
    sample.width=700;sample.height=267
    const g=sample.getContext('2d',{willReadFrequently:true})
    g.drawImage($('world'),100,150,1400,534,0,0,700,267)
    const data=g.getImageData(0,0,700,267).data
    if(reference)window.referenceLight=data
    let delta=0
    for(let j=0;j<data.length;j++)delta+=Math.abs(referenceLight[j]-data[j])
    return {age:s.time,beat:s.f.beat,compare:s.compare,frames:lightPlay.stats().frames,delta:delta/(700*267*3)}
  },reference)
}
async function toggleLight(page,gpu,click=false){
  const a=await lightSample(page,true)
  await page.keyboard.press('l')
  const b=await lightSample(page)
  assert.equal(b.age,a.age)
  assert.equal(b.beat,a.beat)
  assert.equal(b.compare,gpu)
  assert.equal(b.frames,a.frames)
  if(!gpu)return
  assert.ok(b.delta>3,'场景光影没有产生可见变化')
  if(click)await page.mouse.click(1078,63)
  else await page.keyboard.press('l')
  const c=await lightSample(page)
  assert.equal(c.age,a.age)
  assert.equal(c.beat,a.beat)
  assert.equal(c.compare,false)
  assert.ok(c.delta<1,'重画同一帧时光影发生漂移')
  assert.ok(c.frames>a.frames)
}
// 切换笔墨画法用来查分层与回退。版本之间的对照见 effects:review。
async function compareLight(page){
  const gpu=await page.evaluate(()=>lightPlay.ready)
  for(const [key,i,age,batch] of [['1',9,.96,'flame'],['2',5,.67,'line'],['3',12,.89,'wave'],['4',16,.78,'ice'],['5',17,1.09,'aura']]){
    await page.keyboard.press(key)
    await page.evaluate(([i,age,batch,gpu])=>{
      const s=peakBook.stage
      check(i===peakBook.i&&!s.paused,'演招快捷键 '+i)
      checkScene(peakArts[i].name,()=>tickFlowStage(age-s.time),batch,'shadow','particles')
      if(!gpu)return
      const {calls}=lightPlay.stats()
      check(calls>5&&calls<=13&&testThree.getError()===testThree.NO_ERROR,'绘制超限或着色器报错 '+i)
    },[i,age,batch,gpu])
    await toggleLight(page,gpu)
  }
  await page.mouse.click(598,63)
  await page.mouse.move(1200,767)
  await page.mouse.down()
  await page.mouse.move(715,767,{steps:7})
  await page.mouse.up()
  await page.evaluate(()=>{
    const s=peakBook.stage
    check(s.paused&&s.f.i===5&&s.f.beat===2,'演招拖动未停在第二击')
  })
  await toggleLight(page,gpu,true)
  await page.keyboard.press('p')
  await page.evaluate(()=>{stepGame(.29);check(peakBook.stage.f.beat===3,'拖动后继续命中')})
  console.log('✓ 五种演招、点击切换、拖动回看'+(gpu?'、同帧往返对照及 GPU 批次':'、画布兼容回放'))
}
async function exhibition(page){
  const before=await page.evaluate(()=>JSON.stringify(localStorage))
  await page.keyboard.press('v')
  await page.evaluate(()=>{
    stepGame(.18)
    check(overlay==='peakBook'&&peakBook.fromMenu&&peakBook.i===9&&peakBook.stage,'主界面 V 演招')
  })
  await compareLight(page)
  await page.keyboard.press('v')
  await page.keyboard.press('f')
  await page.evaluate(()=>{
    stepGame(.12)
    check(mode==='fight'&&rehearsal&&currentRide()===firstJet,'主界面 F 以玄燕试飞')
  })
  await page.keyboard.press('Escape')
  await page.evaluate(()=>check(mode==='menu'&&!overlay&&!rehearsal,'按键返回主界面'))
  await page.click('#artsBtn')
  await page.keyboard.press('s')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('p')
  await page.evaluate(()=>{
    const stage=peakBook.stage,t=stage.time
    stepGame(.2)
    check(peakBook.i===10&&stage.rate===.4&&stage.paused&&stage.time===t,'演招切换、慢放或暂停')
  })
  await page.keyboard.press('Space')
  await page.keyboard.press('s')
  const {count,arts}=await page.evaluate(()=>{
    let count=0
    check(peakArts.length>=18,'已有传承招式缺失')
    for(const {i,name} of peakArts){
      startFlowStage(i)
      const s=peakBook.stage,f=s.f
      for(const [n,at] of f.times.entries()){
        checkScene(name,()=>tickFlowStage(at-s.time+.001))
        check(f.bursts.at(-1)?.at===at,name+' 演招击点错位')
        const dt=Math.min(.086,((f.times[n+1]??Infinity)-s.time)/2)
        checkScene(name,()=>tickFlowStage(dt))
        count++
      }
      check(f.beat===f.times.length,'漏演 '+i)
      tickFlowStage(.33)
    }
    return {count,arts:peakArts.length}
  })
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(()=>!$('menu').hidden&&!overlay&&mode==='menu'),true)
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage)),before,'演招不可改动存档')
  console.log('✓ 主界面演招、'+arts+' 式共 '+count+' 次击点、慢放、重演、暂停和存档隔离')
}
async function martial(page){
  await page.click('#start')
  await page.evaluate(()=>{
    check(guild.ore.join()==='3,2,1,0'&&guild.waymarks[1]===41&&markKnown(roadMarks[4]),'旧记录恢复')
    stepGame(.2)
  })
  await page.keyboard.press('p')
  await page.evaluate(()=>{
    check(overlay==='waymap','传送图')
    travelByMark(summits[0].waymarks[0])
    stepGame(.4)
    check(duel?.trail&&wayFlash.travel,'山脚着陆')
    const m=duel.foes[0]
    m.alert=true
    check(!!travelBlock(roadMarks[0]),'交战应拦截传送')
    m.alert=false
    openWayMap();travelByMark(roadMarks[0]);stepGame(.35)
    check(!duel&&mode==='port'&&!outside&&wayFlash.travel,'回城')
  })
  await page.keyboard.press('k')
  await page.evaluate(()=>{
    stepGame(.4)
    check(duel.training&&duel.foes.length===2,'武场开场')
    for(const m of duel.foes){m.wait=10;m.hp=m.max=1000}
  })
  for(const code of ['1','j','y','e','2','3','4']){
    await page.keyboard.press(code)
    await page.evaluate(code=>{
      const i=['j','y','e','1','2','3','4'].indexOf(code)
      check(duel.cd[i]>0,'招式未使出 '+code)
      if(code==='e'){
        const m=duel.foes.find(m=>m.hp)
        m.x=runner.x+79;m.y=runner.y
        prepareBlow(m);releaseBlow(m)
        check(duel.riposte>0,'卸势未反击')
      }
      if(i<4)stepGame(.56)
      else{
        const f=visions.at(-1)
        check(f.k===[1,0,2][i-4],'召灵顺序')
        const time=[1.04,.73,.71][f.k],name=spiritNames[f.k]
        checkScene(name,()=>stepGame(time),['flame','line','wave'][f.k])
        check(f.pulses>0,name+' 没有触发首击')
        stepGame(1.64-time)
      }
    },code)
  }
  await page.keyboard.press('Escape')
  await page.evaluate(()=>{
    const cd=duel.cd[6]
    stepGame(.2)
    check(overlay==='duelPause'&&duel.cd[6]===cd,'暂停时冷却变化')
  })
  await page.keyboard.press('Escape')
  const {count,arts}=await page.evaluate(()=>{
    let beats=0
    guild.peakArts=(1<<peakArts.length)-1
    for(const {i} of peakArts){
      guild.peakEquip=i+1
      const d=duel
      Object.assign(runner,{x:800,y:539,dir:i%2?1:-1})
      Object.assign(d,{effects:[],peakWait:0,peakCast:null,wait:0,freeze:0,riposte:0,guard:0,shock:0})
      d.foes=[0,1,2].map((type,j)=>makeOpponent(point(800+runner.dir*(103+97*j),482+j*54),type,false,3000,j))
      visions=[]
      castPeakSkill()
      const f=d.peakCast
      check(f?.i===i&&d.peakWait>0,'未施展 '+i)
      for(const [n,at] of f.times.entries()){
        advancePeakSkill(d,at-f.age-.001)
        check(f.bursts.length===n,'提前命中 '+i)
        advancePeakSkill(d,.002)
        check(f.bursts.length===n+1,'错过击点 '+i)
        check(f.bursts.at(-1).at===at,'实战余光未对齐演招击点 '+i)
        checkScene(peakArts[i].name,paintPort)
        advancePeakSkill(d,Math.min(.072,((f.times[n+1]??Infinity)-f.age)/2))
        checkScene(peakArts[i].name,paintPort)
        beats++
      }
      for(const m of d.foes)check(m.max-m.hp===(f.numbers?.get(m)?.damage||0),'扣血与数字不一致 '+i)
      check(d.foes.some(m=>m.hp<m.max),'未命中 '+i)
      advancePeakSkill(d,.7)
      check(!d.peakCast,'未收招 '+i)
    }
    exitDuel();home()
    return {count:beats,arts:peakArts.length}
  })
  console.log('✓ 旧存档补全、传送、战斗拦截、七招与卸势、'+arts+' 式实战 '+count+' 次击点和扣血')
}
async function flight(page){
  await page.click('#windBtn')
  await page.evaluate(()=>stepGame(2.52))
  await page.keyboard.press('v')
  await page.keyboard.press('2')
  await page.keyboard.press('q')
  await page.keyboard.press('Space')
  await page.keyboard.down('j')
  await page.evaluate(()=>{
    stepGame(.21)
    check(hero.q&&hero.dash&&rehearsal&&currentRide()===0&&visions.at(-1)?.k===1,'切换、惊蛰或冲刺')
    check(bolts.length,'飞墨连射')
    dispatchEvent(new Event('blur'))
    const hp=hero.hp,cd=hero.q,t=visions.at(-1).age
    stepGame(.28)
    check(overlay==='pause'&&hero.hp===hp&&hero.q===cd&&visions.at(-1).age===t,'切走窗口未暂停')
  })
  await page.keyboard.up('j')
  await page.click('#primary')
  await page.mouse.move(855,421)
  await page.mouse.down({button:'right'})
  for(let i=1;i<=30;i++){
    const a=i*Math.PI/15
    await page.mouse.move(985-130*Math.cos(a),421+126*Math.sin(a))
  }
  await page.mouse.up({button:'right'})
  await page.evaluate(()=>{
    stepGame(.24)
    check(wall.circle&&inside(point(985,421),wall.pts),'手绘封印')
    hero.drawing=0
  })
  await page.mouse.move(959,215)
  await page.mouse.down({button:'right'})
  await page.mouse.move(965,673,{steps:11})
  await page.mouse.up({button:'right'})
  await page.evaluate(()=>{
    stepGame(.28)
    check(!wall.circle&&blocked(point(800,394),point(1107,394)),'墨墙拦截')
    hero.power=100
    if(!mobs.some(m=>m.hp>0))createEnemy('B',0)
  })
  await page.keyboard.press('3')
  await page.keyboard.press('e')
  await page.evaluate(()=>{
    checkScene('空战青龙',()=>stepGame(.65),'wave')
    check(ult?.k===2&&hero.power<100,'青龙泼墨')
    stepGame(1.41)
    check(ult.step===3,'泼墨三段')
    stepGame(.55)
    check(!ult,'泼墨收招')
  })
  await page.keyboard.press('Escape')
  await page.evaluate(()=>check(mode==='menu'&&!rehearsal,'退出试飞'))
  console.log('✓ 试飞、飞墨、换式、召灵、冲刺、失焦暂停、手绘封印、墨墙与三段泼墨')
}
async function dialogue(page){
  await page.evaluate(()=>{
    job=0;chosenChapter=0;flightScene(true);stepGame(3.96)
    check(mode==='talk'&&!$('talk').hidden,'启航后自动接续对白')
    check($('box').classList.contains('paper')&&getComputedStyle($('who')).color==='rgb(157, 48, 27)'&&
      getComputedStyle($('line')).color==='rgb(48, 36, 27)','对话配色')
  })
  await page.keyboard.press('Space')
  await page.evaluate(()=>check(dlg===1&&$('who').textContent==='沈砚','对白推进'))
  await page.click('#skip')
  const count=await page.evaluate(()=>{
    check(mode==='fight'&&$('talk').hidden,'跳过对白')
    let count=0
    $('talk').hidden=false
    mode='talk'
    for(const group of [...stories,...jobs.flatMap(j=>[j.radio,j.farewell])]){
      if(!Array.isArray(group))continue
      lines=group
      for(dlg=0;dlg<lines.length;dlg++){
        showLine()
        for(const el of [$('speech'),$('face'),$('box')])el.getAnimations().forEach(a=>a.finish())
        const line=$('line').getBoundingClientRect(),button=$('next').getBoundingClientRect()
        check(line.bottom<button.top&&line.width>300&&$('who').textContent,lines[dlg].join(' · '))
        count++
      }
    }
    home();goPort(true);flightScene(true,'lower');stepGame(.47);endFilm();stepGame(.3)
    check(sky&&mode==='talk'&&!$('talk').hidden,'天机坊开场对白')
    nextLine(true);stepGame(.35)
    check(mode==='fight'&&sky,'天机坊起飞')
    home()
    return count
  })
  console.log('✓ 检查 '+count+' 句对白的头像、文字边界，推进、跳过与天机坊起飞正常')
}
async function smallWindow(page){
  await page.setViewportSize({width:844,height:390})
  const count=await page.evaluate(()=>{
    resize()
    const bounds=$('world').getBoundingClientRect()
    function visible(id,clickable=true){
      const el=$(id),r=el.getBoundingClientRect()
      check(r.width&&r.height&&r.left>=bounds.left-1&&r.right<=bounds.right+1&&
        r.top>=bounds.top-1&&r.bottom<=bounds.bottom+1,id+' 超出游戏画面')
      if(clickable)check(el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),id+' 按钮被遮挡')
    }
    function finish(){
      for(const a of document.getAnimations())if(a.effect.getComputedTiming().iterations!==Infinity)a.finish()
    }
    finish()
    for(const id of ['start','artsBtn','windBtn','guideBtn','mapBtn'])visible(id)
    goPort(true)
    // 仅在测试页中临时开放委托，逐一核对各城的立绘、长文本和操作按钮。
    finished=true;doneBits=(1<<storyCount)-1
    for(let i=0;i<storyCount;i++){
      city=townFor(i);Object.assign(runner,stops[i]);offer(i);finish()
      check(overlay==='offer','未能查看 '+jobs[i].name)
      visible('panel',false);visible('client',false);visible('accept');visible('close')
      check($('client').getBoundingClientRect().right<=document.querySelector('.request strong').getBoundingClientRect().left+1,
        '立绘压住了 '+jobs[i].npc+' 的名字')
      closePanel()
    }
    home();city=job=0;begin(0);stepGame(.28);finish()
    visible('skip');visible('next');visible('face',false);visible('line',false)
    home()
    return storyCount
  })
  await page.setViewportSize({width:1600,height:900})
  console.log('✓ 小窗口检查主界面、'+count+' 份主线委托和对话操作')
}
async function restore(page){
  await page.keyboard.press('v')
  await page.evaluate(()=>{
    // 模拟一段持续慢帧，再恢复稳定。仅特效图层变小，人物、字幕和按键坐标始终不变。
    const assertSize=(w,h)=>{
      stepGame(.12)
      check(lightPlay.stats().coarse===(w<W),'场景光影未随帧率调整')
      check(testGL.drawingBufferWidth===w&&testGL.drawingBufferHeight===h,'特效层自适应尺寸')
      check($('world').width===W&&$('world').height===H&&testGL.getError()===testGL.NO_ERROR,'主画布或显卡状态异常')
    }
    stepGame(.58)
    for(let i=0;i<66;i++)inkFX.budget(.033)
    assertSize(1040,585)
    for(let i=0;i<840;i++)inkFX.budget(1/60)
    assertSize(1600,900)
  })
  await page.keyboard.press('Escape')
  console.log('✓ 模拟慢帧时降低特效分辨率，恢复稳定后回到原画质')
  const ext=await page.evaluate(()=>{
    window.testLoss=testGL.getExtension('WEBGL_lose_context')
    if(testLoss)testLoss.loseContext()
    return !!testLoss
  })
  if(!ext)return console.log('当前浏览器不支持模拟显卡中断')
  await page.waitForFunction(()=>!inkFX.ready)
  await page.evaluate(()=>{$('artsBtn').click();stepGame(1.1);testLoss.restoreContext()})
  await page.waitForFunction(()=>inkFX.ready)
  await page.evaluate(()=>{
    stepGame(.34)
    check(testGL.getError()===testGL.NO_ERROR,'恢复后的 GPU 出错')
    check(!inkFX.active&&artBytes<=artBudget,'绘制状态或缓存超限')
  })
  const lost=await page.evaluate(()=>{
    window.theatreLoss=testThree.getExtension('WEBGL_lose_context')
    if(theatreLoss)theatreLoss.loseContext()
    return !!theatreLoss
  })
  if(lost){
    await page.waitForFunction(()=>!lightPlay.ready)
    const frames=await page.evaluate(()=>{
      const n=lightPlay.stats().frames
      startFlowStage(12);stepGame(.83)
      check(inkFX.ready&&lightPlay.stats().frames===n,'场景光影中断未独立回退')
      theatreLoss.restoreContext()
      return n
    })
    await page.waitForFunction(()=>lightPlay.ready)
    await page.evaluate(n=>{
      stepGame(.18)
      check(lightPlay.stats().frames>n,'场景光影未恢复')
      // 纹理在恢复后第一次切换画质时才释放，单测恢复的第一帧会漏掉这类错误。
      for(const low of [true,false]){
        for(let i=0;i<(low?66:840);i++)inkFX.budget(low?.033:1/60)
        stepGame(.08)
        const error=testThree.getError()
        check(lightPlay.stats().coarse===low&&lightPlay.ready&&error===testThree.NO_ERROR,
          '恢复后切换画质出错，WebGL '+error)
      }
    },frames)
  }
  console.log('✓ 笔墨与场景光影分别中断时继续演招，恢复后重新使用显卡')
}
// --bench 用浏览器真实帧时钟。场景切换后的 400 毫秒单列，避免掩盖初次绘制的停顿。
async function benchmark(page){
  const info=await page.evaluate(()=>{
    const gl=document.createElement('canvas').getContext('webgl2')
    const ext=gl?.getExtension('WEBGL_debug_renderer_info')
    return {renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),fx:inkFX.ready,
      theatre:typeof lightPlay==='undefined'?'无':lightPlay.stats().three}
  })
  console.log(info)
  const result={}
  for(const [name,duration] of [['城镇',3000],['对话',2800],['试飞',5500],['泼墨',7900],['武场',5250],['演招',6800]]){
    result[name]=await page.evaluate(async ({name,duration})=>{
      const intervals=[],entry=[],draw=[]
      const light=typeof lightPlay!=='undefined'?lightPlay:null,first=light?.stats().frames||0
      const measure=fn=>function(...args){
        const a=performance.now();fn(...args);draw.push(performance.now()-a)
      }
      const game=render,stage=drawFlowStage
      let pulses=0,peak=0,dropped=0
      const start=await new Promise(requestAnimationFrame)
      home()
      if(name==='对话')begin(0)
      else if(name==='试飞'||name==='泼墨'){startRehearsal();keys.KeyJ=name==='试飞'}
      else{
        goPort(true)
        if(name==='武场'){startDuel(true);keys.KeyJ=true}
        if(name==='演招'){openPeakBook();startFlowStage(9)}
      }
      render=measure(game);drawFlowStage=measure(stage)
      let prev=start
      await new Promise(resolve=>requestAnimationFrame(function record(now){
        const t=now-start
        const stats=light?.stats()
        if(stats?.frames>first)dropped=Math.max(dropped,stats.dropped||0)
        if(t>400){intervals.push(now-prev);peak=Math.max(peak,fx?.length||0)}
        else entry.push(now-prev)
        prev=now
        if(name==='泼墨'&&!ult&&t>470){
          mobs=[];spawnList=[]
          for(let i=0;i<6;i++){
            createEnemy('m',i)
            Object.assign(mobs.at(-1),{x:956+255*(i%3),y:340+205*(i%2),hp:480,max:480})
          }
          hero.power=100;hero.element=pulses++%3;flood()
        }
        if(name==='试飞'&&t>2500&&!pulses){cast();pulses++}
        if(name==='武场'&&duel&&t>1100*(pulses+1))martialAction([3,4,6,5][pulses++%4])
        if(name==='演招'&&t>2100*(pulses+1))startFlowStage([5,12,17][pulses++%3])
        if(t>duration+400)resolve()
        else requestAnimationFrame(record)
      }))
      render=game;drawFlowStage=stage
      const q=(a,f)=>+a.sort((a,b)=>a-b)[Math.min(a.length-1,Math.floor(f*a.length))].toFixed(2)
      return {fps:+(1000*intervals.length/intervals.reduce((a,b)=>a+b,0)).toFixed(2),frames:intervals.length,
        entryMax:q(entry,1),p99:q(intervals,.99),over25ms:intervals.filter(d=>d>25).length,
        max:q(intervals,1),renderP99:q(draw,.99),peakFX:peak,actionCount:pulses,lightFrames:(light?.stats().frames||0)-first,dropped,coarse:light?.stats().coarse}
    },{name,duration})
    page.verify()
    if(info.theatre!=='无'&&['泼墨','武场','演招'].includes(name))assert.ok(result[name].lightFrames>60,'特效没有参与测速 '+name)
  }
  console.table(result)
}

// 仅向本机提供打包好的静态资源，不访问项目的源码和存档。
async function localWeb(){
  const dir=path.resolve('dist/web'),names=new Set(fs.readdirSync(dir))
  const prefix='/moxing/'
  const types={html:'text/html',css:'text/css',js:'text/javascript',webp:'image/webp',woff2:'font/woff2'}
  const server=require('node:http').createServer((req,res)=>{
    if(!req.url.startsWith(prefix)){res.writeHead(req.url==='/favicon.ico'?204:404);res.end();return}
    const name=req.url.slice(prefix.length)||'index.html',type=types[path.extname(name).slice(1)]
    if(!type||!names.has(name)){res.writeHead(404);res.end();return}
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'public,max-age=3600'})
    fs.createReadStream(path.join(dir,name)).pipe(res)
  })
  await new Promise((resolve,reject)=>server.on('error',reject).listen(0,'127.0.0.1',resolve))
  return {url:'http://127.0.0.1:'+server.address().port+prefix,server}
}
function openBrowser(){
  const local=process.platform==='linux'?'/usr/bin/google-chrome':'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  return chromium.launch({
    executablePath:process.env.CHROME_PATH||(fs.existsSync(local)?local:undefined),
    headless:true,args:['--enable-gpu','--mute-audio',...(software?['--use-gl=angle','--use-angle=swiftshader']:[])]
  })
}
async function run(){
  const flags=process.argv.slice(2),web=flags.includes('--web')
  const file=web?'dist/web/index.html':flags.find(s=>!s.startsWith('--'))||'dist/墨行.html'
  assert.ok(fs.existsSync(file),'请先运行 npm run '+(web?'build:web':'build'))
  const browser=await openBrowser()
  let http
  try{
    if(web)http=await localWeb()
    const url=http?.url||pathToFileURL(path.resolve(file)).href
    if(flags.includes('--bench')){
      const page=await gamePage(browser,url,{manual:false})
      await benchmark(page)
      return
    }
    for(const fallback of [false,true]){
      const page=await gamePage(browser,url,{fallback})
      console.log(fallback?'画布兼容模式 + 减少动态效果':software?'WebGL2 软件渲染':'WebGL2 显卡模式')
      await exhibition(page)
      await martial(page)
      await flight(page)
      await dialogue(page)
      await smallWindow(page)
      if(!fallback)await restore(page)
      page.verify()
      await page.context().close()
    }
  }finally{http?.server.close();await browser.close()}
}
module.exports={openBrowser,gamePage}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
