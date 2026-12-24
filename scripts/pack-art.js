// 从透明原画和原生 GIF 制作游戏图集。原图、表情和动作共用相同的缩小和透明留边处理。
const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')

const out = 'assets/actors'
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'))
const write = (file, obj) => fs.writeFileSync(file, JSON.stringify(obj) + '\n')
const pad = 6
const requested = process.argv.slice(2)

// 原画留白宽度不一，沿格线附近透明度最高的一行或列分开角色。
function cuts(length, n, ink) {
  const step = length / n
  const marks = [0]
  for (let i=1; i<n; i++) {
    let min = Infinity, edge = Math.round(step*i)
    for (let p=Math.round(step*(i-.24)); p<step*(i+.24); p++) {
      const cost = ink[p] + ink[p-1] + Math.abs(step*i-p)/step
      if (cost<min) { min=cost; edge=p }
    }
    marks.push(edge)
  }
  return [...marks, length]
}
// 动作帧缩到游戏尺寸后再去掉全透明外边，包含所有非零透明度的像素。
function bounds(rgba,stride,x0,y0,x1,y1,threshold) {
  let l=x1,r=x0,t=y1,b=y0
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    if(rgba[4*(y*stride+x)+3]<threshold)continue
    l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=y
  }
  if (l>r) return null
  l=Math.max(x0,l-2); r=Math.min(x1,r+3)
  t=Math.max(y0,t-2); b=Math.min(y1,b+3)
  return [l,t,r-l,b-t]
}
function slices(rgba, width, height, spec) {
  if (spec.rects) return spec.rects
  const [columns,rows]=spec.grid||[1,spec.rowCounts?.length||1]
  const rowInk=new Uint32Array(height)
  for (let i=0; i<width*height; i++) {
    if (rgba[i*4+3]>32) rowInk[Math.floor(i/width)]++
  }
  const ys=cuts(height,rows,rowInk), cells=[]
  for(let j=0;j<rows;j++){
    const cols=spec.rowCounts?.[j]||columns
    const colInk=new Uint32Array(width)
    for(let y=ys[j];y<ys[j+1];y++)for(let x=0;x<width;x++){
      if(rgba[4*(y*width+x)+3]>32)colInk[x]++
    }
    const xs=cuts(width,cols,colInk)
    for(let i=0;i<cols;i++){
      const rect=bounds(rgba,width,xs[i],ys[j],xs[i+1],ys[j+1],48)
      if (!rect) throw new Error('空画格 '+spec.src+' '+i+','+j)
      cells.push(rect)
    }
  }
  return cells
}
// 翅膀、龙须和尾巴可以伸入相邻格的留白。按连续的透明轮廓分离，保留整根羽翎。
function silhouettes(data,info,spec) {
  const {width:w,height:h}=info,[cols,rows]=spec.grid
  const labels=new Int32Array(w*h),queue=new Int32Array(w*h)
  const bounds=Array.from({length:cols*rows},()=>[w,h,0,0])
  for(let start=0;start<w*h;start++){
    if(labels[start]||data[start*4+3]<8)continue
    queue[0]=start;labels[start]=-1
    let n=1, x0=w, y0=h, x1=0, y1=0
    for(let k=0;k<n;k++){
      const p=queue[k],x=p%w,y=Math.floor(p/w)
      x0=Math.min(x,x0);y0=Math.min(y,y0);x1=Math.max(x,x1);y1=Math.max(y,y1)
      for(let j=Math.max(y-1,0);j<=Math.min(h-1,y+1);j++)
      for(let i=Math.max(x-1,0);i<=Math.min(w-1,x+1);i++){
        const q=j*w+i
        if(!labels[q]&&data[q*4+3]>=8){labels[q]=-1;queue[n++]=q}
      }
    }
    if(n<10)continue
    const id=Math.floor((x0+x1)*cols/(2*w))+cols*Math.floor((y0+y1)*rows/(2*h))
    const b=bounds[id]
    b[0]=Math.min(b[0],x0);b[1]=Math.min(b[1],y0)
    b[2]=Math.max(b[2],x1);b[3]=Math.max(b[3],y1)
    for(let k=0;k<n;k++)labels[queue[k]]=id+1
  }
  return (spec.take||bounds.map((_,i)=>i)).map(id=>{
    const [x,y,r,b]=bounds[id],width=r-x+1,height=b-y+1
    if(width<=0||height<=0)throw Error(spec.src+' 中有连在一起的角色，请核对第 '+(id+1)+' 格')
    const frame=Buffer.alloc(width*height*4)
    for(let j=0;j<height;j++)for(let i=0;i<width;i++){
      const p=(y+j)*w+x+i
      if(labels[p]===id+1)frame.writeUInt32LE(data.readUInt32LE(p*4),4*(j*width+i))
    }
    return sharp(frame,{raw:{width,height,channels:4}})
  })
}
async function originals(dir,spec) {
  const file=path.join(dir,spec.src)
  const meta=await sharp(file).metadata()
  if (meta.pages>1) {
    // 保留整张 GIF 的共同坐标系，脚跟与发梢不随外接矩形漂移。
    const order=spec.take||Array.from({length:meta.pages},(_,i)=>i)
    const ms=order.map(i=>meta.delay[i])
    if(spec.hold)ms[0]+=spec.hold
    // 同一张画在起势和收势中都可使用，图集里只放一次。
    const pages=new Map()
    for(const page of order)if(!pages.has(page)){
      let frame=sharp(file,{page})
      if(spec.skipBorder){
        // 白虎破空的外围有切格残线。先隔离最外一圈，缩小前恢复透明留边和原坐标。
        const {width,height}=meta
        const inner=await frame.extract({left:1,top:1,width:width-2,height:height-2})
          .extend({top:1,bottom:1,left:1,right:1,background:'#00000000'}).png().toBuffer()
        frame=sharp(inner)
      }
      pages.set(page,frame)
    }
    return {frames:order.map(i=>pages.get(i)),ms}
  }
  const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  // 少数透明原稿带半透明底色。按该张原稿的底色和主体不透明度还原轮廓渐变。
  if(spec.matte) {
    const [lo,hi]=spec.matte
    for(let i=3;i<data.length;i+=4)
      data[i]=Math.round(Math.min(1,Math.max(0,(data[i]-lo)/(hi-lo)))*255)
  }
  if(spec.silhouettes)return {frames:silhouettes(data,info,spec)}
  const cells=slices(data,info.width,info.height,spec)
  const frames=(spec.take||cells.map((_,i)=>i)).map(i=>{
    const [left,top,width,height]=cells[i]
    return sharp(data,{raw:info}).extract({left,top,width,height})
  })
  return {frames}
}
// 大小图共用图集。按高度排放，小图填入大图旁边的空位，播放顺序仍以清单为准。
function arrange(tiles) {
  const side=Math.sqrt(tiles.reduce((sum,t)=>sum+t.w*t.h,0))
  const widest=Math.max(...tiles.map(t=>t.w))
  const limit=Math.ceil(side/widest)*widest
  const rows=[],buffers=[]
  let width=0,height=0
  for(const {w,h,rect,input,raw} of tiles.sort((a,b)=>b.h-a.h||b.w-a.w)){
    let row=rows.find(r=>r.used+w<=limit)
    if(!row){
      row={used:0,y:height}
      rows.push(row)
      height+=h
    }
    rect[0]=row.used+pad
    rect[1]=row.y+pad
    buffers.push({input,raw,left:rect[0],top:rect[1]})
    row.used+=w
    width=Math.max(width,row.used)
  }
  return {width,height,buffers}
}
async function pack(dir,name,spec) {
  return packFrames(name,spec,await originals(dir,spec))
}
async function packFrames(name,spec,{frames,ms}) {
  const result={},tiles=[]
  for(const [level,max] of [['rects',spec.max],['small',spec.small]]){
    if(!max)continue
    const list=result[level]=[]
    const packed=new Map()
    for(const frame of frames){
      if(packed.has(frame)){list.push(packed.get(frame));continue}
      const bound=Array.isArray(max)?max[list.length]:max
      const {data,info}=await frame.clone().resize(bound,bound,{fit:'inside',withoutEnlargement:true,kernel:'lanczos3'})
        .ensureAlpha().raw().toBuffer({resolveWithObject:true})
      const {width,height}=info
      const cut=ms&&bounds(data,width,0,0,width,height,1)
      const [left,top,w,h]=cut||[0,0,width,height]
      const rect=[0,0,w,h]
      let input=data
      if(w!==width||h!==height){
        rect.push(left,top,width,height)
        input=await sharp(data,{raw:info}).extract({left,top,width:w,height:h}).raw().toBuffer()
      }
      list.push(rect)
      packed.set(frame,rect)
      tiles.push({input,raw:{width:w,height:h,channels:4},rect,w:w+2*pad,h:h+2*pad})
    }
  }
  if(ms)result.ms=ms
  if(spec.stride){
    const poses=spec.stride
    if(poses.length!==frames.length||poses[0][0]!==0||
      poses.some((p,i)=>p.length!==3||!p.every(Number.isFinite)||p[0]>=1000||i>0&&p[0]<=poses[i-1][0]))
      throw Error(name+' 行进相位或落点无效')
    result.stride=poses
  }
  if(spec.loopFrames!=null){
    const n=spec.loopFrames
    if(!Number.isInteger(n)||n<2||!ms||n>ms.length)throw Error(name+' 循环范围无效')
    result.loopFrames=n
  }
  const {width,height,buffers}=arrange(tiles)
  // 小图的发带、袖口只有一两像素宽。有损 WebP 的色度抽样会把红色混到相邻的透明边和墨线上。
  const encoding=spec.nearLossless
    ? {nearLossless:true,quality:spec.nearLossless,effort:5}
    : {quality:94,alphaQuality:100,smartSubsample:true,effort:5}
  await sharp({create:{width,height,channels:4,background:'#00000000'}})
    .composite(buffers).webp(encoding).toFile(out+'/'+name+'.webp')
  return result
}
// 整本传承谱同屏用到十八枚头像。直接从原画取同一格，打开时只需解码一张小图。
async function packIcons(){
  const peaks=read('art/peaks/sheets.json'),spirits=read('art/spirits/sheets.json')
  const heads=[],models=[],seals=[]
  for(let i=0;i<18;i++){
    const source=i===14?await originals('art/spirits',spirits.tiger):await originals('art/peaks',peaks['keeper'+i])
    heads.push(source.frames[3])
  }
  const wind=read('art/wind/sheets.json'),shen=read('art/shen/sheets.json')
  for(const key of ['Brush','Sword','Crane','Bird','Kirin','Dragon','Kun']){
    models.push((await originals('art/wind',wind['wind'+key])).frames[0])
  }
  for(const [key,index] of [['shenFist',0],['shenPalm',7],['shenLeap',7],['vermilionFlight',0],['tiger',0],['azureRise',0]]){
    const src=shen[key]?await originals('art/shen',shen[key]):await originals('art/spirits',spirits[key])
    seals.push(src.frames[index])
  }
  seals.push(models[0],sharp('assets/burst.webp'))
  const keeperIcons=await packFrames('keeperIcons',{max:122},{frames:heads})
  const rideIcons=await packFrames('rideIcons',{max:234},{frames:models})
  const skillIcons=await packFrames('skillIcons',{max:254},{frames:seals})
  write(out+'/icons.json',{keeperIcons,rideIcons,skillIcons})
}
// 沈砚的双步态按原稿标定身高，裁透明边前保留每格的地面锚点。腾空时锚点可在画面外。
async function packShenGait(){
  const dir='art/shen/gait',atlas={}
  for(const [name,clip] of Object.entries(read(dir+'/clips.json'))){
    const {frames:cells,stride,beats,at,lift}=clip
    const frames=[],ms=[],anchors=[],scales=[]
    for(const [file,left,top,width,height,x,y,body,time] of cells){
      if(![left,top,width,height,x,y,body,time].every(Number.isFinite)||body<=0||time<=0)
        throw Error(name+' 取格、锚点或身高无效')
      frames.push(sharp(path.join(dir,file)).extract({left,top,width,height}))
      ms.push(time)
      anchors.push([x/width,y/height,height/body])
      scales.push(Math.max(width,height)/body)
    }
    const sizes=h=>scales.map(scale=>Math.round(scale*h))
    const sheet=await packFrames(name,{max:sizes(256),small:sizes(121),nearLossless:60},{frames,ms})
    sheet.anchors=anchors
    if(stride)sheet.distance=stride
    if(beats){
      if(at.length!==cells.length||lift.length!==cells.length||
        at.some((n,i)=>!Number.isInteger(n)||n<0||n>=beats||i>0&&n<=at[i-1]))
        throw Error(name+' 过渡时间轴无效')
      Object.assign(sheet,{beats,at,lift})
    }
    atlas[name]=sheet
    console.log(name,cells.length)
  }
  write(out+'/shen-gait.json',atlas)
}
async function main(){
  if(!requested.length||requested.includes('covers')){
    fs.mkdirSync('assets/covers',{recursive:true})
    for(const file of Object.keys(read('art/covers/sources.json'))){
      await sharp('art/covers/'+file).webp({quality:94,smartSubsample:true,effort:5})
        .toFile('assets/covers/'+path.parse(file).name+'.webp')
    }
  }
  fs.mkdirSync(out,{recursive:true})
  for(const group of fs.readdirSync('art').sort()){
    const dir=path.join('art',group),layout=path.join(dir,'sheets.json')
    if(!fs.existsSync(layout)||requested.length&&!requested.includes(group))continue
    const atlas={}
    for (const [name,spec] of Object.entries(read(layout))) {
      atlas[name]=await pack(dir,name,spec)
      console.log(name,atlas[name].rects.length)
    }
    write(out+'/'+group+'.json',atlas)
  }
  if(!requested.length||requested.includes('shen')||requested.includes('shen-gait'))await packShenGait()
  if(!requested.length||requested.some(name=>['icons','peaks','spirits','wind','shen'].includes(name)))await packIcons()
}
main().catch(err=>{console.error(err);process.exitCode=1})
