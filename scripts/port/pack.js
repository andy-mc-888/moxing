// 云津港离线动作对照。保留素材大小与共用锚点，不把每一帧裁成等高。
const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')
const root = path.resolve(__dirname, '../..')
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'))
const assert = (ok, why) => { if (!ok) throw Error(why) }
const save = (name, obj) => fs.writeFileSync(name, JSON.stringify(obj, null, 2) + '\n')
const dest = path.join(root, 'dist/云津港·原画试演.html')

// atlas 的 rects 可能裁过透明边，fx 和 fy 始终以裁前的格子为基准。
function cell(file, rect, fx, fy, height, ms) {
  const [x,y,w,h,dx=0,dy=0,fw=w,fh=h] = rect
  return [file,x,y,w,h,fw*fx-dx,fh*fy-dy,height/fh,ms]
}

// 只解码与排版。无需先压到战斗小图的尺寸，也无需猜 GIF 帧间隔。
async function gif(src, dir, name, opts={}) {
  const image = sharp(src, {animated:true})
  const {width:w,pageHeight:h,pages:n,delay,hasAlpha} = await image.metadata()
  assert(n>1 && h && hasAlpha, src+' 需要带透明通道的多帧 GIF')
  const cols = Math.ceil(Math.sqrt(n*h/w))
  const rects = Array.from({length:n}, (_,i) => [i%cols*w, Math.floor(i/cols)*h, w, h])
  const parts = await Promise.all(rects.map(async ([left,top],page) => ({
    left,top,input:await sharp(src,{page}).png().toBuffer()
  })))
  await sharp({create:{width:w*cols,height:h*Math.ceil(n/cols),channels:4,background:'#0000'}})
    .composite(parts).webp({lossless:true}).toFile(path.join(dir, name))
  const indices = opts.take || rects.map((_,i)=>i)
  return indices.map((i,j) => {
    assert(rects[i], src+' 取格越界 '+i)
    return cell(name,rects[i],opts.x??.5,opts.y??.96,opts.height??1.05,opts.ms?.[j]??delay[i])
  })
}

const {sample,roles}=require('./samples')

// 全身透明 PNG 先按网格进入试演，后续可把跨格和脚底偏移写回 rig.json。
async function candidateFrames(src, dir, grid, stem='candidate') {
  if(!grid)return gif(src,dir,stem+'.webp')
  const parts=/^([1-9]\d*)[x×]([1-9]\d*)$/.exec(grid)
  assert(parts,'图集列行示例 3x2')
  const cols=+parts[1],rows=+parts[2]
  const {width,height,hasAlpha,format,pages}=await sharp(src).metadata()
  assert(hasAlpha&&format==='png'&&!(pages>1)&&cols<=width&&rows<=height,'图集需要带透明通道的静态 PNG')
  // 有些生成稿带 Alpha 通道，实际整张都有底色。
  const {min,max}=(await sharp(src).stats()).channels.at(-1)
  assert(min<=8&&max>128,src+' 未找到透明底或可见主体，请复核整张图集')
  fs.copyFileSync(src,path.join(dir,stem+'.png'))
  const x=i=>Math.round(width*i/cols),y=i=>Math.round(height*i/rows)
  return Array.from({length:cols*rows},(_,i)=>{
    const c=i%cols,r=Math.floor(i/cols)
    return cell(stem+'.png',[x(c),y(r),x(c+1)-x(c),y(r+1)-y(r)],.5,.96,1.05,80)
  })
}
async function starter(dir, candidate,role='shen',grid) {
  const actor=await sample(role,dir,{cell,gif})
  actor.oldAction=actor.action
  if(candidate){
    const hd=actor.hd
    hd.same=hd.act
    hd.act=await candidateFrames(candidate,dir,grid)
    actor.action='候选动作'
    actor.description='候选稿待标注。检查比例、锚点、发力格与进出姿势，切到同招可查看底稿。'
    actor.extra='候选动作采用初始参数，发力格确认后再用于验收。'
    actor.impact=null
    actor.syncWing=false
    if(actor.hits){actor.oldHits=actor.hits;delete actor.hits}
    if(actor.hdBeak){actor.sameBeak=actor.hdBeak;delete actor.hdBeak}
    for(const f of hd.act){
      if(actor.type==='wing'){f[5]=f[3]*.61;f[6]=f[4]*.43;f[7]=1.66/f[4]}
      if(actor.type==='paw'){f[6]=f[4]*.83;f[7]=1.85/f[3]}
    }
  }
  save(path.join(dir,'rig.json'),actor)
  return actor
}

