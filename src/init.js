// 图片随页面读取，首屏只需提前解码封面。其余图集有了可用的图像数据后按场景绘制。
async function init(){
  $('stage').inert = true
  // 将第一屏的解码和其他资源的读取重叠。其余图集仍在封面或切场的空闲时间准备。
  const firstPaint=new Set(location.hash==='#wind'?['field','jetSwallow','windBrushRide','windBargeRide','windQingRide']:
    [...townAssets(),'flowCourt','stride9','skillIcons'])
  async function fetchArt(file,name){
    // 切换部署或网络断流时，只补取失败的这一张，已经拿到的图仍然可用。
    for(let attempt=0;attempt<2;attempt++){
      if(attempt)await new Promise(resolve=>setTimeout(resolve,600))
      try{
        const response=await fetch(file)
        if(response.ok)return await response.blob()
        if(response.status<500)break
      }catch{
        // 连接也可能在读取图片内容的过程中被关闭。
      }
    }
    throw new Error('图片未能载入 · '+name)
  }
  async function loadImage(image){
    const {asset:name,file} = image.dataset
    if (file) {
      if (location.protocol === 'file:') image.src = file
      else {
        const bytes = await fetchArt(file,name)
        artFiles.set(image, bytes)
        image.src = URL.createObjectURL(bytes)
      }
    }
    if (!image.complete) {
      await new Promise(resolve => { image.onload = image.onerror = resolve })
    }
    if (!image.naturalWidth) throw new Error('图片未能载入 · ' + name)
    imgs[name] = image
    if(firstPaint.has(name))await image.decode().catch(()=>{})
  }
  function loadArt(){
    const images=document.querySelectorAll('[data-asset]')
    if(location.protocol==='file:')return Promise.all(Array.from(images,loadImage))
    // 网页有两百多张图。共用一个队列，任一下载完成即可接下一个。
    const pending=images.values()
    return Promise.all(Array.from({length:8},async()=>{
      for(const image of pending)await loadImage(image)
    }))
  }
  const loaded = Promise.all([
    loadArt(),
    document.fonts.load('40px brush').catch(() => []),
    document.fonts.load('240px wild').catch(() => [])
  ])
  prepareAudio()
  await loaded
  document.removeEventListener('load', countLoaded, true)
  $('library').remove()
  // 封面解码时就排好常用画面，玩家看到菜单后可以马上进城、试飞或演招。
  if(location.hash!=='#wind'){
    warmTown()
    warmArt('skillIcons','rideIcons','flowCourt','stride9','shenWard','fastPalm','veilPalm','ironFist',
      'field','jetSwallow','windBrushRide','windQingRide','windBargeRide','windCrowRide','shenFaces','townLu')
  }
  await imgs.cover.decode()
  document.body.style.setProperty('--paper','url('+imgs.cover.src+')')
  document.body.style.setProperty('--red','url('+paintStrip(600,135,'#a62916').toDataURL()+')')
  portRed=paintStrip(600,135,'#a62d1b')
  black=paintStrip(600,135,'#161816')
  document.body.style.setProperty('--ink','url('+black.toDataURL()+')')
  logo()
  home()
  if(location.hash==="#wind")startRehearsal()
  $('stage').inert = false
  $('loading').remove()
  requestAnimationFrame(frame)
  // 首屏先显示，再利用菜单空闲时间准备战斗特效。
  function prepare(){
    inkFX.prepare()
    lightPlay.prepare()
    if(window.requestIdleCallback)requestIdleCallback(warmSeals,{timeout:950})
  }
  if (window.requestIdleCallback) requestIdleCallback(prepare,{timeout:450})
  else setTimeout(prepare,0)
}

init().catch(error => {
  loadFailed(error.message)
  console.error(error)
})
