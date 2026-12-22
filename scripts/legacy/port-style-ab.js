(async()=>{const sharp=require('sharp');
const specs=[['port.png','原始素材'],['port-clean-v1.png','过度清洁试制'],['assets/port-rich-v2.png','修订版：保留细节']];
const W=1500,H=540,cardW=460,cardH=470;
const svg=Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg"><rect width="${W}" height="${H}" fill="#1b1917"/><text x="750" y="34" text-anchor="middle" fill="#ffe9bb" font-size="27">云津港风格验证 · 大地图参考</text>${specs.map((s,i)=>`<rect x="${20+i*490}" y="58" width="460" height="445" fill="#302d29" stroke="#785c42"/><text x="${250+i*490}" y="530" text-anchor="middle" fill="#e7d6b0" font-size="20">${s[1]}</text>`).join('')}</svg>`);
const layers=[{input:svg}];
for(let i=0;i<specs.length;i++){let buf=await sharp(specs[i][0]).resize(440,420,{fit:'contain',background:{r:48,g:45,b:41,alpha:1}}).png().toBuffer();layers.push({input:buf,left:30+i*490,top:70})}
await sharp({create:{width:W,height:H,channels:4,background:'#1b1917'}}).composite(layers).png().toFile('port-style-ab.png');
})()