function within(dir, file) {
  const base=fs.realpathSync(dir), real=fs.realpathSync(path.resolve(dir,file))
  assert(real===base || real.startsWith(base+path.sep), '引用超出素材目录 '+file)
  return real
}

async function pack(dir) {
  const ids = fs.existsSync(path.join(dir,'cast.json')) ? read(within(dir,'cast.json')) : ['.']
  assert(Array.isArray(ids) && ids.length && new Set(ids).size===ids.length, 'cast.json 需为不重复的目录名列表')
  const images={}, actors=[], sizes=new Map()
  async function asset(file) {
    if (sizes.has(file)) return sizes.get(file)
    const buffer=fs.readFileSync(file), m=await sharp(buffer).metadata()
    assert(['png','webp'].includes(m.format) && !(m.pages>1), '请先把动作排成静态图集 '+file)
    const key='a'+sizes.size
    images[key]='data:image/'+m.format+';base64,'+buffer.toString('base64')
    const meta={width:m.width,height:m.height,key}
    sizes.set(file,meta)
    return meta
  }
  const port=(await asset(path.join(root,'assets/port.webp'))).key
  for (const id of ids) {
    const folder=within(dir,id), actor=read(within(folder,'rig.json'))
    assert(actor.name && actor.action && ['human','wing','paw'].includes(actor.type),id+' 需要角色名、动作和类型')
    assert(['size','stride'].every(k=>Number.isFinite(actor[k]) && actor[k]>0),id+' 尺寸和步幅应为正数')
    if (actor.speed!=null) assert(Number.isFinite(actor.speed) && actor.speed>0,id+' 速度错误')
    for (const side of ['old','hd']) {
      const clips=actor[side]
      for (const name of ['idle','move','act']) assert(clips?.[name]?.length,id+' 缺少 '+side+'.'+name)
      const impact=side==='old'?actor.oldImpact:actor.impact
      assert(impact==null || Number.isInteger(impact) && clips.act[impact],id+' 发力格越界 '+side)
      for (const [k,frames] of Object.entries(clips)) {
        assert(Array.isArray(frames),id+' '+k+' 应为画格数组')
        for (const [i,f] of frames.entries()) {
          const why=[id,side,k,i].join('/')
          assert(Array.isArray(f) && [9,10].includes(f.length) && f.slice(1).every(Number.isFinite),why+' 画格字段不完整')
          const [file,x,y,w,h,,,scale,ms,face=1]=f
          const m=await asset(within(folder,file))
          assert([x,y,w,h].every(Number.isInteger) && x>=0 && y>=0 && w>0 && h>0 &&
            x+w<=m.width && y+h<=m.height,why+' 取图越界')
          assert(scale>0 && ms>0 && [1,-1].includes(face),why+' 画格比例、时长或朝向无效')
          f[0]=m.key
        }
      }
      const beak=actor[side+'Beak']
      if (beak) assert(beak.length===clips.act.length && beak.every((p,i)=>Array.isArray(p) &&
        p.length===2 && p.every((n,j)=>Number.isFinite(n) && n>=0 && n<=clips.act[i][3+j])),id+' 喙尖坐标和出招画格不匹配')
    }
    for (const name of ['travel','lift']) if (actor[name]) {
      const a=actor[name]
      assert(a.length===actor.hd.act.length+1 && a.every(Number.isFinite) && a[0]===0,id+' '+name+' 应从 0 开始，每个出招格一项并加终点')
    }
    const valid=(v,m)=>Number.isInteger(v)&&v>=0&&v<m
    const act=actor.hd.act,move=actor.hd.move
    if(actor.entry){
      const e=actor.entry
      assert(valid(e.k,act.length)&&Number.isFinite(e.duration)&&e.duration>0,id+' 进招格或时长错误')
      if(e.fromMove)assert(e.fromMove.length===move.length&&e.fromMove.every(k=>valid(k,move.length)),id+' 收步格越界')
    }
    if(actor.exit!=null)assert(valid(actor.exit,act.length),id+' 收招格越界')
    if(actor.landing){
      const {frames,to,duration,cruise=[]}=actor.landing
      assert(to?.length&&frames?.length&&[...to,...frames].every(k=>valid(k,move.length))&&
        cruise.every(k=>valid(k,actor.hd.cruise?.length))&&Number.isFinite(duration)&&duration>0,id+' 落地衔接错误')
    }
    if(actor.hd.front||actor.hd.back)assert(actor.hd.front?.length&&actor.hd.back?.length&&actor.hd.stand?.length===2,id+' 四向移动缺少正背面或站姿')
    for(const key of ['jogStride','sprintStride'])if(actor[key]!=null){
      assert(Number.isFinite(actor[key])&&actor[key]>0,id+' '+key+' 必须是正数')
    }
    for(const book of [actor.old,actor.hd]){
      for(const key of ['jog','sprint','sprintFront','sprintBack','jogStart','jogStop'])if(book[key]){
        const minimum=key==='jogStart'||key==='jogStop'?1:2
        assert(actor.type!=='wing'&&book[key].length>=minimum,id+' '+key+' 需要至少 '+minimum+' 格陆地动作')
        if(key==='sprintFront'||key==='sprintBack')assert(book.front&&book.back&&book.stand,id+' 纵向冲刺需提供普通正背向与站姿')
      }
    }
    for(const [key,book] of [['hits',act],['oldHits',actor.old.act]]){
      const points=actor[key]
      if(points)assert(Array.isArray(points)&&points.every((n,i)=>Number.isFinite(n)&&n>=0&&(!i||n>points[i-1])&&
        n<book.reduce((s,f)=>s+f[8],0)),id+' 发力时刻越界或次序有误')
    }
    actors.push({...actor,id})
    console.log(actor.name, ...['old','hd'].map(s=>s+' '+['idle','move','act'].map(k=>actor[s][k].length).join('/')),
      ...['jog','sprint','sprintFront','sprintBack'].filter(k=>actor.hd[k]).map(k=>k+' '+actor.hd[k].length))
  }
  return {actors,images,port}
}

