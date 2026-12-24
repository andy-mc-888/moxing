// 一个目录保存原稿和 jobs.json。反复改取格表可重做试演，不改播放器、不覆盖素材。
const fs = require('node:fs')
const path = require('node:path')
const keys=['act','idle','move','start','stop','turn','front','back','stand','pivot',
  'jog','sprint','sprintFront','sprintBack','jogStart','jogStop']

async function batch(manifest, dest, api) {
  const {assert,read,save,roles,starter,candidateFrames,within}=api
  const base=path.dirname(path.resolve(manifest)), jobs=read(manifest)
  assert(Array.isArray(jobs)&&jobs.length>0&&jobs.length<=4,'每个对照页放 1 至 4 组动作')
  const ids=jobs.map((_,i)=>'role'+(i+1))
  for(const [index,job] of jobs.entries()){
    const id=ids[index],dir=path.join(dest,id)
    assert(job.act ? job.action : job.jog||job.sprint||job.sprintFront||job.sprintBack||job.jogStart||job.jogStop,
      id+' 请提供带名称的出招稿或独立跑姿')
    fs.mkdirSync(dir,{recursive:true})
    const sheets=new Map()
    async function collect(book,config){
      for(const key of keys){
        const clip=config[key]
        if(!clip)continue
        const cells=[]
        for(const sheet of clip.sheets||[clip]){
          const src=within(base,sheet.src)
          const identity=JSON.stringify([src,sheet.grid])
          if(!sheets.has(identity))sheets.set(identity,await candidateFrames(src,dir,sheet.grid,'draft-'+sheets.size))
          const list=sheets.get(identity).map(f=>[...f])
          if(sheet.cuts){
            assert(sheet.cuts.length===list.length,id+'/'+key+' 切格数不符')
            list.forEach((f,j)=>f.splice(1,4,...sheet.cuts[j]))
          }
          if(sheet.height!=null)for(const f of list)f[7]=1/sheet.height
          cells.push(...list)
        }
        const take=clip.take??cells.map((_,n)=>n)
        for(const field of ['anchors','ms'])if(clip[field])assert(clip[field].length===take.length,id+'/'+key+' '+field+' 需与入选格对应')
        book[key]=take.map((n,i)=>{
          assert(Number.isInteger(n)&&cells[n],id+'/'+key+' 取格越界 '+n)
          const f=[...cells[n]]
          if(clip.anchors||clip.anchor)[f[5],f[6]]=clip.anchors?.[i]||clip.anchor
          if(clip.ms)f[8]=clip.ms[i]
          if(clip.face)f[9]=clip.face
          return f
        })
      }
    }
    let a
    if(job.original){
      const o=job.original,old={}
      await collect(old,o)
      if(!old.idle&&old.act?.length)old.idle=[old.act[0]]
      a={name:job.name,type:o.type,size:o.size??1,stride:o.stride,speed:o.speed,
        old,hd:{...old},oldAction:o.action,oldImpact:o.impact,oldHits:o.hits,oldBeak:o.beak}
    }else{
      assert(roles.includes(job.role),id+' 缺少角色模板或 original')
      a=await starter(dir,null,job.role)
      a.syncWing=false
      a.hd.same=a.hd.act
      a.sameBeak=a.hdBeak
      a.oldHits=a.hits
    }
    a.name=job.name||a.name
    a.action=job.action||a.oldAction
    a.description=job.description||'候选动作。左右同时接收移动与出招指令。'
    a.extra=job.extra||'本页仅作试演。'
    if(job.act){
      a.hdBeak=job.beak
      a.hits=job.hits
      a.impact=job.impact??null
    }else{
      delete a.hd.same
      a.impact=a.oldImpact
      a.hits=a.oldHits
      a.hdBeak=a.oldBeak
    }
    for(const field of ['lift','travel','entry','exit','recoverMs','landing','jogStride','sprintStride'])
      if(job[field]!=null)a[field]=job[field]
    await collect(a.hd,job)
    save(path.join(dir,'rig.json'),a)
  }
  save(path.join(dest,'cast.json'),ids)
  return dest
}
module.exports=batch
