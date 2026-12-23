// 从同一次提交生成两个成品。只在浏览器实测通过后写入可随压缩包分发的校验清单。
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { execFileSync } = require('node:child_process')
const { createHash } = require('node:crypto')

const git = (...args) => execFileSync('git', args, {encoding:'utf8'}).trim()
const run = (...args) => execFileSync(process.execPath, args, {stdio:'inherit'})
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const read = name => fs.readFileSync('dist/' + name)
const files = () => ['墨行.html', ...fs.readdirSync('dist/web').sort().map(name => 'web/' + name)]
const sums = () => files().map(name => sha(read(name)) + '  ' + name + '\n').join('')

function revision() {
  const changes = git('status', '--porcelain', '--untracked-files=all', '--',
    'src', 'assets', 'art/covers/sources.json', 'scripts', 'package.json', 'package-lock.json',
    'requirements.txt', '.github/workflows')
  assert.ok(!changes, '成品或检查所用的文件还有未提交的改动\n' + changes)
  return git('rev-parse', 'HEAD')
}

function checkAssets() {
  const html = read('web/index.html').toString()
  const refs = [...html.matchAll(/(?:src|href|data-file)="([^"]+)"/g)].map(m => m[1])
  const css = refs.find(url => url.endsWith('.css'))
  assert.match(css, /^\.\/[\w-]+\.[a-f0-9]{16}\.css$/)
  for (const m of read('web/' + css.slice(2)).toString().matchAll(/url\(([^)]+)\)/g)) refs.push(m[1])

  // 包含尚未轮播到的封面和 CSS 中的字体。文件名和二进制内容必须相符。
  const entries = new Set(['index.html'])
  for (const url of new Set(refs)) {
    const match = /^\.\/[\w-]+\.([a-f0-9]{16})\.(?:webp|woff2|css|js)$/.exec(url)
    assert.ok(match, '网页资源路径异常 ' + url.slice(0,120))
    const file = url.slice(2)
    assert.equal(sha(read('web/' + file)).slice(0,16), match[1], '网页资源已改变 ' + file)
    entries.add(file)
  }
  assert.deepEqual(fs.readdirSync('dist/web').sort(), [...entries].sort(), '发布目录含多余文件或缺少资源')
  console.log('✓ 网页目录与 ' + (entries.size - 1) + ' 项资源的路径及内容一致')
}

// 上次通过的标记不能留给本次失败的构建。
for (const name of ['SHA256SUMS', 'revision.txt']) fs.rmSync('dist/' + name, {force:true})
const commit = revision()
for (const command of ['check', 'build', 'build:web']) run(process.env.npm_execpath, 'run', command)
checkAssets()
const expected = sums()
run('scripts/effects-check.js')
run('scripts/effects-check.js', '--web')
assert.equal(revision(), commit, '测试期间版本已改变')
assert.ok(sums() === expected, '测试期间成品已改变')
fs.writeFileSync('dist/revision.txt', commit + '\n')
fs.writeFileSync('dist/SHA256SUMS', expected + sha(read('revision.txt')) + '  revision.txt\n')
console.log('✓ 离线版和网页版通过发布检查 ' + commit)
