// 只在菜单翻页时绘制着色器。停留时直接显示原画，弹窗和游戏沿用原本的帧循环。
const coverBook=(()=>{
 const canvas=$('coverInk'),nav=$('coverNav')
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const pages=coverPages.map(({title,url},i)=>({title,url,i}))
 const play=document.createElement('button')
 const hold=6.5, duration=1.76
 let current=pages[0], target=null, requested=current, elapsed=0, paused=motion.matches
 let renderer=null, tried=false

 function load(page){
  if(page.image||page.loading||page.failed)return
  page.loading=true
  const image=new Image()
  image.src=page.url
  image.decode().then(()=>page.image=image).catch(()=>{
   page.failed=true
   page.button.disabled=true
   if(requested===page)requested=current
  })
 }
 function beside(page,delta=1){
  do page=pages[(page.i+delta+pages.length)%pages.length]
  while(page.failed)
  return page
 }
 function select(page){
  requested=page
  if(!target)elapsed=0
  load(page)
 }
 for(const page of pages){
  const button=document.createElement('button')
  button.dataset.page=page.i
  button.title=page.title
  button.setAttribute('aria-label','查看'+page.title)
  button.onclick=()=>select(page)
  page.button=button
  nav.append(button)
 }
 function setPaused(value){
  paused=value
  if(!target)elapsed=0
  play.title=paused?'自动换画':'暂停换画'
  play.setAttribute('aria-label',play.title)
  play.innerHTML=icon(paused?'M7 4L20 12 7 20Z':'M8 5V19 M16 5V19')
 }
 play.onclick=()=>setPaused(!paused)
 nav.append(play)
 motion.onchange=()=>setPaused(motion.matches)
 setPaused(paused)
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  renderer=null
  canvas.hidden=true
 })
 canvas.addEventListener('webglcontextrestored',()=>{tried=false})

 function show(page){
  const same=current===page&&page.button.hasAttribute('aria-current')
  current.button.removeAttribute('aria-current')
  current=page
  current.button.setAttribute('aria-current','true')
  if(!same)document.body.style.setProperty('--cover','url("'+current.url+'")')
  target=null
  canvas.hidden=true
  elapsed=0
  if(!paused)load(beside(current))
 }
 function home(){
  pages[0].image=imgs.cover
  show(target||current)
  requested=current
 }
 function turn(dt){
  if(document.hidden)return
  elapsed+=dt
  if(!target){
   if(!paused&&elapsed>=hold&&requested===current)select(beside(current))
   if(requested===current||!requested.image)return
   if(motion.matches)return show(requested)
   target=requested
   elapsed=0
   if(!tried){
    tried=true
    // Chrome 将 file: 下各分离文件视作不同源。内嵌版和 HTTP 版都可直接上传纹理。
    if(location.protocol!=='file:'||current.url.startsWith('data:'))renderer=makeCoverInk(canvas)
   }
   if(renderer){
    renderer.bind(current.image,target.image,target.i)
    canvas.hidden=false
   }
  }
  if(elapsed>=duration||motion.matches)return show(target)
  const f=elapsed/duration
  if(renderer)renderer.draw(f)
  else brushFallback(target.image,f)
 }
 function key(e){
  if(e.code==='ArrowLeft'||e.code==='ArrowRight')select(beside(requested,e.code==='ArrowLeft'?-1:1))
  else if(e.code==='Enter'||e.code==='Space'){
   if(nav.contains(e.target))e.target.click()
   else if(e.code==='Enter')$('start').click()
  }
 }
 return {home,turn,key}
})()

// 无法使用 WebGL 时按有浓淡的墨团轮廓裁出下一页。
function brushFallback(image,t){
 const x=1020,y=306,r=1520*t
 ctx.save()
 ctx.beginPath()
 for(let i=0;i<=360;i++){
  const a=i*TAU/360
  const wet=1+.078*Math.sin(7*a)+.061*Math.sin(11*a+4*t)+.032*Math.cos(25*a)+.021*Math.sin(59*a)
  ctx.lineTo(x+r*wet*Math.cos(a),y+r*wet*Math.sin(a))
 }
 ctx.closePath()
 ctx.lineJoin='round'
 for(const [width,color] of [[120,'#23364838'],[62,'#26364577'],[27,'#1b2129'],[5,'#bc4222']]){
  ctx.lineWidth=Math.min(width,r*.4)
  ctx.strokeStyle=color
  ctx.stroke()
 }
 ctx.clip()
 ctx.drawImage(image,0,0,W,H)
 ctx.restore()
}

