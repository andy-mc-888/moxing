// 单页画册可单独浏览。把它留在 dist 中还可以直接打开库里的 PNG 和原生 GIF。
const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const sharp = require('sharp')
const catalog = require('../src/artbook/catalog')
const read = name => fs.readFileSync(name,'utf8')
const load = name => JSON.parse(read(name))
const webp = bytes => 'data:image/webp;base64,' + bytes.toString('base64')
const layouts = {}, sources = { 'shen/anchor.png': load('art/shen/anchor.json') }

for (const group of fs.readdirSync('art')) {
  if (fs.existsSync('art/'+group+'/sheets.json')) {
    const sheets = load('art/'+group+'/sheets.json')
    const packed = load('assets/actors/'+group+'.json')
    for (const [name, spec] of Object.entries(sheets)) {
      layouts[group+'/'+spec.src] = {...spec, ...packed[name], name}
    }
  }
  if (!fs.existsSync('art/'+group+'/sources.json')) continue
  for (const [file, record] of Object.entries(load('art/'+group+'/sources.json'))) {
    sources[group+'/'+file] = {
      prompt:record.prompt, refs:record.refs.map(ref => path.posix.join('art',group,ref))
    }
  }
}

async function packPage(page, cover) {
  const key = page.path, original = sharp('art/'+key)
  const {width,height,pageHeight,pages,delay} = await original.metadata()
  const layout = layouts[key]
  Object.assign(page, sources[key], {width, height:pageHeight||height})
  if (pages>1) {
    const {name, rects, ms, small} = layout
    Object.assign(page, {rects, ms, small, originalMs:delay,
      image:webp(fs.readFileSync('assets/actors/'+name+'.webp'))})
    return
  }
  if (layout?.matte) {
    const [lo,hi]=layout.matte, scale=255/(hi-lo)
    original.linear([1,1,1,scale],[0,0,0,-lo*scale])
  }
  const bytes = await original.webp({quality:94,alphaQuality:100,smartSubsample:true}).toBuffer()
  page.image = webp(bytes)
  if (cover) {
    const image=sharp(bytes)
    const [cols,rows] = layout?.grid || (layout?.rowCounts ? [layout.rowCounts[0],layout.rowCounts.length] : [1,1])
    if (cols*rows>1) image.extract({left:0,top:0,width:Math.floor(width/cols),height:Math.floor(height/rows)})
    cover.icon = webp(await image.resize(144,150,{fit:'inside'}).webp({quality:90}).toBuffer())
  }
}

async function main(){
  const dir='src/artbook/'
  let page=read(dir+'index.html')
    .replace('/*STYLES*/',()=>read(dir+'style.css'))
    .replace('/*PLAYER*/',()=>read(dir+'viewer.js'))
  fs.mkdirSync('dist',{recursive:true})
  const tmp=fs.mkdtempSync('dist/.book-')
  try {
    // 只嵌入题签用字。正文和生图记录用系统字体。
    const chars = Array.from(new Set((page+JSON.stringify(catalog)).match(/[\u3000-\u9fff]/gu))).join('')
    fs.writeFileSync(tmp+'/names.txt',chars)
    execFileSync('.venv/bin/pyftsubset',['assets/fonts/ma.ttf','--text-file='+tmp+'/names.txt','--flavor=woff2','--output-file='+tmp+'/book.woff2'])
    page=page.replace('@font@','data:font/woff2;base64,'+fs.readFileSync(tmp+'/book.woff2').toString('base64'))
      .replace('<!--LICENSE-->',()=> '<!--'+read('assets/fonts/OFL.txt').replaceAll('--','—')+'-->')
  } finally {fs.rmSync(tmp,{recursive:true})}

  for(const item of catalog) {
    for (const [i, p] of item.pages.entries()) await packPage(p,i===0?item:null)
  }
  const output='dist/墨行·原画与动作.html'
  fs.writeFileSync(output,page.replace('/*ART*/',()=>JSON.stringify(catalog).replaceAll('<','\\u003c')))
  console.log(output, catalog.length+' 组',catalog.flatMap(x=>x.pages).length+' 件')
}
main().catch(e=>{console.error(e);process.exitCode=1})
