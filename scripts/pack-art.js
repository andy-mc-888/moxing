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
    const frames=Array.from({length:meta.pages},(_,page)=>sharp(file,{page}))
    return {frames,ms:meta.delay}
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
        // 设定表里的头像、战斗姿势和传承大图按各自的最大显示尺寸出图。
        const bound=Array.isArray(max)?max[list.length]:max
        const {data,info}=await frame.clone().resize(bound,bound,{fit:'inside',withoutEnlargement:true,kernel:'lanczos3'}).png().toBuffer({resolveWithObject:true})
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
