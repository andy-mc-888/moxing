// 单步态时期的取格对照。正式双步态从 art/shen/gait 进入游戏。
// 未验收的补绘由各自的本地目录提供。
const fs = require('node:fs')
const path = require('node:path')
const root = path.resolve(__dirname,'../..')
const roles = ['shen']
const read = f => JSON.parse(fs.readFileSync(path.join(root,f),'utf8'))

async function sample(role, dir, {gif,cell}) {
  const old={}, hd={}
  if(!roles.includes(role)) throw Error('内置参照仅保留沈砚')
  const category=role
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
  const base={old,hd,size:1,type:'human',leftTitle:'旧单步态图集',rightTitle:'同源原稿',description:'取格复查。正式小跑与冲刺请在游戏里查看。'}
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
module.exports={roles,sample}
