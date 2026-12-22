const sharp=require('sharp');
(async()=>{
 for(let f of ['cover','field','night','town','cast']){
 if(!require('fs').existsSync(f+'.png')) continue;
 await sharp(f+'.png').webp({quality:f=='cast'?96:92,alphaQuality:100}).toFile(f+'.webp')
 }
 const buf=await sharp('cast.png').ensureAlpha().raw().toBuffer();
 for(let i=0;i<6;i++){
 let l=i%3*512,t=Math.floor(i/3)*512,x1=9999,x2=0,y1=9999,y2=0
 for(let y=t;y<t+512;y++)for(let x=l;x<l+512;x++)if(buf[4*(x+y*1536)+3]>160){x1=Math.min(x1,x);x2=Math.max(x2,x);y1=Math.min(y1,y);y2=Math.max(y2,y)}
 console.log(i,x1,x2,y1,y2)
 }
})()
