// 独立离线名物录。游戏和画册均不加载这份索引。
const fs = require('node:fs')
const sharp = require('sharp')
const { execFileSync } = require('node:child_process')
const parts = ['atelier', 'world', 'craft'].map(name => require('../lexicon/' + name + '.json'))
const entries = parts.flatMap(part => part.entries)
const sources = Object.assign({}, ...parts.map(part => part.sources))
const read = name => fs.readFileSync('src/lexicon/' + name, 'utf8')

async function main() {
  fs.mkdirSync('dist', { recursive: true })
  let html = read('index.html').replace('/*STYLE*/', () => read('style.css'))
    .replace('/*READER*/', () => read('reader.js'))
  const tmp = fs.mkdtempSync('dist/.words-')
  try {
    const titles = '墨行名物录' + entries.map(e => e.term).join('')
    fs.writeFileSync(tmp + '/titles', [...new Set(titles)].join(''))
    execFileSync('.venv/bin/pyftsubset', ['assets/fonts/ma.ttf', '--text-file=' + tmp + '/titles',
      '--flavor=woff2', '--output-file=' + tmp + '/titles.woff2'])
    html = html.replace('@font@', 'data:font/woff2;base64,' + fs.readFileSync(tmp + '/titles.woff2').toString('base64'))
      .replace('<!--LICENSE-->', () => '<!--' + fs.readFileSync('assets/fonts/OFL.txt', 'utf8').replaceAll('--', '—') + '-->')
  } finally {
    fs.rmSync(tmp, {recursive: true})
  }

  // 只收条目直接对应的原画，按文件复用缩图。创意草案和延伸参考单列。
  const pictures = {}
  for (const e of entries) {
    for (const key of [...e.refs, ...e.related]) {
      if (!sources[key]) throw new Error(e.term + ' 缺出处 ' + key)
    }
    if (e.kind !== '游戏') continue
    const file = e.refs.map(id => sources[id].url.replace('sources.json#', ''))
      .find(file => file.startsWith('art/') && file.endsWith('.png'))
    if (!file) continue
    e.picture = file
    if (pictures[file]) continue
    const bytes = await sharp(file).resize(840, 460, {fit:'inside', withoutEnlargement:true})
      .webp({quality:87, alphaQuality:95}).toBuffer()
    pictures[file] = 'data:image/webp;base64,' + bytes.toString('base64')
  }
  const data = JSON.stringify({entries, sources, pictures}).replaceAll('<', '\\u003c')
  const output = 'dist/墨行·名物录.html'
  fs.writeFileSync(output, html.replace('/*DATA*/', () => data))
  console.log(output, entries.length + ' 条', new Set(entries.map(e => e.group)).size + ' 类',
    Object.keys(pictures).length + ' 幅配图')
}
main().catch(error => {console.error(error); process.exitCode = 1})
