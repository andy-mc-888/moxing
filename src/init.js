// 图片随页面读取，首屏只需提前解码封面。其余图集有了可用的图像数据后按场景绘制。
async function init(){
  $('stage').inert = true
  async function loadImage(image){
    const name = image.dataset.asset
    if (!image.complete) {
      await new Promise(resolve => { image.onload = image.onerror = resolve })
    }
    if (!image.naturalWidth) throw new Error('图片未能载入 · ' + name)
    imgs[name] = image
  }
  await Promise.all([
    ...Array.from(document.querySelectorAll('[data-asset]'), loadImage),
    document.fonts.load('40px brush').catch(() => []),
    document.fonts.load('240px wild').catch(() => [])
  ])
  document.removeEventListener('load', countLoaded, true)
  $('library').remove()
  await imgs.cover.decode()
  document.body.style.setProperty('--paper','url('+imgs.cover.src+')')
  document.body.style.setProperty('--red','url('+paintStrip(600,135,'#a62916').toDataURL()+')')
  portRed=paintStrip(600,135,'#a62d1b')
  black=paintStrip(600,135,'#161816')
  logo()
  home()
  if(location.hash==="#wind")startRehearsal()
  $('stage').inert = false
  $('loading').remove()
  requestAnimationFrame(frame)
}

init().catch(error => {
  loadFailed(error.message)
  console.error(error)
})
