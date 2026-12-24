// 从已经校验过的试演清单输出原地循环。保留画格锚点、朝向和离地量。
// 游戏读无损图集，GIF 只用于在浏览器外比较时序。
const fs=require('node:fs')
const path=require('node:path')
const sharp=require('sharp')

async function preview(dir,frames,lift,out){
  // 保留同一标尺。所有画格按公共支点留边，避免每格裁到不同的中心。
  const unit=384
  let elapsed=0,ticks=0
  const plan=frames.map(([file,left,top,width,height,x,y,k,ms,face=1],i)=>{
    const s=unit*k, w=Math.max(1,Math.round(width*s)),h=Math.max(1,Math.round(height*s))
    const ax=Math.round((face<0?width-x:x)*s),ay=Math.round(y*s+(lift?.[i]||0)*unit)
    // GIF 时钟为 10 ms。按累计时刻取整，避免 18 格都取 30 ms 少播 60 ms。
    elapsed+=ms
    const end=Math.round(elapsed/10),delay=10*(end-ticks)
    if(delay<20)throw Error(out+' 第 '+(i+1)+' 格太短，请用试演页查看或调整预览时长')
    ticks=end
    return {file,rect:{left,top,width,height},w,h,ax,ay,delay,face}
  })
  const max=fn=>Math.max(0,...plan.map(fn))+4
  const ox=max(f=>f.ax),oy=max(f=>f.ay)
  const width=ox+max(f=>f.w-f.ax),pageHeight=oy+max(f=>f.h-f.ay)
  const height=pageHeight*plan.length,delay=plan.map(f=>f.delay)
  const layers=[]
  for(const [i,f] of plan.entries()){
    const input=await sharp(path.join(dir,f.file)).extract(f.rect)
      .resize(f.w,f.h,{fit:'fill'}).flop(f.face<0).png().toBuffer()
    layers.push({input,left:ox-f.ax,top:pageHeight*i+oy-f.ay})
  }
  const raw={width,height,channels:4,pageHeight}
  const pixels=await sharp({create:{width,height,channels:4,background:'#0000'}})
    .composite(layers).raw().toBuffer()
  const result=await sharp(pixels,{raw}).gif({delay,loop:0,keepDuplicateFrames:true,dither:.35}).toBuffer()
  const m=await sharp(result,{animated:true}).metadata()
  if(m.pages!==plan.length||!delay.every((d,i)=>m.delay[i]===d))throw Error(out+' 导出格数或时长不匹配')
  fs.writeFileSync(out,result)
  console.log(out+' · '+m.pages+' 格 · '+ticks*10+' ms')
}

module.exports=async function previews(root,jobs){
  for(const [i,job] of jobs.entries()){
    const dir=path.join(root,'role'+(i+1))
    const actor=JSON.parse(fs.readFileSync(path.join(dir,'rig.json'),'utf8'))
    for(const key of Object.keys(actor.hd)){
      const frames=actor.hd[key]
      if(!job[key]||frames.length<2||key==='stand')continue
      await preview(dir,frames,key==='act'?actor.lift:null,path.join(dir,key+'.gif'))
    }
  }
}
