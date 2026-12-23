// 本机用同一浏览器、同一时刻重放两版真实游戏。只在 dist 写入结果，不改动发布包。
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {execFileSync}=require('node:child_process')
const {gamePage,openBrowser}=require('./effects-check')

// 固定为整理画法前的正式版。换参照要单独审看，普通发布不自动抬高或降低标准。
const baseline='2270e91a2229e981ca18fb8194f84b623bec6d43'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const output='dist/墨行·特效对照.html'
const usePackage=process.argv.includes('--built')

function buildPair(dir){
  const archive=path.join(dir,'reference.tar')
  const source=path.join(dir,'reference')
  fs.mkdirSync(source)
  git('archive','--format=tar','-o',archive,baseline,'scripts/build.js','src','assets','art/covers/sources.json','package-lock.json','requirements.txt')
  execFileSync('tar',['-xf',archive,'-C',source])
  for(const name of ['node_modules','.venv'])fs.symlinkSync(path.resolve(name),path.join(source,name),'dir')
  const changed=['package-lock.json','requirements.txt'].some(file=>
    !fs.readFileSync(file).equals(fs.readFileSync(path.join(source,file))))
  const build=(cwd,name)=>{
    const file=path.join(dir,name+'.html')
    execFileSync(process.execPath,['scripts/build.js',file],{cwd})
    return pathToFileURL(file).href
  }
  const now=usePackage?pathToFileURL(path.resolve('dist/墨行.html')).href:build(process.cwd(),'now')
  return {old:build(source,'old'),now,changed}
}

async function stage(browser,url){
  const page=await gamePage(browser,url)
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

async function capture(page,i,marks){
  await page.evaluate(i=>startFlowStage(i),i)
  // 两版都等图集预热完毕。混用刚加载的图片和解码好的位图会产生伪差异。
  await page.waitForFunction(()=>!warming.size,null,{polling:20})
  const frames=await page.evaluate(async ({i,marks})=>{
    const s=peakBook.stage,frame=document.createElement('canvas')
    // 避开按钮和进度栏，保留人物、天空、地面与脚下的影子。
    frame.width=W;frame.height=600
    const g=frame.getContext('2d',{willReadFrequently:true})
    const frames=[]
    for(const {at} of marks){
      const before=lightPlay.stats().frames
      s.time=at
      sampleFlow(s.f,at,true)
      drawFlowStage(s)
      const stats=lightPlay.stats()
      // 当前招式延长后，参照版在同一时刻可能已经收势。
      check(stats.ready&&!stats.failed&&(stats.frames>before||at>=s.f.last+.64),'场景光影未绘制 '+peakArts[i].name+' '+at)
      g.drawImage($('world'),0,96,W,600,0,0,W,600)
      const rgba=g.getImageData(0,0,W,600).data
      const digest=await crypto.subtle.digest('SHA-256',rgba)
      frames.push({hash:Array.from(new Uint8Array(digest)).join('-'),image:frame.toDataURL('image/webp',.89),
        calls:stats.calls,dropped:stats.dropped||0})
    }
    return frames
  },{i,marks})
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
    if(git('rev-parse','--is-shallow-repository')==='true'&&!git('rev-list','HEAD').split('\n').includes(baseline)){
      const message='浅克隆缺少特效参照版 '+baseline.slice(0,7)+'，请用 git fetch --unshallow 补齐历史后运行 npm run effects:review'
      if(!usePackage)throw Error(message)
      console.warn('本次未做跨版本画面对照。'+message)
      return
    }
    const dirty=!!git('status','--porcelain','--','src','assets','scripts/build.js','art/covers/sources.json','package-lock.json','requirements.txt')
    const pair=buildPair(dir)
    browser=await openBrowser()
    const old=await stage(browser,pair.old),now=await stage(browser,pair.now)
    for(const a of old.arts)assert.ok(now.arts.some(b=>b.i===a.i),'传承谱缺少了 '+a.name)
    let total=0,same=0,dropped=0
    for(const art of now.arts){
      const prior=old.arts.find(a=>a.i===art.i)
      const marks=samples(art.times)
      const actual=await capture(now.page,art.i,marks)
      const original=prior?await capture(old.page,art.i,marks):[]
      art.prior=prior?.times
      art.frames=marks.map(({label,at},j)=>{
        const {image,hash,calls,dropped:lost}=actual[j],ref=original[j]
        const identical=hash===ref?.hash
        if(identical)same++
        if(ref)total++
        dropped+=lost
        return {label,at,image,identical,old:identical?null:ref?.image,calls,lost}
      })
      assert.ok(art.code.length,'找不到实机范例 '+art.name)
      const diff=art.frames.filter(f=>!f.identical)
      console.log(art.name,prior?(diff.length?diff.map(f=>f.label).join('、')+' 有变化':'各帧一致'):'新增')
    }
    const data={arts:now.arts,total,same,baseline,revision,dirty,changed:pair.changed}
    const html=fs.readFileSync('scripts/effects-review.html','utf8')
    fs.writeFileSync(output,html.replace('/*REVIEW*/',()=>JSON.stringify(data).replaceAll('<','\\u003c')))
    // 交付的图册也要离线打开，确认图片和实机代码能够读到。
    const book=await browser.newPage({offline:true})
    const errors=[]
    book.on('pageerror',e=>errors.push(e.message))
    await book.goto(pathToFileURL(path.resolve(output)).href)
    assert.deepEqual(errors,[])
    assert.equal(await book.locator('#arts option').count(),now.arts.length)
    await book.locator('#after').evaluate(image=>image.decode())
    await book.locator('#code summary').click()
    await book.locator('#hooks pre').first().waitFor()
    console.log(output+'　'+total+' 帧对照中 '+same+' 帧像素相同，超出绘制容量 '+dropped+' 项')
    assert.equal(dropped,0,'演招画面超出绘制容量，请检查特效对照页')
  }finally{
    await browser?.close()
    fs.rmSync(dir,{recursive:true,force:true})
  }
}
review().catch(e=>{console.error(e);process.exitCode=1})
