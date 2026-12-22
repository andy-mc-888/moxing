const sharp=require('sharp');
const zones={
  central:{left:0,top:0,width:1672,height:941},
  north:{left:279,top:0,width:1114,height:627},
  market:{left:0,top:164,width:900,height:506},
  dock:{left:772,top:164,width:900,height:506},
  south:{left:386,top:415,width:900,height:506}
};
(async()=>{
 for(const [name,rect] of Object.entries(zones)){
  await sharp('assets/port-rich-v2.png').extract(rect).resize(1600,900,{fit:'fill'}).webp({quality:94,alphaQuality:100}).toFile('assets/zone-yunjin-'+name+'.webp');
  console.log(name,rect);
 }
})().catch(e=>{console.error(e);process.exit(1)})
