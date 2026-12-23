// 本机用同一浏览器、同一时刻重放各版真实游戏。只在 dist 写入结果，不改动发布包。
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {execFileSync}=require('node:child_process')
const {gamePage,openBrowser}=require('./effects-check')

// 升级前的真实笔墨版与日后检查退步的正式版分别固定，普通发布不自动更换。
const classic='0e957e0c333b3e7277c2e9c6dd558b81d5cdebe3'
const baseline='2270e91a2229e981ca18fb8194f84b623bec6d43'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const output='dist/墨行·特效对照.html'
const usePackage=process.argv.includes('--built')

function build(cwd,file){
  execFileSync(process.execPath,['scripts/build.js',file],{cwd})
  return pathToFileURL(file).href
}

function historical(dir,commit){
  const archive=path.join(dir,'reference.tar')
  const source=path.join(dir,commit)
  fs.mkdirSync(source)
  git('archive','--format=tar','-o',archive,commit,'scripts/build.js','src','assets','art/covers/sources.json','package-lock.json','requirements.txt')
  execFileSync('tar',['-xf',archive,'-C',source])
  for(const name of ['node_modules','.venv'])fs.symlinkSync(path.resolve(name),path.join(source,name),'dir')
  const changed=['package-lock.json','requirements.txt'].some(file=>
    !fs.readFileSync(file).equals(fs.readFileSync(path.join(source,file))))
  return {url:build(source,path.join(dir,commit+'.html')),changed}
}

async function stage(browser,url,original=false){
  const page=await gamePage(browser,url,{classic:original})
  // 升级前从城镇打开传承谱，当时还没有光影开关或异步图集预热。
  if(original){
    await page.click('#start')
    await page.keyboard.press('v')
    await page.evaluate(()=>check(overlay==='peakBook'&&typeof lightPlay==='undefined','没有进入升级前的传承谱'))
    return {page,arts:await page.evaluate(()=>peakArts.map(({i})=>({i})))}
  }
  // 进入演招会取消封面尚未开始的预读，两页要在相同的解码状态下切场。
  await page.waitForFunction(()=>!warming.size,null,{polling:20})
  await page.keyboard.press('v')
  await page.waitForFunction(()=>!warming.size,null,{polling:20})
  const arts=await page.evaluate(()=>peakArts.map(({i,name,info})=>{
    const move=lightPlay.peakLights?.[i]
    const code=Object.entries(move||{}).filter(([,fn])=>typeof fn==='function')
      .map(([key,fn])=>({key,source:fn.toString()}))
    const shortcut=lightDemos.findIndex(d=>d[0]===i)
    return {i,name,info,code,times:peakTimings[i],demo:lightDemos[shortcut]?.[1],shortcut}
  }))
  return {page,arts}
}

function samples(times){
  const marks=[{label:'起势',at:Math.max(.01,times[0]-.065)}]
  for(const [i,t] of times.entries()){
    if(i&&t-times[i-1]>1)marks.push({label:'持续',at:(t+times[i-1])/2})
    // 击中后稍留一瞬，让爆发形状展开，避免刚好拍到还没有宽度的冲击波。
    marks.push({label:'第 '+(i+1)+' 击',at:t+Math.min(.04,((times[i+1]??Infinity)-t)/2)})
  }
  marks.push({label:'收势',at:times.at(-1)+.33})
  return marks
}

async function capture(page,i,marks,original=false){
  await page.evaluate(i=>startFlowStage(i),i)
  // 使用位图缓存的版本等图集预热完毕，避免混用原图和已解码的位图产生伪差异。
  if(!original)await page.waitForFunction(()=>!warming.size,null,{polling:20})
  const frames=await page.evaluate(async ({i,marks,original})=>{
    const s=peakBook.stage,frame=document.createElement('canvas')
    // 避开按钮和进度栏，保留人物、天空、地面与脚下的影子。
    frame.width=W;frame.height=600
    const g=frame.getContext('2d',{willReadFrequently:true})
    const frames=[]
    for(const {at} of marks){
      // 新招式可能延长。已结束的旧招不再取图，避免错拿下一轮的开头。
      if(original&&at>s.length){frames.push(null);continue}
      const before=original?0:lightPlay.stats().frames
      s.time=at
      if(original)tickFlowStage(0)
      else{sampleFlow(s.f,at,true);drawFlowStage(s)}
      check(s.f.i===i&&s.f.age===at,'演招取图时刻不一致 '+i)
      const stats=original?{}:lightPlay.stats()
      // 当前招式延长后，参照版在同一时刻可能已经收势。
      if(!original)check(stats.ready&&!stats.failed&&(stats.frames>before||at>=s.f.last+.64),'场景光影未绘制 '+peakArts[i].name+' '+at)
      g.drawImage($('world'),0,96,W,600,0,0,W,600)
      const rgba=g.getImageData(0,0,W,600).data
      const digest=await crypto.subtle.digest('SHA-256',rgba)
      frames.push({hash:Array.from(new Uint8Array(digest)).join('-'),image:frame.toDataURL('image/webp',.89),
        calls:stats.calls,dropped:stats.dropped||0})
    }
    return frames
  },{i,marks,original})
  page.verify()
  return frames
}