async function build(dir, out=dest, extension='') {
  const data=await pack(dir)
  assert(extension||!data.actors.some(a=>a.externalMotion),'这份试演需要原控制器，请用同目录 build.cjs 重建')
  const source=fn=>fs.readFileSync(path.join(__dirname,fn),'utf8')
  const html=source('view.html')
    .replace('/*DATA*/',()=>JSON.stringify(data).replace(/</g,'\\u003c'))
    .replace('/*MOTION*/',()=>source('motion.js'))
    .replace('/*EXTENSION*/',()=>extension.replace(/<\/script/gi,'<\\/script'))
    .replace('/*PLAYER*/',()=>source('gallery.js')+'\n'+source('player.js'))
  fs.mkdirSync(path.dirname(out),{recursive:true})
  fs.writeFileSync(out+'.tmp',html)
  fs.renameSync(out+'.tmp',out)
  console.log(out+' · '+(fs.statSync(out).size/1048576).toFixed(1)+' MiB')
}

async function main(args) {
  const previews=args.at(-1)==='--gifs'
  if(previews)args.pop()
  let [dir,folder,...options]=args
  assert(!previews||dir==='--batch','--gifs 与 --batch 清单一起使用')
  if(!dir){
    dir=path.join(root,'dist/port-example')
    for(const role of roles){
      const base=path.join(dir,role)
      fs.mkdirSync(base,{recursive:true})
      await starter(base,null,role)
    }
    save(path.join(dir,'cast.json'),roles)
  }else if(dir==='--batch'){
    assert(folder&&!options.length,'--batch 需要填写 jobs.json 文件路径')
    dir=await require('./batch')(folder,path.join(root,'dist/port-batch'),
      {assert,read,save,roles,starter,candidateFrames,within})
  }else if(dir==='--init'){
    assert(folder,'--init 需要新目录。可选 --role shen|tiewan|tiger|phoenix，随后是透明 GIF 或 PNG 列x行')
    const role=options[0]==='--role'?options.splice(0,2)[1]:'shen'
    assert(roles.includes(role),'请选择 '+roles.join(' / '))
    assert(options.length<=2,'请传一个候选 GIF 或一张 PNG 和列x行')
    dir=path.resolve(folder)
    assert(!fs.existsSync(dir),'为保护已标注的画格，请指定新目录')
    if(options[0])assert(fs.existsSync(options[0]),'找不到候选 '+options[0])
    fs.mkdirSync(dir,{recursive:true})
    await starter(dir,options[0],role,options[1])
    console.log('本地标注文件',path.join(dir,'rig.json'))
  }else assert(!folder,'用法 npm run art:port -- [目录 | --init 新目录 [--role 角色] [原稿 [列x行]]]')
  await build(path.resolve(dir))
  if(previews)await require('./previews')(dir,read(folder))
}
module.exports={cell,gif,starter,build}
if (require.main===module) main(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1})
