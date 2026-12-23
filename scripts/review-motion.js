// 从 GIF 的完整画布和游戏实际帧序检查接缝。没有明确循环用途的片段只报告内部变化。
const sharp = require('sharp')
const fs = require('node:fs')
const path = require('node:path')

function measure(alpha,w,h) {
  let left=w,right=-1,top=h,bottom=-1,heel=w,toe=-1,area=0,sx=0
  for(let i=0;i<alpha.length;i++){
    if(alpha[i]<128)continue
    const x=i%w,y=Math.floor(i/w)
    area++;sx+=x
    left=Math.min(left,x);right=Math.max(right,x)
    top=Math.min(top,y);bottom=y
    if(y>=h*.71){heel=Math.min(heel,x);toe=Math.max(toe,x)}
  }
  return {area,edge:left===0||right===w-1||top===0||bottom===h-1,
    x:area?Math.round(sx/area):null,bottom,span:Math.max(0,toe-heel),toe}
}
function change(a,b){
  let different=0,union=0
  for(let i=0;i<a.length;i++){
    const x=a[i]>=128,y=b[i]>=128
    if(x||y)union++
    if(x!==y)different++
  }
  return Math.round(1000*different/Math.max(1,union))/1000
}
// 图集切格时，靴尖可能被裁到另一格。沿原稿顺序比较左右边和上下边，
// 跳过全幅不透明的画格，每格只提示最长的连续相接段，忽略孤立的一个像素。
function checkCuts(frames,masks,w,h,flags){
  const edges=frames.map((f,i)=>i).filter(i=>frames[i].edge&&frames[i].area<w*h)
  for(const i of edges){
    let longest=1,note
    for(const j of edges){
      if(frames[j].source<=frames[i].source)continue
      for(const across of [true,false]){
        const step=across?w:1,offset=across?w-1:(h-1)*w
        let streak=0,peak=0
        for(let k=0;k<(across?h:w);k++){
          streak=masks[i][offset+k*step]>=128&&masks[j][k*step]>=128?streak+1:0
          peak=Math.max(peak,streak)
        }
        if(peak<=longest)continue
        longest=peak
        note=across?`原稿 ${frames[i].source} 右边与 ${frames[j].source} 左边连续 ${peak} 行相接`:
          `原稿 ${frames[i].source} 下边与 ${frames[j].source} 上边连续 ${peak} 列相接`
      }
    }
    if(note)flags.push(note+'，核对切格')
  }
}
// 侧跑还要看两次跨步之间有没有收腿。去掉两侧各 2.5% 的像素，减轻小碎片的影响。
function recoveries(masks,w,h){
  const spans=[]
  for(const mask of masks){
    const columns=new Uint32Array(w)
    let area=0
    for(let i=Math.ceil(h*.71)*w;i<mask.length;i++){
      if(mask[i]>=128){columns[i%w]++;area++}
    }
    if(!area)return null
    let left=0,right=w-1,trim=Math.floor(area*.025)
    for(let n=trim;columns[left]<=n;left++)n-=columns[left]
    for(let n=trim;columns[right]<=n;right--)n-=columns[right]
    spans.push(right-left)
  }
  const threshold=Math.max(...spans)*.58
  return spans.flatMap((v,i)=>v<=threshold&&spans.at(i-1)>threshold?[i+1]:[])
}
// 仅供正侧跑参考。找两次相隔至少约三分之一圈的局部最大跨步。
function strides(frames){
  const n=frames.length
  const peaks=frames.map((f,i)=>i).filter(i=>frames[i].span>frames[(i+n-1)%n].span&&
    frames[i].span>=frames[(i+1)%n].span).sort((a,b)=>frames[b].span-frames[a].span)
  const a=peaks[0],b=peaks.find(i=>Math.abs(i-a)>=n*.3&&Math.abs(i-a)<=n*.7)
  if(b==null)return {peaks:[],gaps:[]}
  const gap=Math.abs(a-b)
  return {peaks:[a+1,b+1].sort((x,y)=>x-y),gaps:[gap,n-gap]}
}
// 沈砚侧跑两段支撑期各五格。量靴底上四像素处的中点，腾空时不取样。
// 按每格展示中点估算地面落点，只用于同一组原画的前后比较。
function landing(frames,masks,w,poses){
  const samples=frames.map(({bottom},i)=>{
    if(i%6===5)return null
    const line=masks[i].subarray((bottom-4)*w,(bottom-3)*w)
    const l=line.findIndex(v=>v>=128),r=line.findLastIndex(v=>v>=128)
    if(l<0)throw Error('请复核第 '+(i+1)+' 格靴底位置')
    const [phase,dx,dy]=poses[i],middle=(phase+poses[i+1][0])/2000
    return {x:(l+r)/2+dx+middle*w*1.62/.99,y:bottom+dy}
  })
  return [0,6].map(start=>{
    const step=samples.slice(start,start+5)
    function span(key){
      const v=step.map(p=>p[key])
      return Math.round(Math.max(...v)-Math.min(...v))
    }
    return {xRange:span('x'),yRange:span('y')}
  })
}
async function inspect(file,spec={},loop=false,side=false) {
  const src=sharp(file,{animated:true})
  const {pages,width:w,pageHeight:h,delay}=await src.metadata()
  if(!pages||pages<2||!h||!delay)throw Error(file+' 需要多帧 GIF')
  const alpha=await src.ensureAlpha().extractChannel('alpha').raw().toBuffer()
  if(spec.skipBorder){
    for(let page=0;page<pages;page++){
      const mask=alpha.subarray(page*w*h,(page+1)*w*h)
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const edge=Math.min(x,y,w-1-x,h-1-y)
        if(edge===1&&mask[y*w+x])throw Error(file+' 内容接近边界，请重新核对切格')
        if(edge===0)mask[y*w+x]=0
      }
    }
  }
  const source=spec.take||Array.from({length:pages},(_,i)=>i)
  const order=source.slice(0,spec.loopFrames??source.length)
  if(!order.length||order.some(i=>!Number.isInteger(i)||i<0||i>=pages))throw Error(file+' 帧序越界')
  const masks=order.map(i=>alpha.subarray(i*w*h,(i+1)*w*h))
  const frames=masks.map((a,i)=>({
    source:order[i]+1,ms:delay[order[i]]+(i===0?spec.hold||0:0),...measure(a,w,h),
    next:i+1<masks.length||loop?change(a,masks[(i+1)%masks.length]):null
  }))
  const delta=frames.slice(0,-1).map(f=>f.next).sort((a,b)=>a-b)
  const median=delta[Math.floor(delta.length/2)]||0,flags=[]
  frames.forEach((f,i)=>{
    const pair=(i+1)+'→'+((i+1)%frames.length+1)
    if(!f.area||!(f.ms>0))throw Error(file+' 第 '+(i+1)+' 格为空或时长无效')
    if(f.edge)flags.push((i+1)+' 触边')
    if(f.next===0)flags.push(pair+' 同轮廓')
    else if(f.next!=null&&loop&&f.next<median*.36&&median>.1)flags.push(pair+' 近似停顿')
    if(f.next>Math.max(.12,median*1.5))flags.push(pair+' 突变')
    const next=frames[(i+1)%frames.length]
    if(f.next!=null&&Math.abs(next.x-f.x)>w*.08)flags.push(pair+' 轮廓重心横移')
  })
  checkCuts(frames,masks,w,h,flags)
  const stride=side?strides(frames):undefined
  if(side&&frames.some(f=>f.area<w*h)){
    stride.recoveries=recoveries(masks,w,h)
    if(stride.recoveries?.length!==2)flags.push('核对两次收腿和左右换步')
  }
  if(spec.stride&&side){
    const uniform=frames.map((_,i)=>[1000*i/frames.length,0,0])
    stride.uniform=landing(frames,masks,w,uniform)
    stride.calibrated=landing(frames,masks,w,spec.stride)
  }
  if(side&&stride.gaps[0]!==frames.length/2)flags.push('核对两步间隔')
  return {file,width:w,height:h,loop,median,seam:loop?frames.at(-1).next:null,stride,flags,frames}
}
async function main(){
  const args=process.argv.slice(2),files=args.filter(a=>!a.startsWith('--')),report={},preview={}
  if(files.length){
    for(const f of files)report[f]=await inspect(f,{},args.includes('--loop')||args.includes('--run'),args.includes('--run'))
  }else{
    for(const group of fs.readdirSync('art').sort()){
      const dir=path.join('art',group),layout=path.join(dir,'sheets.json')
      if(!fs.existsSync(layout))continue
      const atlas=JSON.parse(fs.readFileSync('assets/actors/'+group+'.json'))
      for(const [id,spec] of Object.entries(JSON.parse(fs.readFileSync(layout)))){
        if(!spec.src.endsWith('.gif'))continue
        const loop=group==='rest'||/Walk$|^stride\d+$|^shen(Idle|Run|Away|Toward)$|^(tigerRun|vermilionFlight)$|Ride$|Flight$/.test(id)
        const entry=await inspect(path.join(dir,spec.src),spec,loop,id==='shenRun')
        report[id]=entry
        const {rects,stride,loopFrames,ms}=atlas[id]
        if((loopFrames??rects.length)!==entry.frames.length||entry.frames.some((f,i)=>f.ms!==ms[i]))
          throw Error(id+' 图集时序与清单不同，请先运行 npm run art -- '+group)
        const frames=entry.frames.map(({source,ms},i)=>({source,
          duration:stride?((stride[i+1]?.[0]??1000)-stride[i][0])*.6:ms}))
        preview[id]={file:entry.file,width:entry.width,flags:entry.flags,loop,frames,rects,stride}
      }
    }
  }
  fs.mkdirSync('dist',{recursive:true})
  if(!files.length){
    const html=fs.readFileSync('scripts/review-motion.html','utf8')
    fs.writeFileSync('dist/动作复查.html',html.replace('REVIEW_DATA',()=>JSON.stringify(preview)))
    console.log('打开 dist/动作复查.html 可逐格查看图集。')
  }
  const target=files.length?'dist/motion-candidates.json':'dist/motion-review.json'
  fs.writeFileSync(target,JSON.stringify(report,null,2)+'\n')
  for(const [id,item] of Object.entries(report)){
    if(item.flags.length||item.stride||files.length)console.log(id,item.flags.join('、'),item.stride||'')
  }
  console.log('已检查 '+Object.keys(report).length+' 组动作，详见 '+target+'。标记只提示复看，不自动删帧。')
}
main().catch(error=>{console.error(error);process.exitCode=1})
