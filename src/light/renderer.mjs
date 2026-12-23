// 舞台坐标沿用 1600×900，z 朝向观众。场景、人物、发光体各自保留透明度。
// 每种几何体只有一个 InstancedBufferGeometry。物理量来自游戏时钟，无第二个动画循环。
import {
  REVISION, WebGLRenderer, Scene, PerspectiveCamera, PlaneGeometry, Mesh, RawShaderMaterial,
  InstancedBufferGeometry, InstancedInterleavedBuffer, InterleavedBufferAttribute, DynamicDrawUsage,
  CanvasTexture, Data3DTexture, RedFormat, RepeatWrapping, LinearFilter, WebGLRenderTarget,
  HalfFloatType, DoubleSide, GLSL3, CustomBlending, OneFactor, OneMinusSrcAlphaFactor, NoBlending,
  Vector2, Vector4, BufferGeometry, Float32BufferAttribute
} from 'three'
import shared from './common.glsl'
import lamps from './lamps.glsl'
import shadows from './shadows.glsl'
import fire from './fire.glsl'
import streams from './streams.glsl'
import water from './water.glsl'
import shards from './shards.glsl'
import sparks from './sparks.glsl'
import glints from './glints.glsl'
import blur from './blur.glsl'
import composite from './composite.glsl'

const W=1600,H=900,F=1450
const screenVS='in vec3 position;in vec2 uv;out vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}'
const inputVS='in vec2 uv;in vec4 a,b,c,d,e,f;uniform mat4 projectionMatrix, modelViewMatrix;\n'+
  'vec4 project(vec3 p){return projectionMatrix*modelViewMatrix*vec4(p.x-800.,450.-p.y,p.z,1.);}\n'
const outputs='layout(location=0) out vec4 farLight;layout(location=1) out vec4 nearLight;\n'+
  'void emitLight(vec3 rgb,float alpha,float front){vec4 p=vec4(max(rgb,vec3(0.)),clamp(alpha,0.,1.));farLight=p*(1.-front);nearLight=p*front;}\n'

function densityField(){
  // 三维连续密度场，火焰、雷云和水面使用不同尺度与流向采样。
  const n=64,voxels=new Uint8Array(n*n*n)
  let seed=997
  for(let i=0;i<voxels.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    voxels[i]=seed>>>24
  }
  const tex=new Data3DTexture(voxels,n,n,n)
  tex.format=RedFormat
  tex.minFilter=tex.magFilter=LinearFilter
  tex.wrapS=tex.wrapT=tex.wrapR=RepeatWrapping
  tex.needsUpdate=true
  return tex
}
function layer(canvas){
  const t=new CanvasTexture(canvas)
  t.generateMipmaps=false
  t.minFilter=t.magFilter=LinearFilter
  t.premultiplyAlpha=true
  return t
}
function target(w,h,count=1){
  return new WebGLRenderTarget(w,h,{count,type:HalfFloatType,depthBuffer:false,stencilBuffer:false,
    minFilter:LinearFilter,magFilter:LinearFilter,generateMipmaps:false})
}
// 六棱晶体。每个棱面独立求法线，顶部、柱面、底面受光方向不同。
function crystal(){
  const coords=[]
  const push=(j,h)=>coords.push(j/6,h)
  for(let i=0;i<6;i++){
    push(i,0);push(i+1,0);push(i,.7)
    push(i,.7);push(i+1,0);push(i+1,.7)
    push(i,.7);push(i+1,.7);push(i,1)
  }
  const g=new BufferGeometry()
  g.setAttribute('uv',new Float32BufferAttribute(coords,2))
  g.setAttribute('position',new Float32BufferAttribute(new Float32Array(coords.length*1.5),3))
  return g
}
function particleStrip(){
  // 一个实例是一簇有共同出发点的粒子，着色器从顶点序号计算各自的速度和深度。
  const g=new PlaneGeometry(2,2).toNonIndexed()
  const buf=new Float32Array(6*2*96)
  for(let i=0;i<96;i++)buf.set(g.attributes.uv.array,i*12)
  const out=new BufferGeometry()
  out.setAttribute('uv',new Float32BufferAttribute(buf,2))
  out.setAttribute('position',new Float32BufferAttribute(new Float32Array(96*6*3),3))
  return out
}

