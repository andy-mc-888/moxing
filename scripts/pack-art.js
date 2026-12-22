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
      let l=xs[i+1],r=xs[i],t=ys[j+1],b=ys[j]
      for(let y=ys[j];y<ys[j+1];y++)for(let x=xs[i];x<xs[i+1];x++){
        if(rgba[4*(y*width+x)+3]<48)continue
        l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
      }
      if (l>r) throw new Error('空画格 '+spec.src+' '+i+','+j)
      l=Math.max(xs[i],l-2); r=Math.min(xs[i+1],r+3)
      t=Math.max(ys[j],t-2); b=Math.min(ys[j+1],b+3)
      cells.push([l,t,r-l,b-t])
    }
  }
  return cells
}
async function originals(dir,spec) {
  const file=path.join(dir,spec.src)
  const meta=await sharp(file).metadata()
  if (meta.pages>1) {
    // 保留整张 GIF 的共同坐标系，脚跟与发梢不随外接矩形漂移。
    const frames=Array.from({length:meta.pages},(_,page)=>sharp(file,{page}))
    return {frames,ms:meta.delay}
  }
  const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const cells=slices(data,info.width,info.height,spec)
  const frames=(spec.take||cells.map((_,i)=>i)).map(i=>{
    const [left,top,width,height]=cells[i]
    return sharp(data,{raw:info}).extract({left,top,width,height})
  })
  return {frames}
}
async function pack(dir,name,spec) {
  const parts=spec.parts||[spec], frames=[], times=[]
  for (const part of parts) {
    const source=await originals(dir,part)
    frames.push(...source.frames)
    if (source.ms)times.push(...source.ms)
  }
  const cols=spec.cols||Math.ceil(Math.sqrt(frames.length))
  const result={}, buffers=[]
  let w=0,h=0
  for(const [level,max] of [['rects',spec.max],['small',spec.small]]){
    if(!max)continue
    const list=result[level]=[]
    for(let i=0;i<frames.length;i+=cols) {
      let x=pad,rowHeight=0
      for(const frame of frames.slice(i,i+cols)){
        const {data,info}=await frame.clone().resize(max,max,{fit:'inside',withoutEnlargement:true,kernel:'lanczos3'}).png().toBuffer({resolveWithObject:true})
        list.push([x,h+pad,info.width,info.height])
        buffers.push({input:data,left:x,top:h+pad})
        rowHeight=Math.max(rowHeight,info.height)
        x+=info.width+pad*2
      }
      w=Math.max(w,x);h+=rowHeight+pad*2
    }
  }
  if(times.length)result.ms=times
  await sharp({create:{width:w,height:h,channels:4,background:'#00000000'}})
    .composite(buffers).webp({quality:94,alphaQuality:100,smartSubsample:true,effort:5}).toFile(out+'/'+name+'.webp')
  return result
}
async function main(){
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
}
main().catch(err=>{console.error(err);process.exitCode=1})