async function review(){
  fs.mkdirSync('dist',{recursive:true})
  const dir=fs.mkdtempSync(path.resolve('dist/.review-'))
  let browser
  try{
    const revision=git('rev-parse','HEAD')
    if(usePackage)assert.equal(fs.readFileSync('dist/web/revision.txt','utf8').trim(),revision,'请先构建当前版本')
    const history=git('rev-parse','--is-shallow-repository')==='true'?git('rev-list','HEAD').split('\n'):null
    if(history&&(!history.includes(baseline)||!history.includes(classic))){
      const message='浅克隆缺少历史版本，请用 git fetch --unshallow 补齐历史后运行 npm run effects:review'
      if(!usePackage)throw Error(message)
      console.warn('本次未做跨版本画面对照。'+message)
      return
    }
    const dirty=!!git('status','--porcelain','--','src','assets','scripts/build.js','art/covers/sources.json','package-lock.json','requirements.txt')
    const current=usePackage?pathToFileURL(path.resolve('dist/墨行.html')).href:build(process.cwd(),path.join(dir,'now.html'))
    const first=historical(dir,classic),reference=historical(dir,baseline)
    browser=await openBrowser()
    const original=await stage(browser,first.url,true)
    const old=await stage(browser,reference.url),now=await stage(browser,current)
    for(const a of old.arts)assert.ok(now.arts.some(b=>b.i===a.i),'传承谱缺少了 '+a.name)
    let total=0,same=0,dropped=0,upgraded=0
    for(const art of now.arts){
      const prior=old.arts.find(a=>a.i===art.i)
      const marks=samples(art.times)
      const actual=await capture(now.page,art.i,marks)
      const checked=prior?await capture(old.page,art.i,marks):[]
      const early=original.arts.some(a=>a.i===art.i)?await capture(original.page,art.i,marks,true):[]
      art.prior=prior?.times
      art.frames=marks.map(({label,at},j)=>{
        const {image,hash,calls,dropped:lost}=actual[j],ref=checked[j],start=early[j]
        const identical=hash===ref?.hash
        if(identical)same++
        if(ref)total++
        dropped+=lost
        const upgradedFrame=start&&start.hash!==hash
        if(upgradedFrame)upgraded++
        return {label,at,image,early:upgradedFrame?start.image:start?null:undefined,
          identical,old:identical?null:ref?.image,calls,lost}
      })
      assert.ok(art.code.length,'找不到实机范例 '+art.name)
      const diff=art.frames.filter(f=>!f.identical)
      console.log('版本检查',art.name,prior?(diff.length?diff.map(f=>f.label).join('、')+' 有变化':'各帧一致'):'新增')
    }
    for(const game of [original,old,now])await game.page.context().close()
    const data={arts:now.arts,total,same,baseline,classic,revision,dirty,changed:reference.changed}
    console.log('相比接入 Three.js 之前，'+upgraded+' 帧有变化')
    const html=fs.readFileSync('scripts/effects-review.html','utf8')
    fs.writeFileSync(output,html.replace('/*REVIEW*/',()=>JSON.stringify(data).replaceAll('<','\\u003c')))
    // 交付的图册也要离线打开，确认图片和实机代码能够读到。
    const book=await browser.newPage({offline:true})
    const errors=[]
    book.on('pageerror',e=>errors.push(e.message))
    await book.goto(pathToFileURL(path.resolve(output)).href)
    assert.equal(await book.locator('#arts option').count(),now.arts.length)
    // 首页必须呈现真实的两幅画面。版本检查遇到相同帧时应收起多余的对照操作。
    const pair=await book.locator('#scene').evaluate(async scene=>{
      const [before,after]=scene.querySelectorAll('img')
      if(!before.offsetWidth||!after.offsetWidth)return false
      await Promise.all([before.decode(),after.decode()])
      return before.src!==after.src&&scene.dataset.view==='pair'
    })
    assert.ok(pair,'升级前后没有显示两张不同的实机画面')
    await book.locator('button[data-view="split"]').click()
    await book.locator('#split').press('ArrowRight')
    assert.equal(await book.locator('#split').inputValue(),'51')
    await book.locator('#versions').click()
    if(total===same)assert.ok(await book.locator('#views').isHidden())
    await book.locator('#code summary').click()
    await book.locator('#hooks pre').first().waitFor()
    assert.deepEqual(errors,[])
    console.log(output+'　版本检查 '+total+' 帧中 '+same+' 帧像素相同，超出绘制容量 '+dropped+' 项')
    assert.equal(dropped,0,'演招画面超出绘制容量，请检查特效对照页')
  }finally{
    await browser?.close()
    fs.rmSync(dir,{recursive:true,force:true})
  }
}
review().catch(e=>{console.error(e);process.exitCode=1})
