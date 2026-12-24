// 仓库内的对照起点。两边画同一动作，左用正式图集，右从原稿按现有取格规则排版。
// 未验收的补绘由各自的本地目录提供。
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname,'../..')
const roles = ['shen','tiewan','tiger','phoenix']
const read = f => JSON.parse(fs.readFileSync(path.join(root,f),'utf8'))

async function sample(role, dir, {gif,cell}) {
  const old={}, hd={}
  const category={shen:'shen',tiewan:'school',tiger:'spirits',phoenix:'peaks'}[role]
  if(!category) throw Error('可选角色 '+roles.join(' / '))
  const atlas=read('assets/actors/'+category+'.json')
  const source=read('art/'+category+'/sheets.json')
  const copy=name=>fs.copyFileSync(path.join(root,'assets/actors',name+'.webp'),path.join(dir,name+'.webp'))
  async function pair(key,name,x,y,height,ms) {
    const page=atlas[name], {src,take}=source[name]
    copy(name)
    old[key]=page.rects.map((rect,i)=>cell(name+'.webp',rect,x,y,height,(ms||page.ms)[i]))
    hd[key]=await gif(path.join(root,'art',category,src),dir,key+'.webp',{take,x,y,height,ms:ms||page.ms})
    if(old[key].length!==hd[key].length)throw Error('原稿取格已变化，请复核 '+name)
  }
  const base={old,hd,size:1,type:'human',description:'正稿与同源原稿，同一动作和发力时刻。'}
  if(role==='shen'){
    await pair('idle','shenIdle',167/312,299/312,312/295)
    await pair('move','shenRun',.531,.959,.99)
    await pair('back','shenAway',.5,.975,1.015)
    await pair('front','shenToward',.5,.975,1.015)
    await pair('act','shenKick',.5,338/352,1.066)
    copy('shenTurn')
    const stride=atlas.shenRun.stride
    for(const bank of [old,hd]){
      bank.stand=atlas.shenTurn.rects.map((r,i)=>cell('shenTurn.webp',r,i?.51:.615,1,1,150))
      bank.move.forEach((frame,i)=>{
        const [t,dx,dy]=stride[i]
        frame[5]-=dx*.99/(352*frame[7])
        frame[6]-=dy*.99/(352*frame[7])
        frame[8]=(stride[i+1]?.[0]??1000)-t
      })
    }
    return {...base,name:'沈砚',action:'正蹬',stride:1.62,speed:260,oldImpact:7,impact:7,
      extra:'四向跑动，侧面正蹬。纵向站姿沿用正式图集。'}
  }
  if(role==='tiewan'){
    // 取学校中的第一套冲拳。详见 src/martial.js 的 fighterArt。
    await pair('act','ironFist',.48,.984,1.055,[203,203,203,203,57,57,57,57,27,54,54,54,54,27])
    await pair('move','ironWalk',.48,.95,1.124,Array(atlas.ironWalk.rects.length).fill(117))
    for(const bank of [old,hd]){
      bank.idle=[bank.act[0]]
      bank.move=bank.move.slice(0,atlas.ironWalk.loopFrames)
    }
    return {...base,name:'铁臂客',action:'铁臂冲拳',stride:158/144,walk:true,oldImpact:8,impact:8}
  }
  if(role==='tiger'){
    // 守峰者扑击的第 6 格从 623ms 开始，实际发力在 680ms。后续连招另有时序。
    copy('tiger')
    const r=atlas.tiger.rects[1]
    await pair('act','tigerRun',.5,.78,1.1/.69,[57,113,113,114,113,113,84,54,54,54,54,27])
    for(const bank of [old,hd]){
      bank.idle=[cell('tiger.webp',r,.5,1,2*r[3]/r[2],550)]
      bank.move=bank.act.slice(0,atlas.tigerRun.loopFrames).map(f=>[...f.slice(0,8),50])
    }
    return {...base,name:'白虎',type:'paw',action:'扑击',stride:151/(231*.69),size:.78,
      oldImpact:6,impact:6,hits:[680],extra:'侧向行进和扑击，取守峰者第一击。'}
  }
  // 丹凤燎原使用飞行循环。喙尖沿用 src/peak-motion.js 的原稿坐标。
  await pair('move','stride9',193/312,132/312,312/188)
  const tips=[[233,36],[235,42],[236,47],[236,53],[236,58],[238,60],[239,62],[241,63],
    [240,62],[239,62],[235,58],[234,54],[233,50],[232,47],[232,44],[232,41]]
  const cycle=frames=>[...frames,...frames.slice(0,8)]
  for(const bank of [old,hd]){
    bank.idle=bank.move
    bank.act=cycle(bank.move)
  }
  const beak=tips.map(([x,y],i)=>{
    const [,,,,dx=0,dy=0]=atlas.stride9.rects[i]
    return [x-dx,y-dy]
  })
  return {...base,type:'wing',name:'凤凰',action:'丹凤燎原',stride:2.4,continueWing:true,syncWing:true,
    oldImpact:5,impact:5,hits:[300,580,860,1140],oldBeak:cycle(beak),hdBeak:cycle(tips),
    extra:'侧向飞行，开喙尖线检查发力点。仓库样例不显示火焰。'}
}
module.exports={roles,sample}