// 全屏三角形。两页始终在原位，纸上的每一点分别计算落墨、洇开和显色的时刻。
function makeCoverInk(canvas){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false})
 if(!gl)return null
 const program=gl.createProgram()
 function shader(type,source){
  const s=gl.createShader(type)
  gl.shaderSource(s,source)
  gl.compileShader(s)
  gl.attachShader(program,s)
  gl.deleteShader(s)
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
  out vec2 uv;
  void main(){
    vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
    uv=vec2(p.x,1.-p.y);
    gl_Position=vec4(p*2.-1.,0.,1.);
  }`)
 shader(gl.FRAGMENT_SHADER,`#version 300 es
  precision highp float;
  in vec2 uv;
  out vec4 pixel;
  uniform sampler2D oldArt,newArt,grain;
  uniform float t,variant;
  const float aspect=16./9.;
  float noise(vec2 p){return texture(grain,p/256.).r-.5;}
  // 低频水流拖着墨色走，高频只留在干湿交界。
  float wash(vec2 p){
    mat2 turn=mat2(1.6,1.2,-1.2,1.6);
    float a=noise(p); p=turn*p;
    a+=.52*noise(p); p=turn*p;
    a+=.25*noise(p); p=turn*p;
    return a+.12*noise(p);
  }
  float flecks(vec2 p,float age,float scale){
    vec2 cell=p*scale;
    vec4 rnd=texture(grain,(floor(cell)+.5)/256.);
    vec2 d=fract(cell)-.18-.64*rnd.xy;
    // 落在主墨线前的墨点，触纸后向四周涨开。
    float phase=age+.14*rnd.z+.024;
    float r=(.025+.21*pow(rnd.w,6.))*smoothstep(0.,.065,phase);
    d.y*=1.45;
    return smoothstep(.002,.013,phase)*(1.-smoothstep(r,r+.018,length(d)));
  }
  void main(){
    vec2 p=vec2((1.-uv.x)*aspect,uv.y);
    float seed=variant*1.731;
    float curve=.17+.43*p.x+.090*sin(p.x*4.55+seed);
    vec2 b=vec2(p.x,p.y-curve);
    vec2 water=p*4.4+seed;
    vec2 flow=vec2(wash(water+.44*t),wash(water.yx+17.-.36*t));
    float bleed=wash(2.79*water+1.74*flow);
    float grainEdge=noise(p*435.);
    float fiber=noise(b*vec2(6.,260.)+.65*bleed);
    // 横掠、从朱日洇开，交替使用两种笔势。
    float spread=abs(b.y+.082*flow.y);
    float stroke=.33*b.x+.53*spread;
    vec2 radial=p-vec2(.69,.26);
    float bloom=.57*length(radial+.083*flow);
    float arrival=mix(stroke,bloom,mod(variant,2.));
    float clock=t*1.49-.26;
    float age=clock-arrival;
    float wet=age+.10*flow.x+.053*bleed+.009*grainEdge;
    float dry=wet+.045*fiber;
    float edge=smoothstep(-.025,.009,wet);
    float open=smoothstep(.144,.171,dry);
    vec3 past=texture(oldArt,uv).rgb;
    vec3 next=texture(newArt,uv).rgb;
    vec3 paper=vec3(1.,.923,.791);
    vec3 blue=vec3(.096,.174,.212);
    vec3 carbon=vec3(.046,.048,.062);
    vec3 red=vec3(.83,.135,.051);
    vec3 gold=vec3(1.,.73,.30);
    float droplets=max(flecks(b,age,12.),flecks(b+5.,age,31.));
    float stain=max(edge,droplets);
    float diluted=smoothstep(-.115,.04,wet)*(1.-edge);
    vec3 ink=mix(blue,carbon,smoothstep(.003,.083,wet+.09*bleed));
    ink=mix(ink,paper,.34*smoothstep(.08,.167,dry+.032*bleed));
    vec3 coat=mix(past,paper,.60*diluted);
    coat=mix(coat,ink,stain);
    coat=mix(coat,next,open);
    // 朱砂一笔，比墨池先至，沿折锋分出细细的飞白。
    float track=abs(b.y+.083*sin(6.2*b.x+seed)+.023*flow.x+.01*bleed);
    float brush=clock-b.x*.33+.047*fiber;
    float width=(.014+.068*smoothstep(-.018,.172,brush))*(.7+.35*sin(b.x*9.+seed));
    float ribbon=(1.-smoothstep(width*.76,width+.004,track))*
                 smoothstep(-.055,.03,brush)*(1.-smoothstep(.135,.29,brush));
    float silk=smoothstep(.18,.42,fiber+.20*bleed);
    coat=mix(coat,mix(red,paper,silk),ribbon*(1.-open));
    float rim=(1.-smoothstep(.001,.005,abs(wet-.033)))*smoothstep(.12,.52,bleed+.28);
    float dust=flecks(b+1.7,22.*(age+.02),52.)*(1.-smoothstep(.01,.08,abs(age-.032)));
    coat=mix(coat,gold,max(.77*rim,dust));
    // 题字、按键周围只让纸色更新。
    float room=smoothstep(.245,.411,uv.x+.21*smoothstep(.58,.99,uv.y));
    pixel=vec4(mix(mix(past,next,edge),coat,room),1.);
  }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
  console.warn('封面改用画布铺墨',gl.getProgramInfoLog(program))
  return null
 }
 gl.useProgram(program)
 const uniform=name=>gl.getUniformLocation(program,name)
 const time=uniform('t'),variant=uniform('variant')
 function texture(i,name,wrap){
  gl.activeTexture(gl.TEXTURE0+i)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap)
  gl.uniform1i(uniform(name),i)
 }
 texture(0,'oldArt',gl.CLAMP_TO_EDGE)
 texture(1,'newArt',gl.CLAMP_TO_EDGE)
 texture(2,'grain',gl.REPEAT)
 const field=new Uint8Array(256*256*4)
 for(let i=0;i<field.length;i++)field[i]=Math.random()*256
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,field)
 return {
  bind(current,next,index){
   gl.uniform1f(variant,index)
   for(const [i,image] of [current,next].entries()){
    gl.activeTexture(gl.TEXTURE0+i)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
   }
  },
  draw(value){
   gl.uniform1f(time,value)
   gl.drawArrays(gl.TRIANGLES,0,3)
  }
 }
}
