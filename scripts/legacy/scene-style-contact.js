(async()=>{const sharp=require('sharp');
 const specs=[['unified-style-standee-v1.png','大型立绘 / 过场'],['unified-style-vfx-water-v1.png','水属性特效'],['unified-style-mountain-bg-v1.png','地图背景']];
 const W=1200,H=780,cardW=360,cardH=650;
 const svg=Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg"><rect width="${W}" height="${H}" fill="#f3ead8"/><text x="600" y="48" text-anchor="middle" fill="#34261d" font-size="31">统一风格提示词试制 · 场景模板</text><text x="600" y="78" text-anchor="middle" fill="#6d513b" font-size="17">同一基础风格，按最终使用尺寸调整细节密度</text>${specs.map((s,i)=>`<rect x="${30+i*390}" y="105" width="360" height="590" rx="8" fill="#e5dac5" stroke="#bba98c"/><text x="${210+i*390}" y="730" text-anchor="middle" fill="#5a3b2d" font-size="22">${s[1]}</text>`).join('')}</svg>`);
 const layers=[{input:svg}];
 for(let i=0;i<specs.length;i++){
  const f=specs[i][0]; const bg=i===2?{r:225,g:218,b:201,alpha:1}:{r:225,g:218,b:201,alpha:0};
  const img=await sharp(f).resize(330,540,{fit:'contain',background:bg}).png().toBuffer();
  layers.push({input:img,left:45+i*390,top:130});
 }
 await sharp({create:{width:W,height:H,channels:4,background:'#f3ead8'}}).composite(layers).png().toFile('unified-style-scene-contact.png');
})()