export function create(canvas,back,front){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,
    premultipliedAlpha:true,failIfMajorPerformanceCaveat:true})
  if(!gl||!gl.getExtension('EXT_color_buffer_float'))return null
  const renderer=new WebGLRenderer({canvas,context:gl,alpha:false,antialias:false})
  renderer.setSize(W,H,false)
  renderer.setClearColor(0,0)
  renderer.autoClear=false
  renderer.info.autoReset=false
  const camera=new PerspectiveCamera(2*Math.atan(H/(2*F))*180/Math.PI,W/H,1,5000)
  camera.position.z=F
  const fields=new Scene(),effects=new Scene(),passes=[]
  const ground=target(800,450),emissive=target(1152,648,2)
  const pyramid=[target(576,324),target(288,162),target(144,81),target(72,41)]
  const base=layer(back),actors=layer(front),density=densityField()
  const common={
    worldTex:{value:base},actorTex:{value:actors},noiseTex:{value:density},fieldTex:{value:ground.texture},
    backTex:{value:emissive.textures[0]},frontTex:{value:emissive.textures[1]},
    localTex:{value:pyramid[1].texture},haloTex:{value:pyramid[3].texture},
    weather:{value:new Vector4()},scene:{value:new Vector4()},tone:{value:new Vector4()},
    keyLight:{value:new Vector4()},impulse:{value:new Vector4()},reduced:{value:0},coarse:{value:0}
  }
  let failed=false,ready=false,frames=0,coarse=false
  renderer.debug.onShaderError=(gl,program,vertex,fragment)=>{
    failed=true
    console.warn('光影着色器未能编译',gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment))
  }
  const bunches={}
  function batch(name,spec,source,limit,field=false){
    const [vs,fs]=source.split('// FRAGMENT')
    const parent=field?fields:effects
    const geo=new InstancedBufferGeometry()
    geo.index=spec.index
    geo.setAttribute('position',spec.attributes.position)
    geo.setAttribute('uv',spec.attributes.uv)
    const data=new Float32Array(limit*24)
    const attr=new InstancedInterleavedBuffer(data,24).setUsage(DynamicDrawUsage)
    for(const [i,k] of [...'abcdef'].entries())geo.setAttribute(k,new InterleavedBufferAttribute(attr,4,i*4))
    geo.instanceCount=0
    const mat=new RawShaderMaterial({
      name,glslVersion:GLSL3,uniforms:common,vertexShader:shared+inputVS+vs,
      fragmentShader:shared+(field?'out vec4 lamp;\n':outputs)+fs,
      side:DoubleSide,forceSinglePass:true,transparent:true,depthTest:false,depthWrite:false,
      blending:CustomBlending,blendSrc:OneFactor,blendDst:field?OneFactor:OneMinusSrcAlphaFactor
    })
    const mesh=new Mesh(geo,mat)
    mesh.renderOrder=parent.children.length+1
    mesh.frustumCulled=false
    parent.add(mesh)
    const b={mesh,data,attr,limit,n:0}
    bunches[name]=b
    return (...values)=>{
      if(b.n>=limit){dropped++;return}
      const j=b.n++*24
      data.set(values,j)
      if(values.length<24)data.fill(0,j+values.length,j+24)
    }
  }
  const plane=new PlaneGeometry(2,2)
  const put={
    light:batch('light',plane,lamps,72,true),
    shadow:batch('shadow',plane,shadows,32,true),
    aura:batch('aura',plane,glints,100),
    wave:batch('wave',new PlaneGeometry(2,2,96,36),water,28),
    ice:batch('ice',crystal(),shards,420),
    flame:batch('flame',plane,fire,48),
    line:batch('line',plane,streams,2700),
    particles:batch('particles',particleStrip(),sparks,96)
  }
  const groups=Object.values(bunches)
  function post(fragmentShader,uniforms){
    const mat=new RawShaderMaterial({uniforms,glslVersion:GLSL3,vertexShader:shared+screenVS,fragmentShader:shared+fragmentShader,
      blending:NoBlending,depthTest:false,depthWrite:false})
    const mesh=new Mesh(plane,mat)
    mesh.frustumCulled=false
    const pass=new Scene()
    pass.add(mesh);passes.push(pass)
    return pass
  }
  const filters=pyramid.map((rt,i)=>{
    const src=i?pyramid[i-1]:emissive
    return post(blur,{sourceTex:{value:src.texture},overTex:{value:emissive.textures[1]},
      pixelSize:{value:new Vector2(1/src.width,1/src.height)},firstPass:{value:i===0?1:0}})
  })
  const combine=post(composite,common)
  let dropped=0
  function reset(){
    dropped=0
    for(const group of groups)group.n=0
    common.scene.value.set(0,0,0,0)
    common.weather.value.set(0,0,0,0)
    common.tone.value.set(0,0,0,0)
    common.impulse.value.set(0,0,0,0)
    common.keyLight.value.set(800,0,0,0)
  }
  function quality(low){
    if(coarse===low)return
    coarse=low;common.coarse.value=low?1:0
    // 只下调光照场和体积积分精度。人物、文字以及最终画幅不降采样。
    emissive.setSize(low?800:1152,low?450:648)
    ground.setSize(low?560:800,low?315:450)
    filters[0].children[0].material.uniforms.pixelSize.value.set(1/emissive.width,1/emissive.height)
  }
  function draw(scene,target,clear=false){
    renderer.setRenderTarget(target)
    if(clear)renderer.clear(true,false,false)
    renderer.render(scene,camera)
  }
  function render(){
    if(!ready||failed||gl.isContextLost())return false
    renderer.info.reset()
    for(const b of groups){
      b.mesh.visible=b.n>0
      if(!b.n)continue
      b.mesh.geometry.instanceCount=b.n
      b.attr.clearUpdateRanges()
      b.attr.addUpdateRange(0,b.n*24)
      b.attr.needsUpdate=true
    }
    base.needsUpdate=actors.needsUpdate=true
    draw(fields,ground,true)
    draw(effects,emissive,true)
    for(let i=0;i<pyramid.length;i++)draw(filters[i],pyramid[i])
    draw(combine,null)
    frames++
    return !failed&&!gl.isContextLost()
  }
  async function compile(){
    ready=false
    const all=[fields,effects,...passes]
    for(const b of groups)b.mesh.visible=true
    await Promise.all(all.map(s=>renderer.compileAsync(s,camera)))
    if(failed||gl.isContextLost())return
    // 部分驱动在首次绘制才链接程序。此处在屏外完成验证与帧缓冲分配。
    reset()
    for(const send of Object.values(put))send(-8192,-8192,2,1,1,1,1,1,1,1,1,1)
    ready=true
    const before=frames
    if(!render()||gl.getError()!==gl.NO_ERROR)ready=false
    frames=before
    reset()
  }
  canvas.addEventListener('webglcontextlost',()=>{
    ready=false
    // 恢复时 Three.js 会重新分配资源。先解除旧上下文的释放回调，
    // 避免第一次调整画质时用新上下文删除旧的纹理和帧缓冲。
    for(const resource of [ground,emissive,...pyramid,base,actors,density])resource.dispose()
    for(const scene of [fields,effects,...passes]){
      for(const mesh of scene.children){
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    }
  })
  canvas.addEventListener('webglcontextrestored',()=>compile().catch(()=>{failed=true}))
  return {render,compile,reset,quality,put,common,
    hasEffects:()=>groups.some(b=>b.n>0),
    get ready(){return ready&&!failed&&!gl.isContextLost()},
    stats:()=>({three:REVISION,frames,ready:ready&&!failed,failed,coarse,dropped,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
      effects:Object.fromEntries(Object.entries(bunches).map(([k,b])=>[k,b.n]))})
  }
}
