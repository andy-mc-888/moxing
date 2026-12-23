async function init(){
  const loading = $('loading')
  const progress = $('loadProgress')
  if (loading) {
    $('stage').inert = true
    progress.max = Object.keys(assets).length
    progress.value = 0
  }

  async function loadImage([name, url]){
    const image = new Image()
    image.src = url
    await image.decode()
    imgs[name] = image
    if (progress) progress.value++
  }

  await Promise.all([
    document.fonts.load('40px brush'),
    document.fonts.load('240px wild'),
    ...Object.entries(assets).map(loadImage)
  ])
  document.body.style.setProperty('--paper','url('+imgs.cover.src+')')
  document.body.style.setProperty('--red','url('+paintStrip(600,135,'#a62916').toDataURL()+')')
  portRed=paintStrip(600,135,'#a62d1b')
  black=paintStrip(600,135,'#161816')
  logo()
  home()
  if(location.hash==="#wind")startRehearsal()
  if (loading) {
    $('stage').inert = false
    loading.remove()
  }
  requestAnimationFrame(frame)
}

init().catch(error => {
  if ($('loading')) loadFailed()
  else throw error
  console.error(error)
})
