// 统一透明图集的边缘质量。只降低低透明度亮边，不改变尺寸和主体颜色。
const fs=require('fs');
const path=require('path');
const {execFileSync}=require('child_process');
const sharp=require('sharp');

const root=process.cwd();
const assets=execFileSync('git',['ls-files','*.webp'],{encoding:'utf8'})
  .trim().split('\n').filter(Boolean);

async function normalize(file){
  const full=path.join(root,file);
  const meta=await sharp(full).metadata();
  if(!meta.hasAlpha)return {file,skipped:true};
  const {data,info}=await sharp(full).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  let reduced=0,zeroed=0;
  for(let i=0;i<data.length;i+=4){
    let alpha=data[i+3];
    const luma=(data[i]+data[i+1]+data[i+2])/3;
    if(alpha<28){
      if(alpha)zeroed++;
      data[i]=data[i+1]=data[i+2]=0;
      data[i+3]=0;
      continue;
    }
    if(alpha<72&&luma>185){
      const next=Math.min(alpha,24);
      if(next<alpha)reduced++;
      alpha=next;
    }else if(alpha<160&&luma>220){
      const next=Math.min(alpha,115);
      if(next<alpha)reduced++;
      alpha=next;
    }
    data[i+3]=alpha;
  }
  const temp=full+'.clean.tmp';
  await sharp(data,{raw:info}).webp({quality:94,alphaQuality:100,effort:6,smartSubsample:true}).toFile(temp);
  fs.renameSync(temp,full);
  return {file,reduced,zeroed};
}

(async()=>{
  const concurrency=5,results=[];
  for(let i=0;i<assets.length;i+=concurrency){
    results.push(...await Promise.all(assets.slice(i,i+concurrency).map(normalize)));
  }
  const processed=results.filter(r=>!r.skipped);
  console.log(`processed=${processed.length}, skipped=${results.length-processed.length}`);
  for(const r of processed)console.log(`${r.file}: reduced=${r.reduced}, zeroed=${r.zeroed}`);
})().catch(error=>{console.error(error);process.exitCode=1});
